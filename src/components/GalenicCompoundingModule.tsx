import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  Droplets,
  FileText,
  FlaskConical,
  Layers,
  Package,
  Plus,
  Scale,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  ATLAS_OIL_TABLE,
  CAPSULE_SIZE_ORDER,
  CAPSULE_VOLUME_ML,
  checkGalenicCompatibility,
  computeDaviesHlb,
  computeFickPercutaneousFlux,
  computeGalenicPreparation,
  computePediatricDose,
  createDefaultGalenicInput,
  type DaviesInput,
  DENOEL_FACTORS_REF,
  GALENIC_PRESETS,
  type GalenicFormCategory,
  type GalenicFormPreset,
  type GalenicSimInput,
  type IonicChargeClass,
  OVULE_FORMULAS,
  type OvulePharmacopeiaCode,
  PHARMACOPEIA_CONSERVATION_TEMPS,
} from '../sim/galenic';
import { withBaseUrl } from '../utils/assetUrl';
import { CustomCompoundModal } from './CustomCompoundModal';
import { RadialKpiCard } from './RadialKpiCard';

interface GalenicCompoundingModuleProps {
  input: GalenicSimInput;
  onChange: (next: GalenicSimInput) => void;
  customPresets?: GalenicFormPreset[];
  allowCustomCompounds?: boolean;
  onAddCustomPreset?: (preset: GalenicFormPreset) => void;
  onDeleteCustomPreset?: (id: string) => void;
}

type GalenicWorkspaceTab = 'compounding' | 'davies_hlb' | 'incompatibilities' | 'posology_fick';

const GALENIC_CATEGORIES: {
  id: GalenicFormCategory;
  label: string;
  shortLabel: string;
  Icon: typeof Layers;
}[] = [
  { id: 'cream', label: 'Crèmes (H/E & E/H)', shortLabel: 'Crèmes', Icon: Sparkles },
  {
    id: 'ointment_hydro',
    label: 'Pommade Hydro & Gel',
    shortLabel: 'Pommade Hydro / Gel',
    Icon: Droplets,
  },
  {
    id: 'ointment_lipo',
    label: 'Pommade Hydrophobe / Lipo.',
    shortLabel: 'Pommade Lipo.',
    Icon: Layers,
  },
  { id: 'paste', label: 'Pâtes Dermiques', shortLabel: 'Pâtes', Icon: Scale },
  {
    id: 'solution',
    label: 'Solutions, Sirops & Suspensions',
    shortLabel: 'Solutions / Susp.',
    Icon: FlaskConical,
  },
  { id: 'suppository', label: 'Suppositoires & Ovules', shortLabel: 'Suppos / Ovules', Icon: Package },
  { id: 'capsule_gel', label: 'Gélules & Poudres', shortLabel: 'Gélules / Poudres', Icon: Package },
];

const IONIC_OPTIONS: { id: IonicChargeClass; label: string }[] = [
  { id: 'non_ionique', label: 'Non-ionique / Neutre' },
  { id: 'cationique', label: 'Cationique (ex: Chlorhexidine, Lidocaïne)' },
  { id: 'anionique', label: 'Anionique (ex: Kétoprofène Na)' },
  { id: 'phenol', label: 'Phénol / Ac. salicylique / Résorcine' },
];

export function GalenicCompoundingModule({
  input,
  onChange,
  customPresets = [],
  allowCustomCompounds = true,
  onAddCustomPreset,
  onDeleteCustomPreset,
}: GalenicCompoundingModuleProps) {
  const [activeTab, setActiveTab] = useState<GalenicWorkspaceTab>('compounding');
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newActiveIngredient, setNewActiveIngredient] = useState('');
  const [newCategory, setNewCategory] = useState<GalenicFormCategory>('cream');
  const [newActivePct, setNewActivePct] = useState('2.0');
  const [newBatchG, setNewBatchG] = useState('100');
  const [newCharge, setNewCharge] = useState<IonicChargeClass>('non_ionique');
  const [newExcipientBase, setNewExcipientBase] = useState('');
  const [newHlbOrWaterOrF, setNewHlbOrWaterOrF] = useState('10.5');
  const [newDosePerUnit, setNewDosePerUnit] = useState('250');
  const [formError, setFormError] = useState<string | null>(null);

  // Tool 1: Davies HLB & ATLAS oil blend state
  const [davies, setDavies] = useState<DaviesInput>({
    sulfateNaCount: 1,
    cooNaCount: 0,
    esterSorbitanCount: 0,
    esterFreeCount: 0,
    ohFreeCount: 0,
    eoUnitCount: 0,
    lipophilicCarbons: 12,
  });
  const [atlasEmulsionMode, setAtlasEmulsionMode] = useState<'H/E' | 'E/H'>('H/E');

  // Tool 2: Incompatibility checker state
  const [compatCheck, setCompatCheck] = useState<{
    activeCharge: IonicChargeClass;
    baseIonicType: IonicChargeClass;
    isCarbomerGel: boolean;
    isMacrogol: boolean;
  }>({
    activeCharge: 'cationique',
    baseIonicType: 'anionique',
    isCarbomerGel: true,
    isMacrogol: false,
  });

  // Tool 3: Pediatric dose & Fick percutaneous state
  const [pedInput, setPedInput] = useState({
    adultDoseMg: 500,
    ageYears: 6,
    weightKg: 20,
    solutionConcMgMl: 25,
  });
  const [fickInput, setFickInput] = useState({
    partitionCoeffK: 1.8,
    vehicleConcMgMl: 10,
    diffusivityCm2S: 5e-8,
    areaCm2: 100,
    thicknessUm: 15,
  });

  const result = useMemo(
    () => computeGalenicPreparation(input, customPresets),
    [input, customPresets]
  );
  const daviesResult = useMemo(() => computeDaviesHlb(davies), [davies]);
  const pedResult = useMemo(
    () =>
      computePediatricDose(
        pedInput.adultDoseMg,
        pedInput.ageYears,
        pedInput.weightKg,
        pedInput.solutionConcMgMl
      ),
    [pedInput]
  );
  const fickResult = useMemo(() => computeFickPercutaneousFlux(fickInput), [fickInput]);
  const compatMessage = useMemo(() => checkGalenicCompatibility(compatCheck), [compatCheck]);

  const activeCategory = result.preset.category;
  const isCustomSelected = customPresets.some((p) => p.id === input.presetId);

  const customCategoryPresets = useMemo(
    () => customPresets.filter((p) => p.category === activeCategory),
    [customPresets, activeCategory]
  );
  const refCategoryPresets = useMemo(
    () => GALENIC_PRESETS.filter((p) => p.category === activeCategory),
    [activeCategory]
  );

  const handleSelectCategory = (cat: GalenicFormCategory) => {
    const first =
      customPresets.find((p) => p.category === cat) ??
      GALENIC_PRESETS.find((p) => p.category === cat);
    if (first) {
      onChange(createDefaultGalenicInput(first.id, customPresets));
    }
  };

  const handleSelectPreset = (presetId: string) => {
    onChange(createDefaultGalenicInput(presetId, customPresets));
  };

  const handleOpenAddModal = () => {
    setNewCategory(activeCategory);
    setFormError(null);
    if (activeCategory === 'cream') setNewHlbOrWaterOrF('10.5');
    else if (activeCategory === 'ointment_hydro') setNewHlbOrWaterOrF('50');
    else if (activeCategory === 'ointment_lipo') setNewHlbOrWaterOrF('25');
    else if (activeCategory === 'paste') setNewHlbOrWaterOrF('40');
    else if (activeCategory === 'suppository') setNewHlbOrWaterOrF('0.72');
    else setNewHlbOrWaterOrF('10');
    setModalOpen(true);
  };

  const handleSubmitCompound = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    const cleanActive = newActiveIngredient.trim() || cleanName;
    const activePct = Number(newActivePct);
    const batchG = Number(newBatchG);
    const paramVal = Number(newHlbOrWaterOrF);
    const doseUnit = Number(newDosePerUnit);

    if (!cleanName) {
      setFormError('Veuillez saisir le nom de la préparation ou du composé.');
      return;
    }
    if (!Number.isFinite(batchG) || batchG < 10) {
      setFormError('La masse ou volume du lot doit être ≥ 10 g/mL.');
      return;
    }

    const template =
      GALENIC_PRESETS.find((p) => p.category === newCategory) ?? GALENIC_PRESETS[0];

    const created: GalenicFormPreset = {
      ...template,
      id: `custom-gal-${Date.now()}`,
      name: cleanName,
      activeIngredient: cleanActive,
      activeCharge: newCharge,
      pharmacopeiaRef: 'Formule magistrale / composée ajoutée',
      coursePageRef: 'Préparation personnalisée',
      defaultActivePct: Number.isFinite(activePct) ? Math.max(0.1, Math.min(40, activePct)) : 2,
      defaultBatchG: batchG,
      excipientBaseName: newExcipientBase.trim() || template.excipientBaseName,
      requiredHlb:
        newCategory === 'cream' && Number.isFinite(paramVal)
          ? Math.max(2, Math.min(18, paramVal))
          : template.requiredHlb,
      waterIncorporationPct:
        (newCategory === 'ointment_hydro' || newCategory === 'ointment_lipo') &&
        Number.isFinite(paramVal)
          ? Math.max(5, Math.min(100, paramVal))
          : template.waterIncorporationPct,
      powderPct:
        newCategory === 'paste' && Number.isFinite(paramVal)
          ? Math.max(10, Math.min(70, paramVal))
          : template.powderPct,
      displacementFactorF:
        newCategory === 'suppository' && Number.isFinite(paramVal)
          ? Math.max(0.2, Math.min(1.6, paramVal))
          : template.displacementFactorF,
      activeDoseMgPerUnit:
        (newCategory === 'suppository' || newCategory === 'capsule_gel') &&
        Number.isFinite(doseUnit)
          ? Math.max(1, doseUnit)
          : template.activeDoseMgPerUnit,
    };

    onAddCustomPreset?.(created);
    onChange(createDefaultGalenicInput(created.id, [created, ...customPresets]));
    setNewName('');
    setNewActiveIngredient('');
    setNewExcipientBase('');
    setFormError(null);
    setModalOpen(false);
  };

  const statusTone =
    result.status === 'conforme'
      ? { text: 'text-[#2DD4BF]', ring: '#2DD4BF', badgeBg: 'bg-[#132A22] border-[#235C48]' }
      : result.status === 'alerte'
        ? { text: 'text-amber-300', ring: '#FBBF24', badgeBg: 'bg-amber-950/40 border-amber-500/40' }
        : { text: 'text-rose-300', ring: '#FB7185', badgeBg: 'bg-rose-950/40 border-rose-500/40' };

  const activeSharePct = Math.min(
    100,
    Math.max(0, (result.activeMassG / Math.max(0.01, result.totalBatchWithOverageG)) * 100)
  );
  const waterSharePct = Math.min(
    100 - activeSharePct,
    Math.max(0, (result.waterPhaseG / Math.max(0.01, result.totalBatchWithOverageG)) * 100)
  );
  const excipientSharePct = Math.max(0, 100 - activeSharePct - waterSharePct);

  return (
    <div className="space-y-5" data-testid="galenic-compounding-module">
      {/* Top Sub-Navigation & Course PDF Link */}
      <div className="bg-[#111C18]/92 backdrop-blur-xs border border-[#1F322B] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Outils galéniques">
          {[
            { id: 'compounding' as const, label: 'Préparations & Formules', Icon: Layers },
            { id: 'davies_hlb' as const, label: 'BHL Davies & ATLAS', Icon: Calculator },
            { id: 'incompatibilities' as const, label: 'Incompatibilités & Conservation', Icon: ShieldAlert },
            { id: 'posology_fick' as const, label: 'Posologie Pédiatrique & Fick', Icon: BookOpen },
          ].map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`galenic-tab-${id}`}
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#16B384] text-[#031912] font-semibold'
                    : 'bg-[#0A120F] border border-[#1D2F28] text-[#C5D6CF] hover:border-[#2DD4BF] hover:text-[#2DD4BF]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <a
          href={withBaseUrl('assets/aistudio/condense__de_la_galenique__114830_ae6493ef.pdf')}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-[#2DD4BF] bg-[#0A120F] border border-[#235C48] hover:border-[#2DD4BF] whitespace-nowrap shrink-0 transition-colors"
        >
          <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
          <span>Support de cours F.T.M. / Ph. Eur. (PDF)</span>
        </a>
      </div>

      {/* TAB 1: Main 7-Category Compounding Simulator */}
      {activeTab === 'compounding' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Dosage Form Category + Formulation Parameters */}
          <aside className="lg:col-span-5 xl:col-span-4 space-y-5">
            <div className="bg-[#111C18]/92 backdrop-blur-xs border border-[#1F322B] rounded-2xl p-5 space-y-4">
              <div>
                <h2 className="text-sm font-display font-bold text-[#F1F7F4]">
                  Formes Galéniques & Préparations
                </h2>
                <p className="text-xs text-[#8FA89F] mt-0.5">
                  Formules F.T.M., Ph. Eur. et F.N. VI issues du cours de Technologie Pharmaceutique.
                </p>
              </div>

              {/* Form Category Selector */}
              <div className="grid grid-cols-2 gap-2">
                {GALENIC_CATEGORIES.map(({ id, shortLabel, Icon }) => {
                  const isSelected = activeCategory === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      data-testid={`galenic-cat-${id}`}
                      aria-pressed={isSelected}
                      onClick={() => handleSelectCategory(id)}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left text-xs font-medium transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#16B384] border-[#2DD4BF] text-[#031912] font-semibold'
                          : 'bg-[#0A120F] border-[#1D2F28] text-[#C5D6CF] hover:border-[#2C4A3E] hover:bg-[#0F1B17]'
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-[#031912]' : 'text-[#2DD4BF]'}`}
                        aria-hidden={true}
                      />
                      <span className="truncate">{shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              {/* Preset within selected category */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="galenic-preset-select" className="block text-xs font-medium text-[#C5D6CF]">
                    Formule officinale ({customCategoryPresets.length + refCategoryPresets.length})
                  </label>
                  {allowCustomCompounds && onAddCustomPreset && (
                    <button
                      type="button"
                      data-testid="galenic-add-compound-btn"
                      onClick={handleOpenAddModal}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2DD4BF] hover:text-[#5EEAD4] cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3 h-3" aria-hidden={true} />
                      <span>Ajouter un composé</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <select
                    id="galenic-preset-select"
                    data-testid="galenic-preset-select"
                    value={input.presetId}
                    onChange={(e) => handleSelectPreset(e.target.value)}
                    className="flex-1 min-w-0 px-3 py-2 text-xs font-medium text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                  >
                    {customCategoryPresets.length > 0 && (
                      <optgroup label="Composés ajoutés">
                        {customCategoryPresets.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="Formules officinales">
                      {refCategoryPresets.map((p) => (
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
                        const fallback = GALENIC_PRESETS.find((p) => p.category === activeCategory) ?? GALENIC_PRESETS[0];
                        handleSelectPreset(fallback.id);
                      }}
                      aria-label="Supprimer cette préparation personnalisée"
                      className="p-2 text-rose-400 bg-[#0A120F] border border-[#1D2F28] hover:border-rose-500/50 rounded-xl cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                    </button>
                  )}
                </div>
              </div>

              <hr className="border-[#1D2F28]" />

              {/* Category-specific Controls */}
              <div className="space-y-3.5">
                {activeCategory !== 'suppository' && activeCategory !== 'capsule_gel' && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label htmlFor="gal-batch-g" className="block text-[11px] font-medium text-[#9BB3AA]">
                        {activeCategory === 'solution' ? 'Volume cible (mL)' : 'Masse du lot (g)'}
                      </label>
                      <input
                        id="gal-batch-g"
                        data-testid="gal-batch-input"
                        type="number"
                        min="10"
                        max="5000"
                        step="10"
                        value={input.batchMassG}
                        onChange={(e) =>
                          onChange({
                            ...input,
                            batchMassG: Math.max(10, Number(e.target.value) || 100),
                          })
                        }
                        className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="gal-active-pct" className="block text-[11px] font-medium text-[#9BB3AA]">
                        Teneur PA (% m/m)
                      </label>
                      <input
                        id="gal-active-pct"
                        type="number"
                        min="0.1"
                        max="40"
                        step="0.5"
                        value={input.activePct}
                        onChange={(e) =>
                          onChange({
                            ...input,
                            activePct: Math.max(0.1, Math.min(40, Number(e.target.value) || 1)),
                          })
                        }
                        className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                      />
                    </div>
                  </div>
                )}

                {activeCategory === 'cream' && (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="gal-oil-pct" className="text-[#C5D6CF] font-medium">
                          Phase grasse
                        </label>
                        <span className="font-mono text-[#2DD4BF] tabular-nums">
                          {input.oilPhasePct.toFixed(0)} %
                        </span>
                      </div>
                      <input
                        id="gal-oil-pct"
                        type="range"
                        min={10}
                        max={75}
                        step={1}
                        value={input.oilPhasePct}
                        onChange={(e) => onChange({ ...input, oilPhasePct: Number(e.target.value) })}
                        className="lab-slider w-full cursor-pointer"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="gal-hlb-frac" className="text-[#C5D6CF] font-medium">
                          Proportion haut HLB
                        </label>
                        <span className="font-mono text-[#2DD4BF] tabular-nums">
                          {input.highHlbFractionPct.toFixed(0)} % · HLB {result.achievedHlb.toFixed(1)}
                        </span>
                      </div>
                      <input
                        id="gal-hlb-frac"
                        data-testid="gal-hlb-slider"
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={input.highHlbFractionPct}
                        onChange={(e) =>
                          onChange({ ...input, highHlbFractionPct: Number(e.target.value) })
                        }
                        className="lab-slider w-full cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] font-mono text-[#6E877E]">
                        <span>Bas HLB ({result.preset.emulsifierHlbLow})</span>
                        <span>Requis : {result.preset.requiredHlb.toFixed(1)}</span>
                        <span>Haut HLB ({result.preset.emulsifierHlbHigh})</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="gal-cream-ionic" className="block text-[11px] font-medium text-[#9BB3AA]">
                        Charge ionique du principe actif (test compatibilité)
                      </label>
                      <select
                        id="gal-cream-ionic"
                        data-testid="gal-ionic-select"
                        value={input.activeCharge}
                        onChange={(e) =>
                          onChange({ ...input, activeCharge: e.target.value as IonicChargeClass })
                        }
                        className="w-full px-3 py-1.5 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                      >
                        {IONIC_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {(activeCategory === 'ointment_hydro' || activeCategory === 'ointment_lipo') && (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="gal-water-pct" className="text-[#C5D6CF] font-medium">
                          Eau incorporée (%)
                        </label>
                        <span className="font-mono text-[#2DD4BF] tabular-nums">
                          {input.addedWaterPct.toFixed(0)} % (max {result.preset.waterIncorporationPct} %)
                        </span>
                      </div>
                      <input
                        id="gal-water-pct"
                        type="range"
                        min={0}
                        max={95}
                        step={1}
                        value={input.addedWaterPct}
                        onChange={(e) => onChange({ ...input, addedWaterPct: Number(e.target.value) })}
                        className="lab-slider w-full cursor-pointer"
                      />
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="gal-oint-ionic" className="block text-[11px] font-medium text-[#9BB3AA]">
                        Charge ionique du PA (Carbomère / PEG)
                      </label>
                      <select
                        id="gal-oint-ionic"
                        data-testid="gal-ionic-select"
                        value={input.activeCharge}
                        onChange={(e) =>
                          onChange({ ...input, activeCharge: e.target.value as IonicChargeClass })
                        }
                        className="w-full px-3 py-1.5 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                      >
                        {IONIC_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {activeCategory === 'paste' && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="gal-powder-pct" className="text-[#C5D6CF] font-medium">
                        {result.preset.isWaterPaste
                          ? 'Talc complémentaire (%)'
                          : 'Phase pulvérulente additionnelle (%)'}
                      </label>
                      <span className="font-mono text-[#2DD4BF] tabular-nums">
                        {input.powderPct.toFixed(0)} % (Total {(input.powderPct + input.activePct).toFixed(0)} %)
                      </span>
                    </div>
                    <input
                      id="gal-powder-pct"
                      type="range"
                      min={0}
                      max={60}
                      step={1}
                      value={input.powderPct}
                      onChange={(e) => onChange({ ...input, powderPct: Number(e.target.value) })}
                      className="lab-slider w-full cursor-pointer"
                    />
                  </div>
                )}

                {activeCategory === 'solution' && result.preset.isSuspension && (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="gal-stokes-r" className="text-[#C5D6CF] font-medium">
                          Rayon particule r (µm)
                        </label>
                        <span className="font-mono text-[#2DD4BF] tabular-nums">
                          {input.particleRadiusUm} µm
                        </span>
                      </div>
                      <input
                        id="gal-stokes-r"
                        data-testid="gal-stokes-radius"
                        type="range"
                        min={1}
                        max={40}
                        step={1}
                        value={input.particleRadiusUm}
                        onChange={(e) =>
                          onChange({ ...input, particleRadiusUm: Number(e.target.value) })
                        }
                        className="lab-slider w-full cursor-pointer"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label htmlFor="gal-stokes-eta" className="block text-[11px] font-medium text-[#9BB3AA]">
                          Viscosité η (mPa·s)
                        </label>
                        <input
                          id="gal-stokes-eta"
                          type="number"
                          min="1"
                          max="5000"
                          step="25"
                          value={input.viscosityMpas}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              viscosityMpas: Math.max(1, Number(e.target.value) || 250),
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="gal-stokes-f" className="block text-[11px] font-medium text-[#9BB3AA]">
                          Ratio F = Vu/Vo
                        </label>
                        <input
                          id="gal-stokes-f"
                          type="number"
                          min="0.1"
                          max="1.0"
                          step="0.02"
                          value={input.sedimentationRatioF}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              sedimentationRatioF: Math.max(
                                0.1,
                                Math.min(1, Number(e.target.value) || 0.92)
                              ),
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeCategory === 'suppository' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label htmlFor="gal-suppo-count" className="block text-[11px] font-medium text-[#9BB3AA]">
                          Nombre (N)
                        </label>
                        <input
                          id="gal-suppo-count"
                          data-testid="gal-suppo-count"
                          type="number"
                          min="1"
                          max="200"
                          value={input.suppositoryCount}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              suppositoryCount: Math.max(1, Number(e.target.value) || 12),
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="gal-suppo-mold" className="block text-[11px] font-medium text-[#9BB3AA]">
                          Moule étalon (g)
                        </label>
                        <input
                          id="gal-suppo-mold"
                          type="number"
                          min="0.8"
                          max="16.0"
                          step="0.1"
                          value={input.moldMassG}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              moldMassG: Math.max(0.5, Number(e.target.value) || 2.0),
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="gal-suppo-dose" className="block text-[11px] font-medium text-[#9BB3AA]">
                          Dose PA (mg/u)
                        </label>
                        <input
                          id="gal-suppo-dose"
                          type="number"
                          min="10"
                          max="1500"
                          step="25"
                          value={input.activeDoseMgPerUnit}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              activeDoseMgPerUnit: Math.max(10, Number(e.target.value) || 500),
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="gal-suppo-f" className="block text-[11px] font-medium text-[#9BB3AA]">
                          Facteur f (Denoël)
                        </label>
                        <input
                          id="gal-suppo-f"
                          type="number"
                          min="0.15"
                          max="1.8"
                          step="0.01"
                          value={input.displacementFactorF}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              displacementFactorF: Math.max(
                                0.15,
                                Math.min(2.0, Number(e.target.value) || 0.7)
                              ),
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                        />
                      </div>
                    </div>

                    {/* Quick Denoël Reference Presets */}
                    <div className="flex flex-wrap gap-1.5">
                      {DENOEL_FACTORS_REF.map((d) => (
                        <button
                          key={d.label}
                          type="button"
                          onClick={() => onChange({ ...input, displacementFactorF: d.f })}
                          className="px-2 py-1 text-[10px] font-mono text-[#9BB3AA] bg-[#0A120F] border border-[#1D2F28] hover:border-[#2DD4BF] hover:text-[#2DD4BF] rounded-lg cursor-pointer"
                        >
                          {d.label.split(' ')[0]} f={d.f}
                        </button>
                      ))}
                    </div>

                    {result.preset.isOvule ? (
                      <div className="space-y-1">
                        <label htmlFor="gal-ovule-ph" className="block text-[11px] font-medium text-[#9BB3AA]">
                          Formule Ovule Gélatine / Eau / Glycérine
                        </label>
                        <select
                          id="gal-ovule-ph"
                          value={input.ovulePharmacopeia}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              ovulePharmacopeia: e.target.value as OvulePharmacopeiaCode,
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                        >
                          {(Object.keys(OVULE_FORMULAS) as OvulePharmacopeiaCode[]).map((code) => (
                            <option key={code} value={code}>
                              {OVULE_FORMULAS[code].label}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      !result.preset.isPegSuppository && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <label htmlFor="gal-pf-dep" className="text-[#C5D6CF] font-medium">
                              % PA dissous (ΔPF = −0,3 °C / %)
                            </label>
                            <span className="font-mono text-[#2DD4BF] tabular-nums">
                              {input.dissolvedActivePct} %
                            </span>
                          </div>
                          <input
                            id="gal-pf-dep"
                            data-testid="gal-pf-depression"
                            type="range"
                            min={0}
                            max={12}
                            step={0.5}
                            value={input.dissolvedActivePct}
                            onChange={(e) =>
                              onChange({ ...input, dissolvedActivePct: Number(e.target.value) })
                            }
                            className="lab-slider w-full cursor-pointer"
                          />
                        </div>
                      )
                    )}
                  </div>
                )}

                {activeCategory === 'capsule_gel' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-2">
                      {result.preset.capsuleOrGelSubType === 'capsule' && (
                        <div className="space-y-1">
                          <label htmlFor="gal-cap-size" className="block text-[11px] font-medium text-[#9BB3AA]">
                            Taille Coni-snap
                          </label>
                          <select
                            id="gal-cap-size"
                            data-testid="gal-cap-size"
                            value={input.capsuleSize}
                            onChange={(e) =>
                              onChange({
                                ...input,
                                capsuleSize: e.target.value as GalenicSimInput['capsuleSize'],
                              })
                            }
                            className="w-full px-2 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                          >
                            {CAPSULE_SIZE_ORDER.map((sz) => (
                              <option key={sz} value={sz}>
                                n° {sz} ({CAPSULE_VOLUME_ML[sz]} mL)
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      <div className="space-y-1">
                        <label htmlFor="gal-cap-count" className="block text-[11px] font-medium text-[#9BB3AA]">
                          {result.preset.capsuleOrGelSubType === 'powder' ? 'Sachets (1 L)' : 'Gélules'}
                        </label>
                        <input
                          id="gal-cap-count"
                          type="number"
                          min="1"
                          max="300"
                          value={input.capsuleCount}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              capsuleCount: Math.max(1, Number(e.target.value) || 30),
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                        />
                      </div>
                      {result.preset.capsuleOrGelSubType === 'capsule' && (
                        <div className="space-y-1">
                          <label htmlFor="gal-cap-dose" className="block text-[11px] font-medium text-[#9BB3AA]">
                            Dose PA (mg)
                          </label>
                          <input
                            id="gal-cap-dose"
                            data-testid="gal-cap-dose"
                            type="number"
                            min="0.5"
                            max="1000"
                            step="1"
                            value={input.activeDoseMgPerUnit}
                            onChange={(e) =>
                              onChange({
                                ...input,
                                activeDoseMgPerUnit: Math.max(0.5, Number(e.target.value) || 2),
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                          />
                        </div>
                      )}
                    </div>

                    {/* Powder Rheology (Bulk & Tapped Density -> Hausner & Carr) */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label htmlFor="gal-rho-bulk" className="block text-[11px] font-medium text-[#9BB3AA]">
                          ρ brute (g/mL)
                        </label>
                        <input
                          id="gal-rho-bulk"
                          type="number"
                          min="0.15"
                          max="1.5"
                          step="0.02"
                          value={input.powderBulkDensityGml}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              powderBulkDensityGml: Math.max(0.15, Number(e.target.value) || 0.45),
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="gal-rho-tap" className="block text-[11px] font-medium text-[#9BB3AA]">
                          ρ tapée (g/mL)
                        </label>
                        <input
                          id="gal-rho-tap"
                          type="number"
                          min="0.2"
                          max="2.0"
                          step="0.02"
                          value={input.powderTapDensityGml}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              powderTapDensityGml: Math.max(0.2, Number(e.target.value) || 0.58),
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Batch Overage Slider */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="gal-overage" className="text-[#C5D6CF] font-medium">
                      Excédent de perte fabrication
                    </label>
                    <span className="font-mono text-[#2DD4BF] tabular-nums">+{input.overagePct} %</span>
                  </div>
                  <input
                    id="gal-overage"
                    type="range"
                    min={0}
                    max={20}
                    step={1}
                    value={input.overagePct}
                    onChange={(e) => onChange({ ...input, overagePct: Number(e.target.value) })}
                    className="lab-slider w-full cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </aside>

          {/* Right Column: KPI Summary + Formula Table + Protocol */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-5">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <RadialKpiCard
                label={result.primaryMetricLabel}
                value={result.primaryMetricValue}
                subtitle={result.preset.categoryLabel}
                progressPct={result.status === 'conforme' ? 92 : result.status === 'alerte' ? 62 : 28}
                highlight={true}
                ringColor={statusTone.ring}
                testId="galenic-primary-kpi"
              />
              <RadialKpiCard
                label={result.secondaryMetricLabel}
                value={result.secondaryMetricValue}
                subtitle={`Inclut +${input.overagePct} % surplus`}
                progressPct={76}
                ringColor="#38BDF8"
              />
              <RadialKpiCard
                label="Masse Principe Actif"
                value={result.activeMassG.toFixed(2).replace('.', ',')}
                unit="g"
                subtitle={result.preset.activeIngredient}
                progressPct={Math.max(10, Math.min(100, activeSharePct * 2))}
                ringColor="#A3E635"
                valueClassName="text-[#2DD4BF]"
              />
            </div>

            {/* Formula & Phase Distribution Card */}
            <section className="bg-[#111C18]/92 backdrop-blur-xs border border-[#1F322B] rounded-2xl p-5 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1D2F28] pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#2DD4BF]">
                    <span>{result.preset.pharmacopeiaRef}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#8FA89F]">Cours {result.preset.coursePageRef}</span>
                  </div>
                  <h1 className="text-lg sm:text-xl font-display font-bold text-[#F1F7F4]">
                    {result.preset.name}
                  </h1>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#9BB3AA]">
                    <span>{result.estimatedViscosityLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{result.preset.conservationSpec}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#DCE9E3] font-medium">{result.preset.usageLabel}</span>
                  </div>
                </div>
                <div
                  data-testid="galenic-status-verdict"
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold ${statusTone.badgeBg} ${statusTone.text}`}
                >
                  {result.statusText}
                </div>
              </div>

              {result.triturationRequired && (
                <div
                  data-testid="galenic-trituration-alert"
                  className="flex items-start gap-2.5 bg-amber-950/35 border border-amber-500/40 rounded-xl px-3.5 py-2.5 text-xs text-amber-200"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" aria-hidden={true} />
                  <span>
                    Règle de trituration (pp. 141–142) : masse totale de PA &lt; 100 mg — peser une dilution géométrique au 1/10 (ou 1/100) dans le lactose pour garantir la précision de pesée.
                  </span>
                </div>
              )}

              <p className="text-xs text-[#C5D6CF] bg-[#0A120F] border border-[#1D2F28] rounded-xl px-3.5 py-2.5 leading-relaxed">
                {result.verdictDetail}
              </p>

              {/* Phase Distribution Bar */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#F1F7F4]">
                    Répartition massique du lot ({result.totalBatchWithOverageG.toFixed(1)} g)
                  </span>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[#9BB3AA] tabular-nums">
                    <span className="text-[#2DD4BF]">
                      PA : {result.activeMassG.toFixed(2)} g
                    </span>
                    {result.waterPhaseG > 0 && (
                      <span className="text-sky-300">
                        Phase aqueuse : {result.waterPhaseG.toFixed(1)} g
                      </span>
                    )}
                    <span>Excipients : {result.excipientMassG.toFixed(1)} g</span>
                  </div>
                </div>
                <div className="h-3 w-full rounded-full overflow-hidden bg-[#0A120F] border border-[#1D2F28] flex">
                  <div
                    style={{ width: `${activeSharePct}%` }}
                    className="bg-[#2DD4BF] transition-all duration-300"
                  />
                  {waterSharePct > 0 && (
                    <div
                      style={{ width: `${waterSharePct}%` }}
                      className="bg-sky-400/75 transition-all duration-300"
                    />
                  )}
                  <div
                    style={{ width: `${excipientSharePct}%` }}
                    className="bg-[#A3E635]/45 transition-all duration-300"
                  />
                </div>
              </div>

              {/* Master Formula Table */}
              <div className="border border-[#1D2F28] rounded-xl overflow-x-auto bg-[#0A120F]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#132A22] text-[#C5D6CF] border-b border-[#1D2F28]">
                      <th className="py-2.5 px-3.5 font-semibold">Composant</th>
                      <th className="py-2.5 px-3.5 font-semibold">Rôle galénique</th>
                      <th className="py-2.5 px-3.5 font-semibold">Teneur / Spec</th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">Masse à peser (g)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.formulaLines.map((line) => (
                      <tr
                        key={line.name}
                        className="border-b last:border-b-0 border-[#172721] text-[#C5D6CF]"
                      >
                        <td className="py-2.5 px-3.5 font-medium text-[#F1F7F4]">{line.name}</td>
                        <td className="py-2.5 px-3.5 text-[#8FA89F]">{line.role}</td>
                        <td className="py-2.5 px-3.5 font-mono text-[11px] text-[#9BB3AA] tabular-nums">
                          {line.percentOrSpec}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-[#2DD4BF] tabular-nums">
                          {line.massG.toFixed(2)} g
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Operating Protocol */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-display font-bold uppercase tracking-wider text-[#8FA89F]">
                  Mode Opératoire & Contrôles Pharmacopée
                </h3>
                <ol className="space-y-2">
                  {result.preset.protocolSteps.map((step, idx) => (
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
        </div>
      )}

      {/* TAB 2: Davies BHL Group Method & ATLAS Required HLB Table */}
      {activeTab === 'davies_hlb' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" data-testid="galenic-davies-panel">
          <section className="lg:col-span-6 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
            <div>
              <h2 className="text-base font-display font-bold text-[#F1F7F4]">
                Méthode de Davies (BHL = 7 + ΣH − ΣL)
              </h2>
              <p className="text-xs text-[#8FA89F] mt-0.5">
                Calcul par contribution des groupements hydrophiles (+H) et lipophiles (−0,475 par C).
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setDavies({
                    sulfateNaCount: 1,
                    cooNaCount: 0,
                    esterSorbitanCount: 0,
                    esterFreeCount: 0,
                    ohFreeCount: 0,
                    eoUnitCount: 0,
                    lipophilicCarbons: 12,
                  })
                }
                className="px-2.5 py-1 text-[11px] font-medium bg-[#0A120F] border border-[#1D2F28] hover:border-[#2DD4BF] text-[#C5D6CF] rounded-lg cursor-pointer"
              >
                Laurylsulfate Na (BHL 40,0)
              </button>
              <button
                type="button"
                onClick={() =>
                  setDavies({
                    sulfateNaCount: 0,
                    cooNaCount: 1,
                    esterSorbitanCount: 0,
                    esterFreeCount: 0,
                    ohFreeCount: 0,
                    eoUnitCount: 0,
                    lipophilicCarbons: 17,
                  })
                }
                className="px-2.5 py-1 text-[11px] font-medium bg-[#0A120F] border border-[#1D2F28] hover:border-[#2DD4BF] text-[#C5D6CF] rounded-lg cursor-pointer"
              >
                Oléate de sodium (~18,0)
              </button>
              <button
                type="button"
                onClick={() =>
                  setDavies({
                    sulfateNaCount: 0,
                    cooNaCount: 0,
                    esterSorbitanCount: 1,
                    esterFreeCount: 0,
                    ohFreeCount: 3,
                    eoUnitCount: 20,
                    lipophilicCarbons: 17,
                  })
                }
                className="px-2.5 py-1 text-[11px] font-medium bg-[#0A120F] border border-[#1D2F28] hover:border-[#2DD4BF] text-[#C5D6CF] rounded-lg cursor-pointer"
              >
                Tween 60 (20 OE)
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { key: 'sulfateNaCount' as const, label: '−SO₄⁻Na⁺ (+38,7)' },
                { key: 'cooNaCount' as const, label: '−COO⁻Na⁺ (+19,1)' },
                { key: 'esterSorbitanCount' as const, label: 'Sorbitane (+6,8)' },
                { key: 'esterFreeCount' as const, label: 'Ester libre (+2,4)' },
                { key: 'ohFreeCount' as const, label: '−OH libre (+1,9)' },
                { key: 'eoUnitCount' as const, label: '−CH₂CH₂O− (+0,33)' },
                { key: 'lipophilicCarbons' as const, label: 'C lipophiles (−0,475)' },
              ].map((field) => (
                <div key={field.key} className="space-y-1">
                  <label htmlFor={`davies-${field.key}`} className="block text-[11px] text-[#9BB3AA]">
                    {field.label}
                  </label>
                  <input
                    id={`davies-${field.key}`}
                    type="number"
                    min="0"
                    max="60"
                    value={davies[field.key]}
                    onChange={(e) =>
                      setDavies((prev) => ({
                        ...prev,
                        [field.key]: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                  />
                </div>
              ))}
            </div>

            <div className="bg-[#0A120F] border border-[#235C48] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-mono text-[#8FA89F]">BHL CALCULÉ (DAVIES)</div>
                <div className="text-2xl font-mono font-bold text-[#2DD4BF] tabular-nums" data-testid="davies-hlb-value">
                  {daviesResult.hlb.toFixed(2)}
                </div>
                <div className="text-xs text-[#C5D6CF] mt-0.5">{daviesResult.classification}</div>
              </div>
              <div className="text-right text-xs font-mono text-[#9BB3AA] tabular-nums space-y-0.5">
                <div>Σ Hydrophile : +{daviesResult.sumHydrophilic.toFixed(2)}</div>
                <div>Σ Lipophile : −{daviesResult.sumLipophilic.toFixed(2)}</div>
              </div>
            </div>
          </section>

          <section className="lg:col-span-6 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-display font-bold text-[#F1F7F4]">
                  Tableau ATLAS — BHL Requis des Corps Gras
                </h3>
                <p className="text-xs text-[#8FA89F]">Cours p. 289 : valeurs critiques selon le sens de l’émulsion.</p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-[#0A120F] border border-[#1D2F28] rounded-xl">
                {(['H/E', 'E/H'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setAtlasEmulsionMode(mode)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-lg cursor-pointer ${
                      atlasEmulsionMode === mode
                        ? 'bg-[#16B384] text-[#031912]'
                        : 'text-[#9BB3AA] hover:text-[#F1F7F4]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="border border-[#1D2F28] rounded-xl overflow-hidden bg-[#0A120F]">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#132A22] text-[#C5D6CF] border-b border-[#1D2F28]">
                    <th className="py-2 px-3 font-semibold">Excipient gras</th>
                    <th className="py-2 px-3 font-semibold text-right">BHL requis H/E</th>
                    <th className="py-2 px-3 font-semibold text-right">BHL requis E/H</th>
                  </tr>
                </thead>
                <tbody>
                  {ATLAS_OIL_TABLE.map((row) => (
                    <tr key={row.id} className="border-b last:border-b-0 border-[#172721] text-[#C5D6CF]">
                      <td className="py-2 px-3 font-medium text-[#F1F7F4]">{row.name}</td>
                      <td
                        className={`py-2 px-3 text-right font-mono tabular-nums ${
                          atlasEmulsionMode === 'H/E' ? 'text-[#2DD4BF] font-semibold' : 'text-[#8FA89F]'
                        }`}
                      >
                        {row.hlbRequiredHE.toFixed(1)}
                      </td>
                      <td
                        className={`py-2 px-3 text-right font-mono tabular-nums ${
                          atlasEmulsionMode === 'E/H' ? 'text-[#2DD4BF] font-semibold' : 'text-[#8FA89F]'
                        }`}
                      >
                        {row.hlbRequiredEH.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: Ionic Incompatibilities & Conservation Conditions */}
      {activeTab === 'incompatibilities' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" data-testid="galenic-compat-panel">
          <section className="lg:col-span-7 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
            <div>
              <h2 className="text-base font-display font-bold text-[#F1F7F4]">
                Contrôleur d’Incompatibilités Ioniques & Excipients
              </h2>
              <p className="text-xs text-[#8FA89F] mt-0.5">
                Vérification selon les tableaux du cours (pp. 291–292, 297, 298).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="comp-pa-charge" className="block text-xs text-[#C5D6CF]">
                  Nature ionique du Principe Actif
                </label>
                <select
                  id="comp-pa-charge"
                  value={compatCheck.activeCharge}
                  onChange={(e) =>
                    setCompatCheck((p) => ({
                      ...p,
                      activeCharge: e.target.value as IonicChargeClass,
                    }))
                  }
                  className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                >
                  {IONIC_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="comp-base-type" className="block text-xs text-[#C5D6CF]">
                  Système émulsifiant / Base
                </label>
                <select
                  id="comp-base-type"
                  value={compatCheck.baseIonicType}
                  onChange={(e) =>
                    setCompatCheck((p) => ({
                      ...p,
                      baseIonicType: e.target.value as IonicChargeClass,
                    }))
                  }
                  className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                >
                  <option value="non_ionique">Non-ionique (Cétomacrogol / Tween / PEG)</option>
                  <option value="anionique">Anionique (Laurylsulfate Na / Carbomère)</option>
                  <option value="cationique">Cationique (Cétrimide / Benzalkonium)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-[#C5D6CF]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={compatCheck.isCarbomerGel}
                  onChange={(e) =>
                    setCompatCheck((p) => ({ ...p, isCarbomerGel: e.target.checked }))
                  }
                  className="accent-[#16B384]"
                />
                <span>Gel au Carbomère 980 (pH 6,0–6,5)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={compatCheck.isMacrogol}
                  onChange={(e) => setCompatCheck((p) => ({ ...p, isMacrogol: e.target.checked }))}
                  className="accent-[#16B384]"
                />
                <span>Base aux Macrogols (PEG)</span>
              </label>
            </div>

            <div
              data-testid="compat-verdict-box"
              className={`rounded-xl border p-4 text-xs leading-relaxed ${
                compatMessage
                  ? 'bg-rose-950/35 border-rose-500/40 text-rose-200'
                  : 'bg-[#0A120F] border-[#235C48] text-[#2DD4BF]'
              }`}
            >
              {compatMessage
                ? `✖ ${compatMessage}`
                : '● Association compatible : aucune rupture de gel, précipitation ionique ou complexation attendue.'}
            </div>

            <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-4 space-y-1.5 text-xs text-[#C5D6CF]">
              <div className="font-semibold text-[#F1F7F4]">Rappels clés de conservation antimicrobienne</div>
              <p>• Cétomacrogol 1000 &amp; Tween 80 inactivent les parabènes (Nipagine/Nipasol) → utiliser Sorbate K 0,27 % tamponné pH 5.</p>
              <p>• Aqua conservans F.N. V : Nipagine (méthylparabène) 0,08 % + Nipasol (propylparabène) 0,02 %.</p>
              <p>• Gélules en gélatine dure : incompatibles avec tannins, phénol, acide salicylique et chloralhydrate (H.R. requise 50–80 %).</p>
            </div>
          </section>

          <section className="lg:col-span-5 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
            <div>
              <h3 className="text-base font-display font-bold text-[#F1F7F4]">
                Températures & Étiquetage Ph. Eur.
              </h3>
              <p className="text-xs text-[#8FA89F]">Cours pp. 10–13 : stockage et délivrance officinale.</p>
            </div>

            <div className="space-y-2">
              {PHARMACOPEIA_CONSERVATION_TEMPS.map((t) => (
                <div
                  key={t.label}
                  className="bg-[#0A120F] border border-[#1D2F28] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-semibold text-[#F1F7F4]">{t.label}</div>
                    <div className="text-[11px] text-[#8FA89F]">{t.note}</div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#2DD4BF] tabular-nums whitespace-nowrap">
                    {t.range}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: Pediatric Posology & Fick Percutaneous Diffusion */}
      {activeTab === 'posology_fick' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" data-testid="galenic-posology-panel">
          <section className="lg:col-span-6 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
            <div>
              <h2 className="text-base font-display font-bold text-[#F1F7F4]">
                Posologie Pédiatrique & Cuillères Officielles
              </h2>
              <p className="text-xs text-[#8FA89F] mt-0.5">
                Formules de Clarke (P²/³ / 70²/³), poids/70 et Young (pp. 7–9).
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="ped-adult" className="block text-[11px] text-[#9BB3AA]">Dose adulte (mg)</label>
                <input
                  id="ped-adult"
                  type="number"
                  min="1"
                  max="5000"
                  value={pedInput.adultDoseMg}
                  onChange={(e) =>
                    setPedInput((p) => ({ ...p, adultDoseMg: Math.max(1, Number(e.target.value) || 500) }))
                  }
                  className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="ped-weight" className="block text-[11px] text-[#9BB3AA]">Poids enfant (kg)</label>
                <input
                  id="ped-weight"
                  type="number"
                  min="2"
                  max="90"
                  value={pedInput.weightKg}
                  onChange={(e) =>
                    setPedInput((p) => ({ ...p, weightKg: Math.max(2, Number(e.target.value) || 20) }))
                  }
                  className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="ped-age" className="block text-[11px] text-[#9BB3AA]">Âge (ans)</label>
                <input
                  id="ped-age"
                  type="number"
                  min="0.5"
                  max="18"
                  step="0.5"
                  value={pedInput.ageYears}
                  onChange={(e) =>
                    setPedInput((p) => ({ ...p, ageYears: Math.max(0.5, Number(e.target.value) || 6) }))
                  }
                  className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="ped-conc" className="block text-[11px] text-[#9BB3AA]">Conc. sirop (mg/mL)</label>
                <input
                  id="ped-conc"
                  type="number"
                  min="1"
                  max="200"
                  value={pedInput.solutionConcMgMl}
                  onChange={(e) =>
                    setPedInput((p) => ({
                      ...p,
                      solutionConcMgMl: Math.max(1, Number(e.target.value) || 25),
                    }))
                  }
                  className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-[#0A120F] border border-[#235C48] rounded-xl p-3">
                <div className="text-[10px] font-mono text-[#8FA89F]">CLARKE (P²/³)</div>
                <div className="text-lg font-mono font-bold text-[#2DD4BF] tabular-nums" data-testid="ped-clarke-mg">
                  {pedResult.clarkeSurfaceMg} mg
                </div>
              </div>
              <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3">
                <div className="text-[10px] font-mono text-[#8FA89F]">POIDS (P/70)</div>
                <div className="text-lg font-mono font-bold text-[#F1F7F4] tabular-nums">
                  {pedResult.weightRuleMg} mg
                </div>
              </div>
              <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3">
                <div className="text-[10px] font-mono text-[#8FA89F]">YOUNG (Âge)</div>
                <div className="text-lg font-mono font-bold text-[#F1F7F4] tabular-nums">
                  {pedResult.youngAgeMg} mg
                </div>
              </div>
            </div>

            <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl px-3.5 py-2.5 text-xs text-[#C5D6CF] flex flex-wrap justify-between gap-2 font-mono tabular-nums">
              <span>c. à thé (3 mL) : {pedResult.tsp3Ml}</span>
              <span>c. à dessert (5 mL) : {pedResult.dessert5Ml}</span>
              <span>c. à soupe (15 mL) : {pedResult.tbsp15Ml}</span>
            </div>
          </section>

          <section className="lg:col-span-6 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
            <div>
              <h3 className="text-base font-display font-bold text-[#F1F7F4]">
                Loi de Fick — Pénétration Percutanée (p. 293)
              </h3>
              <p className="text-xs text-[#8FA89F] mt-0.5">
                dQ/dt = (K · Cv · Ds · A) / h — Influence du véhicule, de l’occlusion et de la solubilité.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="fick-k" className="block text-[11px] text-[#9BB3AA]">Coeff. partage K (peau/véhicule)</label>
                <input
                  id="fick-k"
                  type="number"
                  min="0.1"
                  max="20"
                  step="0.2"
                  value={fickInput.partitionCoeffK}
                  onChange={(e) =>
                    setFickInput((p) => ({ ...p, partitionCoeffK: Math.max(0.1, Number(e.target.value) || 1) }))
                  }
                  className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="fick-cv" className="block text-[11px] text-[#9BB3AA]">Conc. dissoute Cv (mg/mL)</label>
                <input
                  id="fick-cv"
                  type="number"
                  min="0.1"
                  max="200"
                  step="1"
                  value={fickInput.vehicleConcMgMl}
                  onChange={(e) =>
                    setFickInput((p) => ({ ...p, vehicleConcMgMl: Math.max(0.1, Number(e.target.value) || 10) }))
                  }
                  className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="fick-area" className="block text-[11px] text-[#9BB3AA]">Surface appliquée A (cm²)</label>
                <input
                  id="fick-area"
                  type="number"
                  min="1"
                  max="2000"
                  step="10"
                  value={fickInput.areaCm2}
                  onChange={(e) =>
                    setFickInput((p) => ({ ...p, areaCm2: Math.max(1, Number(e.target.value) || 100) }))
                  }
                  className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="fick-h" className="block text-[11px] text-[#9BB3AA]">Épaisseur cornée h (µm)</label>
                <input
                  id="fick-h"
                  type="number"
                  min="5"
                  max="100"
                  step="1"
                  value={fickInput.thicknessUm}
                  onChange={(e) =>
                    setFickInput((p) => ({ ...p, thicknessUm: Math.max(5, Number(e.target.value) || 15) }))
                  }
                  className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
            </div>

            <div className="bg-[#0A120F] border border-[#235C48] rounded-xl p-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-mono text-[#8FA89F]">FLUX PERCUTANÉ (dQ/dt)</div>
                <div className="text-2xl font-mono font-bold text-[#2DD4BF] tabular-nums">
                  {fickResult.fluxUgPerHour} µg/h
                </div>
              </div>
              <div className="text-right font-mono text-xs text-[#C5D6CF] tabular-nums">
                <div>{fickResult.fluxUgCm2Hour} µg/cm²/h</div>
                <div className="text-[11px] text-[#8FA89F]">Ds = {fickInput.diffusivityCm2S.toExponential(1)} cm²/s</div>
              </div>
            </div>
          </section>
        </div>
      )}

      <CustomCompoundModal
        open={modalOpen}
        title="Ajouter un composé / formule galénique"
        subtitle="Créez votre préparation magistrale ou officinale pour toutes les formes galéniques."
        error={formError}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitCompound}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[#C5D6CF] font-medium">Nom de la préparation *</span>
            <input
              type="text"
              data-testid="galenic-custom-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ex. Crème Acide Salicylique 5 %, Suppositoire Métronidazole..."
              className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Principe actif</span>
            <input
              type="text"
              value={newActiveIngredient}
              onChange={(e) => setNewActiveIngredient(e.target.value)}
              placeholder="Ex. Acide salicylique"
              className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Forme galénique</span>
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as GalenicFormCategory)}
              className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            >
              {GALENIC_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Charge ionique PA</span>
            <select
              value={newCharge}
              onChange={(e) => setNewCharge(e.target.value as IonicChargeClass)}
              className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            >
              {IONIC_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Base / Excipient principal</span>
            <input
              type="text"
              value={newExcipientBase}
              onChange={(e) => setNewExcipientBase(e.target.value)}
              placeholder="Ex. Vaseline, Witepsol H15, Lactose..."
              className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Teneur PA (% m/m)</span>
            <input
              type="number"
              step="0.1"
              value={newActivePct}
              onChange={(e) => setNewActivePct(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Taille du lot (g ou mL)</span>
            <input
              type="number"
              step="10"
              value={newBatchG}
              onChange={(e) => setNewBatchG(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          {(newCategory === 'cream' ||
            newCategory === 'ointment_hydro' ||
            newCategory === 'ointment_lipo' ||
            newCategory === 'paste' ||
            newCategory === 'suppository') && (
            <label className="space-y-1">
              <span className="text-[#9BB3AA]">
                {newCategory === 'cream'
                  ? 'HLB requis de la phase grasse'
                  : newCategory === 'paste'
                    ? '% Phase pulvérulente'
                    : newCategory === 'suppository'
                      ? 'Facteur de déplacement f (Denoël)'
                      : 'Capacité max eau (%)'}
              </span>
              <input
                type="number"
                step="any"
                value={newHlbOrWaterOrF}
                onChange={(e) => setNewHlbOrWaterOrF(e.target.value)}
                className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
              />
            </label>
          )}
          {(newCategory === 'suppository' || newCategory === 'capsule_gel') && (
            <label className="space-y-1">
              <span className="text-[#9BB3AA]">Dose PA par unité (mg)</span>
              <input
                type="number"
                step="5"
                value={newDosePerUnit}
                onChange={(e) => setNewDosePerUnit(e.target.value)}
                className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
              />
            </label>
          )}
        </div>
      </CustomCompoundModal>
    </div>
  );
}
