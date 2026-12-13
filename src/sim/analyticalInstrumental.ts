import { withBaseUrl } from '../utils/assetUrl';

export type InstrumentalTopicId =
  | 'hplc_gc'
  | 'tlc'
  | 'ion_calib'
  | 'capillary_ep'
  | 'spectroscopy';

export interface SyllabusPdfDoc {
  id: string;
  title: string;
  subtitle: string;
  url: string;
  topic: InstrumentalTopicId;
}

export const CHEMISTRY_SYLLABUS_DOCS: SyllabusPdfDoc[] = [
  {
    id: 'sep_chap1_2',
    title: 'Analyse Instrumentale — Séparation Chap. 1 & 2 (2026)',
    subtitle: 'Théorie chromatographique, CLHP, Purnell, série éluotrope',
    url: withBaseUrl('assets/aistudio/Cours_d_analyse_instrumentale_2026_Separation_partie_Chap_1_et_2_3e7c964a.pdf'),
    topic: 'hplc_gc',
  },
  {
    id: 'instr_slides_cpg',
    title: 'Cours d’Analyse Instrumentale (Slides Bac 3 Pharmacie)',
    subtitle: 'CLHP, CPG complète (gaz vecteurs, 6 détecteurs, squalane) & trans-anéthole',
    url: withBaseUrl('assets/aistudio/Cours_d_analyse_instrumentale_51ac999f.pdf'),
    topic: 'hplc_gc',
  },
  {
    id: 'instr_24_25',
    title: 'Cours d’Analyse Instrumentale 2024–2025',
    subtitle: 'Dr. Murhula — CLHP, Ex 1.1 / 1.2, CPG & Planaire',
    url: withBaseUrl('assets/aistudio/Cours_d_analyse_instrumentale_24-25_03765075.pdf'),
    topic: 'hplc_gc',
  },
  {
    id: 'tlc_planaire',
    title: 'Chromatographie Planaire (CCM / TLC)',
    subtitle: 'Rf, k, N, H, résolution R, Ex 5.1 & 5.2 stéroïdes RP-18',
    url: withBaseUrl('assets/aistudio/Chromatologie_Planaire_043b22ad.pdf'),
    topic: 'tlc',
  },
  {
    id: 'ion_chrom',
    title: 'Chromatographie Ionique (CEI)',
    subtitle: 'Loi de Kohlrausch Λ°, suppresseur d’ions & Ex 4.2 sel de régime',
    url: withBaseUrl('assets/aistudio/Chromatologie_Ionique_b4394250.pdf'),
    topic: 'ion_calib',
  },
  {
    id: 'capillary_ep',
    title: 'Électrophorèse Capillaire (EC)',
    subtitle: 'Flux électroosmotique, CZE/MEKC/CGE/CIEF & étalon interne',
    url: withBaseUrl('assets/aistudio/ELECTROPHORESE_CAPILLAIRE__73cd3a2d.pdf'),
    topic: 'capillary_ep',
  },
  {
    id: 'spectro_2026',
    title: 'Méthodes Spectroscopiques Instrumentales (2026)',
    subtitle: 'Dr. Ombeni — UV-Vis, Beer-Lambert, SAA/ICP, FTIR & dosages',
    url: withBaseUrl('assets/aistudio/2026_CHAN2_Partim_M_thodes_Spectroscopiques_Instrumentales_COMPILEE_7caa9eb6.pdf'),
    topic: 'spectroscopy',
  },
  {
    id: 'chan_ii_24_25',
    title: 'CHAN II Compilé 2024–2025 (UOB)',
    subtitle: 'UV-Vis, SAA, spectroscopies moléculaires & exercices pharmaceutiques',
    url: withBaseUrl('assets/aistudio/2024_2025_CHAN_II-Compile_e_102453_9ed9f602.pdf'),
    topic: 'spectroscopy',
  },
];

// ============================================================================
// 1. CHROMATOGRAPHIE SUR COLONNE (CLHP / HPLC & CPG / GC)
// ============================================================================

export type ChromatographyMode = 'hplc_np' | 'hplc_rp18' | 'gc';
export type GcCarrierGas = 'He' | 'N2' | 'H2';
export type GcStationaryPhaseId = 'squalane' | 'pdms_db1' | 'phenyl_db5' | 'peg_wax' | 'ionic_liquid';

export interface HplcGcInput {
  mode: ChromatographyMode;
  presetId: string;
  columnLengthMm: number; // L en mm (CLHP) ou m (CPG * 1000)
  particleSizeUm: number; // dp en µm (CLHP)
  deadTimeMin: number; // tM (min)
  retentionAMin: number; // tR,A (min)
  retentionBMin: number; // tR,B (min)
  peakWidthAMin: number; // wb,A (min)
  peakWidthBMin: number; // wb,B (min)
  gradientTimeMin: number; // tG (min) pour capacité de pics P
  organicPct: number; // % modificateur organique (ex: MeOH ou ACN en RP-18)
  organicSolvent: 'MeOH' | 'ACN' | 'EtOH' | 'Hexane';
  gcCarrierGas: GcCarrierGas;
  gcLinearVelocityCmS: number; // u (cm/s)
  gcOvenTempC: number; // T (°C) jusqu'à 400 °C
  gcRampCPerMin: number; // β (°C/min)
  gcStationaryPhase: GcStationaryPhaseId;
  // Exercice 1.1 partage en batch (silice + solvant)
  batchVsMl: number;
  batchVmMl: number;
  batchMassAddedMg: number;
  batchAliquotMl: number;
  batchEvapResidueMg: number;
}

export interface ChromatogramPoint {
  t: number;
  signalA: number;
  signalB: number;
  totalSignal: number;
}

export interface VanDeemterPoint {
  u: number;
  hHe: number;
  hN2: number;
  hH2: number;
}

export interface HplcGcPreset {
  id: string;
  label: string;
  mode: ChromatographyMode;
  description: string;
  columnLengthMm: number;
  particleSizeUm: number;
  deadTimeMin: number;
  retentionAMin: number;
  retentionBMin: number;
  peakWidthAMin: number;
  peakWidthBMin: number;
  gradientTimeMin: number;
  organicPct: number;
  organicSolvent: HplcGcInput['organicSolvent'];
}

export const HPLC_GC_PRESETS: HplcGcPreset[] = [
  {
    id: 'ex_1_2_cours',
    label: 'Exercice 1.2 Cours (VR1=6, VR2=7, VM=1)',
    mode: 'hplc_rp18',
    description: 'Calcul de k’₁ = 5, k’₂ = 6 et sélectivité α = 1,20 (F = 1 mL/min).',
    columnLengthMm: 150,
    particleSizeUm: 5,
    deadTimeMin: 1.0,
    retentionAMin: 6.0,
    retentionBMin: 7.0,
    peakWidthAMin: 0.42,
    peakWidthBMin: 0.48,
    gradientTimeMin: 10,
    organicPct: 55,
    organicSolvent: 'MeOH',
  },
  {
    id: 'paracetamol_caffeine_rp18',
    label: 'Paracétamol & Caféine (CLHP RP-18)',
    mode: 'hplc_rp18',
    description: 'Séparation pharmaceutique en phase inverse C18 (Eau / MeOH 65:35, 254 nm).',
    columnLengthMm: 150,
    particleSizeUm: 5,
    deadTimeMin: 1.2,
    retentionAMin: 3.4,
    retentionBMin: 5.1,
    peakWidthAMin: 0.3,
    peakWidthBMin: 0.38,
    gradientTimeMin: 12,
    organicPct: 35,
    organicSolvent: 'MeOH',
  },
  {
    id: 'steroid_np_silica',
    label: 'Stéroïdes sur Silice Vierge (Phase Normale)',
    mode: 'hplc_np',
    description: 'Élution en phase normale (n-Hexane / Acétate d’éthyle) : moins polaire sort en premier.',
    columnLengthMm: 250,
    particleSizeUm: 5,
    deadTimeMin: 1.8,
    retentionAMin: 4.5,
    retentionBMin: 6.8,
    peakWidthAMin: 0.45,
    peakWidthBMin: 0.55,
    gradientTimeMin: 15,
    organicPct: 80,
    organicSolvent: 'Hexane',
  },
  {
    id: 'cpg_capillary_terpenes',
    label: 'CPG Capillaire — Terpènes (α-pinène / Eugénol)',
    mode: 'gc',
    description: 'Colonne capillaire 30 m × 0,25 mm (DB-5), gaz vecteur Hélium, détection FID.',
    columnLengthMm: 30000,
    particleSizeUm: 0.25,
    deadTimeMin: 1.5,
    retentionAMin: 7.2,
    retentionBMin: 10.6,
    peakWidthAMin: 0.16,
    peakWidthBMin: 0.22,
    gradientTimeMin: 20,
    organicPct: 0,
    organicSolvent: 'Hexane',
  },
];

export interface EluotropicSolvent {
  name: string;
  polarityEpsilon0: number; // Série éluotrope (silice Al2O3 / SiO2)
  uvCutoffNm: number;
  viscosityMpas: number;
  rpStrength: string;
}

export const ELUOTROPIC_SOLVENTS: EluotropicSolvent[] = [
  { name: 'n-Hexane', polarityEpsilon0: 0.01, uvCutoffNm: 195, viscosityMpas: 0.31, rpStrength: 'Très fort (NP faible)' },
  { name: 'Cyclohexane', polarityEpsilon0: 0.04, uvCutoffNm: 200, viscosityMpas: 0.98, rpStrength: 'Très faible (NP)' },
  { name: 'Toluène', polarityEpsilon0: 0.29, uvCutoffNm: 285, viscosityMpas: 0.59, rpStrength: 'Intermédiaire NP' },
  { name: 'Chloroforme', polarityEpsilon0: 0.4, uvCutoffNm: 245, viscosityMpas: 0.57, rpStrength: 'Intermédiaire NP' },
  { name: 'Dichlorométhane', polarityEpsilon0: 0.42, uvCutoffNm: 233, viscosityMpas: 0.44, rpStrength: 'Intermédiaire NP' },
  { name: 'Acétate d’éthyle', polarityEpsilon0: 0.58, uvCutoffNm: 256, viscosityMpas: 0.45, rpStrength: 'Moyen (NP fort)' },
  { name: 'Acétonitrile (ACN)', polarityEpsilon0: 0.65, uvCutoffNm: 190, viscosityMpas: 0.37, rpStrength: 'Éluant RP fort (faible η)' },
  { name: 'Méthanol (MeOH)', polarityEpsilon0: 0.95, uvCutoffNm: 205, viscosityMpas: 0.55, rpStrength: 'Éluant RP moyen (pic η ~45%)' },
  { name: 'Eau (H₂O)', polarityEpsilon0: 1.0, uvCutoffNm: 190, viscosityMpas: 0.89, rpStrength: 'Éluant RP le plus faible' },
];

export interface GcDetectorSpec {
  id: 'TCD' | 'FID' | 'NPD' | 'ECD' | 'PID' | 'MS';
  name: string;
  principle: string;
  selectivity: string;
  lod: string;
  destructive: boolean;
}

export const GC_DETECTORS: GcDetectorSpec[] = [
  {
    id: 'TCD',
    name: 'TCD (Conductivité Thermique)',
    principle: 'Pont de Wheatstone (catharomètre) mesurant la différence de conductivité thermique vs gaz vecteur (He/H₂).',
    selectivity: 'Universel (organiques & gaz permanents H₂O, CO₂, N₂)',
    lod: '10⁻⁶ à 10⁻⁷ g/mL (moyenne)',
    destructive: false,
  },
  {
    id: 'FID',
    name: 'FID (Ionisation de Flamme H₂/Air)',
    principle: 'Pyrolyse des liaisons C–H dans une flamme hydrogène-air produisant des ions collectés entre 2 électrodes.',
    selectivity: 'Quasi-universel organiques (C–H) ; insensible H₂O, CO₂, gaz nobles',
    lod: '10⁻¹² g/s (très sensible, linéaire 10⁷)',
    destructive: true,
  },
  {
    id: 'NPD',
    name: 'NPD (Thermoïonique Azote-Phosphore)',
    principle: 'Perle de rubidium chauffée sélective pour les radicaux azotés et phosphorés.',
    selectivity: 'Sélectif N et P (alcaloïdes, médicaments azotés, organophosphorés)',
    lod: '10⁻¹³ g/s',
    destructive: true,
  },
  {
    id: 'ECD',
    name: 'ECD (Capture d’Électrons)',
    principle: 'Source β⁻ (⁶³Ni) ionisant N₂ ; les molécules électrophiles capturent les e⁻ thermiques et diminuent le courant.',
    selectivity: 'Halogénés (Cl, Br, F), dérivés nitrés, pesticides, organométalliques',
    lod: '10⁻¹⁴ g/s (ultra-sensible)',
    destructive: false,
  },
  {
    id: 'PID',
    name: 'PID (Photo-Ionisation UV)',
    principle: 'Lampe UV (9,5–11,7 eV) ionisant les composés dont le potentiel d’ionisation est inférieur.',
    selectivity: 'Aromatiques, alcènes, composés soufrés / aminés',
    lod: '10⁻¹² g/s',
    destructive: false,
  },
  {
    id: 'MS',
    name: 'GC-MS (Spectrométrie de Masse)',
    principle: 'Ionisation EI (70 eV) ou CI suivie de séparation m/z (quadripôle, TOF) et identification spectrale.',
    selectivity: 'Universel + identification structurale (mode SCAN ou SIM)',
    lod: '10⁻¹³ g (SIM)',
    destructive: true,
  },
];

export const GC_STATIONARY_PHASES: {
  id: GcStationaryPhaseId;
  name: string;
  polarity: string;
  tMaxC: number;
  uses: string;
}[] = [
  {
    id: 'squalane',
    name: 'Squalane (C₃₀H₆₂)',
    polarity: 'Référence apolaire (I = 0 McReynolds)',
    tMaxC: 150,
    uses: 'Étalon historique des indices de rétention de Kovats ; hydrocarbures.',
  },
  {
    id: 'pdms_db1',
    name: '100% Polydiméthylsiloxane (DB-1 / HP-1)',
    polarity: 'Apolaire',
    tMaxC: 350,
    uses: 'Séparation selon les points d’ébullition : hydrocarbures, solvants, médicaments.',
  },
  {
    id: 'phenyl_db5',
    name: '5% Phényl-95% Méthylpolysiloxane (DB-5)',
    polarity: 'Faiblement polaire',
    tMaxC: 360,
    uses: 'Colonne standard universelle en pharmacie, toxicologie et huiles essentielles.',
  },
  {
    id: 'peg_wax',
    name: 'Polyéthylène glycol (Carbowax / PEG)',
    polarity: 'Polaire',
    tMaxC: 260,
    uses: 'Alcools, acides gras FAME, esters, solvants polaires résiduels (ICH Q3C).',
  },
  {
    id: 'ionic_liquid',
    name: 'Liquides Ioniques (SLB-IL)',
    polarity: 'Très polaire / sélectif',
    tMaxC: 300,
    uses: 'Isomères géométriques, composés polaires à haute température sans saignement.',
  },
];

export function computeBatchPartitionK(
  vsMl: number,
  vmMl: number,
  massAddedMg: number,
  aliquotMl: number,
  evapResidueMg: number
): { cmMgMl: number; msMg: number; csMgMl: number; kPartition: number } {
  const safeAliquot = Math.max(0.1, aliquotMl);
  const safeVs = Math.max(0.1, vsMl);
  const cmMgMl = evapResidueMg / safeAliquot;
  const massInMobileMg = cmMgMl * vmMl;
  const msMg = Math.max(0, massAddedMg - massInMobileMg);
  const csMgMl = msMg / safeVs;
  const kPartition = cmMgMl > 0 ? csMgMl / cmMgMl : 0;
  return {
    cmMgMl: Number(cmMgMl.toFixed(3)),
    msMg: Number(msMg.toFixed(2)),
    csMgMl: Number(csMgMl.toFixed(3)),
    kPartition: Number(kPartition.toFixed(2)),
  };
}

export function computeMixtureViscosityMpas(
  solvent: HplcGcInput['organicSolvent'],
  organicPct: number
): number {
  const f = Math.max(0, Math.min(1, organicPct / 100));
  if (solvent === 'MeOH') {
    // Eau-Méthanol présente un maximum de viscosité marqué (~1,84 mPa·s vers 45% MeOH)
    return Number((0.89 * (1 - f) + 0.55 * f + 4.4 * f * (1 - f)).toFixed(2));
  }
  if (solvent === 'EtOH') {
    return Number((0.89 * (1 - f) + 1.2 * f + 5.8 * f * (1 - f)).toFixed(2));
  }
  if (solvent === 'ACN') {
    // Eau-ACN reste peu visqueux (< 1,05 mPa·s) -> faible contre-pression CLHP
    return Number((0.89 * (1 - f) + 0.37 * f + 1.4 * f * (1 - f)).toFixed(2));
  }
  return 0.31;
}

export function computeChromatographyMetrics(input: HplcGcInput): {
  tPrimeA: number;
  tPrimeB: number;
  kA: number;
  kB: number;
  alpha: number;
  nPlatesA: number;
  nPlatesB: number;
  nAvg: number;
  hMm: number;
  reducedH: number;
  resolutionDirect: number;
  resolutionPurnell: number;
  peakCapacity: number;
  mixtureViscosityMpas: number;
  chromatogram: ChromatogramPoint[];
  vanDeemter: VanDeemterPoint[];
  status: 'optimal' | 'insuffisant' | 'long';
  statusText: string;
} {
  const tM = Math.max(0.1, input.deadTimeMin);
  const tRA = Math.max(tM + 0.05, input.retentionAMin);
  const tRB = Math.max(tM + 0.05, input.retentionBMin);
  const wA = Math.max(0.03, input.peakWidthAMin);
  const wB = Math.max(0.03, input.peakWidthBMin);

  const tPrimeA = Math.max(0, tRA - tM);
  const tPrimeB = Math.max(0, tRB - tM);
  const kA = tPrimeA / tM;
  const kB = tPrimeB / tM;

  const kMin = Math.max(0.001, Math.min(kA, kB));
  const kMax = Math.max(kA, kB);
  const alpha = kMax / kMin;

  const nPlatesA = 16 * Math.pow(tRA / wA, 2);
  const nPlatesB = 16 * Math.pow(tRB / wB, 2);
  const nAvg = (nPlatesA + nPlatesB) / 2;

  const hMm = input.columnLengthMm / Math.max(1, nAvg);
  const reducedH = (hMm * 1000) / Math.max(0.1, input.particleSizeUm);

  const resolutionDirect = (2 * Math.abs(tRB - tRA)) / (wA + wB);
  const resolutionPurnell =
    0.25 * Math.sqrt(nAvg) * ((alpha - 1) / alpha) * (kMax / (1 + kMax));

  const wAvg = (wA + wB) / 2;
  const peakCapacity = 1 + Math.max(0, input.gradientTimeMin) / wAvg;
  const mixtureViscosityMpas = computeMixtureViscosityMpas(input.organicSolvent, input.organicPct);

  const sigmaA = wA / 4;
  const sigmaB = wB / 4;
  const tMaxPlot = Math.max(tRA, tRB) + 2.5 * Math.max(wA, wB) + 0.5;
  const steps = 76;
  const chromatogram: ChromatogramPoint[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * tMaxPlot;
    const signalA = 100 * Math.exp(-0.5 * Math.pow((t - tRA) / sigmaA, 2));
    const signalB = 88 * Math.exp(-0.5 * Math.pow((t - tRB) / sigmaB, 2));
    chromatogram.push({
      t: Number(t.toFixed(2)),
      signalA: Number(signalA.toFixed(2)),
      signalB: Number(signalB.toFixed(2)),
      totalSignal: Number((signalA + signalB).toFixed(2)),
    });
  }

  // Courbe de Van Deemter H = A + B/u + C·u pour N2, He, H2 (en mm)
  const vanDeemter: VanDeemterPoint[] = [];
  for (let u = 8; u <= 80; u += 6) {
    vanDeemter.push({
      u,
      hN2: Number((0.05 + 1.1 / u + 0.011 * u).toFixed(3)),
      hHe: Number((0.05 + 3.2 / u + 0.0042 * u).toFixed(3)),
      hH2: Number((0.05 + 4.4 / u + 0.0024 * u).toFixed(3)),
    });
  }

  let status: 'optimal' | 'insuffisant' | 'long' = 'optimal';
  let statusText = '● Séparation conforme (Rs ≥ 1,5 & 1 ≤ k’ ≤ 10)';
  if (resolutionDirect < 1.5) {
    status = 'insuffisant';
    statusText = '✖ Co-élution partielle (Rs < 1,5 — augmenter N, α ou baisser % éluant)';
  } else if (kMax > 12) {
    status = 'long';
    statusText = '▲ Rétention excessive (k’ > 12 — augmenter force éluante / température)';
  }

  return {
    tPrimeA: Number(tPrimeA.toFixed(2)),
    tPrimeB: Number(tPrimeB.toFixed(2)),
    kA: Number(kA.toFixed(2)),
    kB: Number(kB.toFixed(2)),
    alpha: Number(alpha.toFixed(3)),
    nPlatesA: Math.round(nPlatesA),
    nPlatesB: Math.round(nPlatesB),
    nAvg: Math.round(nAvg),
    hMm: Number(hMm.toFixed(4)),
    reducedH: Number(reducedH.toFixed(2)),
    resolutionDirect: Number(resolutionDirect.toFixed(2)),
    resolutionPurnell: Number(resolutionPurnell.toFixed(2)),
    peakCapacity: Number(peakCapacity.toFixed(1)),
    mixtureViscosityMpas,
    chromatogram,
    vanDeemter,
    status,
    statusText,
  };
}

// ============================================================================
// 2. CHROMATOGRAPHIE PLANAIRE (CCM / TLC)
// ============================================================================

export interface TlcInput {
  presetId: string;
  stationaryPhase: 'silica_np' | 'rp18';
  frontDistanceMm: number; // x0
  spotADistanceMm: number; // xA
  spotAWidthMm: number; // wA
  spotBDistanceMm: number; // xB
  spotBWidthMm: number; // wB
  polarityPercent: number; // force du solvant mobile
  revelatorId: string;
}

export interface TlcPreset {
  id: string;
  label: string;
  stationaryPhase: 'silica_np' | 'rp18';
  description: string;
  frontDistanceMm: number;
  spotADistanceMm: number;
  spotAWidthMm: number;
  spotBDistanceMm: number;
  spotBWidthMm: number;
}

export const TLC_PRESETS: TlcPreset[] = [
  {
    id: 'ex_5_1_cours',
    label: 'Exercice 5.1 Cours (xA=27, xB=33, x0=60 mm)',
    stationaryPhase: 'silica_np',
    description: 'Calcul de Rf(A)=0,45, Rf(B)=0,55 et résolution R = 2,67 sur plaque silice.',
    frontDistanceMm: 60,
    spotADistanceMm: 27,
    spotAWidthMm: 2.0,
    spotBDistanceMm: 33,
    spotBWidthMm: 2.5,
  },
  {
    id: 'ex_5_2_steroides_rp18',
    label: 'Exercice 5.2 Stéroïdes (Cortisone / Corticostérone / Cortexone RP-18)',
    stationaryPhase: 'rp18',
    description: 'En RP-18 (Acétonitrile/Eau), le stéroïde le plus polaire (cortisone) migre le plus loin.',
    frontDistanceMm: 80,
    spotADistanceMm: 28,
    spotAWidthMm: 2.8,
    spotBDistanceMm: 52,
    spotBWidthMm: 3.0,
  },
  {
    id: 'paracetamol_aspirin_ccm',
    label: 'Contrôle Comprimés (Paracétamol vs Aspirine)',
    stationaryPhase: 'silica_np',
    description: 'Identification Ph. Eur. sous UV 254 nm sur gel de silice F254.',
    frontDistanceMm: 100,
    spotADistanceMm: 42,
    spotAWidthMm: 3.5,
    spotBDistanceMm: 68,
    spotBWidthMm: 3.8,
  },
];

export const TLC_REVELATORS = [
  { id: 'uv254', name: 'UV 254 nm (Silice F254)', target: 'Molécules conjuguées / aromatiques (taches sombres sur fond vert)' },
  { id: 'uv366', name: 'UV 366 nm', target: 'Composés fluorescents (quinine, coumarines, flavonoïdes)' },
  { id: 'ninhydrine', name: 'Ninhydrine (110 °C)', target: 'Acides aminés & amines primaires (taches violet de Ruhemann)' },
  { id: 'dnph', name: '2,4-Dinitrophénylhydrazine', target: 'Aldéhydes et cétones (hydyazones jaune-orangé)' },
  { id: 'dragendorff', name: 'Réactif de Dragendorff', target: 'Alcaloïdes & bases azotées tertiaires (orange sur fond jaune)' },
  { id: 'fecl3', name: 'Chlorure ferrique (FeCl₃)', target: 'Phénols, acide salicylique, paracétamol (bleu-violet)' },
  { id: 'vanilline_h2so4', name: 'Vanilline sulfurique', target: 'Terpènes, stéroïdes, huiles essentielles (colorations variées)' },
];

export function computeTlcMetrics(input: TlcInput): {
  rfA: number;
  rfB: number;
  kA: number;
  kB: number;
  nA: number;
  nB: number;
  hA_mm: number;
  resolutionR: number;
  densitogram: { xMm: number; absorbance: number }[];
  status: 'optimal' | 'limite';
  statusText: string;
} {
  const x0 = Math.max(10, input.frontDistanceMm);
  const xA = Math.min(x0 - 1, Math.max(1, input.spotADistanceMm));
  const xB = Math.min(x0 - 1, Math.max(1, input.spotBDistanceMm));
  const wA = Math.max(0.5, input.spotAWidthMm);
  const wB = Math.max(0.5, input.spotBWidthMm);

  const rfA = xA / x0;
  const rfB = xB / x0;
  const kA = 1 / rfA - 1;
  const kB = 1 / rfB - 1;
  const nA = 16 * Math.pow(xA / wA, 2);
  const nB = 16 * Math.pow(xB / wB, 2);
  const hA_mm = xA / Math.max(1, nA);
  const resolutionR = (2 * Math.abs(xB - xA)) / (wA + wB);

  const sigA = wA / 4;
  const sigB = wB / 4;
  const densitogram: { xMm: number; absorbance: number }[] = [];
  for (let i = 0; i <= 70; i++) {
    const x = (i / 70) * x0;
    const abs =
      95 * Math.exp(-0.5 * Math.pow((x - xA) / sigA, 2)) +
      82 * Math.exp(-0.5 * Math.pow((x - xB) / sigB, 2));
    densitogram.push({
      xMm: Number(x.toFixed(1)),
      absorbance: Number(abs.toFixed(2)),
    });
  }

  const optimalRf = rfA >= 0.2 && rfA <= 0.8 && rfB >= 0.2 && rfB <= 0.8 && resolutionR >= 1.5;
  return {
    rfA: Number(rfA.toFixed(3)),
    rfB: Number(rfB.toFixed(3)),
    kA: Number(kA.toFixed(2)),
    kB: Number(kB.toFixed(2)),
    nA: Math.round(nA),
    nB: Math.round(nB),
    hA_mm: Number(hA_mm.toFixed(4)),
    resolutionR: Number(resolutionR.toFixed(2)),
    densitogram,
    status: optimalRf ? 'optimal' : 'limite',
    statusText: optimalRf
      ? '● Zone idéale Ph. Eur. (0,2 ≤ Rf ≤ 0,8 et R ≥ 1,5)'
      : '▲ Ajuster la force éluante pour placer les taches dans 0,2–0,8 avec R ≥ 1,5',
  };
}

// ============================================================================
// 3. CHROMATOGRAPHIE IONIQUE (CEI) & ÉTALONNAGE LINÉAIRE
// ============================================================================

export interface KohlrauschIon {
  id: string;
  symbol: string;
  name: string;
  chargeZ: number;
  lambda0: number; // mS·m²·mol⁻¹ (équivalent)
  type: 'cation' | 'anion';
}

export const KOHLRAUSCH_IONS: KohlrauschIon[] = [
  { id: 'h_plus', symbol: 'H⁺', name: 'Proton (éluant acide)', chargeZ: 1, lambda0: 35.0, type: 'cation' },
  { id: 'oh_minus', symbol: 'OH⁻', name: 'Hydroxyde (éluant basique)', chargeZ: 1, lambda0: 19.8, type: 'anion' },
  { id: 'k_plus', symbol: 'K⁺', name: 'Potassium', chargeZ: 1, lambda0: 7.3, type: 'cation' },
  { id: 'ca_2plus', symbol: '½ Ca²⁺', name: 'Calcium', chargeZ: 2, lambda0: 6.0, type: 'cation' },
  { id: 'na_plus', symbol: 'Na⁺', name: 'Sodium', chargeZ: 1, lambda0: 5.0, type: 'cation' },
  { id: 'cl_minus', symbol: 'Cl⁻', name: 'Chlorure', chargeZ: 1, lambda0: 7.6, type: 'anion' },
  { id: 'so4_2minus', symbol: '½ SO₄²⁻', name: 'Sulfate', chargeZ: 2, lambda0: 8.0, type: 'anion' },
  { id: 'no3_minus', symbol: 'NO₃⁻', name: 'Nitrate', chargeZ: 1, lambda0: 7.1, type: 'anion' },
  { id: 'hco3_minus', symbol: 'HCO₃⁻', name: 'Hydrogénocarbonate', chargeZ: 1, lambda0: 4.5, type: 'anion' },
];

export interface CalibrationPoint {
  x: number; // Concentration (mg/L, g/L, mmol/L)
  y: number; // Signal (Aire, Conductivité, Absorbance)
}

export interface CalibrationPreset {
  id: string;
  label: string;
  xUnit: string;
  yLabel: string;
  description: string;
  points: CalibrationPoint[];
  unknownSignal: number;
  dilutionFactor: number;
  sampleVolumeL: number;
  sampleMassG: number;
  analyteName: string;
}

export const CALIBRATION_PRESETS: CalibrationPreset[] = [
  {
    id: 'trans_anethole_pastis',
    label: 'Trans-anéthole dans le Pastis (CLHP 254 nm — Cours)',
    xUnit: 'g/L',
    yLabel: 'Aire du pic',
    description:
      'Colonne Lichrosorb CN (205 × 7 mm, 5 µm), n-hexane 20 °C. Bouteille 0,7 L diluée 10 → 100 mL (Aire = 15 662).',
    points: [
      { x: 0.1, y: 6110 },
      { x: 0.2, y: 12257 },
      { x: 0.3, y: 18404 },
      { x: 0.4, y: 24551 },
      { x: 0.5, y: 30698 },
    ],
    unknownSignal: 15662,
    dilutionFactor: 10,
    sampleVolumeL: 0.7,
    sampleMassG: 700,
    analyteName: 'Trans-anéthole (TA)',
  },
  {
    id: 'ex_4_2_sel_regime',
    label: 'Exercice 4.2 CEI — Sel de régime (1,007 g → K⁺ / Ca²⁺)',
    xUnit: 'mg/L',
    yLabel: 'Aire conductimétrique (µS·min)',
    description:
      'Prise d’essai 1,007 g dans 1 L puis dilution ×100 pour K⁺. Calcul de la teneur massique en potassium.',
    points: [
      { x: 1.0, y: 1.42 },
      { x: 2.5, y: 3.55 },
      { x: 5.0, y: 7.08 },
      { x: 7.5, y: 10.64 },
      { x: 10.0, y: 14.18 },
    ],
    unknownSignal: 7.51,
    dilutionFactor: 100,
    sampleVolumeL: 1.0,
    sampleMassG: 1.007,
    analyteName: 'Ion K⁺ (Sel de régime)',
  },
  {
    id: 'quinine_uv_calib',
    label: 'Gamme UV Quinine HCl 331 nm (Pharmakina)',
    xUnit: 'mg/L',
    yLabel: 'Absorbance (A)',
    description: 'Contrôle de teneur d’un comprimé de Quinine 500 mg en solution aqueuse acidifiée.',
    points: [
      { x: 5, y: 0.167 },
      { x: 10, y: 0.334 },
      { x: 15, y: 0.501 },
      { x: 20, y: 0.668 },
      { x: 25, y: 0.835 },
    ],
    unknownSignal: 0.6587,
    dilutionFactor: 25,
    sampleVolumeL: 1.0,
    sampleMassG: 0.5,
    analyteName: 'Chlorhydrate de quinine',
  },
];

export function computeConductivityResponse(
  analyteId: string,
  eluentId: string,
  concMmolL: number,
  suppressorOn: boolean,
  customIons: KohlrauschIon[] = []
): {
  deltaK_uS: number;
  signalDirection: 'positif' | 'negatif';
  backgroundConductivity: string;
  explanation: string;
} {
  const allIons = [...customIons, ...KOHLRAUSCH_IONS];
  const analyte = allIons.find((i) => i.id === analyteId) ?? KOHLRAUSCH_IONS[2];
  const eluent = allIons.find((i) => i.id === eluentId) ?? KOHLRAUSCH_IONS[0];
  // Lorsque le suppresseur est actif, l'éluant (H+ ou OH-) est neutralisé en H2O (Lambda_E -> 0)
  // et l'analyte est converti en forme acide (H+ + X-) ou basique (X+ + OH-) à forte réponse positive
  if (suppressorOn) {
    const effectiveLambda = analyte.type === 'anion' ? 35.0 + analyte.lambda0 : 19.8 + analyte.lambda0;
    const deltaK = concMmolL * analyte.chargeZ * effectiveLambda;
    return {
      deltaK_uS: Number(deltaK.toFixed(1)),
      signalDirection: 'positif',
      backgroundConductivity: 'Très faible (~1–2 µS/cm, éluant converti en H₂O)',
      explanation: `Suppresseur ON : éluant neutralisé en H₂O pure ; pic positif maximal pour ${analyte.symbol}.`,
    };
  }
  const deltaK = concMmolL * analyte.chargeZ * (analyte.lambda0 - eluent.lambda0);
  return {
    deltaK_uS: Number(deltaK.toFixed(1)),
    signalDirection: deltaK >= 0 ? 'positif' : 'negatif',
    backgroundConductivity: `Élevée (éluant ${eluent.symbol}, Λ°=${eluent.lambda0})`,
    explanation:
      deltaK < 0
        ? `Suppresseur OFF : Λ°(${analyte.symbol}) < Λ°(${eluent.symbol}) génère un pic NÉGATIF (détection indirecte).`
        : `Suppresseur OFF : ΔK = C·z·(Λ°X - Λ°E) positif sur bruit de fond conducteur.`,
  };
}

export function computeCalibrationRegression(
  points: CalibrationPoint[],
  unknownSignal: number,
  dilutionFactor: number,
  sampleVolumeL: number,
  sampleMassG: number
): {
  slopeB: number;
  interceptA: number;
  rSquared: number;
  cMeasured: number;
  cUndiluted: number;
  massInSampleMg: number;
  purityPct: number;
  chartPoints: { x: number; yMeasured?: number; yFit: number }[];
} {
  const n = Math.max(2, points.length);
  const sumX = points.reduce((s, p) => s + p.x, 0);
  const sumY = points.reduce((s, p) => s + p.y, 0);
  const meanX = sumX / n;
  const meanY = sumY / n;

  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const p of points) {
    sxx += (p.x - meanX) * (p.x - meanX);
    sxy += (p.x - meanX) * (p.y - meanY);
    syy += (p.y - meanY) * (p.y - meanY);
  }

  const slopeB = sxx > 0 ? sxy / sxx : 1;
  const interceptA = meanY - slopeB * meanX;
  const rSquared = sxx > 0 && syy > 0 ? (sxy * sxy) / (sxx * syy) : 1;

  const cMeasured = slopeB !== 0 ? Math.max(0, (unknownSignal - interceptA) / slopeB) : 0;
  const cUndiluted = cMeasured * Math.max(1, dilutionFactor);
  // Si xUnit est g/L, cUndiluted*V*1000 = mg ; on fournit aussi directement cUndiluted*sampleVolumeL en g ou mg selon l'unité
  const massInSampleMg = cUndiluted * sampleVolumeL;
  const purityPct = sampleMassG > 0 ? (massInSampleMg / (sampleMassG * 1000)) * 100 : 0;

  const chartPoints = points.map((p) => ({
    x: p.x,
    yMeasured: p.y,
    yFit: Number((slopeB * p.x + interceptA).toFixed(3)),
  }));

  return {
    slopeB: Number(slopeB.toFixed(4)),
    interceptA: Number(interceptA.toFixed(4)),
    rSquared: Number(rSquared.toFixed(6)),
    cMeasured: Number(cMeasured.toFixed(4)),
    cUndiluted: Number(cUndiluted.toFixed(3)),
    massInSampleMg: Number(massInSampleMg.toFixed(3)),
    purityPct: Number(purityPct.toFixed(2)),
    chartPoints,
  };
}

// ============================================================================
// 4. ÉLECTROPHORÈSE CAPILLAIRE (EC / CE)
// ============================================================================

export type CapillaryEpMode = 'CZE' | 'MEKC' | 'CGE' | 'CIEF' | 'CITP';

export interface CapillaryEpPreset {
  id: string;
  label: string;
  mode: CapillaryEpMode;
  analyteName: string;
  therapeuticWindowMgL: string;
  bufferPh: number;
  voltageKv: number;
  totalLengthCm: number;
  detectorLengthCm: number;
  analyteMobilityE5: number; // 10⁻⁵ cm²/(V·s) (négatif = anion)
  calibSlopeK: number;
  internalStdConcMgL: number;
  ratioA: number;
}

export const CAPILLARY_EP_PRESETS: CapillaryEpPreset[] = [
  {
    id: 'phenytoin_tdm',
    label: 'Phénytoïne (Suivi Thérapeutique TDM — MEKC/CZE)',
    mode: 'CZE',
    analyteName: 'Phénytoïne',
    therapeuticWindowMgL: '10 – 20 mg/L',
    bufferPh: 9.2,
    voltageKv: 25,
    totalLengthCm: 57,
    detectorLengthCm: 50,
    analyteMobilityE5: -16.5,
    calibSlopeK: 1.05,
    internalStdConcMgL: 15,
    ratioA: 1.08,
  },
  {
    id: 'valproate_tdm',
    label: 'Acide valproïque (Anionique — CZE borate pH 8,5)',
    mode: 'CZE',
    analyteName: 'Valproate de sodium',
    therapeuticWindowMgL: '50 – 100 mg/L',
    bufferPh: 8.5,
    voltageKv: 22,
    totalLengthCm: 60,
    detectorLengthCm: 52,
    analyteMobilityE5: -24.0,
    calibSlopeK: 0.92,
    internalStdConcMgL: 60,
    ratioA: 1.15,
  },
  {
    id: 'phenobarbital_tdm',
    label: 'Phénobarbital (Barbiturique — CZE pH 9,0)',
    mode: 'CZE',
    analyteName: 'Phénobarbital',
    therapeuticWindowMgL: '15 – 40 mg/L',
    bufferPh: 9.0,
    voltageKv: 24,
    totalLengthCm: 57,
    detectorLengthCm: 50,
    analyteMobilityE5: -19.0,
    calibSlopeK: 1.12,
    internalStdConcMgL: 25,
    ratioA: 1.18,
  },
  {
    id: 'digoxin_mekc',
    label: 'Digoxine (Molécule neutre — MEKC micelles SDS)',
    mode: 'MEKC',
    analyteName: 'Digoxine',
    therapeuticWindowMgL: '0,8 – 2,0 µg/L (ng/mL)',
    bufferPh: 8.0,
    voltageKv: 20,
    totalLengthCm: 50,
    detectorLengthCm: 43,
    analyteMobilityE5: -12.0,
    calibSlopeK: 1.0,
    internalStdConcMgL: 1.5,
    ratioA: 0.95,
  },
];

export const CE_MODES_INFO: Record<CapillaryEpMode, { name: string; mechanism: string }> = {
  CZE: {
    name: 'CZE — Électrophorèse Capillaire de Zone',
    mechanism: 'Séparation selon le rapport charge/taille (q/r) en tampon homogène avec flux électroosmotique.',
  },
  MEKC: {
    name: 'MEKC — Chromatographie Électrocinétique Micellaire',
    mechanism: 'Micelles ioniques (SDS) formant une pseudo-phase stationnaire pour séparer les molécules NEUTRES.',
  },
  CGE: {
    name: 'CGE — Électrophorèse sur Gel Capillaire',
    mechanism: 'Tamisage moléculaire selon la taille (ADN, protéines SDS-PAGE).',
  },
  CIEF: {
    name: 'CIEF — Focalisation Isoélectrique Capillaire',
    mechanism: 'Gradient de pH immobilisé : chaque protéine migre jusqu’à son point isoélectrique pI (charge nulle).',
  },
  CITP: {
    name: 'CITP — Isotachophorèse Capillaire',
    mechanism: 'Tampon meneur (L) et tampon terminal (T) concentrant les ions en zones contiguës à vitesse égale.',
  },
};

export function computeCapillaryElectrophoresis(params: {
  voltageKv: number;
  totalLengthCm: number;
  detectorLengthCm: number;
  bufferPh: number;
  analyteMobilityE5: number;
  calibSlopeK: number;
  internalStdConcMgL: number;
  ratioA: number;
}): {
  fieldVCm: number;
  muEoE5: number;
  muAppE5: number;
  tEofMin: number;
  tAnalyteMin: number;
  tStdMin: number;
  quantifiedConcMgL: number;
  electropherogram: { tMin: number; signal: number }[];
} {
  const Ltot = Math.max(20, params.totalLengthCm);
  const Ldet = Math.min(Ltot - 2, Math.max(15, params.detectorLengthCm));
  const fieldVCm = (params.voltageKv * 1000) / Ltot;

  // Flux électroosmotique sigmoïde selon pKa des silanols (~5.0)
  const silanolDeprot = 1 / (1 + Math.pow(10, 5.0 - params.bufferPh));
  const muEoE5 = 8 + 52 * silanolDeprot; // 10⁻⁵ cm²/(V·s)
  const muAppE5 = Math.max(4, muEoE5 + params.analyteMobilityE5);
  const muStdE5 = Math.max(5, muEoE5 + params.analyteMobilityE5 * 0.72);

  const vEoCmMin = (muEoE5 * 1e-5) * fieldVCm * 60;
  const vAppCmMin = (muAppE5 * 1e-5) * fieldVCm * 60;
  const vStdCmMin = (muStdE5 * 1e-5) * fieldVCm * 60;

  const tEofMin = Ldet / vEoCmMin;
  const tAnalyteMin = Ldet / vAppCmMin;
  const tStdMin = Ldet / vStdCmMin;

  // Quantification par étalon interne : C / C' = (A / A') / K
  const quantifiedConcMgL =
    (params.ratioA * params.internalStdConcMgL) / Math.max(0.05, params.calibSlopeK);

  const tMax = Math.max(tAnalyteMin, tStdMin, tEofMin) + 3.5;
  const electropherogram: { tMin: number; signal: number }[] = [];
  for (let i = 0; i <= 80; i++) {
    const t = (i / 80) * tMax;
    const peakEof = 28 * Math.exp(-0.5 * Math.pow((t - tEofMin) / 0.14, 2));
    const peakStd = 70 * Math.exp(-0.5 * Math.pow((t - tStdMin) / 0.18, 2));
    const peakAnalyte =
      Math.min(115, 70 * params.ratioA) *
      Math.exp(-0.5 * Math.pow((t - tAnalyteMin) / 0.2, 2));
    electropherogram.push({
      tMin: Number(t.toFixed(2)),
      signal: Number((peakEof + peakStd + peakAnalyte).toFixed(2)),
    });
  }

  return {
    fieldVCm: Number(fieldVCm.toFixed(1)),
    muEoE5: Number(muEoE5.toFixed(1)),
    muAppE5: Number(muAppE5.toFixed(1)),
    tEofMin: Number(tEofMin.toFixed(2)),
    tAnalyteMin: Number(tAnalyteMin.toFixed(2)),
    tStdMin: Number(tStdMin.toFixed(2)),
    quantifiedConcMgL: Number(quantifiedConcMgL.toFixed(2)),
    electropherogram,
  };
}

// ============================================================================
// 5. SPECTROSCOPIES UV-VIS, FTIR & ATOMIQUE (SAA / GFAAS / ICP-OES)
// ============================================================================

export interface UvPharmaPreset {
  id: string;
  label: string;
  lambdaMaxNm: number;
  solvent: string;
  uvCutoffNm: number;
  a1Pct1Cm: number;
  epsilonMol: number;
  molarMass: number;
  sampleWeighedMg: number;
  dilutionVolumeMl: number; // Veq dilution finale globale
  measuredAbsorbance: number;
  labeledMassMg: number;
  secondaryLambdaNm?: number;
  note: string;
}

export const UV_PHARMA_PRESETS: UvPharmaPreset[] = [
  {
    id: 'paracetamol_257',
    label: 'Paracétamol comprimé 500 mg (λ = 257 nm, NaOH 0,1 M)',
    lambdaMaxNm: 257,
    solvent: 'NaOH 0,01 M / H₂O',
    uvCutoffNm: 200,
    a1Pct1Cm: 715,
    epsilonMol: 10808,
    molarMass: 151.16,
    sampleWeighedMg: 151.3,
    dilutionVolumeMl: 20000, // 100 mL puis 1 mL -> 200 mL = 20 000 mL
    measuredAbsorbance: 0.511,
    labeledMassMg: 151.3,
    secondaryLambdaNm: 243,
    note: 'A¹%₁cm = 715 à 257 nm (forme phénolate en milieu basique, bathochrome vs 243 nm en milieu acide).',
  },
  {
    id: 'vitamine_b12_361',
    label: 'Vitamine B12 / Cyanocobalamine (λ = 361 nm, Ph. Eur.)',
    lambdaMaxNm: 361,
    solvent: 'Eau purifiée',
    uvCutoffNm: 195,
    a1Pct1Cm: 207,
    epsilonMol: 28056,
    molarMass: 1355.37,
    sampleWeighedMg: 20.0,
    dilutionVolumeMl: 500,
    measuredAbsorbance: 0.828,
    labeledMassMg: 20.0,
    secondaryLambdaNm: 550,
    note: 'A¹%₁cm = 207 à 361 nm (correspond à A ≈ 0,828 pour 20 mg dans 500 mL, rapport A361/A550 = 3,15–3,45).',
  },
  {
    id: 'tetracycline_355',
    label: 'Tétracycline HCl gélule 250 mg (λ = 355 nm)',
    lambdaMaxNm: 355,
    solvent: 'HCl 0,1 M',
    uvCutoffNm: 200,
    a1Pct1Cm: 320,
    epsilonMol: 15389,
    molarMass: 480.9,
    sampleWeighedMg: 250.0,
    dilutionVolumeMl: 10000,
    measuredAbsorbance: 0.445,
    labeledMassMg: 250.0,
    note: 'Chromophore naphtacène-carboxamide à 355 nm ; vérification de teneur par rapport à la dose déclarée.',
  },
  {
    id: 'quinine_pharmakina_331',
    label: 'Quinine Pharmakina 500 mg (SCR 97,4%, λ = 331 nm)',
    lambdaMaxNm: 331,
    solvent: 'H₂SO₄ 0,05 M',
    uvCutoffNm: 195,
    a1Pct1Cm: 175,
    epsilonMol: 6316,
    molarMass: 360.88,
    sampleWeighedMg: 500.0,
    dilutionVolumeMl: 13000,
    measuredAbsorbance: 0.6587,
    labeledMassMg: 500.0,
    secondaryLambdaNm: 250,
    note: 'Comparaison directe à la substance chimique de référence (SCR 97,4%, A_SCR = 0,6672 → Teneur ≈ 96,2%).',
  },
  {
    id: 'fescn_447',
    label: 'Complexe FeSCN²⁺ (λ = 447 nm — Visible Bleu-Violet)',
    lambdaMaxNm: 447,
    solvent: 'HNO₃ 0,5 M',
    uvCutoffNm: 220,
    a1Pct1Cm: 480,
    epsilonMol: 5470,
    molarMass: 113.93,
    sampleWeighedMg: 12.0,
    dilutionVolumeMl: 1000,
    measuredAbsorbance: 0.576,
    labeledMassMg: 12.0,
    note: 'Absorbance dans le bleu-violet (447 nm) → couleur complémentaire rouge sang intense.',
  },
  {
    id: 'kmno4_525',
    label: 'Permanganate de potassium KMnO₄ (λ = 525 nm — Visible Vert)',
    lambdaMaxNm: 525,
    solvent: 'Eau purifiée',
    uvCutoffNm: 210,
    a1Pct1Cm: 152,
    epsilonMol: 2400,
    molarMass: 158.03,
    sampleWeighedMg: 39.5,
    dilutionVolumeMl: 1000,
    measuredAbsorbance: 0.600,
    labeledMassMg: 39.5,
    secondaryLambdaNm: 310,
    note: 'Absorbe dans le vert (525 nm) → solution violette intense (dosage redox & étalonnage visible).',
  },
  {
    id: 'methylene_blue_664',
    label: 'Bleu de méthylène Ph. Eur. (λ = 664 nm — Visible Rouge)',
    lambdaMaxNm: 664,
    solvent: 'Eau purifiée',
    uvCutoffNm: 205,
    a1Pct1Cm: 2314,
    epsilonMol: 74000,
    molarMass: 319.85,
    sampleWeighedMg: 10.0,
    dilutionVolumeMl: 4000,
    measuredAbsorbance: 0.579,
    labeledMassMg: 10.0,
    secondaryLambdaNm: 610,
    note: 'Forte bande d’absorption dans le rouge (664 nm, ε = 74 000 L·mol⁻¹·cm⁻¹) → solution bleu intense.',
  },
];

export interface UvVisBandInfo {
  domain: 'UV-C (200–280 nm)' | 'UV-B (280–315 nm)' | 'UV-A (315–400 nm)' | 'Visible (400–800 nm)';
  isVisible: boolean;
  absorbedColorLabel: string;
  absorbedHex: string;
  observedColorLabel: string;
  observedHex: string;
}

export function getUvVisBandInfo(lambdaNm: number): UvVisBandInfo {
  const lam = Math.max(200, Math.min(800, lambdaNm));
  if (lam < 280) {
    return {
      domain: 'UV-C (200–280 nm)',
      isVisible: false,
      absorbedColorLabel: 'Ultraviolet lointain (UV-C)',
      absorbedHex: '#A78BFA',
      observedColorLabel: 'Incolore à l’œil nu (absorption UV)',
      observedHex: '#CBD5E1',
    };
  }
  if (lam < 315) {
    return {
      domain: 'UV-B (280–315 nm)',
      isVisible: false,
      absorbedColorLabel: 'Ultraviolet moyen (UV-B)',
      absorbedHex: '#8B5CF6',
      observedColorLabel: 'Incolore à l’œil nu (absorption UV)',
      observedHex: '#CBD5E1',
    };
  }
  if (lam < 400) {
    return {
      domain: 'UV-A (315–400 nm)',
      isVisible: false,
      absorbedColorLabel: 'Ultraviolet proche (UV-A)',
      absorbedHex: '#7C3AED',
      observedColorLabel: 'Incolore à jaune très pâle',
      observedHex: '#FEF9C3',
    };
  }
  if (lam < 435) {
    return {
      domain: 'Visible (400–800 nm)',
      isVisible: true,
      absorbedColorLabel: 'Violet',
      absorbedHex: '#8B5CF6',
      observedColorLabel: 'Jaune-Vert (complémentaire)',
      observedHex: '#D9F99D',
    };
  }
  if (lam < 480) {
    return {
      domain: 'Visible (400–800 nm)',
      isVisible: true,
      absorbedColorLabel: 'Bleu',
      absorbedHex: '#3B82F6',
      observedColorLabel: 'Jaune-Orangé (complémentaire)',
      observedHex: '#FBBF24',
    };
  }
  if (lam < 500) {
    return {
      domain: 'Visible (400–800 nm)',
      isVisible: true,
      absorbedColorLabel: 'Bleu-Vert (Cyan)',
      absorbedHex: '#06B6D4',
      observedColorLabel: 'Rouge-Orangé (complémentaire)',
      observedHex: '#F97316',
    };
  }
  if (lam < 560) {
    return {
      domain: 'Visible (400–800 nm)',
      isVisible: true,
      absorbedColorLabel: 'Vert',
      absorbedHex: '#22C55E',
      observedColorLabel: 'Pourpre / Magenta (complémentaire)',
      observedHex: '#C026D3',
    };
  }
  if (lam < 590) {
    return {
      domain: 'Visible (400–800 nm)',
      isVisible: true,
      absorbedColorLabel: 'Jaune-Vert',
      absorbedHex: '#A3E635',
      observedColorLabel: 'Violet (complémentaire)',
      observedHex: '#9333EA',
    };
  }
  if (lam < 610) {
    return {
      domain: 'Visible (400–800 nm)',
      isVisible: true,
      absorbedColorLabel: 'Jaune-Orangé',
      absorbedHex: '#F59E0B',
      observedColorLabel: 'Bleu-Violet (complémentaire)',
      observedHex: '#4F46E5',
    };
  }
  if (lam < 650) {
    return {
      domain: 'Visible (400–800 nm)',
      isVisible: true,
      absorbedColorLabel: 'Orange',
      absorbedHex: '#EA580C',
      observedColorLabel: 'Bleu-Cyan (complémentaire)',
      observedHex: '#0EA5E9',
    };
  }
  return {
    domain: 'Visible (400–800 nm)',
    isVisible: true,
    absorbedColorLabel: 'Rouge',
    absorbedHex: '#EF4444',
    observedColorLabel: 'Bleu-Vert intense (complémentaire)',
    observedHex: '#0284C7',
  };
}

export function computeBeerLambert(params: {
  absorbance: number;
  pathLengthCm: number;
  a1Pct1Cm: number;
  epsilonMol: number;
  molarMass: number;
  dilutionVolumeMl: number;
  sampleWeighedMg: number;
}): {
  transmittancePct: number;
  concMolL: number;
  concMgL: number;
  foundMassMg: number;
  purityPct: number;
  inOptimalWindow: boolean;
  windowVerdict: string;
} {
  const A = Math.max(0, params.absorbance);
  const b = Math.max(0.1, params.pathLengthCm);
  const transmittancePct = Math.pow(10, 2 - A);
  const concMolL = params.epsilonMol > 0 ? A / (params.epsilonMol * b) : 0;
  // c (g / 100 mL) = A / (A1%1cm * b) => c (mg/mL) = (A / (A1%1cm * b)) * 10
  const concMgMl = params.a1Pct1Cm > 0 ? (A / (params.a1Pct1Cm * b)) * 10 : concMolL * params.molarMass;
  const concMgL = concMgMl * 1000;
  const foundMassMg = concMgMl * Math.max(1, params.dilutionVolumeMl);
  const purityPct = params.sampleWeighedMg > 0 ? (foundMassMg / params.sampleWeighedMg) * 100 : 0;
  const inOptimalWindow = A >= 0.2 && A <= 0.8;

  let windowVerdict = '● Fenêtre photométrique optimale [0,20 – 0,80] (erreur minimale)';
  if (A < 0.2) {
    windowVerdict = '▲ Absorbance trop faible (< 0,20 : bruit de fond / augmenter concentration ou cuve b)';
  } else if (A > 0.8) {
    windowVerdict = '✖ Absorbance excessive (> 0,80 : lumière parasite / diluer l’échantillon)';
  }

  return {
    transmittancePct: Number(transmittancePct.toFixed(2)),
    concMolL,
    concMgL: Number(concMgL.toFixed(2)),
    foundMassMg: Number(foundMassMg.toFixed(2)),
    purityPct: Number(purityPct.toFixed(2)),
    inOptimalWindow,
    windowVerdict,
  };
}

export function computeStandardAddition(params: {
  aUnknown: number;
  aPlusStd: number;
  vUnknownMl: number; // V1
  vStdMl: number; // V2
  vTotalMl: number; // VT
  cStdMolL: number;
}): { cUnknownMolL: number } {
  const denom =
    params.vTotalMl * params.aPlusStd - params.aUnknown * params.vUnknownMl;
  if (denom <= 0) return { cUnknownMolL: 0 };
  const cUnknownMolL =
    (params.aUnknown * params.vStdMl * params.cStdMolL) / denom;
  return { cUnknownMolL };
}

export function computeBeerLambertFromConc(params: {
  concMgL: number;
  pathLengthCm: number;
  a1Pct1Cm: number;
  epsilonMol: number;
  molarMass: number;
  dilutionVolumeMl: number;
  sampleWeighedMg: number;
}): {
  absorbance: number;
  transmittancePct: number;
  concMolL: number;
  concMgL: number;
  foundMassMg: number;
  purityPct: number;
  inOptimalWindow: boolean;
  windowVerdict: string;
} {
  const cMgL = Math.max(0, params.concMgL);
  const cMgMl = cMgL / 1000;
  const b = Math.max(0.1, params.pathLengthCm);
  const concMolL = params.molarMass > 0 ? cMgL / (params.molarMass * 1000) : 0;
  const absorbance =
    params.a1Pct1Cm > 0
      ? (params.a1Pct1Cm * b * cMgMl) / 10
      : params.epsilonMol * b * concMolL;
  const beer = computeBeerLambert({
    absorbance,
    pathLengthCm: b,
    a1Pct1Cm: params.a1Pct1Cm,
    epsilonMol: params.epsilonMol,
    molarMass: params.molarMass,
    dilutionVolumeMl: params.dilutionVolumeMl,
    sampleWeighedMg: params.sampleWeighedMg,
  });
  return {
    absorbance: Number(absorbance.toFixed(4)),
    ...beer,
  };
}

export function computeBeerLambertCalibrationCurve(params: {
  pathLengthCm: number;
  a1Pct1Cm: number;
  epsilonMol: number;
  molarMass: number;
  currentConcMgL: number;
}): {
  concMgL: number;
  idealAbsorbance: number;
  apparentAbsorbance: number;
}[] {
  const b = Math.max(0.1, params.pathLengthCm);
  const slopePerMgL =
    params.a1Pct1Cm > 0
      ? (params.a1Pct1Cm * b) / 10000
      : params.molarMass > 0
        ? (params.epsilonMol * b) / (params.molarMass * 1000)
        : 0.05;
  const targetForA12 = slopePerMgL > 0 ? 1.35 / slopePerMgL : 30;
  const maxConc = Math.max(targetForA12, params.currentConcMgL * 1.35, 1);
  const points: { concMgL: number; idealAbsorbance: number; apparentAbsorbance: number }[] = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const c = (maxConc * i) / steps;
    const ideal = slopePerMgL * c;
    // Realistic Beer-Lambert negative deviation at high absorbance (>0.85, stray light ~0.5%)
    const strayFraction = 0.006;
    const trueT = Math.pow(10, -ideal);
    const apparent = -Math.log10((trueT + strayFraction) / (1 + strayFraction));
    points.push({
      concMgL: Number(c.toFixed(2)),
      idealAbsorbance: Number(ideal.toFixed(3)),
      apparentAbsorbance: Number(apparent.toFixed(3)),
    });
  }
  return points;
}

export function evaluateUvVisAtWavelength(
  preset: UvPharmaPreset,
  peakAbsorbance: number,
  lambdaNm: number
): {
  lambdaNm: number;
  absorbance: number;
  transmittancePct: number;
  bandInfo: UvVisBandInfo;
} {
  const lam = Math.max(200, Math.min(800, lambdaNm));
  const scale = Math.max(0.02, peakAbsorbance);
  const sigmaMain = preset.lambdaMaxNm >= 400 ? 28 : 18;
  const sigmaSec = preset.secondaryLambdaNm && preset.secondaryLambdaNm >= 400 ? 24 : 15;
  const mainPeak = scale * Math.exp(-0.5 * Math.pow((lam - preset.lambdaMaxNm) / sigmaMain, 2));
  const secPeak = preset.secondaryLambdaNm
    ? scale * 0.42 * Math.exp(-0.5 * Math.pow((lam - preset.secondaryLambdaNm) / sigmaSec, 2))
    : 0;
  const cutoffWall =
    lam <= preset.uvCutoffNm ? 1.45 * ((preset.uvCutoffNm - lam) / 20 + 0.35) : 0;
  const absorbance = Number(Math.min(2.2, mainPeak + secPeak + cutoffWall).toFixed(3));
  const transmittancePct = Number(Math.pow(10, 2 - absorbance).toFixed(2));
  return {
    lambdaNm: Number(lam.toFixed(1)),
    absorbance,
    transmittancePct,
    bandInfo: getUvVisBandInfo(lam),
  };
}

export function generateUvVisSpectrum(
  preset: UvPharmaPreset,
  measuredA: number,
  options?: { startNm?: number; endNm?: number; stepNm?: number }
): {
  lambdaNm: number;
  absorbance: number;
  transmittancePct: number;
}[] {
  const start = Math.max(200, options?.startNm ?? 200);
  const end = Math.min(800, options?.endNm ?? 800);
  const step = Math.max(1, options?.stepNm ?? 5);
  const points: { lambdaNm: number; absorbance: number; transmittancePct: number }[] = [];
  for (let lam = start; lam <= end; lam += step) {
    const pt = evaluateUvVisAtWavelength(preset, measuredA, lam);
    points.push({
      lambdaNm: pt.lambdaNm,
      absorbance: pt.absorbance,
      transmittancePct: pt.transmittancePct,
    });
  }
  return points;
}

export type FtirMoleculeId = string;

export interface FtirPeakSpec {
  centerCm: number;
  depthPct: number;
  widthCm: number;
  assignment: string;
}

export const FTIR_MOLECULES: {
  id: FtirMoleculeId;
  label: string;
  formula: string;
  summary: string;
  peaks: FtirPeakSpec[];
}[] = [
  {
    id: 'acide_butanoique',
    label: 'Acide butanoïque (CH₃–CH₂–CH₂–COOH)',
    formula: 'C₄H₈O₂',
    summary: 'Bande O–H acide très large (2500–3200 cm⁻¹) masquant les C–H + pic fin C=O à 1712 cm⁻¹.',
    peaks: [
      { centerCm: 2950, depthPct: 58, widthCm: 260, assignment: 'ν(O–H) acide carboxylique (très large, dimères H)' },
      { centerCm: 2960, depthPct: 28, widthCm: 45, assignment: 'ν(C–H) aliphatiques sp³' },
      { centerCm: 1712, depthPct: 84, widthCm: 28, assignment: 'ν(C=O) acide carboxylique (intense & fin)' },
      { centerCm: 1415, depthPct: 45, widthCm: 30, assignment: 'δ(C–O–H) dans le plan' },
      { centerCm: 1280, depthPct: 52, widthCm: 35, assignment: 'ν(C–O) acide' },
      { centerCm: 935, depthPct: 38, widthCm: 45, assignment: 'δ(O–H) hors du plan (dimère)' },
    ],
  },
  {
    id: 'butanone',
    label: 'Butanone (CH₃–CO–CH₂–CH₃)',
    formula: 'C₄H₈O',
    summary: 'Absence totale de bande O–H (> 3100 cm⁻¹) ; C–H nets à 2970 cm⁻¹ + C=O cétone à 1718 cm⁻¹.',
    peaks: [
      { centerCm: 2975, depthPct: 48, widthCm: 42, assignment: 'ν(C–H) aliphatiques (sp³) nets sans O–H' },
      { centerCm: 1718, depthPct: 86, widthCm: 24, assignment: 'ν(C=O) cétone aliphatique' },
      { centerCm: 1460, depthPct: 34, widthCm: 25, assignment: 'δ(CH₂ / CH₃)' },
      { centerCm: 1365, depthPct: 42, widthCm: 22, assignment: 'δs(CH₃–C=O)' },
      { centerCm: 1175, depthPct: 46, widthCm: 25, assignment: 'ν(C–C–C) squelette cétone' },
    ],
  },
  {
    id: 'paracetamol_ir',
    label: 'Paracétamol (Ph. Eur. Identification IR)',
    formula: 'C₈H₉NO₂',
    summary: 'Bande fine N–H amide à 3325 cm⁻¹, O–H phénolique à 3160 cm⁻¹, C=O amide I à 1654 cm⁻¹.',
    peaks: [
      { centerCm: 3325, depthPct: 62, widthCm: 25, assignment: 'ν(N–H) amide secondaire (pic fin)' },
      { centerCm: 3160, depthPct: 58, widthCm: 90, assignment: 'ν(O–H) phénolique' },
      { centerCm: 1654, depthPct: 82, widthCm: 25, assignment: 'ν(C=O) Amide I' },
      { centerCm: 1610, depthPct: 55, widthCm: 22, assignment: 'ν(C=C) cycle aromatique' },
      { centerCm: 1564, depthPct: 68, widthCm: 24, assignment: 'δ(N–H) + ν(C–N) Amide II' },
      { centerCm: 1506, depthPct: 65, widthCm: 22, assignment: 'ν(C=C) aromatique para-disubstitué' },
      { centerCm: 1258, depthPct: 60, widthCm: 25, assignment: 'ν(C–O) phénol' },
      { centerCm: 836, depthPct: 64, widthCm: 20, assignment: 'δ(C–H) aromatique 1,4-disubstitué hors du plan' },
    ],
  },
  {
    id: 'aspirine_ir',
    label: 'Acide acétylsalicylique (Aspirine)',
    formula: 'C₉H₈O₄',
    summary: 'Double carbonyle C=O caractéristique : ester acétyle (1754 cm⁻¹) + acide carboxylique (1690 cm⁻¹).',
    peaks: [
      { centerCm: 2860, depthPct: 48, widthCm: 230, assignment: 'ν(O–H) acide carboxylique (large)' },
      { centerCm: 1754, depthPct: 80, widthCm: 24, assignment: 'ν(C=O) fonction ESTER phénolique' },
      { centerCm: 1690, depthPct: 83, widthCm: 26, assignment: 'ν(C=O) fonction ACIDE conjugué' },
      { centerCm: 1606, depthPct: 54, widthCm: 20, assignment: 'ν(C=C) benzène' },
      { centerCm: 1305, depthPct: 65, widthCm: 28, assignment: 'ν(C–O) acide & ester' },
      { centerCm: 1188, depthPct: 72, widthCm: 26, assignment: 'ν(C–O) acétate' },
      { centerCm: 755, depthPct: 58, widthCm: 22, assignment: 'δ(C–H) aromatique ortho (1,2)' },
    ],
  },
];

export function generateFtirSpectrum(
  molId: FtirMoleculeId,
  customFtir: {
    id: string;
    label: string;
    formula: string;
    summary: string;
    peaks: FtirPeakSpec[];
  }[] = []
): {
  wavenumber: number;
  transmittancePct: number;
}[] {
  const mol =
    customFtir.find((m) => m.id === molId) ??
    FTIR_MOLECULES.find((m) => m.id === molId) ??
    FTIR_MOLECULES[0];
  const points: { wavenumber: number; transmittancePct: number }[] = [];
  for (let wn = 4000; wn >= 500; wn -= 25) {
    let drop = 0;
    for (const pk of mol.peaks) {
      drop += pk.depthPct * Math.exp(-0.5 * Math.pow((wn - pk.centerCm) / pk.widthCm, 2));
    }
    const transmittancePct = Math.max(4, Math.min(98, 96 - drop));
    points.push({
      wavenumber: wn,
      transmittancePct: Number(transmittancePct.toFixed(1)),
    });
  }
  return points;
}

export interface AtomicTechniqueSpec {
  id: 'FAAS_air' | 'FAAS_N2O' | 'GFAAS' | 'HGAAS' | 'CVAAS_Hg' | 'ICP_OES';
  name: string;
  atomizerTempLabel: string;
  lodLabel: string;
  targetElements: string;
  interferencesAndNotes: string;
}

export const ATOMIC_TECHNIQUES: AtomicTechniqueSpec[] = [
  {
    id: 'FAAS_air',
    name: 'SAA Flamme Air–Acétylène',
    atomizerTempLabel: '2 100 – 2 400 °C',
    lodLabel: 'mg/L (ppm)',
    targetElements: 'Na, K, Ca, Mg, Fe, Cu, Zn, Mn, Pb',
    interferencesAndNotes: 'Interférence chimique Ca + PO₄³⁻ corrigée par ajout de Lanthane (La³⁺) ou flamme plus chaude.',
  },
  {
    id: 'FAAS_N2O',
    name: 'SAA Flamme N₂O–Acétylène',
    atomizerTempLabel: '2 700 – 2 950 °C',
    lodLabel: 'mg/L (ppm)',
    targetElements: 'Éléments réfractaires (Al, Ba, Si, Ti, V, Ca sans PO₄³⁻)',
    interferencesAndNotes: 'Ionisation des alcalino-terreux réduite par ajout de tampon d’ionisation KCl / CsCl.',
  },
  {
    id: 'GFAAS',
    name: 'SAA Four Graphite (GFAAS)',
    atomizerTempLabel: 'Séchage 110° → Minéralisation 800° → Atomisation 2 600 °C',
    lodLabel: 'µg/L (ppb) — 100 à 1000× plus sensible',
    targetElements: 'Pb, Cd, Cr, Ni, As (impuretés élémentaires ICH Q3D)',
    interferencesAndNotes: 'Nécessite correction du fond par lampe D₂ ou effet Zeeman + modificateur de matrice (Pd/Mg).',
  },
  {
    id: 'HGAAS',
    name: 'SAA Génération d’Hydrures (SAAGH)',
    atomizerTempLabel: 'Cellule quartz ~900 °C (NaBH₄ + HCl)',
    lodLabel: '0,1 – 1 µg/L (ppb)',
    targetElements: 'As, Se, Sb, Bi, Sn, Te',
    interferencesAndNotes: 'Séparation gaz-liquide éliminant quasi totalement les interférences de matrice.',
  },
  {
    id: 'CVAAS_Hg',
    name: 'SAA Vapeur Froide (CVAAS)',
    atomizerTempLabel: '25 °C (réduction SnCl₂ → Hg⁰ gazeux)',
    lodLabel: '< 0,05 µg/L (ppt–ppb)',
    targetElements: 'Mercure (Hg) exclusivement',
    interferencesAndNotes: 'Méthode de référence Ph. Eur. car Hg possède une pression de vapeur notable à T ambiante.',
  },
  {
    id: 'ICP_OES',
    name: 'ICP–OES (Plasma Inductif Argon)',
    atomizerTempLabel: '6 000 – 10 000 K',
    lodLabel: 'µg/L (ppb), multi-élémentaire simultané',
    targetElements: '70+ éléments (ICH Q3D Classes 1, 2A, 2B, 3)',
    interferencesAndNotes: 'Pas de lampe à cathode creuse spécifique ; linéarité dynamique 10⁵–10⁶.',
  },
];

export interface InstrumentalSimInput {
  topic: InstrumentalTopicId;
  hplc: HplcGcInput;
  tlc: TlcInput;
  ic: {
    analyteId: string;
    eluentId: string;
    concMmolL: number;
    suppressorOn: boolean;
    calibPresetId: string;
    unknownSignal: number;
    dilutionFactor: number;
  };
  ce: {
    presetId: string;
    mode: CapillaryEpMode;
    bufferPh: number;
    voltageKv: number;
    totalLengthCm: number;
    detectorLengthCm: number;
    analyteMobilityE5: number;
    calibSlopeK: number;
    internalStdConcMgL: number;
    ratioA: number;
  };
  spectro: {
    subMode: 'uv_vis' | 'ftir' | 'atomic';
    uvPresetId: string;
    absorbance: number;
    pathLengthCm: number;
    dilutionVolumeMl: number;
    scanWavelengthNm: number;
    scanStartNm: number;
    scanEndNm: number;
    beerMode: 'from_absorbance' | 'from_concentration';
    concMgL: number;
    stdAddAUnknown: number;
    stdAddAPlus: number;
    stdAddV1: number;
    stdAddV2: number;
    stdAddVT: number;
    stdAddCStd: number;
    ftirMolId: FtirMoleculeId;
    atomicTechId: AtomicTechniqueSpec['id'];
  };
}

export function createDefaultInstrumentalInput(
  topic: InstrumentalTopicId = 'hplc_gc'
): InstrumentalSimInput {
  const hplcPreset = HPLC_GC_PRESETS[0];
  const tlcPreset = TLC_PRESETS[0];
  const calibPreset = CALIBRATION_PRESETS[0];
  const cePreset = CAPILLARY_EP_PRESETS[0];
  const uvPreset = UV_PHARMA_PRESETS[0];

  return {
    topic,
    hplc: {
      mode: hplcPreset.mode,
      presetId: hplcPreset.id,
      columnLengthMm: hplcPreset.columnLengthMm,
      particleSizeUm: hplcPreset.particleSizeUm,
      deadTimeMin: hplcPreset.deadTimeMin,
      retentionAMin: hplcPreset.retentionAMin,
      retentionBMin: hplcPreset.retentionBMin,
      peakWidthAMin: hplcPreset.peakWidthAMin,
      peakWidthBMin: hplcPreset.peakWidthBMin,
      gradientTimeMin: hplcPreset.gradientTimeMin,
      organicPct: hplcPreset.organicPct,
      organicSolvent: hplcPreset.organicSolvent,
      gcCarrierGas: 'He',
      gcLinearVelocityCmS: 32,
      gcOvenTempC: 180,
      gcRampCPerMin: 15,
      gcStationaryPhase: 'phenyl_db5',
      batchVsMl: 6,
      batchVmMl: 40,
      batchMassAddedMg: 100,
      batchAliquotMl: 10,
      batchEvapResidueMg: 12,
    },
    tlc: {
      presetId: tlcPreset.id,
      stationaryPhase: tlcPreset.stationaryPhase,
      frontDistanceMm: tlcPreset.frontDistanceMm,
      spotADistanceMm: tlcPreset.spotADistanceMm,
      spotAWidthMm: tlcPreset.spotAWidthMm,
      spotBDistanceMm: tlcPreset.spotBDistanceMm,
      spotBWidthMm: tlcPreset.spotBWidthMm,
      polarityPercent: 45,
      revelatorId: 'uv254',
    },
    ic: {
      analyteId: 'cl_minus',
      eluentId: 'oh_minus',
      concMmolL: 0.5,
      suppressorOn: true,
      calibPresetId: calibPreset.id,
      unknownSignal: calibPreset.unknownSignal,
      dilutionFactor: calibPreset.dilutionFactor,
    },
    ce: {
      presetId: cePreset.id,
      mode: cePreset.mode,
      bufferPh: cePreset.bufferPh,
      voltageKv: cePreset.voltageKv,
      totalLengthCm: cePreset.totalLengthCm,
      detectorLengthCm: cePreset.detectorLengthCm,
      analyteMobilityE5: cePreset.analyteMobilityE5,
      calibSlopeK: cePreset.calibSlopeK,
      internalStdConcMgL: cePreset.internalStdConcMgL,
      ratioA: cePreset.ratioA,
    },
    spectro: {
      subMode: 'uv_vis',
      uvPresetId: uvPreset.id,
      absorbance: uvPreset.measuredAbsorbance,
      pathLengthCm: 1.0,
      dilutionVolumeMl: uvPreset.dilutionVolumeMl,
      scanWavelengthNm: uvPreset.lambdaMaxNm,
      scanStartNm: 200,
      scanEndNm: 800,
      beerMode: 'from_absorbance',
      concMgL: Number(((uvPreset.measuredAbsorbance / (uvPreset.a1Pct1Cm * 1.0)) * 10000).toFixed(2)),
      stdAddAUnknown: 0.412,
      stdAddAPlus: 0.91,
      stdAddV1: 25,
      stdAddV2: 10,
      stdAddVT: 50,
      stdAddCStd: 0.0015,
      ftirMolId: 'acide_butanoique',
      atomicTechId: 'GFAAS',
    },
  };
}

export interface InstrumentalCustomPresets {
  calib?: CalibrationPreset[];
  ce?: CapillaryEpPreset[];
  uv?: UvPharmaPreset[];
  ftir?: {
    id: string;
    label: string;
    formula: string;
    summary: string;
    peaks: FtirPeakSpec[];
  }[];
}

export function summarizeInstrumentalRun(
  input: InstrumentalSimInput,
  custom?: InstrumentalCustomPresets
): {
  title: string;
  summary: string;
  keyMetricLabel: string;
  keyMetricValue: string;
  statusText: string;
} {
  if (input.topic === 'hplc_gc') {
    const res = computeChromatographyMetrics(input.hplc);
    return {
      title: `Analyse Instr. — ${input.hplc.mode === 'gc' ? 'CPG Capillaire' : 'CLHP'} (α=${res.alpha.toFixed(2)})`,
      summary: `tM=${input.hplc.deadTimeMin} min · k’A=${res.kA} · k’B=${res.kB} · N=${res.nAvg}`,
      keyMetricLabel: 'Résolution Rs',
      keyMetricValue: `${res.resolutionDirect.toFixed(2).replace('.', ',')}`,
      statusText: res.statusText,
    };
  }
  if (input.topic === 'tlc') {
    const res = computeTlcMetrics(input.tlc);
    return {
      title: `CCM Planaire — ${input.tlc.stationaryPhase === 'rp18' ? 'Phase inverse RP-18' : 'Silice NP'}`,
      summary: `x0=${input.tlc.frontDistanceMm} mm · RfA=${res.rfA} · RfB=${res.rfB}`,
      keyMetricLabel: 'Résolution R',
      keyMetricValue: `${res.resolutionR.toFixed(2).replace('.', ',')}`,
      statusText: res.statusText,
    };
  }
  if (input.topic === 'ion_calib') {
    const allCalib = [...(custom?.calib ?? []), ...CALIBRATION_PRESETS];
    const preset =
      allCalib.find((p) => p.id === input.ic.calibPresetId) ?? CALIBRATION_PRESETS[0];
    const reg = computeCalibrationRegression(
      preset.points,
      input.ic.unknownSignal,
      input.ic.dilutionFactor,
      preset.sampleVolumeL,
      preset.sampleMassG
    );
    return {
      title: `Étalonnage & CEI — ${preset.analyteName}`,
      summary: `y=${reg.slopeB}x + ${reg.interceptA} · FD=${input.ic.dilutionFactor}×`,
      keyMetricLabel: 'Conc. initiale',
      keyMetricValue: `${reg.cUndiluted.toFixed(2).replace('.', ',')} ${preset.xUnit}`,
      statusText: reg.rSquared >= 0.995 ? `● Linéarité R² = ${reg.rSquared}` : `▲ R² = ${reg.rSquared}`,
    };
  }
  if (input.topic === 'capillary_ep') {
    const res = computeCapillaryElectrophoresis(input.ce);
    const allCe = [...(custom?.ce ?? []), ...CAPILLARY_EP_PRESETS];
    const preset =
      allCe.find((p) => p.id === input.ce.presetId) ?? CAPILLARY_EP_PRESETS[0];
    return {
      title: `Électrophorèse Cap. (${input.ce.mode}) — ${preset.analyteName}`,
      summary: `V=${input.ce.voltageKv} kV · pH ${input.ce.bufferPh.toFixed(1)} · tm=${res.tAnalyteMin} min`,
      keyMetricLabel: 'Teneur TDM',
      keyMetricValue: `${res.quantifiedConcMgL.toFixed(2).replace('.', ',')} mg/L`,
      statusText: `● E = ${res.fieldVCm} V/cm`,
    };
  }
  const allUv = [...(custom?.uv ?? []), ...UV_PHARMA_PRESETS];
  const uvPreset =
    allUv.find((p) => p.id === input.spectro.uvPresetId) ?? UV_PHARMA_PRESETS[0];
  if (input.spectro.subMode === 'ftir') {
    const allFtir = [...(custom?.ftir ?? []), ...FTIR_MOLECULES];
    const mol = allFtir.find((m) => m.id === input.spectro.ftirMolId) ?? FTIR_MOLECULES[0];
    return {
      title: `Spectroscopie FTIR — ${mol.label}`,
      summary: `${mol.formula} · Bandes caractéristiques 4000–500 cm⁻¹`,
      keyMetricLabel: 'Zone fonctionnelle',
      keyMetricValue: `${mol.peaks.length} pics`,
      statusText: '● Spectre IR identifié',
    };
  }
  if (input.spectro.subMode === 'atomic') {
    const tech =
      ATOMIC_TECHNIQUES.find((t) => t.id === input.spectro.atomicTechId) ?? ATOMIC_TECHNIQUES[0];
    return {
      title: `Spectroscopie Atomique — ${tech.name}`,
      summary: `${tech.atomizerTempLabel} · ${tech.targetElements}`,
      keyMetricLabel: 'Sensibilité LOD',
      keyMetricValue: tech.lodLabel,
      statusText: '● Protocole éléments ICH Q3D',
    };
  }
  const beer = computeBeerLambert({
    absorbance: input.spectro.absorbance,
    pathLengthCm: input.spectro.pathLengthCm,
    a1Pct1Cm: uvPreset.a1Pct1Cm,
    epsilonMol: uvPreset.epsilonMol,
    molarMass: uvPreset.molarMass,
    dilutionVolumeMl: input.spectro.dilutionVolumeMl,
    sampleWeighedMg: uvPreset.sampleWeighedMg,
  });
  const scanLam = input.spectro.scanWavelengthNm ?? uvPreset.lambdaMaxNm;
  const scanPt = evaluateUvVisAtWavelength(uvPreset, input.spectro.absorbance, scanLam);
  return {
    title: `Spectrophotométrie UV-Vis — ${uvPreset.label.split('(')[0].trim()}`,
    summary: `Balayage ${input.spectro.scanStartNm ?? 200}–${input.spectro.scanEndNm ?? 800} nm · Curseur λ=${scanLam} nm (A=${scanPt.absorbance}) · Amax=${input.spectro.absorbance.toFixed(3)} · T=${beer.transmittancePct}%`,
    keyMetricLabel: 'Teneur / Pureté',
    keyMetricValue: `${beer.purityPct.toFixed(1).replace('.', ',')} %`,
    statusText: beer.windowVerdict,
  };
}

