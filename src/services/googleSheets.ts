import type { LabNotebookEntry, SimulationModuleId } from '../sim/types';
import { SIMULATION_MODULE_IDS } from './experimentValidation';

export interface DriveSpreadsheetFile {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface SheetTabInfo {
  sheetId: number;
  title: string;
  rowCount: number;
  columnCount: number;
}

export interface SpreadsheetMetadata {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl?: string;
  sheets: SheetTabInfo[];
}

const VALID_MODULES: readonly SimulationModuleId[] = SIMULATION_MODULE_IDS;
const SPREADSHEET_ID_REGEX = /^[a-zA-Z0-9_\-]{1,128}$/;
const CELL_RANGE_REGEX = /^[A-Z]{1,3}[1-9][0-9]{0,4}:[A-Z]{1,3}[1-9][0-9]{0,4}$/;

export function assertValidSpreadsheetId(spreadsheetId: string): string {
  const trimmed = spreadsheetId.trim();
  if (!SPREADSHEET_ID_REGEX.test(trimmed)) {
    throw new Error('Identifiant de classeur Google Sheets invalide.');
  }
  return trimmed;
}

export function assertValidCellRange(cellRange: string): string {
  const trimmed = cellRange.trim().toUpperCase();
  if (!CELL_RANGE_REGEX.test(trimmed)) {
    throw new Error('Plage de cellules Google Sheets invalide.');
  }
  return trimmed;
}

function sanitizeSheetCell(value: string): string {
  const str = String(value ?? '');
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

export function notebookEntriesToSheetRows(entries: LabNotebookEntry[]): string[][] {
  const headers = ['Horodatage', 'Module', 'Titre', 'Paramètres', 'Métrique', 'Valeur', 'Statut'];
  const rows = entries.map((e) => [
    sanitizeSheetCell(e.timestamp),
    sanitizeSheetCell(e.module),
    sanitizeSheetCell(e.title),
    sanitizeSheetCell(e.summary),
    sanitizeSheetCell(e.keyMetricLabel),
    sanitizeSheetCell(e.keyMetricValue),
    sanitizeSheetCell(e.statusText),
  ]);
  return [headers, ...rows];
}

export function parseSheetRowsToNotebookEntries(rows: string[][]): LabNotebookEntry[] {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  const firstCell = (rows[0]?.[0] ?? '').toLowerCase();
  const hasHeader =
    firstCell.includes('horodatage') ||
    firstCell.includes('date') ||
    firstCell.includes('timestamp');
  const dataRows = hasHeader ? rows.slice(1) : rows;

  return dataRows
    .filter((row) => Array.isArray(row) && row.some((cell) => String(cell ?? '').trim() !== ''))
    .map((row, idx) => {
      const rawMod = String(row[1] ?? '').trim().toLowerCase() as SimulationModuleId;
      const mod: SimulationModuleId = VALID_MODULES.includes(rawMod) ? rawMod : 'titration';
      return {
        id: `sheet-imp-${Date.now()}-${idx}`,
        timestamp: String(row[0] ?? 'Import').trim() || 'Import',
        module: mod,
        title: String(row[2] ?? 'Essai importé').trim() || 'Essai importé',
        summary: String(row[3] ?? 'Données Google Sheets').trim() || 'Données Google Sheets',
        keyMetricLabel: String(row[4] ?? 'Résultat').trim() || 'Résultat',
        keyMetricValue: String(row[5] ?? '—').trim() || '—',
        statusText: String(row[6] ?? '● Importé').trim() || '● Importé',
      };
    });
}

async function fetchJsonWithAuth<T>(
  url: string,
  accessToken: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `Erreur Google API (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error?.message) {
        message = `${res.status}: ${errBody.error.message}`;
      }
    } catch {
      // Ignore parse failure
    }
    const error = new Error(message) as Error & { status?: number };
    error.status = res.status;
    throw error;
  }

  return (await res.json()) as T;
}

export async function listDriveSpreadsheets(
  accessToken: string
): Promise<DriveSpreadsheetFile[]> {
  const q = encodeURIComponent(
    "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"
  );
  const fields = encodeURIComponent('files(id,name,modifiedTime,webViewLink)');
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime desc&pageSize=20&fields=${fields}`;

  const data = await fetchJsonWithAuth<{ files?: DriveSpreadsheetFile[] }>(url, accessToken);
  return data.files ?? [];
}

export async function fetchSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetMetadata> {
  const safeId = assertValidSpreadsheetId(spreadsheetId);
  const fields = encodeURIComponent(
    'spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(sheetId,title,gridProperties)'
  );
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    safeId
  )}?fields=${fields}`;

  const data = await fetchJsonWithAuth<{
    spreadsheetId: string;
    spreadsheetUrl?: string;
    properties?: { title?: string };
    sheets?: {
      properties?: {
        sheetId?: number;
        title?: string;
        gridProperties?: { rowCount?: number; columnCount?: number };
      };
    }[];
  }>(url, accessToken);

  return {
    spreadsheetId: data.spreadsheetId,
    spreadsheetUrl: data.spreadsheetUrl,
    title: data.properties?.title ?? 'Classeur sans titre',
    sheets: (data.sheets ?? []).map((s, idx) => ({
      sheetId: s.properties?.sheetId ?? idx,
      title: s.properties?.title ?? `Feuille ${idx + 1}`,
      rowCount: s.properties?.gridProperties?.rowCount ?? 1000,
      columnCount: s.properties?.gridProperties?.columnCount ?? 26,
    })),
  };
}

export async function readSheetValues(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  cellRange = 'A1:G100'
): Promise<string[][]> {
  const safeId = assertValidSpreadsheetId(spreadsheetId);
  const safeRange = assertValidCellRange(cellRange);
  const cleanTitle = sheetTitle.trim().slice(0, 120);
  if (!cleanTitle) {
    throw new Error('Nom d’onglet Google Sheets manquant.');
  }
  const safeSheet = `'${cleanTitle.replace(/'/g, "''")}'!${safeRange}`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    safeId
  )}/values/${encodeURIComponent(safeSheet)}`;

  const data = await fetchJsonWithAuth<{ values?: string[][] }>(url, accessToken);
  return data.values ?? [];
}

export async function createPharmaSpreadsheet(
  accessToken: string,
  title: string,
  entries: LabNotebookEntry[]
): Promise<SpreadsheetMetadata> {
  const tabTitle = 'Essais_PharmaChimie';
  const cleanTitle = title.trim().slice(0, 120) || 'PharmaChimie — Cahier d’essais';
  const createUrl = 'https://sheets.googleapis.com/v4/spreadsheets';

  const created = await fetchJsonWithAuth<{
    spreadsheetId: string;
    spreadsheetUrl?: string;
    properties?: { title?: string };
    sheets?: { properties?: { sheetId?: number; title?: string } }[];
  }>(createUrl, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title: cleanTitle },
      sheets: [{ properties: { title: tabTitle } }],
    }),
  });

  const safeCreatedId = assertValidSpreadsheetId(created.spreadsheetId);
  const rows = notebookEntriesToSheetRows(entries);
  const range = encodeURIComponent(`'${tabTitle}'!A1:G${rows.length}`);
  const updateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    safeCreatedId
  )}/values/${range}?valueInputOption=USER_ENTERED`;

  await fetchJsonWithAuth(updateUrl, accessToken, {
    method: 'PUT',
    body: JSON.stringify({ values: rows }),
  });

  return {
    spreadsheetId: safeCreatedId,
    spreadsheetUrl: created.spreadsheetUrl,
    title: created.properties?.title ?? cleanTitle,
    sheets: [
      {
        sheetId: created.sheets?.[0]?.properties?.sheetId ?? 0,
        title: tabTitle,
        rowCount: 1000,
        columnCount: 26,
      },
    ],
  };
}

export async function writeEntriesToSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  entries: LabNotebookEntry[],
  mode: 'append' | 'overwrite'
): Promise<number> {
  const safeId = assertValidSpreadsheetId(spreadsheetId);
  const escapedTab = `'${sheetTitle.replace(/'/g, "''")}'`;

  if (mode === 'overwrite') {
    const clearUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      safeId
    )}/values/${encodeURIComponent(`${escapedTab}!A1:Z1000`)}:clear`;

    await fetchJsonWithAuth(clearUrl, accessToken, { method: 'POST', body: JSON.stringify({}) });

    const rows = notebookEntriesToSheetRows(entries);
    const putUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      safeId
    )}/values/${encodeURIComponent(`${escapedTab}!A1:G${rows.length}`)}?valueInputOption=USER_ENTERED`;

    await fetchJsonWithAuth(putUrl, accessToken, {
      method: 'PUT',
      body: JSON.stringify({ values: rows }),
    });
    return entries.length;
  }

  // Append rows without repeating header
  const dataRows = notebookEntriesToSheetRows(entries).slice(1);
  if (dataRows.length === 0) return 0;

  const appendUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    safeId
  )}/values/${encodeURIComponent(`${escapedTab}!A1:G1`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;

  await fetchJsonWithAuth(appendUrl, accessToken, {
    method: 'POST',
    body: JSON.stringify({ values: dataRows }),
  });
  return dataRows.length;
}
