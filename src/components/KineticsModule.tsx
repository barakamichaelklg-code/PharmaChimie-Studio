import { useMemo, useState } from 'react';
import { Palette, Plus, Trash2 } from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useChartPalette } from '../context/ChartPaletteContext';
import {
  getStabilityPresetById,
  simulateStabilityKinetics,
  STABILITY_PRESETS,
} from '../sim/kinetics';
import type { KineticsParams, ReactionOrder, StabilityPreset } from '../sim/types';
import { CustomCompoundModal } from './CustomCompoundModal';
import { ParameterSlider } from './ParameterSlider';
import { RadialKpiCard } from './RadialKpiCard';

interface KineticsModuleProps {
  params: KineticsParams;
  onChange: (next: KineticsParams) => void;
  customPresets?: StabilityPreset[];
  allowCustomCompounds?: boolean;
  onAddCustomPreset?: (preset: StabilityPreset) => void;
  onDeleteCustomPreset?: (id: string) => void;
}

const ORDER_EQUATION_LABELS: Record<ReactionOrder, string> = {
  0: 'C(t) = C₀ − k·t',
  1: 'C(t) = C₀·e^(−k·t)',
  2: '1/C(t) = 1/C₀ + k·t',
};

export function KineticsModule({
  params,
  onChange,
  customPresets = [],
  allowCustomCompounds = true,
  onAddCustomPreset,
  onDeleteCustomPreset,
}: KineticsModuleProps) {
  const [yAxisMode, setYAxisMode] = useState<'conc' | 'pct'>('conc');
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newGalenicForm, setNewGalenicForm] = useState('');
  const [newOrder, setNewOrder] = useState<ReactionOrder>(1);
  const [newC0, setNewC0] = useState('10');
  const [newKRef, setNewKRef] = useState('0.0025');
  const [newEa, setNewEa] = useState('72');
  const [newPhOpt, setNewPhOpt] = useState('5.5');
  const [newPhSens, setNewPhSens] = useState('0.22');
  const [formError, setFormError] = useState<string | null>(null);
  const { colors, axis, strokeWidth, openModal: openPaletteModal } = useChartPalette();

  const preset = useMemo(
    () => getStabilityPresetById(params.presetId, customPresets),
    [params.presetId, customPresets]
  );
  const sim = useMemo(
    () => simulateStabilityKinetics(params, customPresets),
    [params, customPresets]
  );
  const isCustomSelected = customPresets.some((p) => p.id === params.presetId);

  const handleSelectPreset = (presetId: string) => {
    const p = getStabilityPresetById(presetId, customPresets);
    onChange({
      ...params,
      presetId: p.id,
      order: p.order,
      c0: p.c0,
      eaKjMol: p.eaKjMol,
      ph: p.optimalPh,
      specThresholdPct: p.specThresholdPct,
    });
  };

  const handleSubmitCompound = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    const c0 = Number(newC0);
    const kRef25 = Number(newKRef);
    const eaKjMol = Number(newEa);
    const optimalPh = Number(newPhOpt);
    const phSensitivity = Number(newPhSens);
    if (!cleanName) {
      setFormError('Veuillez saisir le nom du composé ou de la formulation.');
      return;
    }
    if (!Number.isFinite(c0) || c0 <= 0) {
      setFormError('La concentration initiale C₀ doit être positive.');
      return;
    }
    if (!Number.isFinite(kRef25) || kRef25 <= 0) {
      setFormError('La constante k(25 °C) doit être strictement positive.');
      return;
    }
    const created: StabilityPreset = {
      id: `custom-kin-${Date.now()}`,
      name: cleanName,
      galenicForm: newGalenicForm.trim() || 'Formulation ajoutée',
      order: newOrder,
      c0,
      kRef25,
      eaKjMol: Number.isFinite(eaKjMol) ? Math.max(20, Math.min(160, eaKjMol)) : 70,
      optimalPh: Number.isFinite(optimalPh) ? Math.max(1, Math.min(13, optimalPh)) : 5.5,
      phSensitivity: Number.isFinite(phSensitivity) ? Math.max(0, phSensitivity) : 0.2,
      specThresholdPct: 90,
    };
    onAddCustomPreset?.(created);
    onChange({
      ...params,
      presetId: created.id,
      order: created.order,
      c0: created.c0,
      eaKjMol: created.eaKjMol,
      ph: created.optimalPh,
      specThresholdPct: created.specThresholdPct,
    });
    setNewName('');
    setNewGalenicForm('');
    setFormError(null);
    setModalOpen(false);
  };

  const chartData = useMemo(
    () =>
      sim.points.map((pt) => ({
        day: Number(pt.day.toFixed(2)),
        concCurrent: Number(pt.concCurrent.toFixed(3)),
        concRef25: Number(pt.concRef25.toFixed(3)),
        pctCurrent: Number(pt.pctCurrent.toFixed(2)),
        pctRef25: Number(pt.pctRef25.toFixed(2)),
      })),
    [sim.points]
  );

  const specConc = (params.c0 * params.specThresholdPct) / 100;

  // Arrhenius mini-plot geometry
  const AW = 300;
  const AH = 210;
  const aPadL = 44;
  const aPadR = 16;
  const aPadT = 20;
  const aPadB = 34;
  const aPlotW = AW - aPadL - aPadR;
  const aPlotH = AH - aPadT - aPadB;

  const minInvT = Math.min(...sim.arrheniusPoints.map((p) => p.invT));
  const maxInvT = Math.max(...sim.arrheniusPoints.map((p) => p.invT));
  const minLnK = Math.min(...sim.arrheniusPoints.map((p) => p.lnK));
  const maxLnK = Math.max(...sim.arrheniusPoints.map((p) => p.lnK));

  const xOfInvT = (invT: number) =>
    aPadL + ((invT - minInvT) / Math.max(0.01, maxInvT - minInvT)) * aPlotW;
  const yOfLnK = (lnK: number) =>
    aPadT + (1 - (lnK - minLnK) / Math.max(0.01, maxLnK - minLnK)) * aPlotH;

  const arrheniusPath = useMemo(() => {
    return sim.arrheniusPoints
      .map(
        (pt, idx) =>
          `${idx === 0 ? 'M' : 'L'} ${xOfInvT(pt.invT).toFixed(1)} ${yOfLnK(pt.lnK).toFixed(1)}`
      )
      .join(' ');
  }, [sim.arrheniusPoints, minInvT, maxInvT, minLnK, maxLnK]);

  const currentInvT = 1000 / (params.temperatureC + 273.15);
  const currentLnK = Math.log(Math.max(1e-12, sim.kCurrent));

  const formatDuration = (days: number) => {
    if (!Number.isFinite(days) || days > 9999) return '> 9999 j';
    if (days >= 365) return `${(days / 365).toFixed(1).replace('.', ',')} ans`;
    return `${days.toFixed(1).replace('.', ',')} j`;
  };

  const stabilityStatus =
    sim.t90Days >= 90
      ? { label: '● Conservation stable (t90 ≥ 90 j)', cls: 'text-[#2DD4BF]' }
      : sim.t90Days >= 14
        ? { label: '▲ Péremption modérée (14–90 j)', cls: 'text-amber-400' }
        : { label: '✖ Dégradation rapide (t90 < 14 j)', cls: 'text-rose-400' };

  const currentDataKey = yAxisMode === 'conc' ? 'concCurrent' : 'pctCurrent';
  const refDataKey = yAxisMode === 'conc' ? 'concRef25' : 'pctRef25';
  const specThresholdY = yAxisMode === 'conc' ? specConc : params.specThresholdPct;
  const yDomainMax = yAxisMode === 'conc' ? Number((params.c0 * 1.05).toFixed(2)) : 100;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Control Column */}
      <aside className="lg:col-span-4 xl:col-span-3 bg-[#111C18]/92 backdrop-blur-[2px] border border-[#1F322B] rounded-2xl p-5 space-y-5">
        <div>
          <h2 className="text-sm font-display font-bold text-[#F1F7F4]">Paramètres de stabilité ICH</h2>
          <p className="text-xs text-[#8FA89F] mt-1">
            Loi d’Arrhenius et profil catalytique pH.
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="kinetics-preset" className="block text-xs font-medium text-[#C5D6CF]">
                Formulation étudiée
              </label>
              {allowCustomCompounds && onAddCustomPreset && (
                <button
                  type="button"
                  data-testid="kinetics-add-compound-btn"
                  onClick={() => {
                    setFormError(null);
                    setModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2DD4BF] hover:text-[#5EEAD4] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3 h-3" aria-hidden={true} />
                  <span>Ajouter un composé</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <select
                id="kinetics-preset"
                value={params.presetId}
                onChange={(e) => handleSelectPreset(e.target.value)}
                className="flex-1 min-w-0 px-3 py-2 text-xs font-medium text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
              >
                {customPresets.length > 0 && (
                  <optgroup label="Composés ajoutés">
                    {customPresets.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Formulations de référence">
                  {STABILITY_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </optgroup>
              </select>
              {isCustomSelected && onDeleteCustomPreset && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteCustomPreset(params.presetId);
                    handleSelectPreset(STABILITY_PRESETS[0].id);
                  }}
                  aria-label="Supprimer cette formulation"
                  className="p-2 text-rose-400 bg-[#0A120F] border border-[#1D2F28] hover:border-rose-500/50 rounded-xl cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#C5D6CF]">Ordre cinétique</span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#0A120F] border border-[#1D2F28] rounded-xl">
              {([0, 1, 2] as ReactionOrder[]).map((ord) => (
                <button
                  key={ord}
                  type="button"
                  onClick={() => onChange({ ...params, order: ord })}
                  className={`py-1.5 px-2 text-xs font-mono font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    params.order === ord
                      ? 'bg-[#16B384] text-[#031912] font-semibold shadow-xs'
                      : 'text-[#8FA89F] hover:text-[#F1F7F4]'
                  }`}
                >
                  Ordre {ord}
                </button>
              ))}
            </div>
            <p className="text-[11px] font-mono text-[#8FA89F]">
              Loi : {ORDER_EQUATION_LABELS[params.order]}
            </p>
          </div>

          <hr className="border-[#1D2F28]" />

          {/* ICH Quick Temp Presets */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#C5D6CF]">Conditions ICH rapides</span>
            <div className="grid grid-cols-4 gap-1">
              {[
                { label: '4 °C', temp: 4 },
                { label: '25 °C', temp: 25 },
                { label: '40 °C', temp: 40 },
                { label: '60 °C', temp: 60 },
              ].map((t) => (
                <button
                  key={t.temp}
                  type="button"
                  onClick={() => onChange({ ...params, temperatureC: t.temp })}
                  className={`py-1 px-1.5 text-[11px] font-mono rounded-lg border transition-colors cursor-pointer ${
                    params.temperatureC === t.temp
                      ? 'bg-[#16B384] text-[#031912] font-semibold border-[#16B384]'
                      : 'bg-[#0A120F] text-[#C5D6CF] border-[#1D2F28] hover:bg-[#162620]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <ParameterSlider
            label="Température de stockage (T)"
            value={params.temperatureC}
            min={2}
            max={65}
            step={1}
            unit="°C"
            decimals={0}
            onChange={(val) => onChange({ ...params, temperatureC: val })}
          />

          <ParameterSlider
            label="pH de la formulation"
            value={params.ph}
            min={1.5}
            max={9.5}
            step={0.1}
            unit="pH"
            decimals={1}
            onChange={(val) => onChange({ ...params, ph: val })}
            helperText={`pH optimal de stabilité : ${preset.optimalPh.toFixed(1).replace('.', ',')}`}
          />

          <ParameterSlider
            label="Énergie d’activation (Ea)"
            value={params.eaKjMol}
            min={35}
            max={120}
            step={1}
            unit="kJ/mol"
            decimals={0}
            onChange={(val) => onChange({ ...params, eaKjMol: val })}
          />

          <ParameterSlider
            label="Horizon d’observation"
            value={params.horizonDays}
            min={15}
            max={365}
            step={15}
            unit="jours"
            decimals={0}
            onChange={(val) => onChange({ ...params, horizonDays: val })}
          />
        </div>
      </aside>

      {/* Main Stage */}
      <div className="lg:col-span-8 xl:col-span-9 space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <RadialKpiCard
            label="Durée limite (t₉₀)"
            value={formatDuration(sim.t90Days)}
            subtitle={`T = ${params.temperatureC} °C`}
            progressPct={Math.min(100, (sim.t90Days / 180) * 100)}
            highlight={true}
            ringColor={sim.t90Days >= 90 ? '#2DD4BF' : sim.t90Days >= 14 ? '#FBBF24' : '#FB7185'}
            testId="kinetics-t90"
          />
          <RadialKpiCard
            label="Référence 25 °C (t₉₀)"
            value={formatDuration(sim.t90RefDays)}
            subtitle="Condition ambiante"
            progressPct={Math.min(100, (sim.t90RefDays / 365) * 100)}
            ringColor="#38BDF8"
          />
          <RadialKpiCard
            label="Constante k(T, pH)"
            value={sim.kCurrent.toFixed(4).replace('.', ',')}
            unit={params.order === 0 ? 'mg/mL·j' : params.order === 1 ? 'j⁻¹' : 'mL/mg·j'}
            subtitle={`pH ${params.ph.toFixed(1).replace('.', ',')}`}
            progressPct={Math.min(100, Math.max(10, (sim.kCurrent / Math.max(0.001, sim.kRef25 * 4)) * 100))}
            ringColor="#A3E635"
            valueClassName="text-[#2DD4BF]"
          />
          <RadialKpiCard
            label="Demi-vie chimique"
            value={formatDuration(sim.halfLifeDays)}
            subtitle={`Ea = ${params.eaKjMol} kJ/mol`}
            progressPct={Math.min(100, (sim.halfLifeDays / 365) * 100)}
            ringColor="#16B384"
          />
        </div>

        <div className="bg-[#111C18]/92 backdrop-blur-[2px] border border-[#1F322B] rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1D2F28] pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#8FA89F]">
                <span>{preset.galenicForm}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">Cinétique d’ordre {params.order}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">C₀ = {params.c0.toFixed(1).replace('.', ',')} mg/mL</span>
              </div>
              <h1 className="text-xl font-bold text-[#F1F7F4] mt-1">{preset.name}</h1>
            </div>
            <div data-testid="kinetics-status-label" className={`text-xs font-medium ${stabilityStatus.cls}`}>
              {stabilityStatus.label}
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            {/* Recharts Concentration / Degradation Curve */}
            <div className="xl:col-span-8 border border-[#1D2F28] rounded-xl p-4 bg-[#0A120F] flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h2 className="text-xs font-semibold text-[#F1F7F4]">
                    Courbe de dégradation — Ordre {params.order} ({ORDER_EQUATION_LABELS[params.order]})
                  </h2>
                  <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] text-[#8FA89F] mt-1">
                    <span className="inline-flex items-center gap-1.5 text-[#F1F7F4]">
                      <svg width="14" height="6" aria-hidden="true">
                        <line x1="0" y1="3" x2="14" y2="3" stroke={colors.primary} strokeWidth="2.5" />
                      </svg>
                      Essai ({params.temperatureC} °C)
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <svg width="14" height="6" aria-hidden="true">
                        <line
                          x1="0"
                          y1="3"
                          x2="14"
                          y2="3"
                          stroke={colors.secondary}
                          strokeWidth="2"
                          strokeDasharray="4 2"
                        />
                      </svg>
                      Réf. 25 °C
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#C5D6CF]">
                      <svg width="14" height="6" aria-hidden="true">
                        <line
                          x1="0"
                          y1="3"
                          x2="14"
                          y2="3"
                          stroke={colors.alert}
                          strokeWidth="2"
                          strokeDasharray="3 2"
                        />
                      </svg>
                      Seuil {params.specThresholdPct} %
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={openPaletteModal}
                    title="Personnaliser les couleurs des courbes"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[#C5D6CF] hover:text-[#F1F7F4] bg-[#111C18] border border-[#1F322B] hover:border-[#2E4B3F] rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <Palette className="w-3 h-3 text-[#2DD4BF]" aria-hidden={true} />
                    <span>Couleurs</span>
                  </button>
                  <div className="flex items-center gap-1 p-0.5 bg-[#111C18] border border-[#1F322B] rounded-xl">
                    <button
                      type="button"
                      onClick={() => setYAxisMode('conc')}
                      className={`px-2.5 py-1 text-[11px] font-mono rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        yAxisMode === 'conc'
                          ? 'bg-[#16B384] text-[#031912] font-semibold shadow-xs'
                          : 'text-[#8FA89F] hover:text-[#F1F7F4]'
                      }`}
                    >
                      mg/mL
                    </button>
                    <button
                      type="button"
                      onClick={() => setYAxisMode('pct')}
                      className={`px-2.5 py-1 text-[11px] font-mono rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        yAxisMode === 'pct'
                          ? 'bg-[#16B384] text-[#031912] font-semibold shadow-xs'
                          : 'text-[#8FA89F] hover:text-[#F1F7F4]'
                      }`}
                    >
                      % restant
                    </button>
                  </div>
                </div>
              </div>

              <div
                data-testid="kinetics-recharts-container"
                className="w-full h-[300px]"
                aria-label="Graphique Recharts de dégradation de la concentration en fonction du temps"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartData}
                    margin={{ top: 12, right: 16, left: 4, bottom: 18 }}
                  >
                    <defs>
                      <linearGradient id="kineticsConcFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={colors.primary} stopOpacity={0.28} />
                        <stop offset="100%" stopColor={colors.primary} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="day"
                      type="number"
                      domain={[0, params.horizonDays]}
                      tickFormatter={(v: number) => `${Math.round(v)} j`}
                      tick={{ fontSize: 11, fill: axis.tickFill, fontFamily: 'JetBrains Mono, monospace' }}
                      stroke={axis.axisStroke}
                      label={{
                        value: 'Temps de conservation (jours)',
                        position: 'insideBottom',
                        offset: -10,
                        style: { fontSize: 11, fill: axis.tickFill, fontWeight: 500 },
                      }}
                    />
                    <YAxis
                      domain={[0, yDomainMax]}
                      tickFormatter={(v: number) =>
                        yAxisMode === 'conc'
                          ? v.toFixed(1).replace('.', ',')
                          : `${Math.round(v)}%`
                      }
                      tick={{ fontSize: 11, fill: axis.tickFill, fontFamily: 'JetBrains Mono, monospace' }}
                      stroke={axis.axisStroke}
                      width={48}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const row = payload[0].payload as {
                          day: number;
                          concCurrent: number;
                          concRef25: number;
                          pctCurrent: number;
                          pctRef25: number;
                        };
                        return (
                          <div className="bg-[#0C1512] text-[#F1F7F4] px-3 py-2 rounded-lg text-[11px] font-mono tabular-nums space-y-1 shadow-lg border border-[#235C48]">
                            <div className="text-[#8FA89F] border-b border-[#1D2F28] pb-1">
                              Jour {row.day.toFixed(1).replace('.', ',')} · Ordre {params.order}
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="inline-flex items-center gap-1.5 text-[#F1F7F4]">
                                <svg width="8" height="8" aria-hidden="true">
                                  <circle cx="4" cy="4" r="4" fill={colors.primary} />
                                </svg>
                                Essai ({params.temperatureC} °C) :
                              </span>
                              <span className="font-semibold">
                                {row.concCurrent.toFixed(2).replace('.', ',')} mg/mL ({row.pctCurrent.toFixed(1).replace('.', ',')} %)
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="inline-flex items-center gap-1.5 text-[#C5D6CF]">
                                <svg width="8" height="8" aria-hidden="true">
                                  <circle cx="4" cy="4" r="4" fill={colors.secondary} />
                                </svg>
                                Réf. 25 °C :
                              </span>
                              <span>
                                {row.concRef25.toFixed(2).replace('.', ',')} mg/mL ({row.pctRef25.toFixed(1).replace('.', ',')} %)
                              </span>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <ReferenceLine
                      y={specThresholdY}
                      stroke={colors.alert}
                      strokeDasharray="4 4"
                      strokeWidth={strokeWidth(1.5)}
                      label={{
                        value:
                          yAxisMode === 'conc'
                            ? `Seuil ${params.specThresholdPct}% (${specConc.toFixed(1).replace('.', ',')} mg/mL)`
                            : `Spécification ${params.specThresholdPct} %`,
                        position: 'insideTopRight',
                        fill: colors.alert,
                        fontSize: 10,
                        fontFamily: 'JetBrains Mono, monospace',
                      }}
                    />
                    {sim.t90Days <= params.horizonDays && (
                      <ReferenceLine
                        x={Number(sim.t90Days.toFixed(2))}
                        stroke={colors.marker}
                        strokeDasharray="3 3"
                        strokeWidth={strokeWidth(1.3)}
                        label={{
                          value: `t₉₀ = ${sim.t90Days.toFixed(1).replace('.', ',')} j`,
                          position: 'top',
                          fill: colors.marker,
                          fontSize: 10,
                          fontFamily: 'JetBrains Mono, monospace',
                        }}
                      />
                    )}
                    <Line
                      type="monotone"
                      dataKey={refDataKey}
                      name="Réf. 25 °C"
                      stroke={colors.secondary}
                      strokeWidth={strokeWidth(1.75)}
                      strokeDasharray="5 4"
                      dot={false}
                      isAnimationActive={false}
                    />
                    <Area
                      type="monotone"
                      dataKey={currentDataKey}
                      name={`Essai ${params.temperatureC} °C`}
                      stroke={colors.primary}
                      strokeWidth={strokeWidth(2.5)}
                      fill="url(#kineticsConcFill)"
                      dot={false}
                      activeDot={{ r: 4.5, fill: colors.primary, stroke: '#0A120F', strokeWidth: 1.5 }}
                      isAnimationActive={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Arrhenius Plot */}
            <div className="xl:col-span-4 border border-[#1D2F28] rounded-xl p-4 bg-[#0A120F] flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-semibold text-[#F1F7F4]">
                  Droite d’Arrhenius : ln(k) = f(1000/T)
                </h3>
                <p className="text-[11px] text-[#8FA89F] mt-0.5">
                  Pente = −Ea / R = −{(params.eaKjMol / 0.008314).toFixed(0)} K
                </p>
              </div>

              <svg
                viewBox={`0 0 ${AW} ${AH}`}
                className="w-full h-auto my-2"
                role="img"
                aria-label="Graphique linéaire d'Arrhenius ln(k) en fonction de 1000/T"
              >
                <line
                  x1={aPadL}
                  x2={aPadL}
                  y1={aPadT}
                  y2={AH - aPadB}
                  stroke="#47665B"
                  strokeWidth={1.2}
                />
                <line
                  x1={aPadL}
                  x2={AW - aPadR}
                  y1={AH - aPadB}
                  y2={AH - aPadB}
                  stroke="#47665B"
                  strokeWidth={1.2}
                />

                <path d={arrheniusPath} fill="none" stroke="#2DD4BF" strokeWidth={2} />

                {sim.arrheniusPoints.map((pt) => (
                  <g key={pt.tempC}>
                    <circle
                      cx={xOfInvT(pt.invT)}
                      cy={yOfLnK(pt.lnK)}
                      r={2.8}
                      fill="#A3E635"
                    />
                    {(pt.tempC === 4 || pt.tempC === 25 || pt.tempC === 60) && (
                      <text
                        x={xOfInvT(pt.invT)}
                        y={AH - aPadB + 14}
                        textAnchor="middle"
                        className="fill-[#8FA89F] text-[9px] font-mono"
                      >
                        {pt.tempC}°C
                      </text>
                    )}
                  </g>
                ))}

                {/* Active operating point */}
                <circle
                  cx={xOfInvT(currentInvT)}
                  cy={yOfLnK(currentLnK)}
                  r={5}
                  fill="#F1F7F4"
                  stroke="#0A120F"
                  strokeWidth={1.8}
                />
                <text
                  x={aPadL - 6}
                  y={aPadT + 4}
                  textAnchor="end"
                  className="fill-[#8FA89F] text-[9px] font-mono"
                >
                  {maxLnK.toFixed(1).replace('.', ',')}
                </text>
                <text
                  x={aPadL - 6}
                  y={AH - aPadB}
                  textAnchor="end"
                  className="fill-[#8FA89F] text-[9px] font-mono"
                >
                  {minLnK.toFixed(1).replace('.', ',')}
                </text>
              </svg>

              <div className="pt-2 border-t border-[#1D2F28] text-xs flex items-center justify-between">
                <span className="text-[#8FA89F]">Facteur d’accélération vs 25 °C</span>
                <span className="font-mono font-semibold text-[#2DD4BF] tabular-nums">
                  ×{(sim.kCurrent / Math.max(1e-12, sim.kRef25)).toFixed(2).replace('.', ',')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <CustomCompoundModal
        open={modalOpen}
        title="Ajouter un composé (Stabilité ICH / Arrhenius)"
        subtitle="Définissez la cinétique de dégradation à 25 °C et l’énergie d’activation."
        error={formError}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitCompound}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[#C5D6CF] font-medium">Nom du principe actif / préparation *</span>
            <input
              type="text"
              data-testid="kinetics-custom-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ex. Ceftriaxone injectable, Sirop Vitamine C..."
              className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Forme galénique</span>
            <input
              type="text"
              value={newGalenicForm}
              onChange={(e) => setNewGalenicForm(e.target.value)}
              placeholder="Ex. Solution injectable IV"
              className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Ordre cinétique</span>
            <select
              value={newOrder}
              onChange={(e) => setNewOrder(Number(e.target.value) as ReactionOrder)}
              className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            >
              <option value={0}>Ordre 0 (Zéro)</option>
              <option value={1}>Ordre 1 (Premier)</option>
              <option value={2}>Ordre 2 (Second)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Concentration initiale C₀ (mg/mL)</span>
            <input
              type="number"
              step="any"
              value={newC0}
              onChange={(e) => setNewC0(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Constante k à 25 °C (j⁻¹)</span>
            <input
              type="number"
              step="any"
              value={newKRef}
              onChange={(e) => setNewKRef(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Énergie activation Ea (kJ/mol)</span>
            <input
              type="number"
              step="1"
              value={newEa}
              onChange={(e) => setNewEa(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">pH optimal de stabilité</span>
            <input
              type="number"
              step="0.1"
              value={newPhOpt}
              onChange={(e) => setNewPhOpt(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[#9BB3AA]">Sensibilité au pH (facteur catalyse)</span>
            <input
              type="number"
              step="0.05"
              value={newPhSens}
              onChange={(e) => setNewPhSens(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
        </div>
      </CustomCompoundModal>
    </div>
  );
}
