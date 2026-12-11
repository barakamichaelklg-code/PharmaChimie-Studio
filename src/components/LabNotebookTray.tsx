import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Search, Trash2 } from 'lucide-react';
import { SIMULATION_MODULE_IDS } from '../services/experimentValidation';
import type { LabNotebookEntry, SimulationModuleId } from '../sim/types';

interface LabNotebookTrayProps {
  entries: LabNotebookEntry[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onDeleteEntry: (id: string) => void;
  onExportCsv: () => void;
  onSelectModule: (mod: SimulationModuleId) => void;
  allowExports?: boolean;
}

const MODULE_LABELS: Record<SimulationModuleId, string> = {
  galenic: 'Galénique',
  formulation: 'Formulation BCS',
  kinetics: 'Stabilité ICH',
  instrumental: 'Instrumentale',
  solutions: 'Solutions',
  purity: 'Pureté & Dosage',
  titration: 'Titrage pH',
  biochemistry: 'Biochimie',
  pk: 'Pharmacocinétique',
};

const MODULE_COLORS: Record<SimulationModuleId, string> = {
  galenic: '#2DD4BF',
  formulation: '#16B384',
  kinetics: '#A3E635',
  instrumental: '#38BDF8',
  solutions: '#818CF8',
  purity: '#F59E0B',
  titration: '#22D3EE',
  biochemistry: '#F472B6',
  pk: '#60A5FA',
};

function getStatusColorClass(statusText: string): string {
  if (statusText.startsWith('✖')) return 'text-rose-400';
  if (statusText.startsWith('▲')) return 'text-amber-400';
  return 'text-[#2DD4BF]';
}

const PAGE_SIZE = 8;

export function LabNotebookTray({
  entries,
  searchQuery,
  onSearchChange,
  onDeleteEntry,
  onExportCsv,
  onSelectModule,
  allowExports = true,
}: LabNotebookTrayProps) {
  const [moduleFilter, setModuleFilter] = useState<'all' | SimulationModuleId>('all');
  const [page, setPage] = useState(1);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (moduleFilter !== 'all' && entry.module !== moduleFilter) return false;
      if (!q) return true;
      const modLabel = MODULE_LABELS[entry.module] ?? entry.module;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        modLabel.toLowerCase().includes(q) ||
        entry.statusText.toLowerCase().includes(q)
      );
    });
  }, [entries, moduleFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedEntries = filteredEntries.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const moduleBreakdown = useMemo(() => {
    const counts = Object.fromEntries(
      SIMULATION_MODULE_IDS.map((id) => [id, 0])
    ) as Record<SimulationModuleId, number>;

    for (const e of entries) {
      counts[e.module] = (counts[e.module] ?? 0) + 1;
    }
    const total = Math.max(1, entries.length);
    let offset = 0;
    const radius = 36;
    const circumference = 2 * Math.PI * radius;

    return SIMULATION_MODULE_IDS.map((mod) => {
      const count = counts[mod];
      const frac = count / total;
      const dashLen = frac * circumference;
      const segmentOffset = offset;
      offset += dashLen;
      return {
        id: mod,
        label: MODULE_LABELS[mod],
        count,
        pct: entries.length > 0 ? Math.round((count / entries.length) * 100) : 0,
        color: MODULE_COLORS[mod],
        dashArray: `${dashLen} ${circumference}`,
        dashOffset: -segmentOffset,
      };
    });
  }, [entries]);

  const visibleLegendItems = useMemo(() => {
    const activeOnly = moduleBreakdown.filter((item) => item.count > 0);
    return activeOnly.length > 0 ? activeOnly : moduleBreakdown.slice(0, 4);
  }, [moduleBreakdown]);

  return (
    <section
      id="notebook-section"
      aria-labelledby="notebook-heading"
      className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch"
    >
      {/* Left 9 cols: Searchable & Filterable Activity Table */}
      <div className="xl:col-span-9 bg-[#111C18]/92 backdrop-blur-[2px] border border-[#1F322B] rounded-2xl overflow-hidden flex flex-col justify-between">
        <div>
          <div className="px-5 py-4 border-b border-[#1D2F28] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-baseline gap-3">
              <h2 id="notebook-heading" className="text-sm font-display font-bold text-[#F1F7F4]">
                Activité du cahier de laboratoire
              </h2>
              <span className="text-xs font-mono tabular-nums text-[#6E877E]">
                {filteredEntries.length} / {entries.length} essais
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-[#6E877E] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Filtrer les essais..."
                  aria-label="Filtrer les essais enregistrés"
                  className="pl-8 pr-3 py-1.5 w-36 sm:w-44 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl placeholder:text-[#6E877E] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                />
              </div>

              <select
                value={moduleFilter}
                onChange={(e) => {
                  setModuleFilter(e.target.value as 'all' | SimulationModuleId);
                  setPage(1);
                }}
                aria-label="Filtrer par module"
                className="px-2.5 py-1.5 text-xs font-medium text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
              >
                <option value="all">Tous les modules</option>
                {SIMULATION_MODULE_IDS.map((mod) => (
                  <option key={mod} value={mod}>
                    {MODULE_LABELS[mod]}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={onExportCsv}
                disabled={entries.length === 0 || !allowExports}
                title={!allowExports ? 'Exports verrouillés par l’Administrateur' : undefined}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#F1F7F4] bg-[#132A22] border border-[#235C48] rounded-xl hover:bg-[#1A392E] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#2DD4BF]" aria-hidden="true" />
                {allowExports ? 'Exporter CSV' : 'Export verrouillé'}
              </button>
            </div>
          </div>

          {filteredEntries.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-[#8FA89F]">
              {entries.length === 0
                ? 'Aucun essai enregistré. Ouvrez une simulation puis cliquez sur « Enregistrer l’essai » dans la barre supérieure.'
                : 'Aucun essai ne correspond à votre recherche.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1D2F28] bg-[#0A120F] text-[11px] font-medium text-[#8FA89F] uppercase tracking-wider">
                    <th className="py-2.5 px-4 whitespace-nowrap">Date</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Module</th>
                    <th className="py-2.5 px-4">Essai & Paramètres</th>
                    <th className="py-2.5 px-4 whitespace-nowrap text-right">Résultat clé</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Statut</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#172721] text-xs">
                  {paginatedEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#162620]/70 transition-colors">
                      <td className="py-3 px-4 font-mono tabular-nums text-[#8FA89F] whitespace-nowrap">
                        {entry.timestamp}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectModule(entry.module)}
                          className="text-[#2DD4BF] hover:underline font-semibold cursor-pointer"
                        >
                          {MODULE_LABELS[entry.module] ?? entry.module}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#F1F7F4]">{entry.title}</div>
                        <div className="text-[#8FA89F] mt-0.5">{entry.summary}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <span className="text-[#6E877E] mr-1.5">{entry.keyMetricLabel}:</span>
                        <span className="font-semibold text-[#F1F7F4]">{entry.keyMetricValue}</span>
                      </td>
                      <td
                        className={`py-3 px-4 font-medium whitespace-nowrap ${getStatusColorClass(
                          entry.statusText
                        )}`}
                      >
                        {entry.statusText}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry.id)}
                          aria-label={`Supprimer l'essai '${entry.title}'`}
                          className="p-1.5 text-[#6E877E] hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination Bar */}
        {filteredEntries.length > PAGE_SIZE && (
          <div className="px-5 py-3 border-t border-[#1D2F28] flex items-center justify-between text-xs text-[#8FA89F]">
            <span className="font-mono tabular-nums">
              Page {safePage} / {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                aria-label="Page précédente"
                className="p-1.5 rounded-lg border border-[#1D2F28] bg-[#0A120F] hover:bg-[#162620] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                aria-label="Page suivante"
                className="p-1.5 rounded-lg border border-[#1D2F28] bg-[#0A120F] hover:bg-[#162620] disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right 3 cols: Breakdown Donut Card */}
      <div className="xl:col-span-3 bg-[#111C18]/92 backdrop-blur-[2px] border border-[#1F322B] rounded-2xl p-5 flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-display font-bold text-[#F1F7F4]">Répartition des essais</h3>
          <span className="text-[11px] font-mono text-[#6E877E]">Modules</span>
        </div>

        <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
          <svg viewBox="0 0 100 100" className="w-32 h-32 -rotate-90" aria-hidden="true">
            <circle cx="50" cy="50" r="36" fill="none" stroke="#1D3129" strokeWidth="10" />
            {entries.length > 0 &&
              moduleBreakdown.map((seg) =>
                seg.count > 0 ? (
                  <circle
                    key={seg.id}
                    cx="50"
                    cy="50"
                    r="36"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="10"
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                  />
                ) : null
              )}
          </svg>
          <div className="absolute text-center">
            <div className="text-xl font-mono font-bold tabular-nums text-[#F1F7F4]">
              {entries.length}
            </div>
            <div className="text-[10px] text-[#8FA89F]">Essais</div>
          </div>
        </div>

        <div className="space-y-1.5 pt-2 border-t border-[#1D2F28]">
          {visibleLegendItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectModule(item.id)}
              className="w-full flex items-center justify-between text-xs py-1 px-1.5 rounded-lg hover:bg-[#162620] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 text-[#C5D6CF]">
                <svg viewBox="0 0 10 10" className="w-2.5 h-2.5 shrink-0" aria-hidden="true">
                  <rect x="0" y="0" width="10" height="10" rx="2" fill={item.color} />
                </svg>
                <span>{item.label}</span>
              </span>
              <span className="font-mono tabular-nums font-semibold text-[#F1F7F4]">
                {item.count} <span className="text-[#6E877E] font-normal">({item.pct}%)</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
