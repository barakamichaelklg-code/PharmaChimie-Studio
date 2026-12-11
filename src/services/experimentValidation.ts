import type { LabNotebookEntry, SimulationModuleId } from '../sim/types';

export const EXPERIMENT_LIMITS = {
  idMax: 128,
  titleMax: 140,
  summaryMax: 280,
  keyMetricLabelMax: 40,
  keyMetricValueMax: 80,
  statusTextMax: 80,
  timestampMax: 40,
  sheetIdMax: 128,
} as const;

const VALID_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
export const SIMULATION_MODULE_IDS: readonly SimulationModuleId[] = [
  'titration',
  'purity',
  'solutions',
  'instrumental',
  'galenic',
  'pk',
  'kinetics',
  'formulation',
  'biochemistry',
];
const VALID_MODULES: readonly SimulationModuleId[] = SIMULATION_MODULE_IDS;

function sanitizeBoundedString(raw: string, maxLen: number, fallback = '—'): string {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

export function sanitizeExperimentId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, EXPERIMENT_LIMITS.idMax);
  return VALID_ID_REGEX.test(cleaned) && cleaned.length > 0 ? cleaned : `exp-${Date.now()}`;
}

export interface SanitizedExperimentPayload {
  ownerId: string;
  module: SimulationModuleId;
  title: string;
  summary: string;
  keyMetricLabel: string;
  keyMetricValue: string;
  statusText: string;
  timestamp: string;
  sheetSpreadsheetId?: string;
}

export function sanitizeExperimentPayload(
  ownerId: string,
  entry: LabNotebookEntry,
  sheetSpreadsheetId?: string
): SanitizedExperimentPayload {
  const safeModule: SimulationModuleId = VALID_MODULES.includes(entry.module)
    ? entry.module
    : 'titration';

  const base = {
    ownerId: sanitizeExperimentId(ownerId),
    module: safeModule,
    title: sanitizeBoundedString(entry.title, EXPERIMENT_LIMITS.titleMax, 'Essai sans titre'),
    summary: sanitizeBoundedString(entry.summary, EXPERIMENT_LIMITS.summaryMax, 'Paramètres standards'),
    keyMetricLabel: sanitizeBoundedString(entry.keyMetricLabel, EXPERIMENT_LIMITS.keyMetricLabelMax, 'Valeur'),
    keyMetricValue: sanitizeBoundedString(entry.keyMetricValue, EXPERIMENT_LIMITS.keyMetricValueMax, '—'),
    statusText: sanitizeBoundedString(entry.statusText, EXPERIMENT_LIMITS.statusTextMax, '● Enregistré'),
    timestamp: sanitizeBoundedString(entry.timestamp, EXPERIMENT_LIMITS.timestampMax, '—'),
  };

  if (sheetSpreadsheetId !== undefined && sheetSpreadsheetId.trim() !== '') {
    const cleanSheetId = sheetSpreadsheetId
      .replace(/[^a-zA-Z0-9_\-]/g, '')
      .slice(0, EXPERIMENT_LIMITS.sheetIdMax);
    return { ...base, sheetSpreadsheetId: cleanSheetId };
  }

  return base;
}
