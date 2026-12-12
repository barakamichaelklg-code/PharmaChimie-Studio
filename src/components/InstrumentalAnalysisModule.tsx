import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  FileText,
  Flame,
  FlaskConical,
  Layers,
  Microscope,
  Palette,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Sparkles,
  Trash2,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useChartPalette } from '../context/ChartPaletteContext';
import {
  ATOMIC_TECHNIQUES,
  type AtomicTechniqueSpec,
  CALIBRATION_PRESETS,
  type CalibrationPreset,
  CAPILLARY_EP_PRESETS,
  type CapillaryEpMode,
  type CapillaryEpPreset,
  CE_MODES_INFO,
  CHEMISTRY_SYLLABUS_DOCS,
  type ChromatographyMode,
  computeBatchPartitionK,
  computeBeerLambert,
  computeBeerLambertCalibrationCurve,
  computeBeerLambertFromConc,
  computeCalibrationRegression,
  computeCapillaryElectrophoresis,
  computeChromatographyMetrics,
  computeConductivityResponse,
  computeStandardAddition,
  computeTlcMetrics,
  ELUOTROPIC_SOLVENTS,
  evaluateUvVisAtWavelength,
  FTIR_MOLECULES,
  GC_DETECTORS,
  GC_STATIONARY_PHASES,
  generateFtirSpectrum,
  generateUvVisSpectrum,
  getUvVisBandInfo,
  HPLC_GC_PRESETS,
  type HplcGcPreset,
  type InstrumentalSimInput,
  type InstrumentalTopicId,
  KOHLRAUSCH_IONS,
  type KohlrauschIon,
  TLC_PRESETS,
  TLC_REVELATORS,
  type TlcPreset,
  UV_PHARMA_PRESETS,
  type UvPharmaPreset,
} from '../sim/analyticalInstrumental';
import type { CustomFtirMolecule } from '../utils/customCompoundsStorage';
import { CustomCompoundModal } from './CustomCompoundModal';
import { ParameterSlider } from './ParameterSlider';
import { RadialKpiCard } from './RadialKpiCard';

interface InstrumentalAnalysisModuleProps {
  input: InstrumentalSimInput;
  onChange: (next: InstrumentalSimInput) => void;
  customHplc?: HplcGcPreset[];
  customTlc?: TlcPreset[];
  customIons?: KohlrauschIon[];
  customCalib?: CalibrationPreset[];
  customCe?: CapillaryEpPreset[];
  customUv?: UvPharmaPreset[];
  customFtir?: CustomFtirMolecule[];
  allowCustomCompounds?: boolean;
  onAddHplc?: (p: HplcGcPreset) => void;
  onDeleteHplc?: (id: string) => void;
  onAddTlc?: (p: TlcPreset) => void;
  onDeleteTlc?: (id: string) => void;
  onAddIon?: (p: KohlrauschIon) => void;
  onDeleteIon?: (id: string) => void;
  onAddCalib?: (p: CalibrationPreset) => void;
  onDeleteCalib?: (id: string) => void;
  onAddCe?: (p: CapillaryEpPreset) => void;
  onDeleteCe?: (id: string) => void;
  onAddUv?: (p: UvPharmaPreset) => void;
  onDeleteUv?: (id: string) => void;
  onAddFtir?: (p: CustomFtirMolecule) => void;
  onDeleteFtir?: (id: string) => void;
}

const TOPICS: {
  id: InstrumentalTopicId;
  shortLabel: string;
  title: string;
  Icon: typeof Microscope;
}[] = [
  { id: 'hplc_gc', shortLabel: 'CLHP & CPG', title: 'Chromatographie sur Colonne (CLHP & CPG)', Icon: Activity },
  { id: 'tlc', shortLabel: 'CCM Planaire', title: 'Chromatographie Planaire (CCM / HPTLC)', Icon: Layers },
  { id: 'ion_calib', shortLabel: 'Ionique & Étalonnage', title: 'Chromatographie Ionique & Régression', Icon: TrendingUp },
  { id: 'capillary_ep', shortLabel: 'Électrophorèse Cap.', title: 'Électrophorèse Capillaire (EC / TDM)', Icon: Zap },
  { id: 'spectroscopy', shortLabel: 'Spectroscopies', title: 'UV-Vis, FTIR & Spectroscopie Atomique', Icon: Radio },
];

const DARK_TOOLTIP_STYLE = {
  backgroundColor: '#0A120F',
  borderColor: '#235C48',
  borderRadius: '12px',
  color: '#F1F7F4',
  fontSize: '12px',
};

export function InstrumentalAnalysisModule({
  input,
  onChange,
  customHplc = [],
  customTlc = [],
  customIons = [],
  customCalib = [],
  customCe = [],
  customUv = [],
  customFtir = [],
  allowCustomCompounds = true,
  onAddHplc,
  onDeleteHplc,
  onAddTlc,
  onDeleteTlc,
  onAddIon,
  onDeleteIon,
  onAddCalib,
  onDeleteCalib,
  onAddCe,
  onDeleteCe,
  onAddUv,
  onDeleteUv,
  onAddFtir,
  onDeleteFtir,
}: InstrumentalAnalysisModuleProps) {
  const [showSyllabusDrawer, setShowSyllabusDrawer] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [customName, setCustomName] = useState('');
  // HPLC/GC fields
  const [hplcMode, setHplcMode] = useState<ChromatographyMode>('hplc_rp18');
  const [hplcTm, setHplcTm] = useState('1.1');
  const [hplcTrA, setHplcTrA] = useState('4.2');
  const [hplcTrB, setHplcTrB] = useState('6.1');
  const [hplcWb, setHplcWb] = useState('0.35');
  // TLC fields
  const [tlcPhase, setTlcPhase] = useState<'silica_np' | 'rp18'>('silica_np');
  const [tlcFront, setTlcFront] = useState('80');
  const [tlcSpotA, setTlcSpotA] = useState('28');
  const [tlcSpotB, setTlcSpotB] = useState('52');
  // Ion/Calib fields
  const [icTarget, setIcTarget] = useState<'calib' | 'ion'>('calib');
  const [calibSlope, setCalibSlope] = useState('1.25');
  const [calibUnknown, setCalibUnknown] = useState('6.25');
  const [calibDilution, setCalibDilution] = useState('10');
  const [calibUnit, setCalibUnit] = useState('mg/L');
  const [ionSymbol, setIonSymbol] = useState('Mg²⁺');
  const [ionType, setIonType] = useState<'cation' | 'anion'>('cation');
  const [ionCharge, setIonCharge] = useState('2');
  const [ionLambda, setIonLambda] = useState('5.3');
  // CE fields
  const [ceMode, setCeMode] = useState<CapillaryEpMode>('CZE');
  const [cePh, setCePh] = useState('9.0');
  const [ceKv, setCeKv] = useState('24');
  const [ceMob, setCeMob] = useState('-18.0');
  const [ceWindow, setCeWindow] = useState('10 – 40 mg/L');
  // UV fields
  const [uvLambda, setUvLambda] = useState('272');
  const [uvSolvent, setUvSolvent] = useState('Méthanol / H₂O');
  const [uvA1Pct, setUvA1Pct] = useState('480');
  const [uvMw, setUvMw] = useState('250');
  const [uvMassMg, setUvMassMg] = useState('100');
  const [uvDilVol, setUvDilVol] = useState('5000');
  const [uvAbs, setUvAbs] = useState('0.52');
  // FTIR fields
  const [ftirFormula, setFtirFormula] = useState('C₁₀H₁₄N₂');
  const [ftirPeak1, setFtirPeak1] = useState('3320');
  const [ftirPeak1Label, setFtirPeak1Label] = useState('ν(N–H / O–H)');
  const [ftirPeak2, setFtirPeak2] = useState('1685');
  const [ftirPeak2Label, setFtirPeak2Label] = useState('ν(C=O) carbonyle');
  // Atomic custom target elements (local)
  const [customAtomicNotes, setCustomAtomicNotes] = useState<
    { id: string; analyte: string; techId: AtomicTechniqueSpec['id']; matrixNote: string }[]
  >([]);
  const [atomicMatrixNote, setAtomicMatrixNote] = useState('Contrôle impureté élémentaire ICH Q3D.');
  const [isScanningUv, setIsScanningUv] = useState(false);
  const latestInputRef = useRef(input);
  latestInputRef.current = input;
  const { colors, axis, strokeWidth, openModal: openPaletteModal } = useChartPalette();

  const allHplc = useMemo(() => [...customHplc, ...HPLC_GC_PRESETS], [customHplc]);
  const allTlc = useMemo(() => [...customTlc, ...TLC_PRESETS], [customTlc]);
  const allIons = useMemo(() => [...customIons, ...KOHLRAUSCH_IONS], [customIons]);
  const allCalib = useMemo(() => [...customCalib, ...CALIBRATION_PRESETS], [customCalib]);
  const allCe = useMemo(() => [...customCe, ...CAPILLARY_EP_PRESETS], [customCe]);
  const allUv = useMemo(() => [...customUv, ...UV_PHARMA_PRESETS], [customUv]);
  const allFtir = useMemo(() => [...customFtir, ...FTIR_MOLECULES], [customFtir]);

  const activeTopicMeta = TOPICS.find((t) => t.id === input.topic) ?? TOPICS[0];

  // Computed outputs for each chapter
  const chromRes = useMemo(() => computeChromatographyMetrics(input.hplc), [input.hplc]);
  const batchK = useMemo(
    () =>
      computeBatchPartitionK(
        input.hplc.batchVsMl,
        input.hplc.batchVmMl,
        input.hplc.batchMassAddedMg,
        input.hplc.batchAliquotMl,
        input.hplc.batchEvapResidueMg
      ),
    [input.hplc]
  );

  const tlcRes = useMemo(() => computeTlcMetrics(input.tlc), [input.tlc]);

  const icCond = useMemo(
    () =>
      computeConductivityResponse(
        input.ic.analyteId,
        input.ic.eluentId,
        input.ic.concMmolL,
        input.ic.suppressorOn,
        customIons
      ),
    [input.ic, customIons]
  );
  const activeCalibPreset =
    allCalib.find((p) => p.id === input.ic.calibPresetId) ?? CALIBRATION_PRESETS[0];
  const calibReg = useMemo(
    () =>
      computeCalibrationRegression(
        activeCalibPreset.points,
        input.ic.unknownSignal,
        input.ic.dilutionFactor,
        activeCalibPreset.sampleVolumeL,
        activeCalibPreset.sampleMassG
      ),
    [activeCalibPreset, input.ic.unknownSignal, input.ic.dilutionFactor]
  );

  const ceRes = useMemo(() => computeCapillaryElectrophoresis(input.ce), [input.ce]);
  const activeCePreset =
    allCe.find((p) => p.id === input.ce.presetId) ?? CAPILLARY_EP_PRESETS[0];

  const activeUvPreset =
    allUv.find((p) => p.id === input.spectro.uvPresetId) ?? UV_PHARMA_PRESETS[0];
  const beerMode = input.spectro.beerMode ?? 'from_absorbance';
  const scanStartNm = Math.max(200, Math.min(750, input.spectro.scanStartNm ?? 200));
  const scanEndNm = Math.max(scanStartNm + 40, Math.min(800, input.spectro.scanEndNm ?? 800));
  const scanWavelengthNm = Math.max(
    scanStartNm,
    Math.min(scanEndNm, input.spectro.scanWavelengthNm ?? activeUvPreset.lambdaMaxNm)
  );

  const beerRes = useMemo(() => {
    if (beerMode === 'from_concentration') {
      return computeBeerLambertFromConc({
        concMgL: input.spectro.concMgL ?? 10,
        pathLengthCm: input.spectro.pathLengthCm,
        a1Pct1Cm: activeUvPreset.a1Pct1Cm,
        epsilonMol: activeUvPreset.epsilonMol,
        molarMass: activeUvPreset.molarMass,
        dilutionVolumeMl: input.spectro.dilutionVolumeMl,
        sampleWeighedMg: activeUvPreset.sampleWeighedMg,
      });
    }
    const base = computeBeerLambert({
      absorbance: input.spectro.absorbance,
      pathLengthCm: input.spectro.pathLengthCm,
      a1Pct1Cm: activeUvPreset.a1Pct1Cm,
      epsilonMol: activeUvPreset.epsilonMol,
      molarMass: activeUvPreset.molarMass,
      dilutionVolumeMl: input.spectro.dilutionVolumeMl,
      sampleWeighedMg: activeUvPreset.sampleWeighedMg,
    });
    return {
      absorbance: input.spectro.absorbance,
      ...base,
    };
  }, [activeUvPreset, beerMode, input.spectro]);

  const effectivePeakAbsorbance = beerRes.absorbance;
  const maxConcForSlider = useMemo(() => {
    const slopePerMgL =
      activeUvPreset.a1Pct1Cm > 0
        ? (activeUvPreset.a1Pct1Cm * Math.max(0.5, input.spectro.pathLengthCm)) / 10000
        : 0.05;
    return Number(Math.max(10, Math.ceil(1.4 / Math.max(0.001, slopePerMgL))).toFixed(1));
  }, [activeUvPreset.a1Pct1Cm, input.spectro.pathLengthCm]);

  const stdAddRes = useMemo(
    () =>
      computeStandardAddition({
        aUnknown: input.spectro.stdAddAUnknown,
        aPlusStd: input.spectro.stdAddAPlus,
        vUnknownMl: input.spectro.stdAddV1,
        vStdMl: input.spectro.stdAddV2,
        vTotalMl: input.spectro.stdAddVT,
        cStdMolL: input.spectro.stdAddCStd,
      }),
    [input.spectro]
  );
  const uvSpectrum = useMemo(
    () =>
      generateUvVisSpectrum(activeUvPreset, effectivePeakAbsorbance, {
        startNm: scanStartNm,
        endNm: scanEndNm,
        stepNm: 5,
      }),
    [activeUvPreset, effectivePeakAbsorbance, scanStartNm, scanEndNm]
  );
  const uvCursorPoint = useMemo(
    () => evaluateUvVisAtWavelength(activeUvPreset, effectivePeakAbsorbance, scanWavelengthNm),
    [activeUvPreset, effectivePeakAbsorbance, scanWavelengthNm]
  );
  const uvMaxBandInfo = useMemo(
    () => getUvVisBandInfo(activeUvPreset.lambdaMaxNm),
    [activeUvPreset.lambdaMaxNm]
  );
  const beerCalibCurve = useMemo(
    () =>
      computeBeerLambertCalibrationCurve({
        pathLengthCm: input.spectro.pathLengthCm,
        a1Pct1Cm: activeUvPreset.a1Pct1Cm,
        epsilonMol: activeUvPreset.epsilonMol,
        molarMass: activeUvPreset.molarMass,
        currentConcMgL: beerRes.concMgL,
      }),
    [activeUvPreset, beerRes.concMgL, input.spectro.pathLengthCm]
  );

  // Automated 200-800 nm UV-Vis sweep animation
  useEffect(() => {
    if (!isScanningUv) return;
    const timer = window.setInterval(() => {
      const cur = latestInputRef.current;
      if (cur.topic !== 'spectroscopy' || cur.spectro.subMode !== 'uv_vis') {
        setIsScanningUv(false);
        return;
      }
      const start = Math.max(200, cur.spectro.scanStartNm ?? 200);
      const end = Math.min(800, cur.spectro.scanEndNm ?? 800);
      const currentLam = cur.spectro.scanWavelengthNm ?? start;
      const nextLam = currentLam + 5;
      if (nextLam >= end) {
        onChange({
          ...cur,
          spectro: { ...cur.spectro, scanWavelengthNm: end },
        });
        setIsScanningUv(false);
      } else {
        onChange({
          ...cur,
          spectro: { ...cur.spectro, scanWavelengthNm: nextLam },
        });
      }
    }, 65);
    return () => window.clearInterval(timer);
  }, [isScanningUv, onChange]);

  const activeFtirMol =
    allFtir.find((m) => m.id === input.spectro.ftirMolId) ?? FTIR_MOLECULES[0];
  const ftirSpectrum = useMemo(
    () => generateFtirSpectrum(input.spectro.ftirMolId, customFtir),
    [input.spectro.ftirMolId, customFtir]
  );
  const activeAtomicTech =
    ATOMIC_TECHNIQUES.find((t) => t.id === input.spectro.atomicTechId) ?? ATOMIC_TECHNIQUES[0];

  const selectHplcPreset = (presetId: string) => {
    const preset = allHplc.find((p) => p.id === presetId) ?? HPLC_GC_PRESETS[0];
    onChange({
      ...input,
      hplc: {
        ...input.hplc,
        presetId: preset.id,
        mode: preset.mode,
        columnLengthMm: preset.columnLengthMm,
        particleSizeUm: preset.particleSizeUm,
        deadTimeMin: preset.deadTimeMin,
        retentionAMin: preset.retentionAMin,
        retentionBMin: preset.retentionBMin,
        peakWidthAMin: preset.peakWidthAMin,
        peakWidthBMin: preset.peakWidthBMin,
        gradientTimeMin: preset.gradientTimeMin,
        organicPct: preset.organicPct,
        organicSolvent: preset.organicSolvent,
      },
    });
  };

  const selectTlcPreset = (presetId: string) => {
    const preset = allTlc.find((p) => p.id === presetId) ?? TLC_PRESETS[0];
    onChange({
      ...input,
      tlc: {
        ...input.tlc,
        presetId: preset.id,
        stationaryPhase: preset.stationaryPhase,
        frontDistanceMm: preset.frontDistanceMm,
        spotADistanceMm: preset.spotADistanceMm,
        spotAWidthMm: preset.spotAWidthMm,
        spotBDistanceMm: preset.spotBDistanceMm,
        spotBWidthMm: preset.spotBWidthMm,
      },
    });
  };

  const selectCalibPreset = (presetId: string) => {
    const preset = allCalib.find((p) => p.id === presetId) ?? CALIBRATION_PRESETS[0];
    onChange({
      ...input,
      ic: {
        ...input.ic,
        calibPresetId: preset.id,
        unknownSignal: preset.unknownSignal,
        dilutionFactor: preset.dilutionFactor,
      },
    });
  };

  const selectCePreset = (presetId: string) => {
    const preset = allCe.find((p) => p.id === presetId) ?? CAPILLARY_EP_PRESETS[0];
    onChange({
      ...input,
      ce: {
        presetId: preset.id,
        mode: preset.mode,
        bufferPh: preset.bufferPh,
        voltageKv: preset.voltageKv,
        totalLengthCm: preset.totalLengthCm,
        detectorLengthCm: preset.detectorLengthCm,
        analyteMobilityE5: preset.analyteMobilityE5,
        calibSlopeK: preset.calibSlopeK,
        internalStdConcMgL: preset.internalStdConcMgL,
        ratioA: preset.ratioA,
      },
    });
  };

  const selectUvPreset = (presetId: string) => {
    const preset = allUv.find((p) => p.id === presetId) ?? UV_PHARMA_PRESETS[0];
    setIsScanningUv(false);
    const syncedConcMgL =
      preset.a1Pct1Cm > 0
        ? Number(((preset.measuredAbsorbance / (preset.a1Pct1Cm * input.spectro.pathLengthCm)) * 10000).toFixed(2))
        : 10;
    onChange({
      ...input,
      spectro: {
        ...input.spectro,
        uvPresetId: preset.id,
        absorbance: preset.measuredAbsorbance,
        dilutionVolumeMl: preset.dilutionVolumeMl,
        scanWavelengthNm: preset.lambdaMaxNm,
        scanStartNm: 200,
        scanEndNm: 800,
        concMgL: syncedConcMgL,
      },
    });
  };

  const handleSubmitCustomCompound = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = customName.trim();
    if (!cleanName) {
      setFormError('Veuillez saisir un nom pour le composé ou cas analytique.');
      return;
    }

    if (input.topic === 'hplc_gc') {
      const deadTimeMin = Number(hplcTm);
      const retentionAMin = Number(hplcTrA);
      const retentionBMin = Number(hplcTrB);
      const wb = Number(hplcWb);
      if (
        !Number.isFinite(deadTimeMin) ||
        deadTimeMin <= 0 ||
        !Number.isFinite(retentionAMin) ||
        retentionAMin <= deadTimeMin ||
        !Number.isFinite(retentionBMin) ||
        retentionBMin <= deadTimeMin ||
        !Number.isFinite(wb) ||
        wb <= 0.02
      ) {
        setFormError('tR,A et tR,B doivent être > tM (> 0), et wb > 0,02 min.');
        return;
      }
      const preset: HplcGcPreset = {
        id: `custom-hplc-${Date.now()}`,
        label: cleanName,
        mode: hplcMode,
        description: 'Séparation chromatographique ajoutée par l’utilisateur.',
        columnLengthMm: hplcMode === 'gc' ? 30000 : 150,
        particleSizeUm: hplcMode === 'gc' ? 0.25 : 5,
        deadTimeMin,
        retentionAMin,
        retentionBMin,
        peakWidthAMin: wb,
        peakWidthBMin: Number((wb * 1.15).toFixed(2)),
        gradientTimeMin: 15,
        organicPct: hplcMode === 'gc' ? 0 : 50,
        organicSolvent: hplcMode === 'hplc_np' ? 'Hexane' : 'MeOH',
      };
      onAddHplc?.(preset);
      onChange({
        ...input,
        hplc: {
          ...input.hplc,
          presetId: preset.id,
          mode: preset.mode,
          columnLengthMm: preset.columnLengthMm,
          particleSizeUm: preset.particleSizeUm,
          deadTimeMin: preset.deadTimeMin,
          retentionAMin: preset.retentionAMin,
          retentionBMin: preset.retentionBMin,
          peakWidthAMin: preset.peakWidthAMin,
          peakWidthBMin: preset.peakWidthBMin,
          organicPct: preset.organicPct,
          organicSolvent: preset.organicSolvent,
        },
      });
    } else if (input.topic === 'tlc') {
      const frontDistanceMm = Number(tlcFront);
      const spotADistanceMm = Number(tlcSpotA);
      const spotBDistanceMm = Number(tlcSpotB);
      if (
        !Number.isFinite(frontDistanceMm) ||
        frontDistanceMm < 20 ||
        !Number.isFinite(spotADistanceMm) ||
        spotADistanceMm <= 0 ||
        spotADistanceMm >= frontDistanceMm ||
        !Number.isFinite(spotBDistanceMm) ||
        spotBDistanceMm <= 0 ||
        spotBDistanceMm >= frontDistanceMm
      ) {
        setFormError('xA et xB doivent être strictement compris entre 0 et le front x₀ (≥ 20 mm).');
        return;
      }
      const preset: TlcPreset = {
        id: `custom-tlc-${Date.now()}`,
        label: cleanName,
        stationaryPhase: tlcPhase,
        description: 'Essai CCM ajouté par l’utilisateur.',
        frontDistanceMm,
        spotADistanceMm,
        spotAWidthMm: 2.5,
        spotBDistanceMm,
        spotBWidthMm: 2.8,
      };
      onAddTlc?.(preset);
      onChange({
        ...input,
        tlc: {
          ...input.tlc,
          presetId: preset.id,
          stationaryPhase: preset.stationaryPhase,
          frontDistanceMm: preset.frontDistanceMm,
          spotADistanceMm: preset.spotADistanceMm,
          spotAWidthMm: preset.spotAWidthMm,
          spotBDistanceMm: preset.spotBDistanceMm,
          spotBWidthMm: preset.spotBWidthMm,
        },
      });
    } else if (input.topic === 'ion_calib') {
      if (icTarget === 'ion') {
        const chargeZ = Math.round(Number(ionCharge));
        const lambda0 = Number(ionLambda);
        if (!Number.isFinite(chargeZ) || chargeZ < 1 || chargeZ > 3 || !Number.isFinite(lambda0) || lambda0 <= 0) {
          setFormError('Valence (1–3) et conductivité équivalente Λ° (> 0) requises.');
          return;
        }
        const ion: KohlrauschIon = {
          id: `custom-ion-${Date.now()}`,
          symbol: ionSymbol.trim() || cleanName.slice(0, 6),
          name: cleanName,
          chargeZ,
          lambda0,
          type: ionType,
        };
        onAddIon?.(ion);
        onChange({ ...input, ic: { ...input.ic, analyteId: ion.id } });
      } else {
        const slope = Number(calibSlope);
        const unknownSignal = Number(calibUnknown);
        const dilutionFactor = Math.max(1, Number(calibDilution) || 1);
        if (!Number.isFinite(slope) || slope <= 0 || !Number.isFinite(unknownSignal) || unknownSignal <= 0) {
          setFormError('Pente d’étalonnage et signal mesuré doivent être strictement positifs.');
          return;
        }
        const calib: CalibrationPreset = {
          id: `custom-cal-${Date.now()}`,
          label: cleanName,
          xUnit: calibUnit.trim() || 'mg/L',
          yLabel: 'Signal analytique',
          description: `Gamme personnalisée pour ${cleanName} (pente ${slope}).`,
          points: [1, 2, 5, 8, 10].map((x) => ({ x, y: Number((slope * x).toFixed(3)) })),
          unknownSignal,
          dilutionFactor,
          sampleVolumeL: 1.0,
          sampleMassG: 1.0,
          analyteName: cleanName,
        };
        onAddCalib?.(calib);
        onChange({
          ...input,
          ic: {
            ...input.ic,
            calibPresetId: calib.id,
            unknownSignal: calib.unknownSignal,
            dilutionFactor: calib.dilutionFactor,
          },
        });
      }
    } else if (input.topic === 'capillary_ep') {
      const bufferPh = Number(cePh);
      const voltageKv = Number(ceKv);
      const analyteMobilityE5 = Number(ceMob);
      if (
        !Number.isFinite(bufferPh) ||
        bufferPh < 2 ||
        bufferPh > 12 ||
        !Number.isFinite(voltageKv) ||
        voltageKv < 5 ||
        voltageKv > 30 ||
        !Number.isFinite(analyteMobilityE5)
      ) {
        setFormError('pH (2–12), tension (5–30 kV) et mobilité valides requis.');
        return;
      }
      const preset: CapillaryEpPreset = {
        id: `custom-ce-${Date.now()}`,
        label: cleanName,
        mode: ceMode,
        analyteName: cleanName,
        therapeuticWindowMgL: ceWindow.trim() || '10 – 40 mg/L',
        bufferPh,
        voltageKv,
        totalLengthCm: 57,
        detectorLengthCm: 50,
        analyteMobilityE5,
        calibSlopeK: 1.0,
        internalStdConcMgL: 20,
        ratioA: 1.05,
      };
      onAddCe?.(preset);
      onChange({
        ...input,
        ce: {
          presetId: preset.id,
          mode: preset.mode,
          bufferPh: preset.bufferPh,
          voltageKv: preset.voltageKv,
          totalLengthCm: preset.totalLengthCm,
          detectorLengthCm: preset.detectorLengthCm,
          analyteMobilityE5: preset.analyteMobilityE5,
          calibSlopeK: preset.calibSlopeK,
          internalStdConcMgL: preset.internalStdConcMgL,
          ratioA: preset.ratioA,
        },
      });
    } else if (input.topic === 'spectroscopy') {
      if (input.spectro.subMode === 'ftir') {
        const c1 = Number(ftirPeak1);
        const c2 = Number(ftirPeak2);
        if (!Number.isFinite(c1) || c1 < 500 || c1 > 4000 || !Number.isFinite(c2) || c2 < 500 || c2 > 4000) {
          setFormError('Les nombres d’onde FTIR doivent être compris entre 500 et 4000 cm⁻¹.');
          return;
        }
        const mol: CustomFtirMolecule = {
          id: `custom-ftir-${Date.now()}`,
          label: cleanName,
          formula: ftirFormula.trim() || 'CₓHᵧO₂',
          summary: `Molécule FTIR personnalisée : bandes principales à ${c1} cm⁻¹ et ${c2} cm⁻¹.`,
          peaks: [
            { centerCm: c1, depthPct: 72, widthCm: 45, assignment: ftirPeak1Label.trim() || 'Bande fonctionnelle 1' },
            { centerCm: c2, depthPct: 80, widthCm: 28, assignment: ftirPeak2Label.trim() || 'Bande fonctionnelle 2' },
            { centerCm: 1450, depthPct: 45, widthCm: 28, assignment: 'δ(C–H) squelette empreinte' },
          ],
        };
        onAddFtir?.(mol);
        onChange({ ...input, spectro: { ...input.spectro, ftirMolId: mol.id } });
      } else if (input.spectro.subMode === 'atomic') {
        setCustomAtomicNotes((prev) => [
          {
            id: `custom-atom-${Date.now()}`,
            analyte: cleanName,
            techId: input.spectro.atomicTechId,
            matrixNote: atomicMatrixNote.trim() || 'Analyse élémentaire ajoutée.',
          },
          ...prev,
        ]);
      } else {
        const lambdaMaxNm = Number(uvLambda);
        const a1Pct1Cm = Number(uvA1Pct);
        const molarMass = Number(uvMw);
        const sampleWeighedMg = Number(uvMassMg);
        const dilutionVolumeMl = Number(uvDilVol);
        const measuredAbsorbance = Number(uvAbs);
        if (
          !Number.isFinite(lambdaMaxNm) ||
          lambdaMaxNm < 190 ||
          lambdaMaxNm > 800 ||
          !Number.isFinite(a1Pct1Cm) ||
          a1Pct1Cm <= 0 ||
          !Number.isFinite(molarMass) ||
          molarMass <= 10 ||
          !Number.isFinite(sampleWeighedMg) ||
          sampleWeighedMg <= 0 ||
          !Number.isFinite(dilutionVolumeMl) ||
          dilutionVolumeMl <= 0
        ) {
          setFormError('Vérifiez λmax (190–800 nm), A¹%₁cm, masse molaire, prise d’essai et dilution.');
          return;
        }
        const preset: UvPharmaPreset = {
          id: `custom-uv-${Date.now()}`,
          label: `${cleanName} (λ = ${lambdaMaxNm} nm)`,
          lambdaMaxNm,
          solvent: uvSolvent.trim() || 'Eau / MeOH',
          uvCutoffNm: 200,
          a1Pct1Cm,
          epsilonMol: Math.round((a1Pct1Cm * molarMass) / 10),
          molarMass,
          sampleWeighedMg,
          dilutionVolumeMl,
          measuredAbsorbance: Number.isFinite(measuredAbsorbance) ? measuredAbsorbance : 0.5,
          labeledMassMg: sampleWeighedMg,
          note: `Monographie UV-Visible personnalisée pour ${cleanName}.`,
        };
        onAddUv?.(preset);
        const computedConc = Number(
          ((preset.measuredAbsorbance / (preset.a1Pct1Cm * input.spectro.pathLengthCm)) * 10000).toFixed(2)
        );
        onChange({
          ...input,
          spectro: {
            ...input.spectro,
            uvPresetId: preset.id,
            absorbance: preset.measuredAbsorbance,
            dilutionVolumeMl: preset.dilutionVolumeMl,
            scanWavelengthNm: preset.lambdaMaxNm,
            concMgL: computedConc,
          },
        });
      }
    }

    setCustomName('');
    setFormError(null);
    setModalOpen(false);
  };

  return (
    <div className="space-y-5" data-testid="instrumental-analysis-module">
      {/* Topic Selector & Syllabus PDF Drawer Toggle */}
      <section className="bg-[#111C18]/92 backdrop-blur-xs border border-[#1F322B] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-display font-bold text-[#F1F7F4]">
              {activeTopicMeta.title}
            </h2>
            <p className="text-xs text-[#8FA89F]">
              Méthodes chromatographiques, électrophorétiques et spectroscopiques (CHAN II / Analyse Instrumentale).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {allowCustomCompounds && (
              <button
                type="button"
                data-testid="instr-add-compound-btn"
                onClick={() => {
                  setFormError(null);
                  setCustomName('');
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#2DD4BF] bg-[#0F241D] hover:bg-[#143329] border border-[#235C48] rounded-xl transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden={true} />
                <span>Ajouter un composé</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowSyllabusDrawer((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#C5D6CF] bg-[#0A120F] border border-[#1D2F28] hover:border-[#2DD4BF] hover:text-[#2DD4BF] rounded-xl transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden={true} />
              <span>Supports PDF ({CHEMISTRY_SYLLABUS_DOCS.length})</span>
            </button>
          </div>
        </div>

        {/* 5 Chapter Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {TOPICS.map(({ id, shortLabel, Icon }) => {
            const active = input.topic === id;
            return (
              <button
                key={id}
                type="button"
                data-testid={`instr-tab-${id}`}
                aria-pressed={active}
                onClick={() => onChange({ ...input, topic: id })}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#16B384] border-[#2DD4BF] text-[#031912] shadow-xs'
                    : 'bg-[#0A120F] border-[#1D2F28] text-[#9BB3AA] hover:border-[#2C4A3E] hover:text-[#F1F7F4]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
                <span className="truncate">{shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Collapsible 8-PDF Course Reference Strip */}
        {showSyllabusDrawer && (
          <div className="pt-3 border-t border-[#1D2F28] grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5">
            {CHEMISTRY_SYLLABUS_DOCS.map((doc) => (
              <a
                key={doc.id}
                href={doc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#0A120F] border border-[#1D2F28] hover:border-[#2DD4BF] rounded-xl p-3 flex items-start gap-2.5 transition-colors"
              >
                <FileText className="w-4 h-4 text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden={true} />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#F1F7F4] truncate">{doc.title}</div>
                  <div className="text-[11px] text-[#8FA89F] line-clamp-2 mt-0.5">{doc.subtitle}</div>
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

      {/* =================================================================== */}
      {/* CHAPITRE 1 : CLHP / HPLC & CPG / GC                                 */}
      {/* =================================================================== */}
      {input.topic === 'hplc_gc' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-4 xl:col-span-3 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="hplc-preset-select" className="block text-xs font-medium text-[#C5D6CF]">
                Cas pratique / Exercice cours
              </label>
              <div className="flex items-center gap-2">
                <select
                  id="hplc-preset-select"
                  value={input.hplc.presetId}
                  onChange={(e) => selectHplcPreset(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2 text-xs font-medium text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                >
                  {customHplc.length > 0 && (
                    <optgroup label="Composés ajoutés">
                      {customHplc.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="Cas pratiques du cours">
                    {HPLC_GC_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </optgroup>
                </select>
                {customHplc.some((p) => p.id === input.hplc.presetId) && onDeleteHplc && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteHplc(input.hplc.presetId);
                      selectHplcPreset(HPLC_GC_PRESETS[0].id);
                    }}
                    title="Supprimer ce composé"
                    className="p-2 text-rose-300 bg-[#0A120F] border border-[#1D2F28] hover:border-rose-500/40 rounded-xl cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(['hplc_rp18', 'hplc_np', 'gc'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChange({ ...input, hplc: { ...input.hplc, mode: m } })}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                    input.hplc.mode === m
                      ? 'bg-[#132A22] border-[#2DD4BF] text-[#2DD4BF]'
                      : 'bg-[#0A120F] border-[#1D2F28] text-[#8FA89F]'
                  }`}
                >
                  {m === 'hplc_rp18' ? 'CLHP RP-18' : m === 'hplc_np' ? 'CLHP NP' : 'CPG / GC'}
                </button>
              ))}
            </div>

            <ParameterSlider
              label="Temps mort (tM)"
              value={input.hplc.deadTimeMin}
              min={0.3}
              max={4}
              step={0.1}
              unit="min"
              decimals={1}
              onChange={(v) => onChange({ ...input, hplc: { ...input.hplc, deadTimeMin: v } })}
            />
            <ParameterSlider
              label="Rétention pic A (tR,A)"
              value={input.hplc.retentionAMin}
              min={1}
              max={20}
              step={0.1}
              unit="min"
              decimals={1}
              onChange={(v) => onChange({ ...input, hplc: { ...input.hplc, retentionAMin: v } })}
            />
            <ParameterSlider
              label="Rétention pic B (tR,B)"
              value={input.hplc.retentionBMin}
              min={1.2}
              max={22}
              step={0.1}
              unit="min"
              decimals={1}
              onChange={(v) => onChange({ ...input, hplc: { ...input.hplc, retentionBMin: v } })}
            />
            <ParameterSlider
              label="Largeur base pic A (wb,A)"
              value={input.hplc.peakWidthAMin}
              min={0.1}
              max={1.5}
              step={0.02}
              unit="min"
              decimals={2}
              onChange={(v) => onChange({ ...input, hplc: { ...input.hplc, peakWidthAMin: v } })}
            />
            <ParameterSlider
              label="Largeur base pic B (wb,B)"
              value={input.hplc.peakWidthBMin}
              min={0.1}
              max={1.5}
              step={0.02}
              unit="min"
              decimals={2}
              onChange={(v) => onChange({ ...input, hplc: { ...input.hplc, peakWidthBMin: v } })}
            />

            {input.hplc.mode !== 'gc' ? (
              <>
                <div className="space-y-1.5 pt-2 border-t border-[#1D2F28]">
                  <label htmlFor="hplc-solvent" className="block text-xs font-medium text-[#C5D6CF]">
                    Modificateur organique (Mélange binaire)
                  </label>
                  <select
                    id="hplc-solvent"
                    value={input.hplc.organicSolvent}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        hplc: {
                          ...input.hplc,
                          organicSolvent: e.target.value as InstrumentalSimInput['hplc']['organicSolvent'],
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                  >
                    <option value="MeOH">Eau / Méthanol (MeOH)</option>
                    <option value="ACN">Eau / Acétonitrile (ACN)</option>
                    <option value="EtOH">Eau / Éthanol (EtOH)</option>
                    <option value="Hexane">n-Hexane (Phase Normale)</option>
                  </select>
                </div>
                <ParameterSlider
                  label="% Solvant organique"
                  value={input.hplc.organicPct}
                  min={5}
                  max={100}
                  step={5}
                  unit="%"
                  decimals={0}
                  onChange={(v) => onChange({ ...input, hplc: { ...input.hplc, organicPct: v } })}
                  helperText={`Viscosité mélange : ${chromRes.mixtureViscosityMpas} mPa·s`}
                />
              </>
            ) : (
              <>
                <div className="space-y-1.5 pt-2 border-t border-[#1D2F28]">
                  <label htmlFor="gc-gas" className="block text-xs font-medium text-[#C5D6CF]">
                    Gaz vecteur CPG
                  </label>
                  <select
                    id="gc-gas"
                    value={input.hplc.gcCarrierGas}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        hplc: { ...input.hplc, gcCarrierGas: e.target.value as 'He' | 'N2' | 'H2' },
                      })
                    }
                    className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                  >
                    <option value="He">Hélium (He — compromis sécurité/vitesse)</option>
                    <option value="H2">Hydrogène (H₂ — courbe plate, rapide)</option>
                    <option value="N2">Azote (N₂ — Hmin bas à faible débit)</option>
                  </select>
                </div>
                <ParameterSlider
                  label="Température four (T)"
                  value={input.hplc.gcOvenTempC}
                  min={40}
                  max={400}
                  step={5}
                  unit="°C"
                  decimals={0}
                  onChange={(v) => onChange({ ...input, hplc: { ...input.hplc, gcOvenTempC: v } })}
                />
              </>
            )}
          </aside>

          <div className="lg:col-span-8 xl:col-span-9 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <RadialKpiCard
                label="Résolution Rs"
                value={chromRes.resolutionDirect.toFixed(2).replace('.', ',')}
                unit="Rs"
                subtitle={`Purnell : ${chromRes.resolutionPurnell.toFixed(2).replace('.', ',')}`}
                progressPct={Math.min(100, (chromRes.resolutionDirect / 2.5) * 100)}
                highlight={true}
                ringColor={chromRes.resolutionDirect >= 1.5 ? '#2DD4BF' : '#F43F5E'}
                testId="hplc-rs-kpi"
              />
              <RadialKpiCard
                label="Facteurs k’A / k’B"
                value={`${chromRes.kA.toFixed(1)} / ${chromRes.kB.toFixed(1)}`}
                subtitle={`Sélectivité α = ${chromRes.alpha.toFixed(2).replace('.', ',')}`}
                progressPct={Math.min(100, (chromRes.kB / 10) * 100)}
                ringColor="#38BDF8"
              />
              <RadialKpiCard
                label="Plateaux théoriques N"
                value={String(chromRes.nAvg)}
                unit="plat."
                subtitle={`H = ${chromRes.hMm.toFixed(3)} mm`}
                progressPct={Math.min(100, (chromRes.nAvg / 15000) * 100)}
                ringColor="#A3E635"
              />
              <RadialKpiCard
                label="Capacité de pics P"
                value={chromRes.peakCapacity.toFixed(1).replace('.', ',')}
                unit="pics"
                subtitle={`h réduit = ${chromRes.reducedH}`}
                progressPct={Math.min(100, (chromRes.peakCapacity / 60) * 100)}
                ringColor="#16B384"
              />
            </div>

            {/* Chromatogram Chart */}
            <div className="bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-display font-bold text-[#F1F7F4]">
                    Chromatogramme simulé — Équation de Purnell
                  </h3>
                  <p className="text-xs text-[#8FA89F]">
                    Rs = ¼ · √N · ((α − 1)/α) · (k’/(1 + k’)) · {chromRes.statusText}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openPaletteModal}
                  title="Personnaliser les couleurs des graphiques"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#C5D6CF] hover:text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] hover:border-[#2E4B3F] rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <Palette className="w-3.5 h-3.5 text-[#2DD4BF]" aria-hidden={true} />
                  <span>Couleurs</span>
                </button>
              </div>
              <div className="h-64 w-full bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chromRes.chromatogram}>
                    <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" />
                    <XAxis
                      dataKey="t"
                      stroke={axis.axisStroke}
                      tick={{ fontSize: 11, fill: axis.tickFill }}
                      label={{ value: 'Temps (min)', position: 'insideBottom', offset: -2, fill: axis.tickFill, fontSize: 11 }}
                    />
                    <YAxis stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} />
                    <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                    <ReferenceLine x={input.hplc.deadTimeMin} stroke={colors.marker} strokeDasharray="4 4" strokeWidth={strokeWidth(1.5)} />
                    <Area type="monotone" dataKey="totalSignal" name="Signal détecteur" stroke={colors.primary} fill={colors.primary} fillOpacity={0.22} strokeWidth={strokeWidth(2)} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Van Deemter + Ex 1.1 Batch K Calculator */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              <div className="xl:col-span-6 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-display font-bold text-[#F1F7F4]">
                  Courbe de Van Deemter (H = A + B/u + C·u) — He / H₂ / N₂
                </h3>
                <div className="h-52 w-full bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chromRes.vanDeemter}>
                      <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" />
                      <XAxis dataKey="u" stroke={axis.axisStroke} tick={{ fontSize: 10, fill: axis.tickFill }} />
                      <YAxis stroke={axis.axisStroke} tick={{ fontSize: 10, fill: axis.tickFill }} />
                      <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Line type="monotone" dataKey="hN2" name="N₂" stroke={colors.marker} strokeWidth={strokeWidth(2)} dot={false} />
                      <Line type="monotone" dataKey="hHe" name="He" stroke={colors.primary} strokeWidth={strokeWidth(2)} dot={false} />
                      <Line type="monotone" dataKey="hH2" name="H₂" stroke={colors.secondary} strokeWidth={strokeWidth(2)} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="xl:col-span-6 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-display font-bold text-[#F1F7F4]">
                  Exercice 1.1 Cours — Coefficient de partage K (Batch silice)
                </h3>
                <p className="text-xs text-[#8FA89F]">
                  Vs (silice) + Vm (solvant) + masse m₀ → évaporation d’un aliquote de Vm donne résidu m_évap.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <label className="space-y-1">
                    <span className="text-[#9BB3AA]">Vs silice (mL)</span>
                    <input
                      type="number"
                      step="0.5"
                      value={input.hplc.batchVsMl}
                      onChange={(e) =>
                        onChange({ ...input, hplc: { ...input.hplc, batchVsMl: Number(e.target.value) || 1 } })
                      }
                      className="w-full px-2.5 py-1.5 font-mono bg-[#0A120F] border border-[#1D2F28] rounded-lg text-[#F1F7F4]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#9BB3AA]">Vm solvant (mL)</span>
                    <input
                      type="number"
                      step="1"
                      value={input.hplc.batchVmMl}
                      onChange={(e) =>
                        onChange({ ...input, hplc: { ...input.hplc, batchVmMl: Number(e.target.value) || 1 } })
                      }
                      className="w-full px-2.5 py-1.5 font-mono bg-[#0A120F] border border-[#1D2F28] rounded-lg text-[#F1F7F4]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#9BB3AA]">Résidu 10 mL (mg)</span>
                    <input
                      type="number"
                      step="0.5"
                      value={input.hplc.batchEvapResidueMg}
                      onChange={(e) =>
                        onChange({ ...input, hplc: { ...input.hplc, batchEvapResidueMg: Number(e.target.value) || 0 } })
                      }
                      className="w-full px-2.5 py-1.5 font-mono bg-[#0A120F] border border-[#1D2F28] rounded-lg text-[#F1F7F4]"
                    />
                  </label>
                </div>
                <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                  <div>
                    <div className="text-[#6E877E] text-[10px]">Cm (mg/mL)</div>
                    <div className="text-[#F1F7F4] font-bold">{batchK.cmMgMl}</div>
                  </div>
                  <div>
                    <div className="text-[#6E877E] text-[10px]">Masse fixe mS</div>
                    <div className="text-[#F1F7F4] font-bold">{batchK.msMg} mg</div>
                  </div>
                  <div>
                    <div className="text-[#6E877E] text-[10px]">Cs (mg/mL)</div>
                    <div className="text-[#F1F7F4] font-bold">{batchK.csMgMl}</div>
                  </div>
                  <div>
                    <div className="text-[#6E877E] text-[10px]">Partage K = Cs/Cm</div>
                    <div className="text-[#2DD4BF] font-bold">{batchK.kPartition}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Eluotropic Series + CPG 6 Detectors Reference */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              <div className="xl:col-span-6 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-display font-bold text-[#F1F7F4]">
                  Série Éluotrope & Cut-off UV des Solvants CLHP
                </h3>
                <div className="overflow-x-auto border border-[#1D2F28] rounded-xl bg-[#0A120F]">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#132A22] text-[#C5D6CF] border-b border-[#1D2F28]">
                        <th className="py-2 px-3">Solvant</th>
                        <th className="py-2 px-3 font-mono">ε° (NP)</th>
                        <th className="py-2 px-3 font-mono">Cut-off UV</th>
                        <th className="py-2 px-3 font-mono">η (mPa·s)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ELUOTROPIC_SOLVENTS.map((s) => (
                        <tr key={s.name} className="border-b border-[#172721] text-[#C5D6CF]">
                          <td className="py-1.5 px-3 font-medium text-[#F1F7F4]">{s.name}</td>
                          <td className="py-1.5 px-3 font-mono text-[#2DD4BF]">{s.polarityEpsilon0.toFixed(2)}</td>
                          <td className="py-1.5 px-3 font-mono">{s.uvCutoffNm} nm</td>
                          <td className="py-1.5 px-3 font-mono">{s.viscosityMpas.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="xl:col-span-6 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-display font-bold text-[#F1F7F4]">
                  Les 6 Détecteurs CPG & Phases Stationnaires (Squalane C₃₀H₆₂)
                </h3>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {GC_DETECTORS.map((d) => (
                    <div key={d.id} className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#2DD4BF]">{d.name}</span>
                        <span className="font-mono text-[10px] text-[#8FA89F]">LOD {d.lod}</span>
                      </div>
                      <p className="text-[11px] text-[#9BB3AA] mt-0.5">{d.selectivity}</p>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-[#1D2F28] space-y-1.5">
                    {GC_STATIONARY_PHASES.map((ph) => (
                      <div key={ph.id} className="text-[11px] text-[#C5D6CF] flex justify-between gap-2">
                        <span className="font-semibold text-[#F1F7F4]">{ph.name}</span>
                        <span className="font-mono text-[#8FA89F]">Tmax {ph.tMaxC} °C</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* CHAPITRE 2 : CHROMATOGRAPHIE PLANAIRE (CCM / TLC)                   */}
      {/* =================================================================== */}
      {input.topic === 'tlc' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-4 xl:col-span-3 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="tlc-preset" className="block text-xs font-medium text-[#C5D6CF]">
                Exercice CCM du cours
              </label>
              <div className="flex items-center gap-2">
                <select
                  id="tlc-preset"
                  value={input.tlc.presetId}
                  onChange={(e) => selectTlcPreset(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                >
                  {customTlc.length > 0 && (
                    <optgroup label="Composés ajoutés">
                      {customTlc.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="Plaques CCM du cours">
                    {TLC_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </optgroup>
                </select>
                {customTlc.some((p) => p.id === input.tlc.presetId) && onDeleteTlc && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteTlc(input.tlc.presetId);
                      selectTlcPreset(TLC_PRESETS[0].id);
                    }}
                    title="Supprimer cet essai CCM"
                    className="p-2 text-rose-300 bg-[#0A120F] border border-[#1D2F28] hover:border-rose-500/40 rounded-xl cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(['silica_np', 'rp18'] as const).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => onChange({ ...input, tlc: { ...input.tlc, stationaryPhase: sp } })}
                  className={`py-2 px-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    input.tlc.stationaryPhase === sp
                      ? 'bg-[#132A22] border-[#2DD4BF] text-[#2DD4BF]'
                      : 'bg-[#0A120F] border-[#1D2F28] text-[#8FA89F]'
                  }`}
                >
                  {sp === 'silica_np' ? 'Silice NP' : 'Phase RP-18'}
                </button>
              ))}
            </div>

            <ParameterSlider
              label="Front de solvant (x₀)"
              value={input.tlc.frontDistanceMm}
              min={40}
              max={120}
              step={5}
              unit="mm"
              decimals={0}
              onChange={(v) => onChange({ ...input, tlc: { ...input.tlc, frontDistanceMm: v } })}
            />
            <ParameterSlider
              label="Migration tache A (xA)"
              value={input.tlc.spotADistanceMm}
              min={5}
              max={Math.max(10, input.tlc.frontDistanceMm - 2)}
              step={1}
              unit="mm"
              decimals={0}
              onChange={(v) => onChange({ ...input, tlc: { ...input.tlc, spotADistanceMm: v } })}
            />
            <ParameterSlider
              label="Largeur tache A (wA)"
              value={input.tlc.spotAWidthMm}
              min={1}
              max={10}
              step={0.5}
              unit="mm"
              decimals={1}
              onChange={(v) => onChange({ ...input, tlc: { ...input.tlc, spotAWidthMm: v } })}
            />
            <ParameterSlider
              label="Migration tache B (xB)"
              value={input.tlc.spotBDistanceMm}
              min={5}
              max={Math.max(10, input.tlc.frontDistanceMm - 2)}
              step={1}
              unit="mm"
              decimals={0}
              onChange={(v) => onChange({ ...input, tlc: { ...input.tlc, spotBDistanceMm: v } })}
            />
            <ParameterSlider
              label="Largeur tache B (wB)"
              value={input.tlc.spotBWidthMm}
              min={1}
              max={10}
              step={0.5}
              unit="mm"
              decimals={1}
              onChange={(v) => onChange({ ...input, tlc: { ...input.tlc, spotBWidthMm: v } })}
            />
          </aside>

          <div className="lg:col-span-8 xl:col-span-9 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <RadialKpiCard
                label="Rf Tache A"
                value={tlcRes.rfA.toFixed(2).replace('.', ',')}
                subtitle={`kA = ${tlcRes.kA}`}
                progressPct={tlcRes.rfA * 100}
                highlight={true}
                ringColor="#2DD4BF"
                testId="tlc-rfa-kpi"
              />
              <RadialKpiCard
                label="Rf Tache B"
                value={tlcRes.rfB.toFixed(2).replace('.', ',')}
                subtitle={`kB = ${tlcRes.kB}`}
                progressPct={tlcRes.rfB * 100}
                ringColor="#38BDF8"
              />
              <RadialKpiCard
                label="Résolution R"
                value={tlcRes.resolutionR.toFixed(2).replace('.', ',')}
                subtitle={tlcRes.resolutionR >= 1.5 ? 'Taches séparées' : 'Chevauchement'}
                progressPct={Math.min(100, (tlcRes.resolutionR / 3) * 100)}
                ringColor={tlcRes.resolutionR >= 1.5 ? '#A3E635' : '#F43F5E'}
              />
              <RadialKpiCard
                label="Efficacité NA"
                value={String(tlcRes.nA)}
                unit="plat."
                subtitle={`HA = ${tlcRes.hA_mm.toFixed(3)} mm`}
                progressPct={Math.min(100, (tlcRes.nA / 5000) * 100)}
                ringColor="#16B384"
              />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              {/* Visual TLC Plate SVG */}
              <div className="xl:col-span-5 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-display font-bold text-[#F1F7F4]">
                    Plaque CCM sous UV / Révélateur
                  </h3>
                  <p className="text-xs text-[#8FA89F] mt-0.5">{tlcRes.statusText}</p>
                </div>
                <svg viewBox="0 0 220 260" className="w-full max-w-[230px] mx-auto my-3" role="img" aria-label="Plaque de chromatographie sur couche mince">
                  <rect
                    x="35"
                    y="15"
                    width="150"
                    height="230"
                    rx="6"
                    fill={input.tlc.revelatorId === 'uv254' ? '#134E4A' : '#E2E8F0'}
                    stroke="#64748B"
                    strokeWidth="2"
                  />
                  {/* Solvent front */}
                  <line x1="35" x2="185" y1="32" y2="32" stroke="#38BDF8" strokeDasharray="4 3" strokeWidth="1.5" />
                  <text x="190" y="35" className="fill-[#38BDF8] text-[9px] font-mono">x₀</text>
                  {/* Baseline */}
                  <line x1="42" x2="178" y1="224" y2="224" stroke="#94A3B8" strokeWidth="1" />
                  {/* Spot A (lane 1) */}
                  <ellipse
                    cx="82"
                    cy={224 - tlcRes.rfA * 192}
                    rx={Math.max(8, input.tlc.spotAWidthMm * 3)}
                    ry={Math.max(5, input.tlc.spotAWidthMm * 2.2)}
                    fill={input.tlc.revelatorId === 'uv254' ? '#04120F' : '#7C3AED'}
                    opacity="0.88"
                  />
                  <text x="82" y="238" textAnchor="middle" className="fill-[#94A3B8] text-[9px] font-mono">A</text>
                  {/* Spot B (lane 2) */}
                  <ellipse
                    cx="138"
                    cy={224 - tlcRes.rfB * 192}
                    rx={Math.max(8, input.tlc.spotBWidthMm * 3)}
                    ry={Math.max(5, input.tlc.spotBWidthMm * 2.2)}
                    fill={input.tlc.revelatorId === 'uv254' ? '#04120F' : '#D97706'}
                    opacity="0.88"
                  />
                  <text x="138" y="238" textAnchor="middle" className="fill-[#94A3B8] text-[9px] font-mono">B</text>
                </svg>
              </div>

              {/* Densitogram + Revelator guide */}
              <div className="xl:col-span-7 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-display font-bold text-[#F1F7F4]">
                    Pseudochromatogramme Densitométrique & Révélateurs
                  </h3>
                  <button
                    type="button"
                    onClick={openPaletteModal}
                    title="Personnaliser les couleurs des graphiques"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[#C5D6CF] hover:text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] hover:border-[#2E4B3F] rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <Palette className="w-3 h-3 text-[#2DD4BF]" aria-hidden={true} />
                    <span>Couleurs</span>
                  </button>
                </div>
                <div className="h-44 w-full bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={tlcRes.densitogram}>
                      <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" />
                      <XAxis dataKey="xMm" stroke={axis.axisStroke} tick={{ fontSize: 10, fill: axis.tickFill }} />
                      <YAxis stroke={axis.axisStroke} tick={{ fontSize: 10, fill: axis.tickFill }} />
                      <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                      <Area type="monotone" dataKey="absorbance" name="Densitométrie UV" stroke={colors.tertiary} fill={colors.tertiary} fillOpacity={0.2} strokeWidth={strokeWidth(2)} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
                  {TLC_REVELATORS.map((rev) => (
                    <button
                      key={rev.id}
                      type="button"
                      onClick={() => onChange({ ...input, tlc: { ...input.tlc, revelatorId: rev.id } })}
                      className={`text-left p-2 rounded-xl border text-[11px] cursor-pointer ${
                        input.tlc.revelatorId === rev.id
                          ? 'bg-[#132A22] border-[#2DD4BF] text-[#F1F7F4]'
                          : 'bg-[#0A120F] border-[#1D2F28] text-[#9BB3AA]'
                      }`}
                    >
                      <div className="font-semibold text-[#2DD4BF]">{rev.name}</div>
                      <div className="truncate">{rev.target}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* CHAPITRE 3 : CHROMATOGRAPHIE IONIQUE & ÉTALONNAGE                   */}
      {/* =================================================================== */}
      {input.topic === 'ion_calib' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-4 xl:col-span-3 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="calib-preset" className="block text-xs font-medium text-[#C5D6CF]">
                Étalonnage quantitatif du cours
              </label>
              <div className="flex items-center gap-2">
                <select
                  id="calib-preset"
                  value={input.ic.calibPresetId}
                  onChange={(e) => selectCalibPreset(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                >
                  {customCalib.length > 0 && (
                    <optgroup label="Composés ajoutés">
                      {customCalib.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="Gammes du cours">
                    {CALIBRATION_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </optgroup>
                </select>
                {customCalib.some((p) => p.id === input.ic.calibPresetId) && onDeleteCalib && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteCalib(input.ic.calibPresetId);
                      selectCalibPreset(CALIBRATION_PRESETS[0].id);
                    }}
                    title="Supprimer cette gamme"
                    className="p-2 text-rose-300 bg-[#0A120F] border border-[#1D2F28] hover:border-rose-500/40 rounded-xl cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                  </button>
                )}
              </div>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="text-[#C5D6CF]">Signal mesuré (échantillon dilué)</span>
              <input
                type="number"
                step="any"
                value={input.ic.unknownSignal}
                onChange={(e) =>
                  onChange({ ...input, ic: { ...input.ic, unknownSignal: Number(e.target.value) || 0 } })
                }
                className="w-full px-3 py-2 font-mono text-xs bg-[#0A120F] border border-[#1D2F28] rounded-xl text-[#F1F7F4]"
              />
            </label>

            <ParameterSlider
              label="Facteur de dilution (FD)"
              value={input.ic.dilutionFactor}
              min={1}
              max={200}
              step={1}
              unit="×"
              decimals={0}
              onChange={(v) => onChange({ ...input, ic: { ...input.ic, dilutionFactor: v } })}
            />

            <hr className="border-[#1D2F28]" />

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#F1F7F4]">
                Détection Conductimétrique CEI (Kohlrausch)
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Ion analytique"
                  value={input.ic.analyteId}
                  onChange={(e) => onChange({ ...input, ic: { ...input.ic, analyteId: e.target.value } })}
                  className="flex-1 min-w-0 px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                >
                  {customIons.length > 0 && (
                    <optgroup label="Ions ajoutés">
                      {customIons.map((ion) => (
                        <option key={ion.id} value={ion.id}>
                          {ion.symbol} — {ion.name} (Λ°={ion.lambda0})
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="Ions Kohlrausch">
                    {KOHLRAUSCH_IONS.map((ion) => (
                      <option key={ion.id} value={ion.id}>
                        {ion.symbol} — {ion.name} (Λ°={ion.lambda0})
                      </option>
                    ))}
                  </optgroup>
                </select>
                {customIons.some((i) => i.id === input.ic.analyteId) && onDeleteIon && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteIon(input.ic.analyteId);
                      onChange({ ...input, ic: { ...input.ic, analyteId: 'cl_minus' } });
                    }}
                    title="Supprimer cet ion"
                    className="p-2 text-rose-300 bg-[#0A120F] border border-[#1D2F28] hover:border-rose-500/40 rounded-xl cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                  </button>
                )}
              </div>

              <label className="flex items-center justify-between gap-2 text-xs text-[#C5D6CF] pt-1 cursor-pointer">
                <span>Suppresseur chimique d’ions</span>
                <input
                  type="checkbox"
                  checked={input.ic.suppressorOn}
                  onChange={(e) =>
                    onChange({ ...input, ic: { ...input.ic, suppressorOn: e.target.checked } })
                  }
                  className="w-4 h-4 accent-[#16B384]"
                />
              </label>

              <ParameterSlider
                label="Concentration ion (C)"
                value={input.ic.concMmolL}
                min={0.05}
                max={2.5}
                step={0.05}
                unit="mM"
                decimals={2}
                onChange={(v) => onChange({ ...input, ic: { ...input.ic, concMmolL: v } })}
              />
            </div>
          </aside>

          <div className="lg:col-span-8 xl:col-span-9 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <RadialKpiCard
                label="Conc. mesurée"
                value={calibReg.cMeasured.toFixed(3).replace('.', ',')}
                unit={activeCalibPreset.xUnit}
                subtitle={`R² = ${calibReg.rSquared.toFixed(5)}`}
                progressPct={Math.min(100, calibReg.rSquared * 100)}
                highlight={true}
                ringColor="#2DD4BF"
                testId="calib-cmeas-kpi"
              />
              <RadialKpiCard
                label="Conc. échantillon mère"
                value={calibReg.cUndiluted.toFixed(2).replace('.', ',')}
                unit={activeCalibPreset.xUnit}
                subtitle={`FD = ${input.ic.dilutionFactor}×`}
                progressPct={85}
                ringColor="#38BDF8"
              />
              <RadialKpiCard
                label="Masse dans prise/bouteille"
                value={calibReg.massInSampleMg.toFixed(2).replace('.', ',')}
                unit={activeCalibPreset.xUnit === 'g/L' ? 'g' : 'mg'}
                subtitle={`V = ${activeCalibPreset.sampleVolumeL} L`}
                progressPct={78}
                ringColor="#A3E635"
              />
              <RadialKpiCard
                label="Réponse ΔK (CEI)"
                value={`${icCond.deltaK_uS > 0 ? '+' : ''}${icCond.deltaK_uS}`}
                unit="µS/cm"
                subtitle={input.ic.suppressorOn ? 'Suppresseur ON' : 'Suppresseur OFF'}
                progressPct={Math.min(100, Math.abs(icCond.deltaK_uS))}
                ringColor={icCond.signalDirection === 'positif' ? '#16B384' : '#F43F5E'}
              />
            </div>

            <div className="bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-display font-bold text-[#F1F7F4]">
                    Droite d’étalonnage (Moindres carrés : y = {calibReg.slopeB}·x + {calibReg.interceptA})
                  </h3>
                  <p className="text-xs text-[#8FA89F] mt-0.5">{activeCalibPreset.description}</p>
                </div>
                <button
                  type="button"
                  onClick={openPaletteModal}
                  title="Personnaliser les couleurs des graphiques"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#C5D6CF] hover:text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] hover:border-[#2E4B3F] rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <Palette className="w-3.5 h-3.5 text-[#2DD4BF]" aria-hidden={true} />
                  <span>Couleurs</span>
                </button>
              </div>
              <div className="h-64 w-full bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={calibReg.chartPoints}>
                    <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" />
                    <XAxis dataKey="x" stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} />
                    <YAxis stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} />
                    <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                    <Line type="linear" dataKey="yFit" name="Régression y=bx+a" stroke={colors.primary} strokeWidth={strokeWidth(2)} dot={false} />
                    <Scatter dataKey="yMeasured" name="Étalons" fill={colors.marker} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3.5 text-xs space-y-1">
                <div className="font-semibold text-[#2DD4BF]">{icCond.explanation}</div>
                <div className="text-[#8FA89F]">Bruit de fond : {icCond.backgroundConductivity}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* CHAPITRE 4 : ÉLECTROPHORÈSE CAPILLAIRE                              */}
      {/* =================================================================== */}
      {input.topic === 'capillary_ep' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-4 xl:col-span-3 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="ce-preset" className="block text-xs font-medium text-[#C5D6CF]">
                Molécule TDM / Mode EC
              </label>
              <div className="flex items-center gap-2">
                <select
                  id="ce-preset"
                  value={input.ce.presetId}
                  onChange={(e) => selectCePreset(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                >
                  {customCe.length > 0 && (
                    <optgroup label="Composés ajoutés">
                      {customCe.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="Molécules TDM du cours">
                    {CAPILLARY_EP_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </optgroup>
                </select>
                {customCe.some((p) => p.id === input.ce.presetId) && onDeleteCe && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteCe(input.ce.presetId);
                      selectCePreset(CAPILLARY_EP_PRESETS[0].id);
                    }}
                    title="Supprimer cette molécule"
                    className="p-2 text-rose-300 bg-[#0A120F] border border-[#1D2F28] hover:border-rose-500/40 rounded-xl cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                  </button>
                )}
              </div>
            </div>

            <ParameterSlider
              label="Tension appliquée (V)"
              value={input.ce.voltageKv}
              min={5}
              max={30}
              step={1}
              unit="kV"
              decimals={0}
              onChange={(v) => onChange({ ...input, ce: { ...input.ce, voltageKv: v } })}
            />
            <ParameterSlider
              label="pH tampon (Silanols EOF)"
              value={input.ce.bufferPh}
              min={2.5}
              max={11.0}
              step={0.1}
              unit="pH"
              decimals={1}
              onChange={(v) => onChange({ ...input, ce: { ...input.ce, bufferPh: v } })}
            />
            <ParameterSlider
              label="Longueur totale (Ltot)"
              value={input.ce.totalLengthCm}
              min={30}
              max={80}
              step={1}
              unit="cm"
              decimals={0}
              onChange={(v) => onChange({ ...input, ce: { ...input.ce, totalLengthCm: v } })}
            />
            <ParameterSlider
              label="Rapport aires (A / A’)"
              value={input.ce.ratioA}
              min={0.2}
              max={3.0}
              step={0.05}
              unit=""
              decimals={2}
              onChange={(v) => onChange({ ...input, ce: { ...input.ce, ratioA: v } })}
            />
          </aside>

          <div className="lg:col-span-8 xl:col-span-9 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <RadialKpiCard
                label="Teneur quantifiée"
                value={ceRes.quantifiedConcMgL.toFixed(2).replace('.', ',')}
                unit="mg/L"
                subtitle={`Cible : ${activeCePreset.therapeuticWindowMgL}`}
                progressPct={75}
                highlight={true}
                ringColor="#2DD4BF"
                testId="ce-conc-kpi"
              />
              <RadialKpiCard
                label="Temps migration (tm)"
                value={ceRes.tAnalyteMin.toFixed(2).replace('.', ',')}
                unit="min"
                subtitle={`EOF = ${ceRes.tEofMin} min`}
                progressPct={Math.min(100, (ceRes.tAnalyteMin / 15) * 100)}
                ringColor="#38BDF8"
              />
              <RadialKpiCard
                label="Champ électrique E"
                value={String(ceRes.fieldVCm)}
                unit="V/cm"
                subtitle={`μeo = ${ceRes.muEoE5}×10⁻⁵`}
                progressPct={Math.min(100, (ceRes.fieldVCm / 800) * 100)}
                ringColor="#A3E635"
              />
              <RadialKpiCard
                label="Mobilité apparente"
                value={ceRes.muAppE5.toFixed(1).replace('.', ',')}
                unit="10⁻⁵"
                subtitle="cm²/(V·s)"
                progressPct={Math.min(100, (ceRes.muAppE5 / 60) * 100)}
                ringColor="#16B384"
              />
            </div>

            <div className="bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-display font-bold text-[#F1F7F4]">
                  Électrophorégramme — Marqueur EOF, Étalon Interne & Analyte
                </h3>
                <button
                  type="button"
                  onClick={openPaletteModal}
                  title="Personnaliser les couleurs des graphiques"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#C5D6CF] hover:text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] hover:border-[#2E4B3F] rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <Palette className="w-3.5 h-3.5 text-[#2DD4BF]" aria-hidden={true} />
                  <span>Couleurs</span>
                </button>
              </div>
              <div className="h-60 w-full bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={ceRes.electropherogram}>
                    <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" />
                    <XAxis dataKey="tMin" stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} />
                    <YAxis stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} />
                    <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                    <Area type="monotone" dataKey="signal" name="Absorbance UV" stroke={colors.primary} fill={colors.primary} fillOpacity={0.22} strokeWidth={strokeWidth(2)} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {Object.entries(CE_MODES_INFO).map(([modeKey, info]) => (
                  <button
                    key={modeKey}
                    type="button"
                    onClick={() => onChange({ ...input, ce: { ...input.ce, mode: modeKey as InstrumentalSimInput['ce']['mode'] } })}
                    className={`text-left p-3 rounded-xl border text-xs cursor-pointer ${
                      input.ce.mode === modeKey
                        ? 'bg-[#132A22] border-[#2DD4BF] text-[#F1F7F4]'
                        : 'bg-[#0A120F] border-[#1D2F28] text-[#9BB3AA]'
                    }`}
                  >
                    <div className="font-semibold text-[#2DD4BF]">{info.name}</div>
                    <div className="text-[11px] mt-1">{info.mechanism}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* CHAPITRE 5 : SPECTROSCOPIES UV-VIS, FTIR & ATOMIQUE                 */}
      {/* =================================================================== */}
      {input.topic === 'spectroscopy' && (
        <div className="space-y-5">
          {/* Sub-mode switcher */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'uv_vis', label: 'UV-Visible (200–800 nm) & Beer-Lambert', Icon: Sparkles },
                { id: 'ftir', label: 'Spectrométrie Infrarouge (FTIR 4000–500 cm⁻¹)', Icon: FlaskConical },
                { id: 'atomic', label: 'Spectroscopie Atomique (SAA / Four / ICP-OES)', Icon: Flame },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                data-testid={`spectro-sub-${id}`}
                onClick={() => {
                  setIsScanningUv(false);
                  onChange({ ...input, spectro: { ...input.spectro, subMode: id } });
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                  input.spectro.subMode === id
                    ? 'bg-[#132A22] border-[#2DD4BF] text-[#2DD4BF]'
                    : 'bg-[#111C18] border-[#1F322B] text-[#9BB3AA] hover:text-[#F1F7F4]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden={true} />
                {label}
              </button>
            ))}
          </div>

          {/* 5A. UV-Visible (200-800 nm) & Loi de Beer-Lambert */}
          {input.spectro.subMode === 'uv_vis' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <aside className="lg:col-span-4 xl:col-span-3 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="uv-preset" className="block text-xs font-medium text-[#C5D6CF]">
                    Monographie Ph. Eur. / Cours (UV &amp; Visible)
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      id="uv-preset"
                      value={input.spectro.uvPresetId}
                      onChange={(e) => selectUvPreset(e.target.value)}
                      className="flex-1 min-w-0 px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                    >
                      {customUv.length > 0 && (
                        <optgroup label="Composés ajoutés">
                          {customUv.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.label}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      <optgroup label="Monographies UV-Vis (200–800 nm)">
                        {UV_PHARMA_PRESETS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                    {customUv.some((p) => p.id === input.spectro.uvPresetId) && onDeleteUv && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteUv(input.spectro.uvPresetId);
                          selectUvPreset(UV_PHARMA_PRESETS[0].id);
                        }}
                        title="Supprimer cette monographie UV-Vis"
                        className="p-2 text-rose-300 bg-[#0A120F] border border-[#1D2F28] hover:border-rose-500/40 rounded-xl cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Bidirectional Beer-Lambert Mode Switch */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-[#C5D6CF]">
                    Calcul Loi de Beer-Lambert
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="beer-mode-absorbance"
                      onClick={() =>
                        onChange({
                          ...input,
                          spectro: {
                            ...input.spectro,
                            beerMode: 'from_absorbance',
                            absorbance: Number(effectivePeakAbsorbance.toFixed(3)),
                          },
                        })
                      }
                      className={`py-1.5 px-2 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                        beerMode === 'from_absorbance'
                          ? 'bg-[#132A22] border-[#2DD4BF] text-[#2DD4BF]'
                          : 'bg-[#0A120F] border-[#1D2F28] text-[#8FA89F]'
                      }`}
                    >
                      A → C (Dosage)
                    </button>
                    <button
                      type="button"
                      data-testid="beer-mode-concentration"
                      onClick={() =>
                        onChange({
                          ...input,
                          spectro: {
                            ...input.spectro,
                            beerMode: 'from_concentration',
                            concMgL: Number(beerRes.concMgL.toFixed(2)),
                          },
                        })
                      }
                      className={`py-1.5 px-2 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                        beerMode === 'from_concentration'
                          ? 'bg-[#132A22] border-[#2DD4BF] text-[#2DD4BF]'
                          : 'bg-[#0A120F] border-[#1D2F28] text-[#8FA89F]'
                      }`}
                    >
                      C → A (Loi direct)
                    </button>
                  </div>
                </div>

                {beerMode === 'from_absorbance' ? (
                  <ParameterSlider
                    label="Absorbance au λmax (A)"
                    value={input.spectro.absorbance}
                    min={0.05}
                    max={1.4}
                    step={0.005}
                    unit="UA"
                    decimals={3}
                    onChange={(v) => onChange({ ...input, spectro: { ...input.spectro, absorbance: v } })}
                    helperText="Zone idéale : 0,20 ≤ A ≤ 0,80"
                  />
                ) : (
                  <ParameterSlider
                    label="Concentration cuve (C)"
                    value={Math.min(maxConcForSlider, input.spectro.concMgL ?? beerRes.concMgL)}
                    min={0.1}
                    max={maxConcForSlider}
                    step={0.1}
                    unit="mg/L"
                    decimals={2}
                    onChange={(v) => onChange({ ...input, spectro: { ...input.spectro, concMgL: v } })}
                    helperText={`A = ε·b·c = ${effectivePeakAbsorbance.toFixed(3)} UA`}
                  />
                )}

                <ParameterSlider
                  label="Trajet optique cuve (b)"
                  value={input.spectro.pathLengthCm}
                  min={0.5}
                  max={5.0}
                  step={0.5}
                  unit="cm"
                  decimals={1}
                  onChange={(v) => onChange({ ...input, spectro: { ...input.spectro, pathLengthCm: v } })}
                />

                <label className="block space-y-1 text-xs">
                  <span className="text-[#C5D6CF]">Volume dilution équivalent (mL)</span>
                  <input
                    type="number"
                    min={10}
                    step={10}
                    value={input.spectro.dilutionVolumeMl}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        spectro: { ...input.spectro, dilutionVolumeMl: Number(e.target.value) || 100 },
                      })
                    }
                    className="w-full px-3 py-2 font-mono text-xs bg-[#0A120F] border border-[#1D2F28] rounded-xl text-[#F1F7F4]"
                  />
                </label>

                <hr className="border-[#1D2F28]" />

                {/* Balayage 200-800 nm */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#F1F7F4]">
                      Balayage spectral (200–800 nm)
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#2DD4BF]">
                      {scanWavelengthNm} nm
                    </span>
                  </div>
                  <ParameterSlider
                    label="Curseur λ analysé"
                    value={scanWavelengthNm}
                    min={scanStartNm}
                    max={scanEndNm}
                    step={1}
                    unit="nm"
                    decimals={0}
                    onChange={(v) => {
                      setIsScanningUv(false);
                      onChange({
                        ...input,
                        spectro: { ...input.spectro, scanWavelengthNm: v },
                      });
                    }}
                    helperText={`${uvCursorPoint.bandInfo.domain} · A(λ) = ${uvCursorPoint.absorbance.toFixed(3)}`}
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <label className="block space-y-1 text-[11px]">
                      <span className="text-[#8FA89F]">λ départ (nm)</span>
                      <input
                        type="number"
                        min={200}
                        max={740}
                        step={10}
                        value={scanStartNm}
                        onChange={(e) => {
                          const nextStart = Math.max(200, Math.min(740, Number(e.target.value) || 200));
                          onChange({
                            ...input,
                            spectro: {
                              ...input.spectro,
                              scanStartNm: nextStart,
                              scanEndNm: Math.max(nextStart + 40, scanEndNm),
                              scanWavelengthNm: Math.max(nextStart, scanWavelengthNm),
                            },
                          });
                        }}
                        className="w-full px-2.5 py-1.5 font-mono text-xs bg-[#0A120F] border border-[#1D2F28] rounded-xl text-[#F1F7F4]"
                      />
                    </label>
                    <label className="block space-y-1 text-[11px]">
                      <span className="text-[#8FA89F]">λ fin (nm)</span>
                      <input
                        type="number"
                        min={250}
                        max={800}
                        step={10}
                        value={scanEndNm}
                        onChange={(e) => {
                          const nextEnd = Math.min(800, Math.max(scanStartNm + 40, Number(e.target.value) || 800));
                          onChange({
                            ...input,
                            spectro: {
                              ...input.spectro,
                              scanEndNm: nextEnd,
                              scanWavelengthNm: Math.min(nextEnd, scanWavelengthNm),
                            },
                          });
                        }}
                        className="w-full px-2.5 py-1.5 font-mono text-xs bg-[#0A120F] border border-[#1D2F28] rounded-xl text-[#F1F7F4]"
                      />
                    </label>
                  </div>
                </div>
              </aside>

              <div className="lg:col-span-8 xl:col-span-9 space-y-5">
                {/* 4 KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <RadialKpiCard
                    label="Teneur / Pureté"
                    value={beerRes.purityPct.toFixed(1).replace('.', ',')}
                    unit="%"
                    subtitle={`${beerRes.foundMassMg} / ${activeUvPreset.labeledMassMg} mg`}
                    progressPct={Math.min(100, beerRes.purityPct)}
                    highlight={true}
                    ringColor={beerRes.inOptimalWindow ? '#2DD4BF' : '#FBBF24'}
                    testId="uv-purity-kpi"
                  />
                  <RadialKpiCard
                    label="Transmittance (%T)"
                    value={beerRes.transmittancePct.toFixed(1).replace('.', ',')}
                    unit="%"
                    subtitle={`Amax = ${effectivePeakAbsorbance.toFixed(3)} UA`}
                    progressPct={Math.min(100, beerRes.transmittancePct)}
                    ringColor="#38BDF8"
                  />
                  <RadialKpiCard
                    label="Concentration C"
                    value={beerRes.concMgL.toFixed(2).replace('.', ',')}
                    unit="mg/L"
                    subtitle={`${beerRes.concMolL.toExponential(2)} mol/L`}
                    progressPct={Math.min(100, (effectivePeakAbsorbance / 1.2) * 100)}
                    ringColor="#A3E635"
                    testId="uv-conc-kpi"
                  />
                  <RadialKpiCard
                    label={`Signal à ${scanWavelengthNm} nm`}
                    value={uvCursorPoint.absorbance.toFixed(3).replace('.', ',')}
                    unit="UA"
                    subtitle={`%T = ${uvCursorPoint.transmittancePct.toFixed(1).replace('.', ',')}%`}
                    progressPct={Math.min(100, (uvCursorPoint.absorbance / 1.4) * 100)}
                    ringColor="#FBBF24"
                    testId="uv-scan-abs-kpi"
                  />
                </div>

                {/* Interactive 200-800 nm UV-Visible Spectral Scan */}
                <div className="bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-display font-bold text-[#F1F7F4]">
                        Spectre d’absorption UV-Visible ({scanStartNm}–{scanEndNm} nm) · {activeUvPreset.solvent}
                      </h3>
                      <p className="text-xs text-[#8FA89F] mt-0.5">
                        {beerRes.windowVerdict} · Cut-off solvant {activeUvPreset.uvCutoffNm} nm · {activeUvPreset.note}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        data-testid="uv-scan-toggle"
                        onClick={() => {
                          if (!isScanningUv && scanWavelengthNm >= scanEndNm) {
                            onChange({
                              ...input,
                              spectro: { ...input.spectro, scanWavelengthNm: scanStartNm },
                            });
                          }
                          setIsScanningUv((prev) => !prev);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
                          isScanningUv
                            ? 'bg-amber-400 text-[#031912]'
                            : 'bg-[#16B384] hover:bg-[#1CC994] text-[#031912]'
                        }`}
                      >
                        {isScanningUv ? (
                          <>
                            <Pause className="w-3.5 h-3.5" aria-hidden={true} />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" aria-hidden={true} />
                            <span>Balayer {scanStartNm}→{scanEndNm} nm</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsScanningUv(false);
                          onChange({
                            ...input,
                            spectro: {
                              ...input.spectro,
                              scanWavelengthNm: Math.min(scanEndNm, Math.max(scanStartNm, activeUvPreset.lambdaMaxNm)),
                            },
                          });
                        }}
                        className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#0A120F] border border-[#1D2F28] hover:border-[#2DD4BF] text-[#2DD4BF] cursor-pointer whitespace-nowrap"
                      >
                        λmax ({activeUvPreset.lambdaMaxNm} nm)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsScanningUv(false);
                          onChange({
                            ...input,
                            spectro: {
                              ...input.spectro,
                              scanStartNm: 200,
                              scanEndNm: 800,
                              scanWavelengthNm: 200,
                            },
                          });
                        }}
                        title="Réinitialiser la fenêtre 200–800 nm"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[#0A120F] border border-[#1D2F28] hover:border-[#2DD4BF] text-[#C5D6CF] cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden={true} />
                        <span>200–800 nm</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsScanningUv(false);
                          onChange({
                            ...input,
                            spectro: {
                              ...input.spectro,
                              scanStartNm: 200,
                              scanEndNm: 400,
                              scanWavelengthNm: Math.min(400, Math.max(200, scanWavelengthNm)),
                            },
                          });
                        }}
                        className="px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[#0A120F] border border-[#1D2F28] hover:border-[#2DD4BF] text-[#9BB3AA] cursor-pointer whitespace-nowrap"
                      >
                        UV (200–400)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsScanningUv(false);
                          onChange({
                            ...input,
                            spectro: {
                              ...input.spectro,
                              scanStartNm: 400,
                              scanEndNm: 800,
                              scanWavelengthNm: Math.max(400, scanWavelengthNm),
                            },
                          });
                        }}
                        className="px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[#0A120F] border border-[#1D2F28] hover:border-[#2DD4BF] text-[#9BB3AA] cursor-pointer whitespace-nowrap"
                      >
                        Visible (400–800)
                      </button>
                      <button
                        type="button"
                        onClick={openPaletteModal}
                        title="Personnaliser les couleurs des graphiques"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[#0A120F] border border-[#1D2F28] hover:border-[#2E4B3F] text-[#C5D6CF] hover:text-[#F1F7F4] cursor-pointer whitespace-nowrap"
                      >
                        <Palette className="w-3.5 h-3.5 text-[#2DD4BF]" aria-hidden={true} />
                        <span>Couleurs</span>
                      </button>
                    </div>
                  </div>

                  {/* Continuous 200-800 nm Electromagnetic Band Bar (Pure SVG) */}
                  <div className="space-y-1">
                    <svg
                      viewBox="0 0 600 28"
                      className="w-full h-7 rounded-lg overflow-hidden border border-[#1D2F28]"
                      role="img"
                      aria-label="Spectre électromagnétique UV-Visible de 200 à 800 nm"
                    >
                      <defs>
                        <linearGradient id="uvVisSpectrumGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#1E1B4B" />
                          <stop offset="22%" stopColor="#312E81" />
                          <stop offset="33%" stopColor="#5B21B6" />
                          <stop offset="38%" stopColor="#7C3AED" />
                          <stop offset="45%" stopColor="#2563EB" />
                          <stop offset="50%" stopColor="#06B6D4" />
                          <stop offset="56%" stopColor="#22C55E" />
                          <stop offset="63%" stopColor="#EAB308" />
                          <stop offset="71%" stopColor="#F97316" />
                          <stop offset="82%" stopColor="#EF4444" />
                          <stop offset="100%" stopColor="#7F1D1D" />
                        </linearGradient>
                      </defs>
                      <rect x="0" y="0" width="600" height="28" fill="url(#uvVisSpectrumGrad)" />
                      {/* UV / Visible boundary at 400 nm -> (400-200)/600 = 200 */}
                      <line x1="200" x2="200" y1="0" y2="28" stroke="#F8FAFC" strokeDasharray="3 2" strokeWidth="1" opacity="0.7" />
                      <text x="100" y="18" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontFamily="monospace">
                        UV (200–400 nm)
                      </text>
                      <text x="400" y="18" textAnchor="middle" fill="#F8FAFC" fontSize="10" fontFamily="monospace" fontWeight="bold">
                        VISIBLE (400–800 nm)
                      </text>
                      {/* λmax marker */}
                      <circle
                        cx={Math.max(4, Math.min(596, activeUvPreset.lambdaMaxNm - 200))}
                        cy="14"
                        r="4"
                        fill="#2DD4BF"
                        stroke="#031912"
                        strokeWidth="1.5"
                      />
                      {/* Active cursor marker */}
                      <line
                        x1={Math.max(2, Math.min(598, scanWavelengthNm - 200))}
                        x2={Math.max(2, Math.min(598, scanWavelengthNm - 200))}
                        y1="0"
                        y2="28"
                        stroke="#FBBF24"
                        strokeWidth="2.5"
                      />
                    </svg>
                  </div>

                  {/* Main Absorption Spectrum Chart */}
                  <div className="h-60 w-full bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={uvSpectrum}
                        onClick={(chartState) => {
                          const clickedLam = Number(chartState?.activeLabel);
                          if (Number.isFinite(clickedLam) && clickedLam >= 200 && clickedLam <= 800) {
                            setIsScanningUv(false);
                            onChange({
                              ...input,
                              spectro: { ...input.spectro, scanWavelengthNm: clickedLam },
                            });
                          }
                        }}
                      >
                        <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" />
                        <XAxis
                          dataKey="lambdaNm"
                          type="number"
                          domain={[scanStartNm, scanEndNm]}
                          stroke={axis.axisStroke}
                          tick={{ fontSize: 11, fill: axis.tickFill }}
                          unit=" nm"
                        />
                        <YAxis domain={[0, 'auto']} stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} />
                        <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                        <ReferenceLine x={400} stroke={axis.axisStroke} strokeDasharray="2 3" label={{ value: '400 nm', fill: axis.tickFill, fontSize: 10, position: 'insideTopRight' }} />
                        <ReferenceLine x={activeUvPreset.lambdaMaxNm} stroke={colors.primary} strokeDasharray="4 4" label={{ value: `λmax ${activeUvPreset.lambdaMaxNm}`, fill: colors.primary, fontSize: 10, position: 'top' }} />
                        {activeUvPreset.secondaryLambdaNm && (
                          <ReferenceLine x={activeUvPreset.secondaryLambdaNm} stroke={colors.secondary} strokeDasharray="3 3" />
                        )}
                        <ReferenceLine x={scanWavelengthNm} stroke={colors.marker} strokeWidth={strokeWidth(2)} />
                        <ReferenceLine y={0.8} stroke={colors.alert} strokeDasharray="3 3" />
                        <ReferenceLine y={0.2} stroke={colors.marker} strokeDasharray="3 3" />
                        <Area
                          type="monotone"
                          dataKey="absorbance"
                          name="Absorbance (UA)"
                          stroke={colors.primary}
                          fill={colors.primary}
                          fillOpacity={0.25}
                          strokeWidth={strokeWidth(2)}
                          isAnimationActive={false}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Live Cursor Readout & Complementary Color Cuvette */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3 space-y-1">
                      <div className="text-[11px] text-[#8FA89F]">Lecture instantanée au curseur</div>
                      <div className="font-mono font-bold tabular-nums text-[#FBBF24]">
                        λ = {uvCursorPoint.lambdaNm} nm · A = {uvCursorPoint.absorbance.toFixed(3)} · %T = {uvCursorPoint.transmittancePct.toFixed(1)}%
                      </div>
                      <div className="text-[11px] text-[#C5D6CF]">{uvCursorPoint.bandInfo.domain}</div>
                    </div>

                    <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3 flex items-center gap-3">
                      <svg viewBox="0 0 36 42" className="w-8 h-9 shrink-0" aria-hidden={true}>
                        <rect x="6" y="4" width="24" height="34" rx="4" fill="#0F1B17" stroke="#475569" strokeWidth="1.5" />
                        <rect x="9" y="13" width="18" height="22" rx="2" fill={uvMaxBandInfo.observedHex} opacity="0.88" />
                      </svg>
                      <div className="min-w-0">
                        <div className="text-[11px] text-[#8FA89F]">Aspect en cuve (à λmax {activeUvPreset.lambdaMaxNm} nm)</div>
                        <div className="font-semibold text-[#F1F7F4] truncate">{uvMaxBandInfo.observedColorLabel}</div>
                        <div className="text-[11px] text-[#9BB3AA] truncate">Absorbe : {uvMaxBandInfo.absorbedColorLabel}</div>
                      </div>
                    </div>

                    <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3 space-y-1">
                      <div className="text-[11px] text-[#8FA89F]">Paramètres spécifiques du composé</div>
                      <div className="font-mono font-bold tabular-nums text-[#2DD4BF]">
                        A¹%₁cm = {activeUvPreset.a1Pct1Cm} · ε = {activeUvPreset.epsilonMol.toLocaleString('fr-FR')}
                      </div>
                      <div className="text-[11px] text-[#C5D6CF]">
                        M = {activeUvPreset.molarMass} g/mol · Prise {activeUvPreset.sampleWeighedMg} mg
                      </div>
                    </div>
                  </div>
                </div>

                {/* Beer-Lambert Linearity & Standard Addition Calculator */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                  <div className="xl:col-span-6 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-3">
                    <div>
                      <h3 className="text-sm font-display font-bold text-[#F1F7F4]">
                        Loi de Beer-Lambert : A = ε · b · c = A¹%₁cm · b · c(%)
                      </h3>
                      <p className="text-xs text-[#8FA89F] mt-0.5 font-mono tabular-nums">
                        A = {activeUvPreset.epsilonMol} × {input.spectro.pathLengthCm.toFixed(1)} × {beerRes.concMolL.toExponential(2)} = {effectivePeakAbsorbance.toFixed(3)} UA
                      </p>
                    </div>
                    <div className="h-48 w-full bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={beerCalibCurve}>
                          <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" />
                          <XAxis dataKey="concMgL" type="number" stroke={axis.axisStroke} tick={{ fontSize: 10, fill: axis.tickFill }} unit=" mg/L" />
                          <YAxis domain={[0, 1.5]} stroke={axis.axisStroke} tick={{ fontSize: 10, fill: axis.tickFill }} />
                          <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                          <Legend wrapperStyle={{ fontSize: '11px' }} />
                          <ReferenceLine y={0.8} stroke={colors.alert} strokeDasharray="3 3" />
                          <ReferenceLine y={0.2} stroke={colors.marker} strokeDasharray="3 3" />
                          <ReferenceLine x={Number(beerRes.concMgL.toFixed(2))} stroke={colors.marker} strokeDasharray="3 3" />
                          <Line type="monotone" dataKey="idealAbsorbance" name="Loi idéale (linéaire)" stroke={colors.primary} strokeWidth={strokeWidth(2)} dot={false} />
                          <Line type="monotone" dataKey="apparentAbsorbance" name="Réponse réelle (lumière parasite)" stroke={colors.secondary} strokeDasharray="4 3" strokeWidth={strokeWidth(2)} dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
                      <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2.5">
                        <div className="text-[10px] text-[#8FA89F] font-sans">Masse PA retrouvée</div>
                        <div className="text-[#F1F7F4] font-bold">{beerRes.foundMassMg.toFixed(2)} mg</div>
                      </div>
                      <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2.5">
                        <div className="text-[10px] text-[#8FA89F] font-sans">Concentration molaire</div>
                        <div className="text-[#2DD4BF] font-bold">{beerRes.concMolL.toExponential(2)} M</div>
                      </div>
                    </div>
                  </div>

                  <div className="xl:col-span-6 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-3">
                    <div>
                      <h3 className="text-sm font-display font-bold text-[#F1F7F4]">
                        Méthode des Ajouts Dosés (Effet de Matrice)
                      </h3>
                      <p className="text-xs text-[#8FA89F] mt-0.5">
                        C_inc = (A₁ · V₂ · C_étalon) / (VT · A₂ − A₁ · V₁)
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5 text-xs">
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#8FA89F]">A₁ (inconnu)</span>
                        <input
                          type="number"
                          step="0.01"
                          value={input.spectro.stdAddAUnknown}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              spectro: { ...input.spectro, stdAddAUnknown: Number(e.target.value) || 0 },
                            })
                          }
                          className="w-full px-2.5 py-1.5 font-mono text-xs bg-[#0A120F] border border-[#1D2F28] rounded-xl text-[#F1F7F4]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#8FA89F]">A₂ (+ étalon)</span>
                        <input
                          type="number"
                          step="0.01"
                          value={input.spectro.stdAddAPlus}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              spectro: { ...input.spectro, stdAddAPlus: Number(e.target.value) || 0 },
                            })
                          }
                          className="w-full px-2.5 py-1.5 font-mono text-xs bg-[#0A120F] border border-[#1D2F28] rounded-xl text-[#F1F7F4]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#8FA89F]">C_étalon (M)</span>
                        <input
                          type="number"
                          step="0.0001"
                          value={input.spectro.stdAddCStd}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              spectro: { ...input.spectro, stdAddCStd: Number(e.target.value) || 0 },
                            })
                          }
                          className="w-full px-2.5 py-1.5 font-mono text-xs bg-[#0A120F] border border-[#1D2F28] rounded-xl text-[#F1F7F4]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#8FA89F]">V₁ éch. (mL)</span>
                        <input
                          type="number"
                          step="1"
                          value={input.spectro.stdAddV1}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              spectro: { ...input.spectro, stdAddV1: Number(e.target.value) || 1 },
                            })
                          }
                          className="w-full px-2.5 py-1.5 font-mono text-xs bg-[#0A120F] border border-[#1D2F28] rounded-xl text-[#F1F7F4]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#8FA89F]">V₂ étalon (mL)</span>
                        <input
                          type="number"
                          step="1"
                          value={input.spectro.stdAddV2}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              spectro: { ...input.spectro, stdAddV2: Number(e.target.value) || 1 },
                            })
                          }
                          className="w-full px-2.5 py-1.5 font-mono text-xs bg-[#0A120F] border border-[#1D2F28] rounded-xl text-[#F1F7F4]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#8FA89F]">VT fiole (mL)</span>
                        <input
                          type="number"
                          step="5"
                          value={input.spectro.stdAddVT}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              spectro: { ...input.spectro, stdAddVT: Number(e.target.value) || 1 },
                            })
                          }
                          className="w-full px-2.5 py-1.5 font-mono text-xs bg-[#0A120F] border border-[#1D2F28] rounded-xl text-[#F1F7F4]"
                        />
                      </label>
                    </div>
                    <div className="bg-[#0A120F] border border-[#235C48] rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#C5D6CF]">Concentration inconnue (C_inc)</span>
                      <span className="font-mono font-bold tabular-nums text-[#2DD4BF]">
                        {stdAddRes.cUnknownMolL > 0 ? `${stdAddRes.cUnknownMolL.toExponential(3)} mol/L` : 'Saisie invalide'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 5B. FTIR */}
          {input.spectro.subMode === 'ftir' && (
            <div className="bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-display font-bold text-[#F1F7F4]">
                    Spectre Infrarouge FTIR — {activeFtirMol.label} ({activeFtirMol.formula})
                  </h3>
                  <p className="text-xs text-[#8FA89F] mt-0.5">{activeFtirMol.summary}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {allFtir.map((m) => {
                    const isCustom = customFtir.some((c) => c.id === m.id);
                    return (
                      <div key={m.id} className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onChange({ ...input, spectro: { ...input.spectro, ftirMolId: m.id } })}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                            input.spectro.ftirMolId === m.id
                              ? 'bg-[#16B384] border-[#2DD4BF] text-[#031912]'
                              : 'bg-[#0A120F] border-[#1D2F28] text-[#9BB3AA]'
                          }`}
                        >
                          {m.label.split('(')[0].trim()}
                        </button>
                        {isCustom && onDeleteFtir && (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteFtir(m.id);
                              if (input.spectro.ftirMolId === m.id) {
                                onChange({ ...input, spectro: { ...input.spectro, ftirMolId: FTIR_MOLECULES[0].id } });
                              }
                            }}
                            title="Supprimer cette molécule FTIR"
                            className="p-1.5 text-rose-300 bg-[#0A120F] border border-[#1D2F28] hover:border-rose-500/40 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden={true} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    onClick={openPaletteModal}
                    title="Personnaliser les couleurs des graphiques"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[#0A120F] border border-[#1D2F28] hover:border-[#2E4B3F] text-[#C5D6CF] hover:text-[#F1F7F4] cursor-pointer whitespace-nowrap"
                  >
                    <Palette className="w-3.5 h-3.5 text-[#2DD4BF]" aria-hidden={true} />
                    <span>Couleurs</span>
                  </button>
                </div>
              </div>

              <div className="h-64 w-full bg-[#0A120F] border border-[#1D2F28] rounded-xl p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={ftirSpectrum}>
                    <CartesianGrid stroke={axis.gridStroke} strokeDasharray="3 3" />
                    <XAxis dataKey="wavenumber" reversed={true} stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} />
                    <YAxis domain={[0, 100]} stroke={axis.axisStroke} tick={{ fontSize: 11, fill: axis.tickFill }} />
                    <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                    <ReferenceLine x={1500} stroke={colors.marker} strokeDasharray="4 4" />
                    <Line type="monotone" dataKey="transmittancePct" name="Transmittance (%)" stroke={colors.secondary} strokeWidth={strokeWidth(2)} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {activeFtirMol.peaks.map((pk) => (
                  <div key={pk.centerCm} className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3 text-xs">
                    <div className="font-mono font-bold text-[#2DD4BF]">{pk.centerCm} cm⁻¹</div>
                    <div className="text-[#C5D6CF] mt-0.5">{pk.assignment}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5C. Atomic Spectroscopy */}
          {input.spectro.subMode === 'atomic' && (
            <div className="bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
              <div>
                <h3 className="text-sm font-display font-bold text-[#F1F7F4]">
                  Spectroscopie Atomique (SAA Flamme / Four Graphite / Hydrures / Vapeur Froide / ICP-OES)
                </h3>
                <p className="text-xs text-[#8FA89F] mt-0.5">
                  Sélectionnez la technique atomique adaptée aux impuretés élémentaires pharmaceutiques (ICH Q3D).
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {ATOMIC_TECHNIQUES.map((tech) => {
                  const selected = tech.id === input.spectro.atomicTechId;
                  return (
                    <button
                      key={tech.id}
                      type="button"
                      onClick={() =>
                        onChange({ ...input, spectro: { ...input.spectro, atomicTechId: tech.id } })
                      }
                      className={`text-left p-4 rounded-xl border space-y-2 cursor-pointer transition-all ${
                        selected
                          ? 'bg-[#132A22] border-[#2DD4BF]'
                          : 'bg-[#0A120F] border-[#1D2F28] hover:border-[#2C4A3E]'
                      }`}
                    >
                      <div className="text-xs font-bold text-[#2DD4BF]">{tech.name}</div>
                      <div className="text-[11px] font-mono text-[#F1F7F4]">{tech.atomizerTempLabel}</div>
                      <div className="text-[11px] text-[#A3E635]">LOD : {tech.lodLabel}</div>
                      <div className="text-[11px] text-[#9BB3AA]">Éléments : {tech.targetElements}</div>
                    </button>
                  );
                })}
              </div>
              <div className="bg-[#0A120F] border border-[#235C48] rounded-xl p-4 text-xs space-y-1">
                <div className="font-semibold text-[#F1F7F4]">
                  Interférences & Contrôle Qualité — {activeAtomicTech.name}
                </div>
                <p className="text-[#9BB3AA]">{activeAtomicTech.interferencesAndNotes}</p>
              </div>
              {customAtomicNotes.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {customAtomicNotes.map((item) => (
                    <div
                      key={item.id}
                      className="bg-[#0A120F] border border-[#2DD4BF]/40 rounded-xl p-3 text-xs flex items-start justify-between gap-2"
                    >
                      <div>
                        <div className="font-semibold text-[#2DD4BF]">
                          {item.analyte} ({item.techId})
                        </div>
                        <div className="text-[#9BB3AA] mt-0.5">{item.matrixNote}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setCustomAtomicNotes((prev) => prev.filter((x) => x.id !== item.id))
                        }
                        className="p-1 text-rose-300 hover:text-rose-200 cursor-pointer"
                        title="Supprimer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <CustomCompoundModal
        open={modalOpen}
        title={`Ajouter un composé — ${activeTopicMeta.shortLabel}`}
        subtitle="Créez un composé ou un cas analytique personnalisé et lancez la simulation."
        error={formError}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitCustomCompound}
      >
        <div className="space-y-1">
          <label className="block text-xs font-medium text-[#C5D6CF]">
            Nom du composé / essai *
          </label>
          <input
            type="text"
            data-testid="instr-custom-name"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Ex : Ibuprofène / Artéméther / Ion Li⁺..."
            className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
          />
        </div>

        {input.topic === 'hplc_gc' && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">Mode chromatographique</label>
              <select
                value={hplcMode}
                onChange={(e) => setHplcMode(e.target.value as ChromatographyMode)}
                className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
              >
                <option value="hplc_rp18">CLHP Phase Inverse (RP-18)</option>
                <option value="hplc_np">CLHP Phase Normale (Silice)</option>
                <option value="gc">CPG / GC Capillaire</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Temps mort tM (min)</label>
                <input
                  type="number"
                  step="0.1"
                  value={hplcTm}
                  onChange={(e) => setHplcTm(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Largeur wb (min)</label>
                <input
                  type="number"
                  step="0.02"
                  value={hplcWb}
                  onChange={(e) => setHplcWb(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Rétention tR,A (min)</label>
                <input
                  type="number"
                  step="0.1"
                  value={hplcTrA}
                  onChange={(e) => setHplcTrA(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Rétention tR,B (min)</label>
                <input
                  type="number"
                  step="0.1"
                  value={hplcTrB}
                  onChange={(e) => setHplcTrB(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
            </div>
          </div>
        )}

        {input.topic === 'tlc' && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">Phase stationnaire</label>
              <select
                value={tlcPhase}
                onChange={(e) => setTlcPhase(e.target.value as 'silica_np' | 'rp18')}
                className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
              >
                <option value="silica_np">Silice F254 (Phase Normale)</option>
                <option value="rp18">Silice greffée C18 (RP-18)</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Front x₀ (mm)</label>
                <input
                  type="number"
                  step="1"
                  value={tlcFront}
                  onChange={(e) => setTlcFront(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Tache A xA (mm)</label>
                <input
                  type="number"
                  step="1"
                  value={tlcSpotA}
                  onChange={(e) => setTlcSpotA(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Tache B xB (mm)</label>
                <input
                  type="number"
                  step="1"
                  value={tlcSpotB}
                  onChange={(e) => setTlcSpotB(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
            </div>
          </div>
        )}

        {input.topic === 'ion_calib' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIcTarget('calib')}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                  icTarget === 'calib'
                    ? 'bg-[#132A22] border-[#2DD4BF] text-[#2DD4BF]'
                    : 'bg-[#0A120F] border-[#1D2F28] text-[#8FA89F]'
                }`}
              >
                Gamme d’étalonnage
              </button>
              <button
                type="button"
                onClick={() => setIcTarget('ion')}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                  icTarget === 'ion'
                    ? 'bg-[#132A22] border-[#2DD4BF] text-[#2DD4BF]'
                    : 'bg-[#0A120F] border-[#1D2F28] text-[#8FA89F]'
                }`}
              >
                Ion CEI (Kohlrausch)
              </button>
            </div>
            {icTarget === 'calib' ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#C5D6CF]">Pente b (signal / conc)</label>
                  <input
                    type="number"
                    step="any"
                    value={calibSlope}
                    onChange={(e) => setCalibSlope(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#C5D6CF]">Signal inconnu</label>
                  <input
                    type="number"
                    step="any"
                    value={calibUnknown}
                    onChange={(e) => setCalibUnknown(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#C5D6CF]">Facteur dilution</label>
                  <input
                    type="number"
                    step="1"
                    value={calibDilution}
                    onChange={(e) => setCalibDilution(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#C5D6CF]">Unité conc.</label>
                  <input
                    type="text"
                    value={calibUnit}
                    onChange={(e) => setCalibUnit(e.target.value)}
                    className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#C5D6CF]">Symbole ion</label>
                  <input
                    type="text"
                    value={ionSymbol}
                    onChange={(e) => setIonSymbol(e.target.value)}
                    className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#C5D6CF]">Type</label>
                  <select
                    value={ionType}
                    onChange={(e) => setIonType(e.target.value as 'cation' | 'anion')}
                    className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                  >
                    <option value="cation">Cation (+)</option>
                    <option value="anion">Anion (-)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#C5D6CF]">Valence |z|</label>
                  <input
                    type="number"
                    step="1"
                    value={ionCharge}
                    onChange={(e) => setIonCharge(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#C5D6CF]">Λ° (mS·m²/mol)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={ionLambda}
                    onChange={(e) => setIonLambda(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {input.topic === 'capillary_ep' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Mode EC</label>
                <select
                  value={ceMode}
                  onChange={(e) => setCeMode(e.target.value as CapillaryEpMode)}
                  className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                >
                  <option value="CZE">CZE</option>
                  <option value="MEKC">MEKC</option>
                  <option value="CGE">CGE</option>
                  <option value="CIEF">CIEF</option>
                  <option value="CITP">CITP</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Fenêtre TDM</label>
                <input
                  type="text"
                  value={ceWindow}
                  onChange={(e) => setCeWindow(e.target.value)}
                  className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">pH tampon</label>
                <input
                  type="number"
                  step="0.1"
                  value={cePh}
                  onChange={(e) => setCePh(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Tension (kV)</label>
                <input
                  type="number"
                  step="1"
                  value={ceKv}
                  onChange={(e) => setCeKv(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Mobilité μ (10⁻⁵)</label>
                <input
                  type="number"
                  step="0.5"
                  value={ceMob}
                  onChange={(e) => setCeMob(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
            </div>
          </div>
        )}

        {input.topic === 'spectroscopy' && input.spectro.subMode === 'uv_vis' && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">λmax (190–800 nm)</label>
              <input
                type="number"
                step="1"
                value={uvLambda}
                onChange={(e) => setUvLambda(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">Solvant</label>
              <input
                type="text"
                value={uvSolvent}
                onChange={(e) => setUvSolvent(e.target.value)}
                className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">A¹%₁cm</label>
              <input
                type="number"
                step="1"
                value={uvA1Pct}
                onChange={(e) => setUvA1Pct(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">MM (g/mol)</label>
              <input
                type="number"
                step="any"
                value={uvMw}
                onChange={(e) => setUvMw(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">Prise d’essai (mg)</label>
              <input
                type="number"
                step="any"
                value={uvMassMg}
                onChange={(e) => setUvMassMg(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">Dilution totale (mL)</label>
              <input
                type="number"
                step="10"
                value={uvDilVol}
                onChange={(e) => setUvDilVol(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
              />
            </div>
            <div className="col-span-2 space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">Absorbance mesurée (UA)</label>
              <input
                type="number"
                step="0.005"
                value={uvAbs}
                onChange={(e) => setUvAbs(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
              />
            </div>
          </div>
        )}

        {input.topic === 'spectroscopy' && input.spectro.subMode === 'ftir' && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#C5D6CF]">Formule brute</label>
              <input
                type="text"
                value={ftirFormula}
                onChange={(e) => setFtirFormula(e.target.value)}
                className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Bande 1 (cm⁻¹)</label>
                <input
                  type="number"
                  step="5"
                  value={ftirPeak1}
                  onChange={(e) => setFtirPeak1(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Attribution 1</label>
                <input
                  type="text"
                  value={ftirPeak1Label}
                  onChange={(e) => setFtirPeak1Label(e.target.value)}
                  className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Bande 2 (cm⁻¹)</label>
                <input
                  type="number"
                  step="5"
                  value={ftirPeak2}
                  onChange={(e) => setFtirPeak2(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#C5D6CF]">Attribution 2</label>
                <input
                  type="text"
                  value={ftirPeak2Label}
                  onChange={(e) => setFtirPeak2Label(e.target.value)}
                  className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
                />
              </div>
            </div>
          </div>
        )}

        {input.topic === 'spectroscopy' && input.spectro.subMode === 'atomic' && (
          <div className="space-y-1">
            <label className="block text-xs font-medium text-[#C5D6CF]">
              Note matrice / contrôle ICH Q3D
            </label>
            <input
              type="text"
              value={atomicMatrixNote}
              onChange={(e) => setAtomicMatrixNote(e.target.value)}
              className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </div>
        )}
      </CustomCompoundModal>
    </div>
  );
}
