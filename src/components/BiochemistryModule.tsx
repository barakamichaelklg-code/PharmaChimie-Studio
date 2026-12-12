import { useMemo, useState } from 'react';
import {
  Activity,
  Candy,
  CheckCircle2,
  Dna,
  Droplets,
  Flame,
  FlaskConical,
  HeartPulse,
  Layers,
  Microscope,
  Palette,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useChartPalette } from '../context/ChartPaletteContext';
import {
  AMINO_ACIDS_20,
  type AminoAcidSpec,
  analyzeNucleicSequence,
  analyzePeptideSequence,
  type BiochemistrySimInput,
  type BiochemistryTopicId,
  CARBOHYDRATES_PRESETS,
  type CarbohydrateSpec,
  COENZYMES_TABLE,
  computeAminoAcidState,
  computeBioenergetics,
  computeCarbohydrateMutarotation,
  computeEnzymology,
  computeHemoglobinBinding,
  computeMembraneLipids,
  computePhysioBloodGas,
  DNA_FORMS_TABLE,
  ENZYME_PRESETS,
  type EnzymeInhibitionType,
  type EnzymePlotMode,
  type EnzymePreset,
  FATTY_ACIDS_TABLE,
  type HemoglobinVariant,
  IMMUNOGLOBULIN_CLASSES,
  LIPOPROTEINS_TABLE,
  METABOLIC_PATHWAYS,
  type MetabolicPathwayId,
  type MetabolicPathwaySpec,
  NUCLEIC_PRESETS,
  type NucleicPreset,
  type ProteinSubView,
  RAMACHANDRAN_PRESETS,
  RESPIRATORY_COMPLEXES_TABLE,
} from '../sim/biochemistry';
import { CustomCompoundModal } from './CustomCompoundModal';
import { ParameterSlider } from './ParameterSlider';
import { RadialKpiCard } from './RadialKpiCard';

interface BiochemistryModuleProps {
  input: BiochemistrySimInput;
  onChange: (next: BiochemistrySimInput) => void;
  customEnzymes?: EnzymePreset[];
  customAminoAcids?: AminoAcidSpec[];
  customCarbs?: CarbohydrateSpec[];
  customPathways?: MetabolicPathwaySpec[];
  customNucleic?: NucleicPreset[];
  allowCustomCompounds?: boolean;
  onAddEnzyme?: (item: EnzymePreset) => void;
  onDeleteEnzyme?: (id: string) => void;
  onAddAminoAcid?: (item: AminoAcidSpec) => void;
  onDeleteAminoAcid?: (id: string) => void;
  onAddCarb?: (item: CarbohydrateSpec) => void;
  onDeleteCarb?: (id: string) => void;
  onAddPathway?: (item: MetabolicPathwaySpec) => void;
  onDeletePathway?: (id: string) => void;
  onAddNucleic?: (item: NucleicPreset) => void;
  onDeleteNucleic?: (id: string) => void;
}

const BIOCHEM_TOPICS: {
  id: BiochemistryTopicId;
  shortLabel: string;
  title: string;
  Icon: typeof Dna;
}[] = [
  { id: 'enzymology', shortLabel: 'Enzymologie', title: 'Cinétique Enzymatique, Allostérie & Coenzymes', Icon: Microscope },
  { id: 'amino_acids', shortLabel: 'Acides Aminés & pI', title: '20 Acides Aminés, Peptides & Ramachandran', Icon: FlaskConical },
  { id: 'proteins', shortLabel: 'Protéines, O₂ & Ig', title: 'Allostérie O₂ (Hb/Mb) & Système Immunitaire', Icon: Activity },
  { id: 'carbohydrates', shortLabel: 'Glucides & GAG', title: 'Glucides, Mutarotation & Glycoconjugués', Icon: Candy },
  { id: 'lipids', shortLabel: 'Lipides & Membranes', title: 'Acides Gras, Membranes & Lipoprotéines', Icon: Layers },
  { id: 'metabolism', shortLabel: 'Métabolisme & ATP', title: 'Bioénergétique, Charge Énergétique & Calvin', Icon: Flame },
  { id: 'nucleic_acids', shortLabel: 'ADN / ARN & Codons', title: 'ADN-A/B/Z, Chargaff, Transcription & Traduction', Icon: Dna },
  { id: 'physio_buffer', shortLabel: 'Gaz du Sang pH', title: 'Équilibre Acido-Basique Sanguin (Davenport)', Icon: HeartPulse },
];

const DARK_TOOLTIP_STYLE = {
  backgroundColor: '#0A120F',
  borderColor: '#235C48',
  borderRadius: '12px',
  color: '#F1F7F4',
  fontSize: '12px',
};

export function BiochemistryModule({
  input,
  onChange,
  customEnzymes = [],
  customAminoAcids = [],
  customCarbs = [],
  customPathways = [],
  customNucleic = [],
  allowCustomCompounds = true,
  onAddEnzyme,
  onDeleteEnzyme,
  onAddAminoAcid,
  onDeleteAminoAcid,
  onAddCarb,
  onDeleteCarb,
  onAddPathway,
  onDeletePathway,
  onAddNucleic,
  onDeleteNucleic,
}: BiochemistryModuleProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [customName, setCustomName] = useState('');
  // Enzyme fields
  const [enzSubstrate, setEnzSubstrate] = useState('Substrat S');
  const [enzInhibitor, setEnzInhibitor] = useState('Inhibiteur I');
  const [enzVmax, setEnzVmax] = useState('110');
  const [enzKm, setEnzKm] = useState('0.12');
  const [enzKi, setEnzKi] = useState('0.03');
  const [enzInhibType, setEnzInhibType] = useState<EnzymeInhibitionType>('competitive');
  // Amino acid fields
  const [aaCode3, setAaCode3] = useState('Xaa');
  const [aaCode1, setAaCode1] = useState('X');
  const [aaMw, setAaMw] = useState('145.0');
  const [aaPka1, setAaPka1] = useState('2.20');
  const [aaPka2, setAaPka2] = useState('9.30');
  const [aaPkaR, setAaPkaR] = useState('');
  const [aaSideNature, setAaSideNature] = useState<'none' | 'acidic' | 'basic'>('none');
  // Carbohydrate fields
  const [carbFormula, setCarbFormula] = useState('C₆H₁₂O₆');
  const [carbMw, setCarbMw] = useState('180.16');
  const [carbAlphaPct, setCarbAlphaPct] = useState('35');
  const [carbEqRot, setCarbEqRot] = useState('55.0');
  const [carbReducing, setCarbReducing] = useState(true);
  // Pathway fields
  const [pathCompartment, setPathCompartment] = useState('Mitochondrie');
  const [pathEquation, setPathEquation] = useState('Substrat → Produit + ATP');
  const [pathAtp, setPathAtp] = useState('2');
  const [pathNadh, setPathNadh] = useState('4');
  const [pathFadh2, setPathFadh2] = useState('1');
  const [pathO2, setPathO2] = useState(true);
  // Nucleic fields
  const [nucSequence, setNucSequence] = useState('ATGGCTAGCTTAGCTGCT');
  const [nucContext, setNucContext] = useState('Séquence pharmaceutique personnalisée.');
  // Protein / Lipid / Blood gas profile fields
  const [profVal1, setProfVal1] = useState('7.25');
  const [profVal2, setProfVal2] = useState('6.5');
  const [profVal3, setProfVal3] = useState('38.5');
  const [profVal4, setProfVal4] = useState('37');
  const { colors, axis, strokeWidth, openModal: openPaletteModal } = useChartPalette();

  const allEnzymes = useMemo(() => [...customEnzymes, ...ENZYME_PRESETS], [customEnzymes]);
  const allAminoAcids = useMemo(() => [...customAminoAcids, ...AMINO_ACIDS_20], [customAminoAcids]);
  const allCarbs = useMemo(() => [...customCarbs, ...CARBOHYDRATES_PRESETS], [customCarbs]);
  const allPathways = useMemo(() => [...customPathways, ...METABOLIC_PATHWAYS], [customPathways]);
  const allNucleic = useMemo(() => [...customNucleic, ...NUCLEIC_PRESETS], [customNucleic]);

  const enz = useMemo(() => computeEnzymology(input, customEnzymes), [input, customEnzymes]);
  const aaState = useMemo(
    () => computeAminoAcidState(input.aminoAcidId, input.aaPh, customAminoAcids),
    [input.aminoAcidId, input.aaPh, customAminoAcids]
  );
  const peptideRes = useMemo(
    () => analyzePeptideSequence(input.peptideSequence ?? 'VHLTPVEK', input.aaPh, customAminoAcids),
    [input.peptideSequence, input.aaPh, customAminoAcids]
  );
  const activeRama = useMemo(
    () => RAMACHANDRAN_PRESETS.find((r) => r.id === (input.ramachandranId ?? 'alpha_right')) ?? RAMACHANDRAN_PRESETS[0],
    [input.ramachandranId]
  );
  const bio = useMemo(() => computeBioenergetics(input, customPathways), [input, customPathways]);
  const hbVariant = input.hbVariant ?? 'HbA';
  const proteinSubView = input.proteinSubView ?? 'oxygen';
  const hb = useMemo(
    () => computeHemoglobinBinding(input.hbPh, input.bpgMmol, input.hbTempC, hbVariant),
    [input.hbPh, input.bpgMmol, input.hbTempC, hbVariant]
  );
  const carbRes = useMemo(
    () =>
      computeCarbohydrateMutarotation(
        input.carbId ?? 'd_glucose',
        input.carbTimeMin ?? 30,
        input.carbTempC ?? 25,
        customCarbs
      ),
    [input.carbId, input.carbTimeMin, input.carbTempC, customCarbs]
  );
  const lipids = useMemo(
    () =>
      computeMembraneLipids(
        input.unsatPct,
        input.cholPct,
        input.chainLengthC,
        input.membraneTempC
      ),
    [input.unsatPct, input.cholPct, input.chainLengthC, input.membraneTempC]
  );
  const dnaForm = input.nucleicDnaForm ?? 'B';
  const nucleic = useMemo(
    () => analyzeNucleicSequence(input.dnaSequence, dnaForm),
    [input.dnaSequence, dnaForm]
  );
  const bloodGas = useMemo(
    () => computePhysioBloodGas(input.pco2MmHg, input.hco3MmolL),
    [input.pco2MmHg, input.hco3MmolL]
  );

  const activeTopicMeta = BIOCHEM_TOPICS.find((t) => t.id === input.topic) ?? BIOCHEM_TOPICS[0];
  const enzPlotMode: EnzymePlotMode = input.enzymePlotMode ?? 'mm';
  const activeNucleicPreset = allNucleic.find((p) => p.id === input.nucleicPresetId);
  const activeLipoprotein =
    LIPOPROTEINS_TABLE.find((l) => l.id === (input.lipoproteinId ?? 'ldl')) ?? LIPOPROTEINS_TABLE[2];

  const handleSelectEnzyme = (presetId: string) => {
    const preset = allEnzymes.find((p) => p.id === presetId) ?? ENZYME_PRESETS[0];
    onChange({
      ...input,
      enzymePresetId: preset.id,
      inhibitionType: preset.defaultInhibition,
      kiMmol: preset.ki,
      enzymePh: preset.optimalPh ?? 7.4,
      enzymeTempC: preset.optimalTempC ?? 37,
      substrateConcMmol: Number((preset.km * 2).toFixed(2)),
      inhibitorConcMmol: Number((preset.ki * 2).toFixed(2)),
    });
  };

  const handleSelectNucleicPreset = (presetId: string) => {
    const preset = allNucleic.find((p) => p.id === presetId) ?? NUCLEIC_PRESETS[0];
    onChange({
      ...input,
      nucleicPresetId: preset.id,
      dnaSequence: preset.sequence,
    });
  };

  const openModalForTopic = () => {
    setFormError(null);
    setCustomName('');
    if (input.topic === 'proteins') {
      setProfVal1(String(input.hbPh));
      setProfVal2(String(input.bpgMmol));
      setProfVal3(String(input.hbTempC));
    } else if (input.topic === 'lipids') {
      setProfVal1(String(input.chainLengthC));
      setProfVal2(String(input.unsatPct));
      setProfVal3(String(input.cholPct));
      setProfVal4(String(input.membraneTempC));
    } else if (input.topic === 'physio_buffer') {
      setProfVal1(String(input.pco2MmHg));
      setProfVal2(String(input.hco3MmolL));
    }
    setModalOpen(true);
  };

  const handleSubmitCustomCompound = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = customName.trim();
    if (!cleanName) {
      setFormError('Veuillez saisir un nom pour ce composé.');
      return;
    }

    if (input.topic === 'enzymology') {
      const vmax = Number(enzVmax);
      const km = Number(enzKm);
      const ki = Number(enzKi);
      if (!Number.isFinite(vmax) || vmax <= 0 || !Number.isFinite(km) || km <= 0 || !Number.isFinite(ki) || ki <= 0) {
        setFormError('Vmax, Km et Ki doivent être strictement positifs.');
        return;
      }
      const item: EnzymePreset = {
        id: `custom-enz-${Date.now()}`,
        name: cleanName,
        ecClass: 'Enzyme personnalisée',
        substrate: enzSubstrate.trim() || 'Substrat S',
        inhibitorExample: enzInhibitor.trim() || 'Inhibiteur I',
        cofactor: 'Cofacteur défini',
        vmax,
        km,
        ki,
        optimalPh: 7.4,
        optimalTempC: 37,
        defaultInhibition: enzInhibType,
        clinicalNote: `Système enzymatique personnalisé (${enzSubstrate.trim() || 'Substrat'} / ${enzInhibitor.trim() || 'Inhibiteur'}).`,
      };
      onAddEnzyme?.(item);
      onChange({
        ...input,
        enzymePresetId: item.id,
        inhibitionType: item.defaultInhibition,
        kiMmol: item.ki,
        substrateConcMmol: Number((item.km * 2).toFixed(2)),
        inhibitorConcMmol: Number((item.ki * 2).toFixed(2)),
      });
    } else if (input.topic === 'amino_acids') {
      const mw = Number(aaMw);
      const pka1 = Number(aaPka1);
      const pka2 = Number(aaPka2);
      const pkaRNum = aaPkaR.trim() ? Number(aaPkaR) : undefined;
      if (!Number.isFinite(mw) || mw <= 20 || !Number.isFinite(pka1) || pka1 < 0 || pka1 > 14 || !Number.isFinite(pka2) || pka2 < 0 || pka2 > 14) {
        setFormError('Vérifiez les valeurs de masse molaire et de pKa₁/pKa₂ (0–14).');
        return;
      }
      if (aaSideNature !== 'none' && (pkaRNum === undefined || !Number.isFinite(pkaRNum) || pkaRNum < 0 || pkaRNum > 14)) {
        setFormError('Veuillez saisir un pKaR valide (0–14) pour la chaîne latérale ionisable.');
        return;
      }
      const item: AminoAcidSpec = {
        id: `custom-aa-${Date.now()}`,
        name: cleanName,
        code3: (aaCode3.trim() || cleanName.slice(0, 3)).slice(0, 4),
        code1: (aaCode1.trim() || cleanName[0] || 'X').slice(0, 1).toUpperCase(),
        mw,
        pka1,
        pka2,
        pkaR: aaSideNature === 'none' ? undefined : pkaRNum,
        sideChainNature: aaSideNature === 'none' ? undefined : aaSideNature,
        polarity:
          aaSideNature === 'acidic'
            ? 'Acide (-)'
            : aaSideNature === 'basic'
              ? 'Basique (+)'
              : 'Polaire neutre',
      };
      onAddAminoAcid?.(item);
      onChange({ ...input, aminoAcidId: item.id });
    } else if (input.topic === 'carbohydrates') {
      const mw = Number(carbMw);
      const alphaPct = Math.min(100, Math.max(0, Number(carbAlphaPct) || 36));
      const eqRot = Number(carbEqRot);
      if (!Number.isFinite(mw) || mw <= 30 || !Number.isFinite(eqRot)) {
        setFormError('Vérifiez la masse molaire et le pouvoir rotatoire à l’équilibre.');
        return;
      }
      const item: CarbohydrateSpec = {
        id: `custom-carb-${Date.now()}`,
        name: cleanName,
        family: 'Aldohexose',
        formula: carbFormula.trim() || 'C₆H₁₂O₆',
        mw,
        isReducing: carbReducing,
        alphaPct,
        betaPct: carbReducing ? 100 - alphaPct : 0,
        alphaRotAlpha: Number((eqRot + 45).toFixed(1)),
        betaRotAlpha: Number((eqRot - 30).toFixed(1)),
        eqRotAlpha: eqRot,
        linkageNote: carbReducing
          ? `Ose / disaccharide réducteur personnalisé (${alphaPct} % α / ${100 - alphaPct} % β).`
          : 'Glucide bloqué non réducteur sans mutarotation.',
        clinicalNote: `Glucide ajouté par l’utilisateur (${carbFormula.trim() || 'C₆H₁₂O₆'}, MM ${mw} g/mol).`,
      };
      onAddCarb?.(item);
      onChange({ ...input, carbId: item.id });
    } else if (input.topic === 'metabolism') {
      const atpDirect = Number(pathAtp);
      const nadh = Number(pathNadh);
      const fadh2 = Number(pathFadh2);
      if (!Number.isFinite(atpDirect) || !Number.isFinite(nadh) || !Number.isFinite(fadh2)) {
        setFormError('Les bilans ATP, NADH et FADH₂ doivent être numériques.');
        return;
      }
      const item: MetabolicPathwaySpec = {
        id: `custom-path-${Date.now()}`,
        name: cleanName,
        compartment: pathCompartment.trim() || 'Cytosol / Mitochondrie',
        equation: pathEquation.trim() || `${cleanName} → ATP`,
        atpDirect,
        nadh,
        fadh2,
        requiresOxygen: pathO2,
        summary: `Voie métabolique ajoutée (${atpDirect} ATP directs, ${nadh} NADH, ${fadh2} FADH₂).`,
      };
      onAddPathway?.(item);
      onChange({ ...input, pathwayId: item.id });
    } else if (input.topic === 'nucleic_acids') {
      const seq = nucSequence.toUpperCase().replace(/[^ATGCU]/g, '').replace(/U/g, 'T');
      if (seq.length < 6) {
        setFormError('La séquence ADN doit contenir au moins 6 bases (A, T, G, C).');
        return;
      }
      const item: NucleicPreset = {
        id: `custom-nuc-${Date.now()}`,
        name: cleanName,
        sequence: seq,
        clinicalContext: nucContext.trim() || 'Séquence ajoutée par l’utilisateur.',
      };
      onAddNucleic?.(item);
      onChange({ ...input, nucleicPresetId: item.id, dnaSequence: item.sequence });
    } else if (input.topic === 'proteins') {
      const hbPh = Math.min(7.8, Math.max(6.9, Number(profVal1) || 7.4));
      const bpgMmol = Math.min(12, Math.max(1, Number(profVal2) || 5));
      const hbTempC = Math.min(42, Math.max(32, Number(profVal3) || 37));
      onChange({ ...input, hbPh, bpgMmol, hbTempC });
    } else if (input.topic === 'lipids') {
      const chainLengthC = Math.min(24, Math.max(12, Number(profVal1) || 16));
      const unsatPct = Math.min(80, Math.max(0, Number(profVal2) || 35));
      const cholPct = Math.min(45, Math.max(0, Number(profVal3) || 25));
      const membraneTempC = Math.min(45, Math.max(4, Number(profVal4) || 37));
      onChange({ ...input, chainLengthC, unsatPct, cholPct, membraneTempC });
    } else if (input.topic === 'physio_buffer') {
      const pco2MmHg = Math.min(80, Math.max(15, Number(profVal1) || 40));
      const hco3MmolL = Math.min(44, Math.max(8, Number(profVal2) || 24));
      onChange({ ...input, pco2MmHg, hco3MmolL });
    }

    setFormError(null);
    setModalOpen(false);
  };

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      data-testid="biochemistry-module"
    >
      {/* Left Column: 8 Symmetrical Topics + Controls */}
      <aside className="lg:col-span-5 xl:col-span-4 space-y-5">
        <div className="bg-[#111C18]/92 backdrop-blur-xs border border-[#1F322B] rounded-2xl p-5 space-y-4">
          <div>
            <h2 className="text-sm font-display font-bold text-[#F1F7F4]">
              Toute la Biochimie Pharmaceutique
            </h2>
            <p className="text-xs text-[#8FA89F] mt-0.5">
              22 chapitres modélisés : enzymologie, acides aminés, protéines/O₂/Ig, glucides, lipides, métabolisme/Calvin, génétique et pH sanguin.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {BIOCHEM_TOPICS.map(({ id, shortLabel, Icon }) => {
              const selected = input.topic === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`biochem-topic-${id}`}
                  aria-pressed={selected}
                  onClick={() => onChange({ ...input, topic: id })}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'bg-[#16B384] border-[#2DD4BF] text-[#031912] font-semibold'
                      : 'bg-[#0A120F] border-[#1D2F28] text-[#C5D6CF] hover:border-[#2C4A3E] hover:bg-[#0F1B17]'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${selected ? 'text-[#031912]' : 'text-[#2DD4BF]'}`}
                    aria-hidden={true}
                  />
                  <span className="truncate">{shortLabel}</span>
                </button>
              );
            })}
          </div>

          <hr className="border-[#1D2F28]" />

          {allowCustomCompounds && (
            <button
              type="button"
              data-testid="biochem-add-compound-btn"
              onClick={openModalForTopic}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#2DD4BF] bg-[#0F241D] hover:bg-[#143329] border border-[#235C48] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
              <span>Ajouter un composé</span>
            </button>
          )}

          {/* 1. ENZYMOLOGY CONTROLS */}
          {input.topic === 'enzymology' && (
            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <label htmlFor="bio-enzyme-select" className="block text-xs font-medium text-[#C5D6CF]">
                  Système enzymatique (Ch. 5–7)
                </label>
                <div className="flex items-center gap-2">
                  <select
                    id="bio-enzyme-select"
                    value={input.enzymePresetId}
                    onChange={(e) => handleSelectEnzyme(e.target.value)}
                    className="flex-1 min-w-0 px-3 py-2 text-xs font-medium text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                  >
                    {customEnzymes.length > 0 && (
                      <optgroup label="Composés ajoutés">
                        {customEnzymes.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="Enzymes du cours (EC 1–6)">
                      {ENZYME_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </optgroup>
                  </select>
                  {customEnzymes.some((p) => p.id === input.enzymePresetId) && onDeleteEnzyme && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteEnzyme(input.enzymePresetId);
                        handleSelectEnzyme(ENZYME_PRESETS[0].id);
                      }}
                      title="Supprimer ce composé"
                      className="p-2 text-rose-300 bg-[#0A120F] border border-[#1D2F28] hover:border-rose-500/40 rounded-xl cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                    </button>
                  )}
                </div>
                <div className="text-[11px] text-[#8FA89F] flex flex-wrap gap-x-2">
                  <span>{enz.preset.ecClass ?? 'Enzyme EC'}</span>
                  <span aria-hidden="true">·</span>
                  <span>Cofacteur : {enz.preset.cofactor ?? 'Standard'}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#C5D6CF]">Mode cinétique / inhibition</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'none', label: 'Sans inhibiteur' },
                      { id: 'competitive', label: 'Compétitive' },
                      { id: 'non_competitive', label: 'Non-compétitive' },
                      { id: 'uncompetitive', label: 'Incompétitive' },
                      { id: 'substrate_excess', label: 'Excès substrat' },
                    ] as { id: EnzymeInhibitionType; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChange({ ...input, inhibitionType: m.id })}
                      className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                        input.inhibitionType === m.id
                          ? 'bg-[#132A22] border-[#2DD4BF] text-[#2DD4BF]'
                          : 'bg-[#0A120F] border-[#1D2F28] text-[#8FA89F] hover:text-[#F1F7F4]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <ParameterSlider
                label="Concentration substrat [S]"
                value={input.substrateConcMmol}
                min={0.02}
                max={3.0}
                step={0.02}
                unit="mmol/L"
                decimals={2}
                onChange={(v) => onChange({ ...input, substrateConcMmol: v })}
              />

              {input.inhibitionType !== 'none' && input.inhibitionType !== 'substrate_excess' && (
                <>
                  <ParameterSlider
                    label="Concentration inhibiteur [I]"
                    value={input.inhibitorConcMmol}
                    min={0}
                    max={1.0}
                    step={0.01}
                    unit="mmol/L"
                    decimals={2}
                    onChange={(v) => onChange({ ...input, inhibitorConcMmol: v })}
                  />
                  <ParameterSlider
                    label="Constante d’inhibition (Ki)"
                    value={input.kiMmol}
                    min={0.005}
                    max={0.8}
                    step={0.005}
                    unit="mmol/L"
                    decimals={3}
                    onChange={(v) => onChange({ ...input, kiMmol: v })}
                  />
                </>
              )}

              <ParameterSlider
                label="Température (Arrhenius & dénaturation)"
                value={input.enzymeTempC ?? 37}
                min={10}
                max={70}
                step={1}
                unit="°C"
                decimals={0}
                onChange={(v) => onChange({ ...input, enzymeTempC: v })}
              />
              <ParameterSlider
                label={`pH du milieu (opt. ${(enz.preset.optimalPh ?? 7.4).toFixed(1)})`}
                value={input.enzymePh ?? enz.preset.optimalPh ?? 7.4}
                min={1.0}
                max={11.0}
                step={0.2}
                unit="pH"
                decimals={1}
                onChange={(v) => onChange({ ...input, enzymePh: v })}
              />
            </div>
          )}

          {/* 2. AMINO ACIDS & PEPTIDES CONTROLS */}
          {input.topic === 'amino_acids' && (
            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <label htmlFor="bio-aa-select" className="block text-xs font-medium text-[#C5D6CF]">
                  Acide aminé (20 standards + ajoutés)
                </label>
                <div className="flex items-center gap-2">
                  <select
                    id="bio-aa-select"
                    value={input.aminoAcidId}
                    onChange={(e) => onChange({ ...input, aminoAcidId: e.target.value })}
                    className="flex-1 min-w-0 px-3 py-2 text-xs font-medium text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                  >
                    {customAminoAcids.length > 0 && (
                      <optgroup label="Composés ajoutés">
                        {customAminoAcids.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name} ({a.code3} · {a.code1}) — {a.polarity}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="20 L-α-Aminoacides (Ch. 1)">
                      {AMINO_ACIDS_20.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} ({a.code3} · {a.code1}) — {a.polarity}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                  {customAminoAcids.some((a) => a.id === input.aminoAcidId) && onDeleteAminoAcid && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteAminoAcid(input.aminoAcidId);
                        onChange({ ...input, aminoAcidId: AMINO_ACIDS_20[0].id });
                      }}
                      title="Supprimer cet acide aminé"
                      className="p-2 text-rose-300 bg-[#0A120F] border border-[#1D2F28] hover:border-rose-500/40 rounded-xl cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                    </button>
                  )}
                </div>
              </div>

              <ParameterSlider
                label="pH du milieu / électrophorèse"
                value={input.aaPh}
                min={1.0}
                max={13.0}
                step={0.1}
                unit="pH"
                decimals={1}
                onChange={(v) => onChange({ ...input, aaPh: v })}
              />

              <div className="space-y-1.5">
                <label htmlFor="bio-peptide-input" className="block text-xs font-medium text-[#C5D6CF]">
                  Séquence peptidique (code 1 lettre)
                </label>
                <input
                  id="bio-peptide-input"
                  type="text"
                  value={input.peptideSequence ?? 'VHLTPVEK'}
                  onChange={(e) => onChange({ ...input, peptideSequence: e.target.value })}
                  placeholder="VHLTPVEK"
                  className="w-full px-3 py-2 text-xs font-mono uppercase text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="bio-rama-select" className="block text-xs font-medium text-[#C5D6CF]">
                  Structure secondaire (Angles Ramachandran)
                </label>
                <select
                  id="bio-rama-select"
                  value={input.ramachandranId ?? 'alpha_right'}
                  onChange={(e) => onChange({ ...input, ramachandranId: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-medium text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                >
                  {RAMACHANDRAN_PRESETS.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>

              <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3 text-xs space-y-1 font-mono tabular-nums">
                <div className="flex justify-between">
                  <span className="font-sans text-[#8FA89F]">pKa₁ / pKa₂</span>
                  <span className="text-[#F1F7F4]">{aaState.aa.pka1.toFixed(2)} / {aaState.aa.pka2.toFixed(2)}</span>
                </div>
                {aaState.aa.pkaR !== undefined && (
                  <div className="flex justify-between">
                    <span className="font-sans text-[#8FA89F]">pKaR (chaîne R)</span>
                    <span className="text-[#2DD4BF]">{aaState.aa.pkaR.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1 border-t border-[#1D2F28]">
                  <span className="font-sans text-[#8FA89F]">Devenir / Statut</span>
                  <span className="font-sans text-[#F1F7F4]">
                    {aaState.aa.metabolicFate ?? 'Glucogène'} · {aaState.aa.essential ? 'Essentiel' : 'Non ess.'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 3. PROTEINS, O2 & IMMUNOLOGY CONTROLS */}
          {input.topic === 'proteins' && (
            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#C5D6CF]">Variant d’Hémoglobine (Ch. 21)</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['HbA', 'HbF', 'HbS'] as HemoglobinVariant[]).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => onChange({ ...input, hbVariant: v })}
                      className={`px-2 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                        hbVariant === v
                          ? 'bg-[#132A22] border-[#2DD4BF] text-[#2DD4BF]'
                          : 'bg-[#0A120F] border-[#1D2F28] text-[#8FA89F] hover:text-[#F1F7F4]'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <ParameterSlider
                label="pH sanguin (Effet Bohr)"
                value={input.hbPh}
                min={6.9}
                max={7.8}
                step={0.05}
                unit="pH"
                decimals={2}
                onChange={(v) => onChange({ ...input, hbPh: v })}
              />
              <ParameterSlider
                label="Concentration 2,3-BPG érythrocytaire"
                value={input.bpgMmol}
                min={1.0}
                max={12.0}
                step={0.5}
                unit="mmol/L"
                decimals={1}
                onChange={(v) => onChange({ ...input, bpgMmol: v })}
              />
              <ParameterSlider
                label="Température tissulaire"
                value={input.hbTempC}
                min={32.0}
                max={42.0}
                step={0.5}
                unit="°C"
                decimals={1}
                onChange={(v) => onChange({ ...input, hbTempC: v })}
              />
            </div>
          )}

          {/* 4. CARBOHYDRATES & MUTAROTATION CONTROLS */}
          {input.topic === 'carbohydrates' && (
            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <label htmlFor="bio-carb-select" className="block text-xs font-medium text-[#C5D6CF]">
                  Glucide / Glycoconjugué (Ch. 3)
                </label>
                <div className="flex items-center gap-2">
                  <select
                    id="bio-carb-select"
                    value={input.carbId ?? 'd_glucose'}
                    onChange={(e) => onChange({ ...input, carbId: e.target.value })}
                    className="flex-1 min-w-0 px-3 py-2 text-xs font-medium text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                  >
                    {customCarbs.length > 0 && (
                      <optgroup label="Glucides ajoutés">
                        {customCarbs.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="Oses, Disaccharides & GAGs">
                      {CARBOHYDRATES_PRESETS.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </optgroup>
                  </select>
                  {customCarbs.some((c) => c.id === input.carbId) && onDeleteCarb && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteCarb(input.carbId!);
                        onChange({ ...input, carbId: CARBOHYDRATES_PRESETS[0].id });
                      }}
                      title="Supprimer ce glucide"
                      className="p-2 text-rose-300 bg-[#0A120F] border border-[#1D2F28] hover:border-rose-500/40 rounded-xl cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                    </button>
                  )}
                </div>
              </div>

              <ParameterSlider
                label="Temps après dissolution (mutarotation)"
                value={input.carbTimeMin ?? 30}
                min={0}
                max={120}
                step={5}
                unit="min"
                decimals={0}
                onChange={(v) => onChange({ ...input, carbTimeMin: v })}
              />
              <ParameterSlider
                label="Température de la solution"
                value={input.carbTempC ?? 25}
                min={5}
                max={50}
                step={1}
                unit="°C"
                decimals={0}
                onChange={(v) => onChange({ ...input, carbTempC: v })}
              />

              <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#8FA89F]">Famille / Formule</span>
                  <span className="font-mono text-[#F1F7F4]">{carbRes.spec.family} · {carbRes.spec.formula}</span>
                </div>
                <div className="text-[11px] text-[#9BB3AA] pt-1 border-t border-[#1D2F28]">
                  {carbRes.spec.linkageNote}
                </div>
              </div>
            </div>
          )}

          {/* 5. LIPIDS & MEMBRANES CONTROLS */}
          {input.topic === 'lipids' && (
            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#C5D6CF]">
                  Préréglages Acides Gras (Tableau 4.1)
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {FATTY_ACIDS_TABLE.map((fa) => (
                    <button
                      key={fa.id}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...input,
                          chainLengthC: fa.carbons,
                          unsatPct: fa.unsatProxyPct,
                        })
                      }
                      className="px-2 py-1.5 rounded-lg border border-[#1D2F28] bg-[#0A120F] hover:border-[#2DD4BF] text-left text-[11px] text-[#C5D6CF] cursor-pointer transition-colors"
                    >
                      <span className="font-mono font-semibold text-[#2DD4BF]">{fa.notation}</span>{' '}
                      <span className="truncate">{fa.name.replace('Acide ', '')}</span>
                    </button>
                  ))}
                </div>
              </div>

              <ParameterSlider
                label="Longueur de chaîne acyle"
                value={input.chainLengthC}
                min={12}
                max={24}
                step={2}
                unit="carbones"
                decimals={0}
                onChange={(v) => onChange({ ...input, chainLengthC: v })}
              />
              <ParameterSlider
                label="Proportion d’insaturations cis"
                value={input.unsatPct}
                min={0}
                max={80}
                step={5}
                unit="%"
                decimals={0}
                onChange={(v) => onChange({ ...input, unsatPct: v })}
              />
              <ParameterSlider
                label="Fraction molaire de Cholestérol"
                value={input.cholPct}
                min={0}
                max={45}
                step={5}
                unit="%"
                decimals={0}
                onChange={(v) => onChange({ ...input, cholPct: v })}
              />
              <ParameterSlider
                label="Température membranaire"
                value={input.membraneTempC}
                min={4}
                max={45}
                step={1}
                unit="°C"
                decimals={0}
                onChange={(v) => onChange({ ...input, membraneTempC: v })}
              />
            </div>
          )}

          {/* 6. METABOLISM & BIOENERGETICS CONTROLS */}
          {input.topic === 'metabolism' && (
            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <label htmlFor="bio-pathway-select" className="block text-xs font-medium text-[#C5D6CF]">
                  Voie métabolique (Ch. 8–14)
                </label>
                <div className="flex items-center gap-2">
                  <select
                    id="bio-pathway-select"
                    value={input.pathwayId}
                    onChange={(e) =>
                      onChange({ ...input, pathwayId: e.target.value as MetabolicPathwayId })
                    }
                    className="flex-1 min-w-0 px-3 py-2 text-xs font-medium text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                  >
                    {customPathways.length > 0 && (
                      <optgroup label="Voies ajoutées">
                        {customPathways.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="Voies métaboliques & Photosynthèse">
                      {METABOLIC_PATHWAYS.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </optgroup>
                  </select>
                  {customPathways.some((p) => p.id === input.pathwayId) && onDeletePathway && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeletePathway(input.pathwayId);
                        onChange({ ...input, pathwayId: METABOLIC_PATHWAYS[0].id });
                      }}
                      title="Supprimer cette voie"
                      className="p-2 text-rose-300 bg-[#0A120F] border border-[#1D2F28] hover:border-rose-500/40 rounded-xl cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#C5D6CF]">Navette NADH cytosolique (Ch. 12)</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChange({ ...input, shuttleType: 'malate_aspartate' })}
                    className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                      (input.shuttleType ?? 'malate_aspartate') === 'malate_aspartate'
                        ? 'bg-[#132A22] border-[#2DD4BF] text-[#2DD4BF]'
                        : 'bg-[#0A120F] border-[#1D2F28] text-[#8FA89F]'
                    }`}
                  >
                    Malate-Asp (32 ATP)
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange({ ...input, shuttleType: 'glycerol_3p' })}
                    className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                      input.shuttleType === 'glycerol_3p'
                        ? 'bg-[#132A22] border-[#2DD4BF] text-[#2DD4BF]'
                        : 'bg-[#0A120F] border-[#1D2F28] text-[#8FA89F]'
                    }`}
                  >
                    Glycérol-3-P (30 ATP)
                  </button>
                </div>
              </div>

              <ParameterSlider
                label="Disponibilité en O₂"
                value={input.oxygenPct}
                min={0}
                max={100}
                step={5}
                unit="%"
                decimals={0}
                onChange={(v) => onChange({ ...input, oxygenPct: v })}
              />
              <ParameterSlider
                label="[ATP] intracellulaire"
                value={input.atpMmol}
                min={0.5}
                max={10.0}
                step={0.5}
                unit="mmol/L"
                decimals={1}
                onChange={(v) => onChange({ ...input, atpMmol: v })}
              />
              <ParameterSlider
                label="[ADP] intracellulaire"
                value={input.adpMmol}
                min={0.1}
                max={4.0}
                step={0.1}
                unit="mmol/L"
                decimals={1}
                onChange={(v) => onChange({ ...input, adpMmol: v })}
              />
              <ParameterSlider
                label="[AMP] (Régulation Charge Énergétique)"
                value={input.ampMmol ?? 0.05}
                min={0.01}
                max={2.0}
                step={0.05}
                unit="mmol/L"
                decimals={2}
                onChange={(v) => onChange({ ...input, ampMmol: v })}
              />
              <ParameterSlider
                label="[Pi] phosphate inorganique"
                value={input.piMmol}
                min={0.5}
                max={12.0}
                step={0.5}
                unit="mmol/L"
                decimals={1}
                onChange={(v) => onChange({ ...input, piMmol: v })}
              />
            </div>
          )}

          {/* 7. NUCLEIC ACIDS & GENETICS CONTROLS */}
          {input.topic === 'nucleic_acids' && (
            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <label htmlFor="bio-nucleic-preset" className="block text-xs font-medium text-[#C5D6CF]">
                  Séquence modèle (ADN codant 5’→3’)
                </label>
                <div className="flex items-center gap-2">
                  <select
                    id="bio-nucleic-preset"
                    value={input.nucleicPresetId}
                    onChange={(e) => handleSelectNucleicPreset(e.target.value)}
                    className="flex-1 min-w-0 px-3 py-2 text-xs font-medium text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                  >
                    {customNucleic.length > 0 && (
                      <optgroup label="Séquences ajoutées">
                        {customNucleic.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="Séquences cliniques">
                      {NUCLEIC_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </optgroup>
                  </select>
                  {customNucleic.some((p) => p.id === input.nucleicPresetId) && onDeleteNucleic && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteNucleic(input.nucleicPresetId);
                        handleSelectNucleicPreset(NUCLEIC_PRESETS[0].id);
                      }}
                      title="Supprimer cette séquence"
                      className="p-2 text-rose-300 bg-[#0A120F] border border-[#1D2F28] hover:border-rose-500/40 rounded-xl cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#C5D6CF]">Conformation d’hélice (Tab. 2.3)</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['B', 'A', 'Z'] as const).map((form) => (
                    <button
                      key={form}
                      type="button"
                      onClick={() => onChange({ ...input, nucleicDnaForm: form })}
                      className={`px-2 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                        dnaForm === form
                          ? 'bg-[#132A22] border-[#2DD4BF] text-[#2DD4BF]'
                          : 'bg-[#0A120F] border-[#1D2F28] text-[#8FA89F] hover:text-[#F1F7F4]'
                      }`}
                    >
                      ADN-{form}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="bio-dna-input" className="block text-xs font-medium text-[#C5D6CF]">
                  Éditer la séquence ADN (bases A, T, G, C)
                </label>
                <textarea
                  id="bio-dna-input"
                  rows={3}
                  value={input.dnaSequence}
                  onChange={(e) => onChange({ ...input, dnaSequence: e.target.value })}
                  placeholder="ATGGTGCACCTGACTCCT..."
                  className="w-full px-3 py-2 text-xs font-mono uppercase text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                />
              </div>
            </div>
          )}

          {/* 8. PHYSIO BUFFER CONTROLS */}
          {input.topic === 'physio_buffer' && (
            <div className="space-y-3.5">
              <ParameterSlider
                label="Pression partielle pCO₂ (Poumon)"
                value={input.pco2MmHg}
                min={15}
                max={80}
                step={1}
                unit="mmHg"
                decimals={0}
                onChange={(v) => onChange({ ...input, pco2MmHg: v })}
              />
              <ParameterSlider
                label="Bicarbonates [HCO₃⁻] (Rein)"
                value={input.hco3MmolL}
                min={8}
                max={44}
                step={1}
                unit="mmol/L"
                decimals={0}
                onChange={(v) => onChange({ ...input, hco3MmolL: v })}
              />
            </div>
          )}
        </div>
      </aside>

      {/* Right Column: KPI Summary + Visualizations + Textbook Modules */}
      <div className="lg:col-span-7 xl:col-span-8 space-y-6">
        {/* TOP KPI ROWS */}
        {input.topic === 'enzymology' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <RadialKpiCard
              label="Vitesse actuelle v₀"
              value={enz.vCurrent.toFixed(1).replace('.', ',')}
              unit="µmol/min"
              subtitle={`Basale : ${enz.vBasal.toFixed(1).replace('.', ',')} · ${enz.preset.kcatOverKm ?? 'MM'}`}
              progressPct={(enz.vCurrent / Math.max(1, enz.preset.vmax)) * 100}
              highlight
              ringColor="#2DD4BF"
            />
            <RadialKpiCard
              label="Km apparent"
              value={enz.kmApp.toFixed(3).replace('.', ',')}
              unit="mmol/L"
              subtitle={`Vmax app : ${enz.vmaxApp.toFixed(1).replace('.', ',')} µmol/min`}
              progressPct={Math.min(100, (enz.preset.km / Math.max(0.001, enz.kmApp)) * 75)}
              ringColor="#38BDF8"
            />
            <RadialKpiCard
              label="Inhibition / Facteur T°·pH"
              value={enz.inhibitionPct.toFixed(1).replace('.', ',')}
              unit="%"
              subtitle={`LB : -1/Km=${enz.lbXIntercept} · T°×pH=${(enz.tempFactor * enz.phFactor).toFixed(2)}`}
              progressPct={enz.inhibitionPct}
              ringColor={enz.inhibitionPct > 50 ? '#FB7185' : '#A3E635'}
            />
          </div>
        )}

        {input.topic === 'amino_acids' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <RadialKpiCard
              label="Point isoélectrique (pI)"
              value={aaState.pI.toFixed(2).replace('.', ',')}
              unit="pH"
              subtitle={`${aaState.aa.name} (${aaState.aa.code3})`}
              progressPct={(aaState.pI / 14) * 100}
              highlight
              ringColor="#2DD4BF"
            />
            <RadialKpiCard
              label={`Charge nette Z (pH ${input.aaPh.toFixed(1)})`}
              value={(aaState.netCharge > 0 ? '+' : '') + aaState.netCharge.toFixed(2).replace('.', ',')}
              subtitle={aaState.dominantSpecies}
              progressPct={Math.min(100, Math.abs(aaState.netCharge) * 45 + 10)}
              ringColor={aaState.netCharge >= 0 ? '#38BDF8' : '#FB7185'}
            />
            <RadialKpiCard
              label="Peptide analysé"
              value={peptideRes.mwDa.toFixed(0)}
              unit="Da"
              subtitle={`pI=${peptideRes.peptidePi.toFixed(2)} · Z=${peptideRes.netCharge > 0 ? '+' : ''}${peptideRes.netCharge}`}
              progressPct={Math.min(100, peptideRes.lengthAa * 8)}
              ringColor="#A3E635"
            />
          </div>
        )}

        {input.topic === 'proteins' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <RadialKpiCard
              label={`P₅₀ ${hb.variant}`}
              value={hb.p50MmHg.toFixed(1).replace('.', ',')}
              unit="mmHg"
              subtitle={`Réf. HbA : 26,8 mmHg · nH = ${hb.hillN}`}
              progressPct={Math.min(100, (hb.p50MmHg / 55) * 100)}
              highlight
              ringColor="#2DD4BF"
            />
            <RadialKpiCard
              label="Saturation Artérielle SaO₂"
              value={hb.saO2Pct.toFixed(1).replace('.', ',')}
              unit="%"
              subtitle={`À pO₂ = 100 mmHg · SvO₂ = ${hb.svO2Pct} %`}
              progressPct={hb.saO2Pct}
              ringColor="#38BDF8"
            />
            <RadialKpiCard
              label="O₂ cédé aux tissus"
              value={hb.o2DeliveredPct.toFixed(1).replace('.', ',')}
              unit="%"
              subtitle="Δ(SaO₂ − SvO₂) entre 100 et 40 mmHg"
              progressPct={Math.min(100, hb.o2DeliveredPct * 1.8)}
              ringColor="#A3E635"
            />
          </div>
        )}

        {input.topic === 'carbohydrates' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <RadialKpiCard
              label="Pouvoir rotatoire [α]D"
              value={`${carbRes.currentOpticalRot > 0 ? '+' : ''}${carbRes.currentOpticalRot.toFixed(1).replace('.', ',')}`}
              unit="°"
              subtitle={`Équilibre : ${carbRes.spec.eqRotAlpha > 0 ? '+' : ''}${carbRes.spec.eqRotAlpha}°`}
              progressPct={Math.min(100, Math.abs(carbRes.currentOpticalRot) * 0.5 + 15)}
              highlight
              ringColor="#2DD4BF"
            />
            <RadialKpiCard
              label="Anomères à l’équilibre"
              value={`${carbRes.spec.alphaPct}/${carbRes.spec.betaPct}`}
              unit="% α/β"
              subtitle={carbRes.anomericRatioLabel}
              progressPct={carbRes.spec.betaPct || 100}
              ringColor="#38BDF8"
            />
            <RadialKpiCard
              label="Pouvoir réducteur"
              value={carbRes.spec.isReducing ? 'Fehling +' : 'Non réd.'}
              subtitle={carbRes.spec.isReducing ? 'Précipité Cu₂O rouge' : 'Anomère bloqué'}
              progressPct={carbRes.spec.isReducing ? 100 : 25}
              ringColor={carbRes.spec.isReducing ? '#A3E635' : '#FB7185'}
            />
          </div>
        )}

        {input.topic === 'lipids' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <RadialKpiCard
              label="Température de transition Tm"
              value={lipids.tmC.toFixed(1).replace('.', ',')}
              unit="°C"
              subtitle={lipids.stateLabel}
              progressPct={Math.min(100, Math.max(8, ((lipids.tmC + 10) / 70) * 100))}
              highlight
              ringColor="#2DD4BF"
            />
            <RadialKpiCard
              label="Indice de fluidité"
              value={lipids.fluidityIndex.toFixed(0)}
              unit="%"
              subtitle={`Perméabilité rel. : ${lipids.permeabilityRel} %`}
              progressPct={lipids.fluidityIndex}
              ringColor="#38BDF8"
            />
            <RadialKpiCard
              label="Indice d’iode (Ii)"
              value={lipids.iodineIndex.toFixed(1).replace('.', ',')}
              unit="g I₂/100g"
              subtitle={`Ind. Saponif. ≈ ${lipids.saponificationIndex} mg KOH/g`}
              progressPct={Math.min(100, (lipids.iodineIndex / 120) * 100)}
              ringColor="#A3E635"
            />
          </div>
        )}

        {input.topic === 'metabolism' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <RadialKpiCard
              label="Bilan ATP net"
              value={bio.totalAtpYield.toFixed(1).replace('.', ',')}
              unit="ATP"
              subtitle={`Direct: ${bio.atpDirect} · NADH/FADH₂: ${(bio.atpFromNadh + bio.atpFromFadh2).toFixed(1)}`}
              progressPct={Math.min(100, (Math.abs(bio.totalAtpYield) / 106) * 100 + 12)}
              highlight
              ringColor={bio.totalAtpYield >= 0 ? '#2DD4BF' : '#FBBF24'}
            />
            <RadialKpiCard
              label="Charge énergétique (CE)"
              value={bio.energyCharge.toFixed(2).replace('.', ',')}
              subtitle={bio.energyChargeStatus}
              progressPct={bio.energyCharge * 100}
              ringColor="#38BDF8"
            />
            <RadialKpiCard
              label="ΔG’ hydrolyse ATP"
              value={bio.deltaGAtpKjMol.toFixed(1).replace('.', ',')}
              unit="kJ/mol"
              subtitle={`Total : ${bio.totalCapturedKjMol.toFixed(0)} kJ/mol`}
              progressPct={Math.min(100, (Math.abs(bio.deltaGAtpKjMol) / 65) * 100)}
              ringColor="#A3E635"
            />
          </div>
        )}

        {input.topic === 'nucleic_acids' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <RadialKpiCard
              label="Contenu % GC"
              value={nucleic.gcPct.toFixed(1).replace('.', ',')}
              unit="%"
              subtitle={`A=${nucleic.chargaff.aPct}% · T=${nucleic.chargaff.tPct}% · G=${nucleic.chargaff.gPct}% · C=${nucleic.chargaff.cPct}%`}
              progressPct={nucleic.gcPct}
              highlight
              ringColor="#2DD4BF"
            />
            <RadialKpiCard
              label={`Température fusion Tm (ADN-${dnaForm})`}
              value={nucleic.tmC.toFixed(1).replace('.', ',')}
              unit="°C"
              subtitle={`L = ${nucleic.helixLengthNm} nm · ${nucleic.mwKda} kDa`}
              progressPct={Math.min(100, nucleic.tmC)}
              ringColor="#38BDF8"
            />
            <RadialKpiCard
              label="Peptide traduit"
              value={String(nucleic.peptide3Letter.length)}
              unit="résidus"
              subtitle={`Coût traduction ≈ ${nucleic.translationCostAtpEq} ATP/GTP`}
              progressPct={Math.min(100, nucleic.peptide3Letter.length * 6 + 10)}
              ringColor="#A3E635"
            />
          </div>
        )}

        {input.topic === 'physio_buffer' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <RadialKpiCard
              label="pH sanguin artériel"
              value={bloodGas.bloodPh.toFixed(2).replace('.', ',')}
              subtitle="Norme : 7,35 – 7,45"
              progressPct={Math.min(100, Math.max(8, ((bloodGas.bloodPh - 6.8) / 1.0) * 100))}
              highlight
              ringColor={
                bloodGas.status === 'normal'
                  ? '#2DD4BF'
                  : bloodGas.status === 'warning'
                    ? '#FBBF24'
                    : '#FB7185'
              }
            />
            <RadialKpiCard
              label="Rapport [HCO₃⁻] / [H₂CO₃]"
              value={`${bloodGas.ratioBaseAcid.toFixed(1).replace('.', ',')}`}
              unit=": 1"
              subtitle={`[H₂CO₃] dissous = ${bloodGas.h2co3MmolL} mmol/L`}
              progressPct={Math.min(100, (bloodGas.ratioBaseAcid / 35) * 100)}
              ringColor="#38BDF8"
            />
            <RadialKpiCard
              label="Interprétation clinique"
              value={bloodGas.status === 'normal' ? 'Normal' : bloodGas.status === 'warning' ? 'Déséquilibre' : 'Critique'}
              subtitle={bloodGas.disorderLabel}
              progressPct={bloodGas.status === 'normal' ? 100 : bloodGas.status === 'warning' ? 55 : 22}
              ringColor={
                bloodGas.status === 'normal'
                  ? '#2DD4BF'
                  : bloodGas.status === 'warning'
                    ? '#FBBF24'
                    : '#FB7185'
              }
            />
          </div>
        )}

        {/* MAIN VISUALIZATION PANEL */}
        <section className="bg-[#111C18]/92 backdrop-blur-xs border border-[#1F322B] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-display font-bold text-[#F1F7F4]">
                {activeTopicMeta.title}
              </h3>
              <p className="text-xs text-[#8FA89F] mt-0.5">
                {input.topic === 'enzymology' && enz.preset.clinicalNote}
                {input.topic === 'amino_acids' &&
                  `Courbe de titrage électrostatique Z = f(pH) pour ${aaState.aa.name} (pI = ${aaState.pI.toFixed(2)}) · ${aaState.migration}.`}
                {input.topic === 'proteins' && `${hb.variantNote} (${hb.affinityShiftLabel}).`}
                {input.topic === 'carbohydrates' && carbRes.spec.clinicalNote}
                {input.topic === 'lipids' &&
                  `Transition thermique de phase membranaire et fluidité de la bicouche (${lipids.stateLabel}).`}
                {input.topic === 'metabolism' && bio.pathway.summary}
                {input.topic === 'nucleic_acids' &&
                  (activeNucleicPreset?.clinicalContext ??
                    'Transcription ADN → ARNm (5’→3’) et traduction selon le code génétique universel.')}
                {input.topic === 'physio_buffer' && bloodGas.compensationNote}
              </p>
            </div>
            <button
              type="button"
              onClick={openPaletteModal}
              title="Personnaliser les couleurs des graphiques"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#C5D6CF] hover:text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] hover:border-[#2E4B3F] rounded-xl cursor-pointer whitespace-nowrap shrink-0"
            >
              <Palette className="w-3.5 h-3.5 text-[#2DD4BF]" aria-hidden={true} />
              <span>Couleurs des courbes</span>
            </button>
          </div>

          {/* 1. ENZYMOLOGY VISUALIZATION + COENZYMES */}
          {input.topic === 'enzymology' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5 bg-[#0A120F] p-1 rounded-xl border border-[#1D2F28] w-fit">
                {(
                  [
                    { id: 'mm', label: 'Michaelis-Menten' },
                    { id: 'lb', label: 'Lineweaver-Burk' },
                    { id: 'eh', label: 'Eadie-Hofstee' },
                    { id: 'temp_ph', label: 'Arrhenius T°' },
                  ] as { id: EnzymePlotMode; label: string }[]
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onChange({ ...input, enzymePlotMode: mode.id })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                      enzPlotMode === mode.id
                        ? 'bg-[#16B384] text-[#031912] font-semibold'
                        : 'text-[#8FA89F] hover:text-[#F1F7F4]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {enzPlotMode === 'mm' ? (
                    <LineChart data={enz.curve} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                      <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" />
                      <XAxis dataKey="s" stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: '[S] (mmol/L)', position: 'insideBottom', offset: -4, fill: axis.tickFill, fontSize: 11 }} />
                      <YAxis stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: 'v₀ (µmol/min)', angle: -90, position: 'insideLeft', fill: axis.tickFill, fontSize: 11 }} />
                      <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Line type="monotone" dataKey="vBasal" name="Sans inhibiteur" stroke={colors.secondary} strokeWidth={strokeWidth(2)} dot={false} />
                      <Line type="monotone" dataKey="vInhibited" name="Courbe simulée" stroke={colors.primary} strokeWidth={strokeWidth(2.5)} dot={false} />
                    </LineChart>
                  ) : enzPlotMode === 'lb' ? (
                    <LineChart data={enz.lbCurve} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                      <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" />
                      <XAxis dataKey="invS" stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: '1 / [S] (mM⁻¹)', position: 'insideBottom', offset: -4, fill: axis.tickFill, fontSize: 11 }} />
                      <YAxis stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: '1 / v₀', angle: -90, position: 'insideLeft', fill: axis.tickFill, fontSize: 11 }} />
                      <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Line type="monotone" dataKey="invVBasal" name="Basal (1/v₀)" stroke={colors.secondary} strokeWidth={strokeWidth(2)} />
                      <Line type="monotone" dataKey="invVInhibited" name="Inhibé (1/v₀)" stroke={colors.primary} strokeWidth={strokeWidth(2.5)} />
                    </LineChart>
                  ) : enzPlotMode === 'eh' ? (
                    <LineChart data={enz.ehCurve} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                      <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" />
                      <XAxis dataKey="vOverS" stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: 'v₀ / [S]', position: 'insideBottom', offset: -4, fill: axis.tickFill, fontSize: 11 }} />
                      <YAxis stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: 'v₀ (µmol/min)', angle: -90, position: 'insideLeft', fill: axis.tickFill, fontSize: 11 }} />
                      <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Line type="monotone" dataKey="vBasal" name="Basal (Eadie-Hofstee)" stroke={colors.secondary} strokeWidth={strokeWidth(2)} />
                      <Line type="monotone" dataKey="vInhibited" name="Inhibé (pente = −Km app)" stroke={colors.primary} strokeWidth={strokeWidth(2.5)} />
                    </LineChart>
                  ) : (
                    <LineChart data={enz.tempPhCurve} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                      <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" />
                      <XAxis dataKey="tempC" stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: 'Température (°C)', position: 'insideBottom', offset: -4, fill: axis.tickFill, fontSize: 11 }} />
                      <YAxis stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: 'Activité relative (%)', angle: -90, position: 'insideLeft', fill: axis.tickFill, fontSize: 11 }} />
                      <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                      <ReferenceLine x={input.enzymeTempC ?? 37} stroke={colors.marker} strokeDasharray="3 3" />
                      <Line type="monotone" dataKey="relActivityPct" name="Arrhenius puis dénaturation thermique" stroke={colors.tertiary} strokeWidth={strokeWidth(2.5)} dot={false} />
                    </LineChart>
                  )}
                </ResponsiveContainer>
              </div>

              {/* Tableau 6.3 Coenzymes & Vitamines */}
              <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3 space-y-2">
                <div className="text-xs font-semibold text-[#F1F7F4]">
                  Coenzymes & Vitamines associés à la catalyse (Ch. 6)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  {COENZYMES_TABLE.map((c) => (
                    <div key={c.coenzyme} className="border border-[#1D2F28] rounded-lg p-2 bg-[#111C18]/60">
                      <div className="font-semibold text-[#2DD4BF]">
                        {c.coenzyme} <span className="text-[#8FA89F] font-normal">· {c.vitamin}</span>
                      </div>
                      <div className="text-[#C5D6CF]">{c.reactionType}</div>
                      <div className="text-[#8FA89F]">Carence : {c.deficiency}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. AMINO ACIDS, PEPTIDES & RAMACHANDRAN */}
          {input.topic === 'amino_acids' && (
            <div className="space-y-4">
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={aaState.chargeCurve} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                    <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" />
                    <XAxis dataKey="ph" stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: 'pH', position: 'insideBottom', offset: -4, fill: axis.tickFill, fontSize: 11 }} />
                    <YAxis stroke={axis.axisStroke} domain={[-2.2, 2.2]} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: 'Charge nette Z', angle: -90, position: 'insideLeft', fill: axis.tickFill, fontSize: 11 }} />
                    <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                    <ReferenceLine y={0} stroke={axis.axisStroke} strokeDasharray="4 4" />
                    <ReferenceLine x={Number(input.aaPh.toFixed(1))} stroke={colors.marker} strokeDasharray="3 3" />
                    <Line type="monotone" dataKey="charge" name="Charge nette Z" stroke={colors.primary} strokeWidth={strokeWidth(2.5)} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3 space-y-1.5 font-mono tabular-nums">
                  <div className="font-sans font-semibold text-[#2DD4BF]">
                    Peptide & Liaison Peptidique ({peptideRes.cleanedSequence})
                  </div>
                  <div className="flex justify-between text-[#C5D6CF]">
                    <span className="font-sans text-[#8FA89F]">Longueur / Masse molaire</span>
                    <span>{peptideRes.lengthAa} AA · {peptideRes.mwDa} Da</span>
                  </div>
                  <div className="flex justify-between text-[#C5D6CF]">
                    <span className="font-sans text-[#8FA89F]">Dipôle hélice α / ε₂₈₀</span>
                    <span>{peptideRes.alphaHelixDipoleDebye} D · {peptideRes.a280Extinction} M⁻¹·cm⁻¹</span>
                  </div>
                  <div className="font-sans text-[11px] text-[#8FA89F] pt-1 border-t border-[#1D2F28]">
                    Géométrie plane rigide : C–N = 1,33 Å (40 % double liaison), C=O = 1,23 Å, ω = 180°.
                  </div>
                </div>

                <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3 space-y-1.5 font-mono tabular-nums">
                  <div className="font-sans font-semibold text-[#2DD4BF]">
                    Ramachandran — {activeRama.name}
                  </div>
                  <div className="flex justify-between text-[#C5D6CF]">
                    <span className="font-sans text-[#8FA89F]">Angles (Φ, Ψ, ω)</span>
                    <span>{activeRama.phiDeg}° / {activeRama.psiDeg}° / {activeRama.omegaDeg}°</span>
                  </div>
                  <div className="flex justify-between text-[#C5D6CF]">
                    <span className="font-sans text-[#8FA89F]">Résidus/tour · Pas</span>
                    <span>{activeRama.resPerTurn} · {activeRama.pitchA} Å ({activeRama.risePerResA} Å/rés)</span>
                  </div>
                  <div className="font-sans text-[11px] text-[#8FA89F] pt-1 border-t border-[#1D2F28]">
                    {activeRama.notes}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. PROTEINS, O2 TRANSPORT & IMMUNE SYSTEM (Ch. 1, 21, 22) */}
          {input.topic === 'proteins' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5 bg-[#0A120F] p-1 rounded-xl border border-[#1D2F28] w-fit">
                {(
                  [
                    { id: 'oxygen', label: 'Courbe O₂ (Hb/Mb)' },
                    { id: 'allostery', label: 'Diagramme de Hill (MWC)' },
                    { id: 'immunity', label: 'Système Immunitaire (Ig)' },
                  ] as { id: ProteinSubView; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onChange({ ...input, proteinSubView: tab.id })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                      proteinSubView === tab.id
                        ? 'bg-[#16B384] text-[#031912] font-semibold'
                        : 'text-[#8FA89F] hover:text-[#F1F7F4]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {proteinSubView === 'oxygen' && (
                <div className="h-[270px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={hb.curve} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                      <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" />
                      <XAxis dataKey="po2" stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: 'pO₂ (mmHg)', position: 'insideBottom', offset: -4, fill: axis.tickFill, fontSize: 11 }} />
                      <YAxis stroke={axis.axisStroke} domain={[0, 100]} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: 'Saturation Y (%)', angle: -90, position: 'insideLeft', fill: axis.tickFill, fontSize: 11 }} />
                      <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Line type="monotone" dataKey="myoglobin" name="Myoglobine (n=1)" stroke={colors.tertiary} strokeWidth={strokeWidth(2)} dot={false} />
                      <Line type="monotone" dataKey="hbBasal" name="HbA basale" stroke={colors.secondary} strokeDasharray="4 4" strokeWidth={strokeWidth(2)} dot={false} />
                      <Line type="monotone" dataKey="hbCurrent" name={`${hb.variant} simulée`} stroke={colors.primary} strokeWidth={strokeWidth(2.5)} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              {proteinSubView === 'allostery' && (
                <div className="h-[270px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={hb.hillPlot} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                      <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" />
                      <XAxis dataKey="logPo2" stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: 'log₁₀(pO₂)', position: 'insideBottom', offset: -4, fill: axis.tickFill, fontSize: 11 }} />
                      <YAxis stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: 'log₁₀[Y/(1−Y)]', angle: -90, position: 'insideLeft', fill: axis.tickFill, fontSize: 11 }} />
                      <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <ReferenceLine y={0} stroke={axis.axisStroke} strokeDasharray="4 4" />
                      <Line type="monotone" dataKey="logRatioMb" name="Myoglobine (pente n=1)" stroke={colors.tertiary} strokeWidth={strokeWidth(2)} />
                      <Line type="monotone" dataKey="logRatioHb" name={`${hb.variant} (pente nH=${hb.hillN})`} stroke={colors.primary} strokeWidth={strokeWidth(2.5)} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              {proteinSubView === 'immunity' && (
                <div className="space-y-3">
                  <div className="overflow-x-auto bg-[#0A120F] border border-[#1D2F28] rounded-xl">
                    <table className="w-full text-left text-[11px]">
                      <thead className="border-b border-[#1D2F28] text-[#8FA89F]">
                        <tr>
                          <th className="py-2 px-3">Classe</th>
                          <th className="py-2 px-3">Structure</th>
                          <th className="py-2 px-3 font-mono">MM (kDa)</th>
                          <th className="py-2 px-3 font-mono">Taux (g/L)</th>
                          <th className="py-2 px-3">Complément / Placenta</th>
                          <th className="py-2 px-3">Fonction (Ch. 22)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1D2F28]/60 text-[#C5D6CF]">
                        {IMMUNOGLOBULIN_CLASSES.map((ig) => (
                          <tr key={ig.cls}>
                            <td className="py-2 px-3 font-semibold text-[#2DD4BF] whitespace-nowrap">{ig.cls}</td>
                            <td className="py-2 px-3">{ig.structure}</td>
                            <td className="py-2 px-3 font-mono tabular-nums">{ig.mwKda}</td>
                            <td className="py-2 px-3 font-mono tabular-nums">{ig.serumGL}</td>
                            <td className="py-2 px-3">{ig.complement} · {ig.placenta}</td>
                            <td className="py-2 px-3">{ig.role}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2.5">
                      <div className="font-semibold text-[#2DD4BF]">Présentation CMH-I / CMH-II & DC1/DC2</div>
                      <div className="text-[#8FA89F]">
                        DC1 → TH1 (immunité cellulaire T CD8⁺ perforine/granzymes sur CMH-I) ; DC2 → TH2 (immunité humorale B sur CMH-II CD4⁺).
                      </div>
                    </div>
                    <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2.5">
                      <div className="font-semibold text-[#2DD4BF]">Réarrangements V(D)J & Gammapathies</div>
                      <div className="text-[#8FA89F]">
                        Hypermutation somatique sur CDR1–3 (paratope Fab). Myélome de Kahler (pic IgG/IgA, chaînes Bence-Jones) & Waldenström (IgM).
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2.5">
                  <div className="font-semibold text-[#2DD4BF]">1. Primaire</div>
                  <div className="text-[#8FA89F]">Séquence peptidique covalente</div>
                </div>
                <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2.5">
                  <div className="font-semibold text-[#2DD4BF]">2. Secondaire</div>
                  <div className="text-[#8FA89F]">Hélices α, feuillets β & coudes</div>
                </div>
                <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2.5">
                  <div className="font-semibold text-[#2DD4BF]">3. Tertiaire</div>
                  <div className="text-[#8FA89F]">Repliement 3D (S-S, chaperonines)</div>
                </div>
                <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2.5">
                  <div className="font-semibold text-[#2DD4BF]">4. Quaternaire</div>
                  <div className="text-[#8FA89F]">Allostérie MWC (T₀ ↔ R₀, c=KR/KT)</div>
                </div>
              </div>
            </div>
          )}

          {/* 4. CARBOHYDRATES & MUTAROTATION */}
          {input.topic === 'carbohydrates' && (
            <div className="space-y-4">
              <div className="h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={carbRes.mutarotationCurve} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                    <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" />
                    <XAxis dataKey="timeMin" stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: 'Temps (min)', position: 'insideBottom', offset: -4, fill: axis.tickFill, fontSize: 11 }} />
                    <YAxis stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: '[α]D (°)', angle: -90, position: 'insideLeft', fill: axis.tickFill, fontSize: 11 }} />
                    <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <ReferenceLine x={input.carbTimeMin ?? 30} stroke={colors.marker} strokeDasharray="3 3" />
                    <Line type="monotone" dataKey="fromAlphaDeg" name="Départ anomère α pur" stroke={colors.primary} strokeWidth={strokeWidth(2.5)} dot={false} />
                    <Line type="monotone" dataKey="fromBetaDeg" name="Départ anomère β pur" stroke={colors.secondary} strokeWidth={strokeWidth(2)} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2.5">
                  <div className="font-semibold text-[#2DD4BF]">Fehling (Cu²⁺)</div>
                  <div className="text-[#8FA89F]">{carbRes.fehlingResult}</div>
                </div>
                <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2.5">
                  <div className="font-semibold text-[#2DD4BF]">O- & N-Glycanes</div>
                  <div className="text-[#8FA89F]">O-glycosylation (Ser/Thr) vs N-glycosylation (Asn-X-Ser/Thr, cœur chitobiose).</div>
                </div>
                <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2.5">
                  <div className="font-semibold text-[#2DD4BF]">Protéoglycanes & LPS</div>
                  <div className="text-[#8FA89F]">Pont Gal-Gal-Xyl-Ser (GAGs) ; Lipide A + antigène O des bactéries Gram−.</div>
                </div>
              </div>
            </div>
          )}

          {/* 5. LIPIDS, MEMBRANES & LIPOPROTEINS */}
          {input.topic === 'lipids' && (
            <div className="space-y-4">
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={lipids.thermalCurve} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                    <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" />
                    <XAxis dataKey="temp" stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: 'Température (°C)', position: 'insideBottom', offset: -4, fill: axis.tickFill, fontSize: 11 }} />
                    <YAxis stroke={axis.axisStroke} domain={[0, 100]} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: 'Fluidité (%)', angle: -90, position: 'insideLeft', fill: axis.tickFill, fontSize: 11 }} />
                    <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                    <ReferenceLine x={input.membraneTempC} stroke={colors.marker} strokeDasharray="3 3" />
                    <Line type="monotone" dataKey="fluidity" name="Fluidité bicouche (%)" stroke={colors.primary} strokeWidth={strokeWidth(2.5)} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#F1F7F4]">
                    Lipoprotéines Plasmatiques (Tableau 17.1) & Cibles Lipidiques
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {LIPOPROTEINS_TABLE.map((lp) => (
                      <button
                        key={lp.id}
                        type="button"
                        onClick={() => onChange({ ...input, lipoproteinId: lp.id })}
                        className={`px-2 py-1 rounded-lg border text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                          activeLipoprotein.id === lp.id
                            ? 'bg-[#16B384] border-[#2DD4BF] text-[#031912] font-semibold'
                            : 'bg-[#111C18] border-[#1D2F28] text-[#C5D6CF]'
                        }`}
                      >
                        {lp.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-[#C5D6CF]">
                  <div>
                    <span className="text-[#8FA89F]">Densité / Diamètre :</span>{' '}
                    <span className="font-mono">{activeLipoprotein.densityGml} · {activeLipoprotein.diameterNm} nm</span>
                  </div>
                  <div>
                    <span className="text-[#8FA89F]">Apoprotéines :</span>{' '}
                    <span className="font-semibold text-[#2DD4BF]">{activeLipoprotein.apoproteins}</span>
                  </div>
                  <div>{activeLipoprotein.role}</div>
                </div>
                <div className="text-[11px] text-[#8FA89F] pt-1.5 border-t border-[#1D2F28]">
                  Pharmacologie (Ch. 17) : Statines inhibant l’HMG-CoA réductase · AINS (aspirine, ibuprofène) inhibant COX-1/COX-2 (prostaglandines & TXA₂) · Vitamines liposolubles A, D (calcitriol), E, K.
                </div>
              </div>
            </div>
          )}

          {/* 6. METABOLISM, RESPIRATORY CHAIN & CALVIN */}
          {input.topic === 'metabolism' && (
            <div className="space-y-4">
              <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl px-4 py-2.5 text-xs font-mono text-[#2DD4BF]">
                {bio.pathway.equation}
              </div>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bio.breakdownChart} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                    <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" />
                    <XAxis dataKey="source" stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} />
                    <YAxis stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} />
                    <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                    <Bar dataKey="atp" name="Équivalents ATP" fill={colors.primary} radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                {RESPIRATORY_COMPLEXES_TABLE.map((rc) => (
                  <div key={rc.name} className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2.5">
                    <div className="flex justify-between font-semibold text-[#2DD4BF]">
                      <span>{rc.name}</span>
                      <span className="font-mono">{rc.protonsPumped} H⁺ · {rc.deltaG0Kj} kJ</span>
                    </div>
                    <div className="text-[#C5D6CF]">{rc.prostheticGroups}</div>
                    <div className="text-[#8FA89F]">Inhibiteurs : {rc.inhibitors}</div>
                  </div>
                ))}
              </div>
              <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2.5 text-[11px] text-[#9BB3AA]">
                Intégration hormonale (Ch. 14) : Insuline (état nourri, active glycogène synthase, PFK2 & ACC) vs Glucagon / Adrénaline (jeûne/stress via AMPc–PKA, active glycogène phosphorylase & lipase hormono-sensible). Photosynthèse (Ch. 13) : PS II P₆₈₀ → Cyt b₆f → PS I P₇₀₀ (ΔpH = 3) puis Rubisco (Calvin).
              </div>
            </div>
          )}

          {/* 7. NUCLEIC ACIDS, DNA FORMS & TRANSLATION */}
          {input.topic === 'nucleic_acids' && (
            <div className="space-y-3 font-mono text-xs" data-testid="nucleic-output-tracks">
              <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3 space-y-1">
                <div className="text-[11px] font-sans font-semibold text-[#8FA89F]">
                  Brin ADN codant (5’ → 3’)
                </div>
                <div className="text-[#F1F7F4] break-all tracking-wider">
                  {nucleic.cleanedDna}
                </div>
              </div>
              <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3 space-y-1">
                <div className="text-[11px] font-sans font-semibold text-[#8FA89F]">
                  Brin ADN matrice complémentaire (3’ → 5’)
                </div>
                <div className="text-[#38BDF8] break-all tracking-wider">
                  {nucleic.complementaryDna}
                </div>
              </div>
              <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3 space-y-1">
                <div className="text-[11px] font-sans font-semibold text-[#8FA89F]">
                  ARNm transcrit (5’ → 3’)
                </div>
                <div className="text-[#A3E635] break-all tracking-wider">
                  {nucleic.mrna}
                </div>
              </div>
              <div className="bg-[#132A22] border border-[#235C48] rounded-xl p-3 space-y-1.5">
                <div className="text-[11px] font-sans font-semibold text-[#2DD4BF]">
                  Séquence peptidique traduite (64 codons · Ribosome 70S/80S)
                </div>
                <div className="text-[#F1F7F4] break-words">
                  {nucleic.peptide3Letter.join(' - ')}
                </div>
                <div className="text-[11px] text-[#9BB3AA]">
                  Code 1 lettre : <span className="text-[#2DD4BF] font-semibold">{nucleic.peptide1Letter}</span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-sans text-[11px]">
                <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2.5 space-y-1">
                  <div className="font-semibold text-[#2DD4BF]">
                    Conformation ADN-{DNA_FORMS_TABLE[dnaForm].form} (Tableau 2.3)
                  </div>
                  <div className="text-[#C5D6CF]">
                    {DNA_FORMS_TABLE[dnaForm].helixSense} · Ø {DNA_FORMS_TABLE[dnaForm].diameterA} Å · {DNA_FORMS_TABLE[dnaForm].bpPerTurn} pb/tour · Pas {DNA_FORMS_TABLE[dnaForm].pitchA} Å
                  </div>
                  <div className="text-[#8FA89F]">
                    Ribose : {DNA_FORMS_TABLE[dnaForm].sugarPucker} · {DNA_FORMS_TABLE[dnaForm].notes}
                  </div>
                </div>
                <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2.5 space-y-1">
                  <div className="font-semibold text-[#2DD4BF]">
                    Réplication, Transcription & Purines (Ch. 16, 18–20)
                  </div>
                  <div className="text-[#8FA89F]">
                    ADN Pol III/I (Okazaki) · Opéron lac/trp · Épissage spliceosome (lasso) · Coût traduction = 2 ATP (aminoacyl-ARNt) + 2 GTP (EF-Tu/G) par résidu · HGPRT / Xanthine oxydase (Allopurinol).
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 8. PHYSIO BUFFER DAVENPORT */}
          {input.topic === 'physio_buffer' && (
            <div className="space-y-3">
              <div className="h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={bloodGas.davenportCurve} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                    <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" />
                    <XAxis dataKey="ph" stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: 'pH sanguin', position: 'insideBottom', offset: -4, fill: axis.tickFill, fontSize: 11 }} />
                    <YAxis stroke={axis.axisStroke} domain={[0, 60]} tick={{ fontSize: 11, fill: axis.tickFill }} label={{ value: '[HCO₃⁻] (mmol/L)', angle: -90, position: 'insideLeft', fill: axis.tickFill, fontSize: 11 }} />
                    <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <ReferenceLine x={7.35} stroke={colors.tertiary} strokeDasharray="3 3" />
                    <ReferenceLine x={7.45} stroke={colors.tertiary} strokeDasharray="3 3" />
                    <Line type="monotone" dataKey="hco3NormalPco2" name="Isobare normale pCO₂ = 40 mmHg" stroke={colors.secondary} strokeDasharray="4 4" strokeWidth={strokeWidth(2)} dot={false} />
                    <Line type="monotone" dataKey="hco3CurrentPco2" name={`Isobare simulée pCO₂ = ${input.pco2MmHg} mmHg`} stroke={colors.primary} strokeWidth={strokeWidth(2.5)} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3 flex items-center gap-2.5 text-xs text-[#C5D6CF]">
                {bloodGas.status === 'normal' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#2DD4BF] shrink-0" aria-hidden={true} />
                ) : (
                  <Droplets className="w-4 h-4 text-amber-400 shrink-0" aria-hidden={true} />
                )}
                <span>
                  <strong className="text-[#F1F7F4]">{bloodGas.disorderLabel} :</strong>{' '}
                  {bloodGas.compensationNote}
                </span>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* CUSTOM COMPOUND MODAL FOR ALL 8 TOPICS */}
      <CustomCompoundModal
        open={modalOpen}
        title={`Ajouter un composé — ${activeTopicMeta.shortLabel}`}
        subtitle="Définissez votre propre enzyme, acide aminé, glucide, voie, séquence ou profil biochimique."
        error={formError}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitCustomCompound}
      >
        <div className="space-y-1">
          <label className="block text-xs font-medium text-[#C5D6CF]">
            Nom du composé / profil *
          </label>
          <input
            type="text"
            data-testid="biochem-custom-name"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Ex : Cytochrome CYP3A4 / Taurine / D-Mannose / Liposome DSPC..."
            className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
          />
        </div>

        {input.topic === 'enzymology' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Substrat</label>
                <input type="text" value={enzSubstrate} onChange={(e) => setEnzSubstrate(e.target.value)} className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Inhibiteur</label>
                <input type="text" value={enzInhibitor} onChange={(e) => setEnzInhibitor(e.target.value)} className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Vmax (µmol/min)</label>
                <input type="number" step="any" value={enzVmax} onChange={(e) => setEnzVmax(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Km (mM)</label>
                <input type="number" step="any" value={enzKm} onChange={(e) => setEnzKm(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Ki (mM)</label>
                <input type="number" step="any" value={enzKi} onChange={(e) => setEnzKi(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
              </div>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">Inhibition par défaut</label>
              <select value={enzInhibType} onChange={(e) => setEnzInhibType(e.target.value as EnzymeInhibitionType)} className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl">
                <option value="competitive">Compétitive</option>
                <option value="non_competitive">Non-compétitive</option>
                <option value="uncompetitive">Incompétitive</option>
                <option value="substrate_excess">Excès de substrat</option>
                <option value="none">Sans inhibiteur</option>
              </select>
            </div>
          </div>
        )}

        {input.topic === 'amino_acids' && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Code 3 lettres</label>
                <input type="text" maxLength={4} value={aaCode3} onChange={(e) => setAaCode3(e.target.value)} className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Code 1 lettre</label>
                <input type="text" maxLength={1} value={aaCode1} onChange={(e) => setAaCode1(e.target.value)} className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">MM (g/mol)</label>
                <input type="number" step="any" value={aaMw} onChange={(e) => setAaMw(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">pKa₁ (α-COOH)</label>
                <input type="number" step="0.01" value={aaPka1} onChange={(e) => setAaPka1(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">pKa₂ (α-NH₃⁺)</label>
                <input type="number" step="0.01" value={aaPka2} onChange={(e) => setAaPka2(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Chaîne latérale</label>
                <select value={aaSideNature} onChange={(e) => setAaSideNature(e.target.value as 'none' | 'acidic' | 'basic')} className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl">
                  <option value="none">Neutre / non ionisable</option>
                  <option value="acidic">Acide (R-COO⁻)</option>
                  <option value="basic">Basique (R-NH₃⁺)</option>
                </select>
              </div>
              {aaSideNature !== 'none' && (
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#C5D6CF]">pKaR</label>
                  <input type="number" step="0.01" value={aaPkaR} onChange={(e) => setAaPkaR(e.target.value)} placeholder="Ex : 4.25" className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
                </div>
              )}
            </div>
          </div>
        )}

        {input.topic === 'carbohydrates' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Formule brute</label>
                <input type="text" value={carbFormula} onChange={(e) => setCarbFormula(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">MM (g/mol)</label>
                <input type="number" step="0.01" value={carbMw} onChange={(e) => setCarbMw(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">% anomère α à l’éq.</label>
                <input type="number" step="1" value={carbAlphaPct} onChange={(e) => setCarbAlphaPct(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">[α]D équilibre (°)</label>
                <input type="number" step="0.1" value={carbEqRot} onChange={(e) => setCarbEqRot(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#C5D6CF] cursor-pointer">
              <input type="checkbox" checked={carbReducing} onChange={(e) => setCarbReducing(e.target.checked)} className="w-4 h-4 accent-[#16B384]" />
              <span>Sucre réducteur (hémiacétal libre / Fehling +)</span>
            </label>
          </div>
        )}

        {input.topic === 'metabolism' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Compartiment</label>
                <input type="text" value={pathCompartment} onChange={(e) => setPathCompartment(e.target.value)} className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Équation bilan</label>
                <input type="text" value={pathEquation} onChange={(e) => setPathEquation(e.target.value)} className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">ATP directs</label>
                <input type="number" step="1" value={pathAtp} onChange={(e) => setPathAtp(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">NADH</label>
                <input type="number" step="1" value={pathNadh} onChange={(e) => setPathNadh(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">FADH₂</label>
                <input type="number" step="1" value={pathFadh2} onChange={(e) => setPathFadh2(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#C5D6CF] cursor-pointer">
              <input type="checkbox" checked={pathO2} onChange={(e) => setPathO2(e.target.checked)} className="w-4 h-4 accent-[#16B384]" />
              <span>Voie aérobie (dépendante de O₂)</span>
            </label>
          </div>
        )}

        {input.topic === 'nucleic_acids' && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">Séquence ADN (5’→3’, A/T/G/C)</label>
              <textarea rows={3} value={nucSequence} onChange={(e) => setNucSequence(e.target.value)} className="w-full px-3 py-2 text-xs font-mono uppercase text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">Contexte clinique</label>
              <input type="text" value={nucContext} onChange={(e) => setNucContext(e.target.value)} className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
            </div>
          </div>
        )}

        {input.topic === 'proteins' && (
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">pH sanguin</label>
              <input type="number" step="0.05" value={profVal1} onChange={(e) => setProfVal1(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">2,3-BPG (mM)</label>
              <input type="number" step="0.5" value={profVal2} onChange={(e) => setProfVal2(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">Temp. (°C)</label>
              <input type="number" step="0.5" value={profVal3} onChange={(e) => setProfVal3(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
            </div>
          </div>
        )}

        {input.topic === 'lipids' && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">Chaîne acyle (C)</label>
              <input type="number" step="2" value={profVal1} onChange={(e) => setProfVal1(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">Insaturation cis (%)</label>
              <input type="number" step="5" value={profVal2} onChange={(e) => setProfVal2(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">Cholestérol (%)</label>
              <input type="number" step="5" value={profVal3} onChange={(e) => setProfVal3(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">Temp. (°C)</label>
              <input type="number" step="1" value={profVal4} onChange={(e) => setProfVal4(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
            </div>
          </div>
        )}

        {input.topic === 'physio_buffer' && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">pCO₂ (mmHg)</label>
              <input type="number" step="1" value={profVal1} onChange={(e) => setProfVal1(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">[HCO₃⁻] (mmol/L)</label>
              <input type="number" step="1" value={profVal2} onChange={(e) => setProfVal2(e.target.value)} className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl" />
            </div>
          </div>
        )}
      </CustomCompoundModal>
    </div>
  );
}
