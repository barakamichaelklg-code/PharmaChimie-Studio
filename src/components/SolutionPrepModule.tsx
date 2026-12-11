import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Beaker,
  FlaskConical,
  Plus,
  TestTube2,
  Trash2,
} from 'lucide-react';
import {
  ANALYTICAL_SOLUTION_PRESETS,
  type AnalyticalSolutionPreset,
  computeSolutionPreparation,
  createDefaultSolutionInput,
  type SolutionPrepInput,
  type SolutionPrepMode,
} from '../sim/solutions';
import { CustomCompoundModal } from './CustomCompoundModal';
import { RadialKpiCard } from './RadialKpiCard';

interface SolutionPrepModuleProps {
  input: SolutionPrepInput;
  onChange: (next: SolutionPrepInput) => void;
  onApplyTitrantToDosage: (concMolL: number, solutionName: string) => void;
  customPresets?: AnalyticalSolutionPreset[];
  allowCustomCompounds?: boolean;
  onAddCustomPreset?: (preset: AnalyticalSolutionPreset) => void;
  onDeleteCustomPreset?: (id: string) => void;
}

const MODE_FILTERS: { id: 'all' | SolutionPrepMode; label: string }[] = [
  { id: 'all', label: 'Toutes' },
  { id: 'solid', label: 'Dissolution solide' },
  { id: 'liquid_dilution', label: 'Dilution acide/base' },
  { id: 'buffer', label: 'Tampon pH' },
  { id: 'reagent', label: 'Réactifs' },
];

const FLASK_VOLUMES_ML = [50, 100, 250, 500, 1000];

export function SolutionPrepModule({
  input,
  onChange,
  onApplyTitrantToDosage,
  customPresets = [],
  allowCustomCompounds = true,
  onAddCustomPreset,
  onDeleteCustomPreset,
}: SolutionPrepModuleProps) {
  const [modeFilter, setModeFilter] = useState<'all' | SolutionPrepMode>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newFormula, setNewFormula] = useState('');
  const [newMode, setNewMode] = useState<SolutionPrepMode>('solid');
  const [newMw, setNewMw] = useState('158.03');
  const [newValence, setNewValence] = useState('1');
  const [newPurity, setNewPurity] = useState('99.0');
  const [newDensity, setNewDensity] = useState('1.19');
  const [newPka, setNewPka] = useState('4.76');
  const [newAcidName, setNewAcidName] = useState('Acide faible HA');
  const [newAcidMw, setNewAcidMw] = useState('60.05');
  const [newBaseName, setNewBaseName] = useState('Base conjuguée A⁻');
  const [newBaseMw, setNewBaseMw] = useState('82.03');
  const [newConc, setNewConc] = useState('0.1');
  const [newVol, setNewVol] = useState('250');
  const [formError, setFormError] = useState<string | null>(null);

  const result = useMemo(
    () => computeSolutionPreparation(input, customPresets),
    [input, customPresets]
  );
  const isCustomSelected = customPresets.some((p) => p.id === input.presetId);

  const filteredCustomPresets = useMemo(
    () =>
      modeFilter === 'all'
        ? customPresets
        : customPresets.filter((p) => p.mode === modeFilter),
    [modeFilter, customPresets]
  );

  const filteredRefPresets = useMemo(
    () =>
      modeFilter === 'all'
        ? ANALYTICAL_SOLUTION_PRESETS
        : ANALYTICAL_SOLUTION_PRESETS.filter((p) => p.mode === modeFilter),
    [modeFilter]
  );

  const handleSelectModeFilter = (nextMode: 'all' | SolutionPrepMode) => {
    setModeFilter(nextMode);
    if (nextMode !== 'all') {
      const currentMatches = result.preset.mode === nextMode;
      if (!currentMatches) {
        const first =
          customPresets.find((p) => p.mode === nextMode) ??
          ANALYTICAL_SOLUTION_PRESETS.find((p) => p.mode === nextMode);
        if (first) onChange(createDefaultSolutionInput(first.id, customPresets));
      }
    }
  };

  const handleSelectPreset = (presetId: string) => {
    onChange(createDefaultSolutionInput(presetId, customPresets));
  };

  const handleSubmitCompound = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    const mw = Number(newMw);
    const z = Math.max(1, Math.round(Number(newValence) || 1));
    const purity = Number(newPurity);
    const density = Number(newDensity);
    const pKa = Number(newPka);
    const conc = Number(newConc);
    const vol = Number(newVol);

    if (!cleanName) {
      setFormError('Veuillez saisir le nom du composé ou de la solution.');
      return;
    }
    if (!Number.isFinite(mw) || mw <= 1) {
      setFormError('La masse molaire doit être supérieure à 1 g/mol.');
      return;
    }
    if (!Number.isFinite(conc) || conc <= 0 || !Number.isFinite(vol) || vol < 10) {
      setFormError('Concentration et volume de fiole (≥ 10 mL) doivent être valides.');
      return;
    }

    const modeLabels: Record<SolutionPrepMode, string> = {
      solid: 'Dissolution de solide',
      liquid_dilution: 'Dilution solution mère',
      buffer: 'Solution tampon pH',
      reagent: 'Réactif Pharmacopée',
    };

    const created: AnalyticalSolutionPreset = {
      id: `custom-sol-${Date.now()}`,
      mode: newMode,
      modeLabel: modeLabels[newMode],
      name: cleanName,
      formula: newFormula.trim() || cleanName,
      pharmacopeiaRef: 'Formule personnalisée utilisateur',
      molarMassGmol: mw,
      defaultPurityPct: Math.max(5, Math.min(100, Number.isFinite(purity) ? purity : 99)),
      valenceZ: z,
      stockWeightPct: newMode === 'liquid_dilution' ? Math.max(5, Math.min(100, purity || 37)) : 100,
      stockDensityGml: newMode === 'liquid_dilution' ? Math.max(0.5, density || 1.19) : 1,
      pKa: Number.isFinite(pKa) ? pKa : 4.76,
      acidComponentName: newMode === 'buffer' ? newAcidName.trim() || 'Forme acide HA' : '',
      acidMolarMass: newMode === 'buffer' ? Math.max(1, Number(newAcidMw) || mw) : 0,
      baseComponentName: newMode === 'buffer' ? newBaseName.trim() || 'Base conjuguée A⁻' : '',
      baseMolarMass: newMode === 'buffer' ? Math.max(1, Number(newBaseMw) || mw) : 0,
      defaultTargetPh: Number.isFinite(pKa) ? pKa : 7.0,
      defaultConcMolL: conc,
      defaultVolumeMl: Math.round(vol),
      safetyNote:
        newMode === 'liquid_dilution'
          ? 'Manipuler sous hotte ventilée. Toujours verser la solution concentrée dans l’eau.'
          : 'Peser précisément à la balance analytique et ajuster au trait de jauge à 20 °C.',
      steps:
        newMode === 'liquid_dilution'
          ? [
              'Introduire environ 50 % du volume d’eau purifiée dans la fiole jaugée.',
              'Prélever le volume calculé V_mère à la pipette jaugée avec propipette.',
              'Compléter au trait de jauge à 20 °C et homogénéiser par retournements.',
            ]
          : [
              'Peser exactement la masse calculée sur nacelle tarée à ± 0,1 mg près.',
              'Dissoudre dans 2/3 du volume de solvant sous agitation magnétique.',
              'Transvaser quantitativement en fiole jaugée et compléter au trait de jauge.',
            ],
    };

    onAddCustomPreset?.(created);
    setModeFilter('all');
    onChange(createDefaultSolutionInput(created.id, [created, ...customPresets]));
    setNewName('');
    setNewFormula('');
    setFormError(null);
    setModalOpen(false);
  };

  const statusTone =
    result.status === 'valide'
      ? { text: 'text-[#2DD4BF]', ring: '#2DD4BF', badgeBg: 'bg-[#132A22] border-[#235C48]' }
      : result.status === 'prudence'
        ? { text: 'text-amber-300', ring: '#FBBF24', badgeBg: 'bg-amber-950/40 border-amber-500/40' }
        : { text: 'text-rose-300', ring: '#FB7185', badgeBg: 'bg-rose-950/40 border-rose-500/40' };

  const canTransferAsTitrant =
    result.preset.mode === 'solid' ||
    result.preset.mode === 'liquid_dilution' ||
    result.preset.mode === 'reagent';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" data-testid="solution-prep-module">
      {/* Left Column: Filter + Solution Selection + Flask & Concentration Controls */}
      <aside className="lg:col-span-5 xl:col-span-4 space-y-5">
        <div className="bg-[#111C18]/92 backdrop-blur-xs border border-[#1F322B] rounded-2xl p-5 space-y-4">
          <div>
            <h2 className="text-sm font-display font-bold text-[#F1F7F4]">
              Préparation de Solutions Analytiques
            </h2>
            <p className="text-xs text-[#8FA89F] mt-0.5">
              Calculs exacts de pesée, dilution en fiole jaugée et solutions tampons.
            </p>
          </div>

          {/* Category Filter */}
          <div className="flex flex-wrap gap-1.5">
            {MODE_FILTERS.map((f) => {
              const isSelected = modeFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  data-testid={`sol-filter-${f.id}`}
                  onClick={() => handleSelectModeFilter(f.id)}
                  className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#16B384] border-[#2DD4BF] text-[#031912] font-semibold'
                      : 'bg-[#0A120F] border-[#1D2F28] text-[#9BB3AA] hover:text-[#F1F7F4]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {/* Preset Select */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="sol-preset-select" className="block text-xs font-medium text-[#C5D6CF]">
                Solution à préparer
              </label>
              {allowCustomCompounds && onAddCustomPreset && (
                <button
                  type="button"
                  data-testid="solutions-add-compound-btn"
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
                id="sol-preset-select"
                data-testid="sol-preset-select"
                value={input.presetId}
                onChange={(e) => handleSelectPreset(e.target.value)}
                className="flex-1 min-w-0 px-3 py-2 text-xs font-medium text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
              >
                {filteredCustomPresets.length > 0 && (
                  <optgroup label="Composés ajoutés">
                    {filteredCustomPresets.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Solutions de référence">
                  {filteredRefPresets.map((p) => (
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
                    onDeleteCustomPreset(input.presetId);
                    handleSelectPreset(ANALYTICAL_SOLUTION_PRESETS[0].id);
                  }}
                  aria-label="Supprimer cette solution personnalisée"
                  className="p-2 text-rose-400 bg-[#0A120F] border border-[#1D2F28] hover:border-rose-500/50 rounded-xl cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                </button>
              )}
            </div>
          </div>

          <hr className="border-[#1D2F28]" />

          {/* Target Parameters */}
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label htmlFor="sol-conc-input" className="block text-[11px] font-medium text-[#9BB3AA]">
                  Concentration C (mol/L)
                </label>
                <input
                  id="sol-conc-input"
                  data-testid="sol-conc-input"
                  type="number"
                  min="0.005"
                  max="5"
                  step="0.01"
                  value={input.targetConcMolL}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      targetConcMolL: Math.max(0.001, Number(e.target.value) || 0.1),
                    })
                  }
                  className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="sol-purity-input" className="block text-[11px] font-medium text-[#9BB3AA]">
                  {result.preset.mode === 'liquid_dilution' ? 'Titre mère (% m/m)' : 'Pureté réactif (%)'}
                </label>
                <input
                  id="sol-purity-input"
                  type="number"
                  min="5"
                  max="100"
                  step="0.5"
                  value={input.purityPct}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      purityPct: Math.max(5, Math.min(100, Number(e.target.value) || 99)),
                    })
                  }
                  className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                />
              </div>
            </div>

            {/* Volumetric Flask Quick Presets + Custom Volume */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="sol-vol-input" className="text-[#C5D6CF] font-medium">
                  Volume fiole jaugée (mL)
                </label>
                <span className="font-mono text-[#2DD4BF] tabular-nums">
                  {input.targetVolumeMl} mL
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {FLASK_VOLUMES_ML.map((vol) => (
                  <button
                    key={vol}
                    type="button"
                    onClick={() => onChange({ ...input, targetVolumeMl: vol })}
                    className={`py-1.5 text-[11px] font-mono rounded-lg border cursor-pointer transition-colors ${
                      input.targetVolumeMl === vol
                        ? 'bg-[#132A22] border-[#2DD4BF] text-[#2DD4BF] font-semibold'
                        : 'bg-[#0A120F] border-[#1D2F28] text-[#8FA89F] hover:text-[#F1F7F4]'
                    }`}
                  >
                    {vol}
                  </button>
                ))}
              </div>
              <input
                id="sol-vol-input"
                type="number"
                min="10"
                max="5000"
                step="10"
                value={input.targetVolumeMl}
                onChange={(e) =>
                  onChange({
                    ...input,
                    targetVolumeMl: Math.max(10, Number(e.target.value) || 100),
                  })
                }
                className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
              />
            </div>

            {result.preset.mode === 'buffer' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="sol-ph-slider" className="text-[#C5D6CF] font-medium">
                    pH cible du tampon
                  </label>
                  <span className="font-mono text-[#2DD4BF] tabular-nums">
                    pH {input.targetPh.toFixed(2)} (pKa {result.preset.pKa.toFixed(2)})
                  </span>
                </div>
                <input
                  id="sol-ph-slider"
                  data-testid="sol-ph-slider"
                  type="range"
                  min={Math.max(1, Number((result.preset.pKa - 1.5).toFixed(2)))}
                  max={Math.min(13, Number((result.preset.pKa + 1.5).toFixed(2)))}
                  step={0.05}
                  value={input.targetPh}
                  onChange={(e) => onChange({ ...input, targetPh: Number(e.target.value) })}
                  className="lab-slider w-full cursor-pointer"
                />
              </div>
            )}

            {canTransferAsTitrant && (
              <div className="pt-1">
                <button
                  type="button"
                  data-testid="sol-apply-titrant-btn"
                  onClick={() =>
                    onApplyTitrantToDosage(input.targetConcMolL, result.preset.name)
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-[#031912] bg-[#16B384] hover:bg-[#1CC994] rounded-xl transition-colors cursor-pointer"
                >
                  <FlaskConical className="w-3.5 h-3.5" aria-hidden={true} />
                  <span>Utiliser ce titrant en Dosage & Pureté</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden={true} />
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Right Column: KPIs + Calculation Breakdown + Safety + Volumetric Protocol */}
      <div className="lg:col-span-7 xl:col-span-8 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <RadialKpiCard
            label={result.primaryLabel}
            value={result.primaryValue}
            subtitle={result.preset.formula}
            progressPct={result.status === 'valide' ? 92 : result.status === 'prudence' ? 58 : 24}
            highlight={true}
            ringColor={statusTone.ring}
            testId="sol-primary-kpi"
          />
          <RadialKpiCard
            label={result.secondaryLabel}
            value={result.secondaryValue}
            subtitle={`Fiole ${input.targetVolumeMl} mL`}
            progressPct={78}
            ringColor="#38BDF8"
            testId="sol-secondary-kpi"
          />
          <RadialKpiCard
            label="Concentration molaire"
            value={input.targetConcMolL.toFixed(3).replace('.', ',')}
            unit="mol/L"
            subtitle={`M = ${result.preset.molarMassGmol.toFixed(2)} g/mol`}
            progressPct={Math.min(100, Math.max(12, input.targetConcMolL * 80))}
            ringColor="#A3E635"
            valueClassName="text-[#2DD4BF]"
          />
        </div>

        <section className="bg-[#111C18]/92 backdrop-blur-xs border border-[#1F322B] rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1D2F28] pb-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono text-[#2DD4BF]">
                <TestTube2 className="w-3.5 h-3.5" aria-hidden={true} />
                <span>{result.preset.pharmacopeiaRef}</span>
              </div>
              <h1 className="text-lg sm:text-xl font-display font-bold text-[#F1F7F4] mt-1">
                {result.preset.name}
              </h1>
              <p className="text-xs text-[#9BB3AA] mt-0.5">{result.bufferCapacityNote}</p>
            </div>
            <div
              data-testid="sol-status-verdict"
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold ${statusTone.badgeBg} ${statusTone.text}`}
            >
              {result.statusText}
            </div>
          </div>

          {/* Safety Rule Callout */}
          <div className="bg-[#0A120F] border border-amber-500/35 rounded-xl p-3.5 flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden={true} />
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-amber-200">
                Consigne de sécurité & conformité laboratoire
              </div>
              <p className="text-xs text-[#C5D6CF] leading-relaxed">{result.preset.safetyNote}</p>
            </div>
          </div>

          {/* Stoichiometric Formula Breakdown Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-xl border border-[#1D2F28] bg-[#0A120F]">
              <div className="text-[11px] text-[#8FA89F]">Titre pondéral</div>
              <div className="text-base font-mono font-bold text-[#F1F7F4] mt-1 tabular-nums">
                {result.massConcentrationGl.toFixed(2).replace('.', ',')} g/L
              </div>
              <div className="text-[11px] text-[#6E877E] mt-0.5">
                Normalité {result.normalityN.toFixed(2).replace('.', ',')} eq/L
              </div>
            </div>

            {result.preset.mode === 'buffer' ? (
              <>
                <div className="p-3.5 rounded-xl border border-[#1D2F28] bg-[#0A120F]">
                  <div className="text-[11px] text-[#8FA89F]">{result.preset.acidComponentName}</div>
                  <div className="text-base font-mono font-bold text-[#2DD4BF] mt-1 tabular-nums">
                    {result.massToWeighG.toFixed(3).replace('.', ',')} g
                  </div>
                  <div className="text-[11px] text-[#6E877E] mt-0.5">
                    M = {result.preset.acidMolarMass} g/mol
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-[#1D2F28] bg-[#0A120F]">
                  <div className="text-[11px] text-[#8FA89F]">{result.preset.baseComponentName}</div>
                  <div className="text-base font-mono font-bold text-sky-300 mt-1 tabular-nums">
                    {result.secondaryMassG.toFixed(3).replace('.', ',')} g
                  </div>
                  <div className="text-[11px] text-[#6E877E] mt-0.5">
                    M = {result.preset.baseMolarMass} g/mol
                  </div>
                </div>
              </>
            ) : result.preset.mode === 'liquid_dilution' ? (
              <>
                <div className="p-3.5 rounded-xl border border-[#1D2F28] bg-[#0A120F]">
                  <div className="text-[11px] text-[#8FA89F]">Solution mère prélevée</div>
                  <div className="text-base font-mono font-bold text-[#2DD4BF] mt-1 tabular-nums">
                    {result.volumeToPipetteMl.toFixed(2).replace('.', ',')} mL
                  </div>
                  <div className="text-[11px] text-[#6E877E] mt-0.5">
                    d = {result.preset.stockDensityGml.toFixed(2)} · {input.purityPct} %
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-[#1D2F28] bg-[#0A120F]">
                  <div className="text-[11px] text-[#8FA89F]">Eau déminéralisée q.s.p.</div>
                  <div className="text-base font-mono font-bold text-sky-300 mt-1 tabular-nums">
                    {(input.targetVolumeMl - result.volumeToPipetteMl).toFixed(1).replace('.', ',')} mL
                  </div>
                  <div className="text-[11px] text-[#6E877E] mt-0.5">
                    Fiole jaugée {input.targetVolumeMl} mL à 20 °C
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="p-3.5 rounded-xl border border-[#1D2F28] bg-[#0A120F]">
                  <div className="text-[11px] text-[#8FA89F]">Masse exacte à peser</div>
                  <div className="text-base font-mono font-bold text-[#2DD4BF] mt-1 tabular-nums">
                    {result.massToWeighG.toFixed(3).replace('.', ',')} g
                  </div>
                  <div className="text-[11px] text-[#6E877E] mt-0.5">
                    Corrigée pureté {input.purityPct.toFixed(1)} %
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-[#1D2F28] bg-[#0A120F]">
                  <div className="text-[11px] text-[#8FA89F]">
                    {result.preset.mode === 'reagent' ? 'Adjuvant KI solubilisant' : 'Solvant q.s.p.'}
                  </div>
                  <div className="text-base font-mono font-bold text-sky-300 mt-1 tabular-nums">
                    {result.preset.mode === 'reagent'
                      ? `${result.secondaryMassG.toFixed(2).replace('.', ',')} g KI`
                      : `${input.targetVolumeMl} mL`}
                  </div>
                  <div className="text-[11px] text-[#6E877E] mt-0.5">
                    Ajuster au trait de jauge
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Volumetric Flask Protocol */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-display font-bold uppercase tracking-wider text-[#8FA89F] flex items-center gap-2">
              <Beaker className="w-3.5 h-3.5 text-[#2DD4BF]" aria-hidden={true} />
              <span>Mode Opératoire en Fiole Jaugée</span>
            </h3>
            <ol className="space-y-2">
              {result.preset.steps.map((step, idx) => (
                <li
                  key={step}
                  className="flex items-start gap-3 bg-[#0A120F] border border-[#1D2F28] rounded-xl px-3.5 py-2.5 text-xs text-[#DCE9E3]"
                >
                  <span className="w-5 h-5 rounded-md bg-[#132A22] border border-[#235C48] text-[#2DD4BF] font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>

      <CustomCompoundModal
        open={modalOpen}
        title="Ajouter un composé (Préparation de Solution)"
        subtitle="Configurez votre soluté solide, solution mère concentrée ou couple tampon."
        error={formError}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitCompound}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[#C5D6CF] font-medium">Nom du composé / Solution *</span>
            <input
              type="text"
              data-testid="solutions-custom-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ex. Permanganate de potassium (KMnO₄), Tampon Citrate..."
              className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Formule chimique</span>
            <input
              type="text"
              value={newFormula}
              onChange={(e) => setNewFormula(e.target.value)}
              placeholder="Ex. KMnO₄"
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Mode de préparation</span>
            <select
              value={newMode}
              onChange={(e) => setNewMode(e.target.value as SolutionPrepMode)}
              className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            >
              <option value="solid">Dissolution de solide</option>
              <option value="liquid_dilution">Dilution solution concentrée</option>
              <option value="buffer">Tampon pH (Henderson-Hasselbalch)</option>
              <option value="reagent">Réactif Pharmacopée</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Masse molaire M (g/mol)</span>
            <input
              type="number"
              step="0.01"
              value={newMw}
              onChange={(e) => setNewMw(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Valence z (Normalité N=z·M)</span>
            <input
              type="number"
              min="1"
              max="6"
              value={newValence}
              onChange={(e) => setNewValence(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">
              {newMode === 'liquid_dilution' ? 'Titre mère (% m/m)' : 'Pureté par défaut (%)'}
            </span>
            <input
              type="number"
              step="0.5"
              value={newPurity}
              onChange={(e) => setNewPurity(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          {newMode === 'liquid_dilution' ? (
            <label className="space-y-1">
              <span className="text-[#9BB3AA]">Densité solution mère (g/mL)</span>
              <input
                type="number"
                step="0.01"
                value={newDensity}
                onChange={(e) => setNewDensity(e.target.value)}
                className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
              />
            </label>
          ) : (
            <label className="space-y-1">
              <span className="text-[#9BB3AA]">Concentration cible (mol/L)</span>
              <input
                type="number"
                step="0.01"
                value={newConc}
                onChange={(e) => setNewConc(e.target.value)}
                className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
              />
            </label>
          )}
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Fiole jaugée (mL)</span>
            <input
              type="number"
              step="10"
              value={newVol}
              onChange={(e) => setNewVol(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          {newMode === 'buffer' && (
            <>
              <label className="space-y-1">
                <span className="text-[#9BB3AA]">pKa du couple tampon</span>
                <input
                  type="number"
                  step="0.05"
                  value={newPka}
                  onChange={(e) => setNewPka(e.target.value)}
                  className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#9BB3AA]">Espèce acide (HA)</span>
                <input
                  type="text"
                  value={newAcidName}
                  onChange={(e) => setNewAcidName(e.target.value)}
                  className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#9BB3AA]">M acide (g/mol)</span>
                <input
                  type="number"
                  step="0.01"
                  value={newAcidMw}
                  onChange={(e) => setNewAcidMw(e.target.value)}
                  className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#9BB3AA]">Base conjuguée (A⁻)</span>
                <input
                  type="text"
                  value={newBaseName}
                  onChange={(e) => setNewBaseName(e.target.value)}
                  className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#9BB3AA]">M base (g/mol)</span>
                <input
                  type="number"
                  step="0.01"
                  value={newBaseMw}
                  onChange={(e) => setNewBaseMw(e.target.value)}
                  className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </label>
            </>
          )}
        </div>
      </CustomCompoundModal>
    </div>
  );
}
