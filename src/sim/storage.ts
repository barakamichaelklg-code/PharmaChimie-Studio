import type { LabNotebookEntry } from './types';

export const SEED_NOTEBOOK_ENTRIES: LabNotebookEntry[] = [
  {
    id: 'seed-titration-1',
    timestamp: '29/11 · 09:14',
    module: 'titration',
    title: 'Titrage Aspirine 0,10 mol/L par NaOH',
    summary: 'Va = 20 mL · T = 25 °C · Phénolphtaléine',
    keyMetricLabel: 'pH éq.',
    keyMetricValue: '8,11 (Veq 20,0 mL)',
    statusText: '● Équivalence atteinte',
  },
  {
    id: 'seed-pk-1',
    timestamp: '29/11 · 10:02',
    module: 'pk',
    title: 'Théophylline VO 300 mg / 12 h',
    summary: 'Cl = 2,8 L/h · Vd = 35 L · Fonction rénale 100 %',
    keyMetricLabel: 'Cmax,ss',
    keyMetricValue: '12,6 mg/L',
    statusText: '● Dans la cible',
  },
  {
    id: 'seed-kinetics-1',
    timestamp: '29/11 · 11:20',
    module: 'kinetics',
    title: 'Hydrolyse Aspirine (ICH 40 °C)',
    summary: 'Ordre 1 · pH 2,5 · Ea = 68,5 kJ/mol',
    keyMetricLabel: 't90',
    keyMetricValue: '2,4 j',
    statusText: '▲ Dégradation rapide',
  },
];

function sanitizeSpreadsheetCell(value: string): string {
  const str = String(value ?? '');
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

export function formatNotebookCsv(entries: LabNotebookEntry[]): string {
  const header = ['Horodatage', 'Module', 'Titre', 'Paramètres', 'Métrique', 'Valeur', 'Statut'];
  const escape = (s: string) => `"${sanitizeSpreadsheetCell(s).replace(/"/g, '""')}"`;
  const rows = entries.map((e) =>
    [e.timestamp, e.module, e.title, e.summary, e.keyMetricLabel, e.keyMetricValue, e.statusText]
      .map(escape)
      .join(',')
  );
  return [header.join(','), ...rows].join('\n');
}
