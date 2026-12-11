import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { FileSpreadsheet, Plus, RefreshCw, Upload } from 'lucide-react';
import {
  createPharmaSpreadsheet,
  type DriveSpreadsheetFile,
  fetchSpreadsheetMetadata,
  listDriveSpreadsheets,
  parseSheetRowsToNotebookEntries,
  readSheetValues,
  type SpreadsheetMetadata,
  writeEntriesToSheet,
} from '../services/googleSheets';
import type { LabNotebookEntry } from '../sim/types';

interface GoogleSheetsPanelProps {
  user: User | null;
  accessToken: string | null;
  onReconnectGoogle: () => Promise<void>;
  isReconnecting: boolean;
  onTokenExpired: () => void;
  entries: LabNotebookEntry[];
  onImportEntries: (imported: LabNotebookEntry[]) => Promise<void>;
  onSpreadsheetLinked?: (spreadsheetId: string) => void;
  allowExports?: boolean;
}

interface PendingMutation {
  mode: 'append' | 'overwrite';
  spreadsheetId: string;
  spreadsheetTitle: string;
  sheetTitle: string;
  rowCount: number;
}

export function GoogleSheetsPanel({
  user,
  accessToken,
  onReconnectGoogle,
  isReconnecting,
  onTokenExpired,
  entries,
  onImportEntries,
  onSpreadsheetLinked,
  allowExports = true,
}: GoogleSheetsPanelProps) {
  const [files, setFiles] = useState<DriveSpreadsheetFile[]>([]);
  const [selectedFileId, setSelectedFileId] = useState<string>('');
  const [metadata, setMetadata] = useState<SpreadsheetMetadata | null>(null);
  const [selectedTab, setSelectedTab] = useState<string>('');
  const [sheetRows, setSheetRows] = useState<string[][]>([]);
  const [newSheetTitle, setNewSheetTitle] = useState<string>('PharmaChimie — Cahier d’essais');
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isLoadingSheet, setIsLoadingSheet] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingMutation, setPendingMutation] = useState<PendingMutation | null>(null);

  const handleApiError = useCallback(
    (err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      const status = (err as { status?: number })?.status;
      if (status === 401 || msg.includes('401')) {
        onTokenExpired();
        setErrorMessage('Votre autorisation Google Sheets a expiré. Cliquez sur « Renouveler l’accès Drive ».');
      } else {
        setErrorMessage(msg);
      }
    },
    [onTokenExpired]
  );

  const loadFiles = useCallback(async () => {
    if (!accessToken) return;
    setIsLoadingFiles(true);
    setErrorMessage(null);
    try {
      const list = await listDriveSpreadsheets(accessToken);
      setFiles(list);
      if (list.length > 0 && !selectedFileId) {
        setSelectedFileId(list[0].id);
      }
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsLoadingFiles(false);
    }
  }, [accessToken, selectedFileId, handleApiError]);

  useEffect(() => {
    if (accessToken) {
      void loadFiles();
    } else {
      setFiles([]);
      setMetadata(null);
      setSheetRows([]);
    }
  }, [accessToken, loadFiles]);

  const loadMetadataAndPreview = useCallback(
    async (spreadsheetId: string, preferredTab?: string) => {
      if (!accessToken || !spreadsheetId) return;
      setIsLoadingSheet(true);
      setErrorMessage(null);
      try {
        const meta = await fetchSpreadsheetMetadata(accessToken, spreadsheetId);
        setMetadata(meta);
        const tabToRead =
          preferredTab && meta.sheets.some((s) => s.title === preferredTab)
            ? preferredTab
            : meta.sheets[0]?.title ?? '';
        setSelectedTab(tabToRead);
        if (tabToRead) {
          const rows = await readSheetValues(accessToken, spreadsheetId, tabToRead);
          setSheetRows(rows);
        } else {
          setSheetRows([]);
        }
      } catch (err) {
        handleApiError(err);
      } finally {
        setIsLoadingSheet(false);
      }
    },
    [accessToken, handleApiError]
  );

  useEffect(() => {
    if (accessToken && selectedFileId) {
      void loadMetadataAndPreview(selectedFileId);
    }
  }, [accessToken, selectedFileId, loadMetadataAndPreview]);

  const handleSelectTab = async (tabTitle: string) => {
    setSelectedTab(tabTitle);
    if (!accessToken || !selectedFileId || !tabTitle) return;
    setIsLoadingSheet(true);
    setErrorMessage(null);
    try {
      const rows = await readSheetValues(accessToken, selectedFileId, tabTitle);
      setSheetRows(rows);
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsLoadingSheet(false);
    }
  };

  const handleCreateSpreadsheet = async () => {
    if (!accessToken) return;
    const title = newSheetTitle.trim() || 'PharmaChimie — Cahier d’essais';
    setIsMutating(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const created = await createPharmaSpreadsheet(accessToken, title, entries);
      setStatusMessage(
        `● Classeur « ${created.title} » créé sur Google Drive (${entries.length} essais exportés).`
      );
      if (onSpreadsheetLinked) onSpreadsheetLinked(created.spreadsheetId);
      await loadFiles();
      setSelectedFileId(created.spreadsheetId);
      await loadMetadataAndPreview(created.spreadsheetId, created.sheets[0]?.title);
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsMutating(false);
    }
  };

  const handleConfirmMutation = async () => {
    if (!accessToken || !pendingMutation) return;
    setIsMutating(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const count = await writeEntriesToSheet(
        accessToken,
        pendingMutation.spreadsheetId,
        pendingMutation.sheetTitle,
        entries,
        pendingMutation.mode
      );
      setStatusMessage(
        pendingMutation.mode === 'overwrite'
          ? `● Feuille « ${pendingMutation.sheetTitle} » remplacée avec ${count} essai(s).`
          : `● ${count} essai(s) ajouté(s) à « ${pendingMutation.sheetTitle} ».`
      );
      if (onSpreadsheetLinked) onSpreadsheetLinked(pendingMutation.spreadsheetId);
      setPendingMutation(null);
      await loadMetadataAndPreview(pendingMutation.spreadsheetId, pendingMutation.sheetTitle);
    } catch (err) {
      handleApiError(err);
      setPendingMutation(null);
    } finally {
      setIsMutating(false);
    }
  };

  const handleImportFromSheet = async () => {
    const parsed = parseSheetRowsToNotebookEntries(sheetRows);
    if (parsed.length === 0) {
      setErrorMessage('Aucune ligne exploitable trouvée dans cet onglet.');
      return;
    }
    setIsMutating(true);
    setErrorMessage(null);
    try {
      await onImportEntries(parsed);
      setStatusMessage(`● ${parsed.length} ligne(s) importée(s) dans le cahier de laboratoire.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : String(err));
    } finally {
      setIsMutating(false);
    }
  };

  const handleConnectWorkspace = async () => {
    setErrorMessage(null);
    try {
      await onReconnectGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMessage(msg);
    }
  };

  const needsDriveToken = !accessToken;

  return (
    <section
      id="sheets-section"
      aria-labelledby="sheets-heading"
      className="bg-[#111C18]/92 backdrop-blur-[2px] border border-[#1F322B] rounded-2xl overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-[#1D2F28] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-[#132A22] border border-[#235C48] flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-4 h-4 text-[#2DD4BF]" aria-hidden="true" />
          </span>
          <div>
            <h2 id="sheets-heading" className="text-sm font-display font-bold text-[#F1F7F4]">
              Google Sheets & Drive
            </h2>
            <p className="text-xs text-[#8FA89F]">
              {user
                ? `Connecté : ${user.displayName || user.email} · Cahier synchronisé dans Firestore`
                : 'Session Administrateur locale · Liez un compte Google pour Drive & Sheets'}
            </p>
          </div>
        </div>
      </div>

      {statusMessage && (
        <div className="px-5 py-2.5 bg-[#132A22] border-b border-[#235C48] text-xs font-medium text-[#2DD4BF]">
          {statusMessage}
        </div>
      )}

      {errorMessage && (
        <div className="px-5 py-2.5 bg-rose-950/50 border-b border-rose-500/30 text-xs font-medium text-rose-300">
          ✖ {errorMessage}
        </div>
      )}

      {!allowExports ? (
        <div className="px-5 py-5 text-xs text-amber-300 bg-amber-950/20">
          Les exportations Google Sheets & Drive sont temporairement désactivées par l’Administrateur.
        </div>
      ) : needsDriveToken ? (
        <div className="px-5 py-5 text-xs text-[#9BB3AA] flex flex-wrap items-center justify-between gap-4">
          <span>
            {user
              ? 'Session Firebase active. Autorisez l’accès à Google Drive & Sheets pour créer, lire ou exporter vos classeurs.'
              : 'Liez votre compte Google pour accéder à Google Drive & Sheets et synchroniser les classeurs.'}
          </span>
          <button
            type="button"
            onClick={() => void handleConnectWorkspace()}
            disabled={isReconnecting}
            className="px-3.5 py-2 rounded-xl bg-[#16B384] hover:bg-[#1CC994] text-[#031912] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            {isReconnecting ? 'Autorisation...' : 'Autoriser Google Sheets & Drive'}
          </button>
        </div>
      ) : (
        <div className="p-5 space-y-5">
          {/* Create new Google Sheet + Select existing */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-5 space-y-1.5">
              <label htmlFor="new-sheet-title" className="block text-xs font-medium text-[#C5D6CF]">
                Nouveau classeur Google Sheets
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="new-sheet-title"
                  type="text"
                  value={newSheetTitle}
                  onChange={(e) => setNewSheetTitle(e.target.value)}
                  maxLength={100}
                  className="flex-1 min-w-0 px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                />
                <button
                  type="button"
                  onClick={() => void handleCreateSpreadsheet()}
                  disabled={isMutating}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#031912] bg-[#16B384] rounded-xl hover:bg-[#1CC994] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Créer & Exporter
                </button>
              </div>
            </div>

            <div className="lg:col-span-4 space-y-1.5">
              <label htmlFor="drive-sheet-select" className="block text-xs font-medium text-[#C5D6CF]">
                Classeur Google Drive existant
              </label>
              <div className="flex items-center gap-2">
                <select
                  id="drive-sheet-select"
                  value={selectedFileId}
                  onChange={(e) => setSelectedFileId(e.target.value)}
                  disabled={isLoadingFiles || files.length === 0}
                  className="flex-1 min-w-0 px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                >
                  {files.length === 0 ? (
                    <option value="">Aucun classeur trouvé</option>
                  ) : (
                    files.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))
                  )}
                </select>
                <button
                  type="button"
                  onClick={() => void loadFiles()}
                  disabled={isLoadingFiles}
                  aria-label="Actualiser la liste des classeurs Google Drive"
                  className="p-2 text-[#9BB3AA] bg-[#0A120F] border border-[#1D2F28] rounded-xl hover:bg-[#162620] hover:text-[#F1F7F4] transition-colors cursor-pointer shrink-0"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>

            <div className="lg:col-span-3 space-y-1.5">
              <label htmlFor="sheet-tab-select" className="block text-xs font-medium text-[#C5D6CF]">
                Onglet du classeur
              </label>
              <select
                id="sheet-tab-select"
                value={selectedTab}
                onChange={(e) => void handleSelectTab(e.target.value)}
                disabled={!metadata || metadata.sheets.length === 0 || isLoadingSheet}
                className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
              >
                {!metadata || metadata.sheets.length === 0 ? (
                  <option value="">—</option>
                ) : (
                  metadata.sheets.map((s) => (
                    <option key={s.sheetId} value={s.title}>
                      {s.title}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {/* Action bar for selected sheet */}
          {metadata && selectedTab && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#1D2F28]">
              <div className="text-xs text-[#8FA89F]">
                Aperçu : <strong className="text-[#F1F7F4]">{metadata.title}</strong> · Onglet{' '}
                <span className="font-mono text-[#2DD4BF]">{selectedTab}</span> ·{' '}
                <span className="font-mono tabular-nums">{sheetRows.length} ligne(s)</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleImportFromSheet()}
                  disabled={isMutating || sheetRows.length === 0}
                  className="px-3 py-1.5 text-xs font-medium text-[#C5D6CF] bg-[#0A120F] border border-[#1D2F28] rounded-xl hover:bg-[#162620] hover:text-[#F1F7F4] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Importer vers le cahier
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPendingMutation({
                      mode: 'append',
                      spreadsheetId: metadata.spreadsheetId,
                      spreadsheetTitle: metadata.title,
                      sheetTitle: selectedTab,
                      rowCount: entries.length,
                    })
                  }
                  disabled={isMutating || entries.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#2DD4BF] bg-[#132A22] border border-[#235C48] rounded-xl hover:bg-[#1A392E] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  Ajouter les essais
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPendingMutation({
                      mode: 'overwrite',
                      spreadsheetId: metadata.spreadsheetId,
                      spreadsheetTitle: metadata.title,
                      sheetTitle: selectedTab,
                      rowCount: entries.length,
                    })
                  }
                  disabled={isMutating || entries.length === 0}
                  className="px-3 py-1.5 text-xs font-medium text-amber-300 bg-amber-950/50 border border-amber-500/35 rounded-xl hover:bg-amber-950/80 disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Remplacer l’onglet
                </button>
              </div>
            </div>
          )}

          {/* Sheet Preview Table */}
          {sheetRows.length > 0 && (
            <div className="border border-[#1D2F28] rounded-xl overflow-x-auto max-h-60 bg-[#0A120F]">
              <table className="w-full text-left text-xs border-collapse">
                <tbody>
                  {sheetRows.slice(0, 12).map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className={
                        rIdx === 0
                          ? 'bg-[#132A22] font-semibold text-[#F1F7F4] border-b border-[#1D2F28]'
                          : 'border-b border-[#172721] text-[#C5D6CF]'
                      }
                    >
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="py-1.5 px-3 whitespace-nowrap max-w-[240px] truncate">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Mandatory Confirmation Dialog for Sheet Mutations */}
      {pendingMutation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-sheet-mutation-title"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full bg-[#111C18] border border-[#235C48] rounded-2xl p-6 space-y-4 shadow-2xl">
            <h3 id="confirm-sheet-mutation-title" className="text-base font-bold text-[#F1F7F4]">
              {pendingMutation.mode === 'overwrite'
                ? 'Confirmer le remplacement de l’onglet Google Sheets'
                : 'Confirmer l’ajout de lignes dans Google Sheets'}
            </h3>
            <p className="text-xs text-[#9BB3AA] leading-relaxed">
              {pendingMutation.mode === 'overwrite' ? (
                <>
                  Voulez-vous effacer le contenu actuel de l’onglet{' '}
                  <strong className="text-[#F1F7F4]">{pendingMutation.sheetTitle}</strong> dans le
                  classeur <strong className="text-[#F1F7F4]">« {pendingMutation.spreadsheetTitle} »</strong>{' '}
                  et y écrire <strong className="text-[#2DD4BF]">{pendingMutation.rowCount}</strong> essai(s) ? Cette action
                  remplacera les données existantes de cet onglet.
                </>
              ) : (
                <>
                  Voulez-vous ajouter <strong className="text-[#2DD4BF]">{pendingMutation.rowCount}</strong> essai(s) à la suite
                  de l’onglet <strong className="text-[#F1F7F4]">{pendingMutation.sheetTitle}</strong>{' '}
                  dans le classeur{' '}
                  <strong className="text-[#F1F7F4]">« {pendingMutation.spreadsheetTitle} »</strong> ?
                </>
              )}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingMutation(null)}
                disabled={isMutating}
                className="px-3.5 py-2 text-xs font-medium text-[#C5D6CF] bg-[#0A120F] border border-[#1D2F28] rounded-xl hover:bg-[#162620] transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmMutation()}
                disabled={isMutating}
                className="px-3.5 py-2 text-xs font-semibold text-[#031912] bg-[#16B384] rounded-xl hover:bg-[#1CC994] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {isMutating ? 'Écriture...' : 'Confirmer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
