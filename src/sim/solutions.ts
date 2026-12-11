export type SolutionPrepMode = 'solid' | 'liquid_dilution' | 'buffer' | 'reagent';

export interface AnalyticalSolutionPreset {
  id: string;
  mode: SolutionPrepMode;
  modeLabel: string;
  name: string;
  formula: string;
  pharmacopeiaRef: string;
  molarMassGmol: number;
  // Solid dissolution / Reagent
  defaultPurityPct: number;
  valenceZ: number; // equivalents per mol (for Normality N = z * M)
  // Concentrated liquid dilution
  stockWeightPct: number; // % m/m
  stockDensityGml: number; // g/mL
  // Buffer Henderson-Hasselbalch
  pKa: number;
  acidComponentName: string;
  acidMolarMass: number;
  baseComponentName: string;
  baseMolarMass: number;
  defaultTargetPh: number;
  defaultConcMolL: number;
  defaultVolumeMl: number;
  safetyNote: string;
  steps: string[];
}

export interface SolutionPrepInput {
  presetId: string;
  targetConcMolL: number;
  targetVolumeMl: number;
  purityPct: number;
  targetPh: number;
}

export interface SolutionPrepResult {
  preset: AnalyticalSolutionPreset;
  massToWeighG: number;
  volumeToPipetteMl: number;
  secondaryMassG: number; // Base conjugate mass for buffers, or KI mass for I2
  normalityN: number;
  massConcentrationGl: number;
  actualPh: number;
  bufferCapacityNote: string;
  primaryLabel: string;
  primaryValue: string;
  secondaryLabel: string;
  secondaryValue: string;
  status: 'valide' | 'prudence' | 'hors_norme';
  statusText: string;
}

export const ANALYTICAL_SOLUTION_PRESETS: AnalyticalSolutionPreset[] = [
  {
    id: 'sol_naoh_01m',
    mode: 'solid',
    modeLabel: 'Dissolution de solide',
    name: 'Hydroxyde de sodium (NaOH) — Solution titrante',
    formula: 'NaOH',
    pharmacopeiaRef: 'Ph. Eur. 4.2.2 — Solution titrée pour dosage d’acides faibles',
    molarMassGmol: 40.0,
    defaultPurityPct: 98.5,
    valenceZ: 1,
    stockWeightPct: 100,
    stockDensityGml: 1,
    pKa: 14,
    acidComponentName: '',
    acidMolarMass: 0,
    baseComponentName: '',
    baseMolarMass: 0,
    defaultTargetPh: 13,
    defaultConcMolL: 0.1,
    defaultVolumeMl: 500,
    safetyNote:
      'Corrosif : porter gants nitrile et lunettes. Dissoudre en eau bouillie refroidie (exempte de CO₂) puis étalonner par le KHP.',
    steps: [
      'Peser précisément la masse de pastilles NaOH à la balance analytique dans un bécher sec.',
      'Dissoudre dans environ 2/3 du volume d’eau déminéralisée fraîchement bouillie et refroidie (exothermique).',
      'Transvaser quantitativement en fiole jaugée, laisser revenir à 20 °C et ajuster au trait de jauge.',
      'Homogénéiser par retournement et standardiser contre du phtalate acide de potassium (KHP).',
    ],
  },
  {
    id: 'sol_khp_primary',
    mode: 'solid',
    modeLabel: 'Étalon primaire',
    name: 'Hydrogénophtalate de potassium (KHP) — Étalonnage',
    formula: 'KHC₈H₄O₄',
    pharmacopeiaRef: 'Ph. Eur. — Étalon primaire acidimétrique',
    molarMassGmol: 204.22,
    defaultPurityPct: 99.9,
    valenceZ: 1,
    stockWeightPct: 100,
    stockDensityGml: 1,
    pKa: 5.4,
    acidComponentName: '',
    acidMolarMass: 0,
    baseComponentName: '',
    baseMolarMass: 0,
    defaultTargetPh: 4.0,
    defaultConcMolL: 0.1,
    defaultVolumeMl: 250,
    safetyNote:
      'Sécher le KHP à l’étuve (110 °C, 2 h) et refroidir au dessiccateur avant pesée analytique à ± 0,1 mg.',
    steps: [
      'Prélever le KHP séché à l’étuve et refroidi au dessiccateur.',
      'Peser la masse exacte sur nacelle tarée à ± 0,1 mg près.',
      'Dissoudre dans l’eau purifiée tiède puis compléter exactement au trait de jauge à 20 °C.',
    ],
  },
  {
    id: 'sol_hcl_dilution',
    mode: 'liquid_dilution',
    modeLabel: 'Dilution solution mère',
    name: 'Acide chlorhydrique (HCl) à partir de HCl 37 %',
    formula: 'HCl (d = 1,19 · 37 %)',
    pharmacopeiaRef: 'Ph. Eur. 4.2.2 — Titrant acide fort',
    molarMassGmol: 36.46,
    defaultPurityPct: 37.0,
    valenceZ: 1,
    stockWeightPct: 37.0,
    stockDensityGml: 1.19,
    pKa: -6,
    acidComponentName: '',
    acidMolarMass: 0,
    baseComponentName: '',
    baseMolarMass: 0,
    defaultTargetPh: 1.0,
    defaultConcMolL: 0.1,
    defaultVolumeMl: 1000,
    safetyNote:
      'Toujours manipuler sous hotte ventilée et VERSER L’ACIDE DANS L’EAU (jamais l’eau dans l’acide concentré).',
    steps: [
      'Introduire d’abord la moitié du volume d’eau purifiée dans la fiole jaugée sous sorbonne.',
      'Prélever le volume V_mère d’HCl 37 % à la pipette graduée ou jaugée munie d’une propipette.',
      'Verser lentement l’acide dans l’eau en agitant doucement, laisser refroidir à 20 °C et compléter au trait de jauge.',
    ],
  },
  {
    id: 'sol_h2so4_dilution',
    mode: 'liquid_dilution',
    modeLabel: 'Dilution solution mère',
    name: 'Acide sulfurique (H₂SO₄) à partir de H₂SO₄ 96 %',
    formula: 'H₂SO₄ (d = 1,84 · 96 %)',
    pharmacopeiaRef: 'Ph. Eur. — Milieu acide / titrage redox',
    molarMassGmol: 98.08,
    defaultPurityPct: 96.0,
    valenceZ: 2, // diacide : N = 2 * C
    stockWeightPct: 96.0,
    stockDensityGml: 1.84,
    pKa: -3,
    acidComponentName: '',
    acidMolarMass: 0,
    baseComponentName: '',
    baseMolarMass: 0,
    defaultTargetPh: 0.7,
    defaultConcMolL: 0.5,
    defaultVolumeMl: 500,
    safetyNote:
      'Réaction très exothermique : refroidir la fiole dans un bain d’eau froide et verser goutte à goutte l’acide dans l’eau.',
    steps: [
      'Remplir aux 2/3 la fiole d’eau déminéralisée froide sous hotte aspirante.',
      'Pipeter exactement le volume V_mère d’H₂SO₄ 96 % et l’ajouter lentement le long de la paroi.',
      'Attendre le retour complet à 20 °C avant d’ajuster au trait de jauge.',
    ],
  },
  {
    id: 'sol_buffer_acetate',
    mode: 'buffer',
    modeLabel: 'Solution Tampon',
    name: 'Tampon Acétate (CH₃COOH / CH₃COONa)',
    formula: 'CH₃COOH / CH₃COONa',
    pharmacopeiaRef: 'Ph. Eur. 4.1.3 — Tampon pH 4,0 – 5,6 (HPLC & dissolution)',
    molarMassGmol: 82.03,
    defaultPurityPct: 99.0,
    valenceZ: 1,
    stockWeightPct: 100,
    stockDensityGml: 1,
    pKa: 4.76,
    acidComponentName: 'Acide acétique glacial (CH₃COOH)',
    acidMolarMass: 60.05,
    baseComponentName: 'Acétate de sodium anhydre (CH₃COONa)',
    baseMolarMass: 82.03,
    defaultTargetPh: 4.76,
    defaultConcMolL: 0.1,
    defaultVolumeMl: 500,
    safetyNote:
      'Vérifier le pH final au pH-mètre étalonné (tampons pH 4,01 et 7,00) à 25 °C avant usage chromatographique.',
    steps: [
      'Peser l’acétate de sodium (base conjuguée) et la masse/volume calculé d’acide acétique.',
      'Dissoudre dans 80 % du volume d’eau purifiée et contrôler le pH au pH-mètre étalonné.',
      'Compléter exactement au trait de jauge à 20 °C et filtrer sur membrane 0,45 µm si usage HPLC.',
    ],
  },
  {
    id: 'sol_buffer_phosphate',
    mode: 'buffer',
    modeLabel: 'Solution Tampon',
    name: 'Tampon Phosphate Physiologique (NaH₂PO₄ / Na₂HPO₄)',
    formula: 'H₂PO₄⁻ / HPO₄²⁻',
    pharmacopeiaRef: 'Ph. Eur. 4.1.3 — Tampon pH 6,2 – 8,2 (Dissolution & Biologie)',
    molarMassGmol: 141.96,
    defaultPurityPct: 99.0,
    valenceZ: 1,
    stockWeightPct: 100,
    stockDensityGml: 1,
    pKa: 7.21,
    acidComponentName: 'Dihydrogénophosphate de sodium (NaH₂PO₄)',
    acidMolarMass: 119.98,
    baseComponentName: 'Hydrogénophosphate disodique (Na₂HPO₄)',
    baseMolarMass: 141.96,
    defaultTargetPh: 7.4,
    defaultConcMolL: 0.1,
    defaultVolumeMl: 1000,
    safetyNote:
      'Respecter l’état d’hydratation exact des sels sur le flacon (anhydre vs dihydraté/dodécahydraté).',
    steps: [
      'Peser séparément NaH₂PO₄ (forme acide) et Na₂HPO₄ (forme basique) selon le rapport de Henderson-Hasselbalch.',
      'Dissoudre dans l’eau purifiée sous agitation magnétique jusqu’à limpidité totale.',
      'Vérifier le pH cible (7,40 ± 0,05) au pH-mètre et ajuster au trait de jauge.',
    ],
  },
  {
    id: 'sol_reagent_iodine',
    mode: 'reagent',
    modeLabel: 'Réactif Pharmacopée',
    name: 'Solution titrée d’Iode (I₂ / KI) — Iodométrie',
    formula: 'I₂ + 2 KI',
    pharmacopeiaRef: 'Ph. Eur. 4.2.2 — Dosage vitamine C / réducteurs',
    molarMassGmol: 253.81,
    defaultPurityPct: 99.5,
    valenceZ: 2, // I2 + 2e- -> 2 I- (N = 2 * C)
    stockWeightPct: 100,
    stockDensityGml: 1,
    pKa: 7,
    acidComponentName: 'Iode bisublimé (I₂)',
    acidMolarMass: 253.81,
    baseComponentName: 'Iodure de potassium (KI) solubilisant',
    baseMolarMass: 166.0,
    defaultTargetPh: 7.0,
    defaultConcMolL: 0.05,
    defaultVolumeMl: 250,
    safetyNote:
      'Toujours dissoudre l’iode dans une solution concentrée de KI avant dilution. Conserver en flacon ambré à l’abri de la lumière.',
    steps: [
      'Peser l’iodure de potassium (excès ~ 3,5 × mol I₂ pour former le complexe soluble I₃⁻) dans un minimum d’eau.',
      'Ajouter l’iode pesé précisément et agiter jusqu’à dissolution complète (ne jamais chauffer).',
      'Transvaser en fiole jaugée ambrée, compléter au trait de jauge et étalonner par le thiosulfate de sodium.',
    ],
  },
];

export function getSolutionPresetById(
  id: string,
  customPresets: AnalyticalSolutionPreset[] = []
): AnalyticalSolutionPreset {
  return (
    customPresets.find((p) => p.id === id) ??
    ANALYTICAL_SOLUTION_PRESETS.find((p) => p.id === id) ??
    ANALYTICAL_SOLUTION_PRESETS[0]
  );
}

export function createDefaultSolutionInput(
  presetId: string,
  customPresets: AnalyticalSolutionPreset[] = []
): SolutionPrepInput {
  const p = getSolutionPresetById(presetId, customPresets);
  return {
    presetId: p.id,
    targetConcMolL: p.defaultConcMolL,
    targetVolumeMl: p.defaultVolumeMl,
    purityPct: p.defaultPurityPct,
    targetPh: p.defaultTargetPh,
  };
}

export function computeSolutionPreparation(
  input: SolutionPrepInput,
  customPresets: AnalyticalSolutionPreset[] = []
): SolutionPrepResult {
  const preset = getSolutionPresetById(input.presetId, customPresets);
  const conc = Math.max(0.001, input.targetConcMolL);
  const volMl = Math.max(10, input.targetVolumeMl);
  const volL = volMl / 1000;
  const purityFrac = Math.max(0.05, Math.min(1.0, input.purityPct / 100));
  const normalityN = Number((conc * preset.valenceZ).toFixed(4));
  const massConcGl = Number((conc * preset.molarMassGmol).toFixed(3));

  if (preset.mode === 'solid') {
    const pureMassG = conc * volL * preset.molarMassGmol;
    const massToWeighG = Number((pureMassG / purityFrac).toFixed(4));

    return {
      preset,
      massToWeighG,
      volumeToPipetteMl: 0,
      secondaryMassG: 0,
      normalityN,
      massConcentrationGl: massConcGl,
      actualPh: preset.defaultTargetPh,
      bufferCapacityNote: `Pureté corrigée à ${input.purityPct.toFixed(1)} %`,
      primaryLabel: 'Masse à peser',
      primaryValue:
        massToWeighG < 1
          ? `${(massToWeighG * 1000).toFixed(1)} mg`
          : `${massToWeighG.toFixed(3)} g`,
      secondaryLabel: 'Normalité / Titre',
      secondaryValue: `${normalityN.toFixed(2)} N · ${massConcGl.toFixed(2)} g/L`,
      status: 'valide',
      statusText: `● Pesée analytique : ${massToWeighG.toFixed(3)} g pour ${volMl} mL`,
    };
  }

  if (preset.mode === 'liquid_dilution') {
    // Stock molarity C_stock = (10 * d * w%) / M
    const stockConcMolL =
      (10 * preset.stockDensityGml * Math.max(1, input.purityPct)) / preset.molarMassGmol;
    const volumeToPipetteMl = Number(((conc * volMl) / stockConcMolL).toFixed(2));
    const feasible = volumeToPipetteMl <= volMl * 0.9 && volumeToPipetteMl >= 0.05;

    return {
      preset,
      massToWeighG: 0,
      volumeToPipetteMl,
      secondaryMassG: 0,
      normalityN,
      massConcentrationGl: massConcGl,
      actualPh: preset.defaultTargetPh,
      bufferCapacityNote: `Titre solution mère ≈ ${stockConcMolL.toFixed(2)} mol/L`,
      primaryLabel: 'Volume mère à prélever',
      primaryValue: `${volumeToPipetteMl.toFixed(2)} mL`,
      secondaryLabel: 'Eau initiale (~50 %)',
      secondaryValue: `${(volMl * 0.5).toFixed(0)} mL (fiole ${volMl} mL)`,
      status: feasible ? 'valide' : volumeToPipetteMl < 0.05 ? 'prudence' : 'hors_norme',
      statusText: feasible
        ? `● Pipeter ${volumeToPipetteMl.toFixed(2)} mL et verser dans l’eau`
        : volumeToPipetteMl < 0.05
          ? '▲ Volume très faible (< 0,05 mL) : procéder par dilution en cascade (1/10)'
          : '✖ Concentration cible supérieure à la solution mère',
    };
  }

  if (preset.mode === 'buffer') {
    // Henderson-Hasselbalch: pH = pKa + log10([A-]/[HA])
    const ratioBaseOverAcid = Math.pow(10, input.targetPh - preset.pKa);
    const totalMoles = conc * volL;
    const molesAcid = totalMoles / (1 + ratioBaseOverAcid);
    const molesBase = totalMoles - molesAcid;

    const massAcidG = Number(((molesAcid * preset.acidMolarMass) / purityFrac).toFixed(3));
    const massBaseG = Number(((molesBase * preset.baseMolarMass) / purityFrac).toFixed(3));
    const deltaPka = Math.abs(input.targetPh - preset.pKa);
    const inEffectiveRange = deltaPka <= 1.0;

    return {
      preset,
      massToWeighG: massAcidG,
      volumeToPipetteMl: 0,
      secondaryMassG: massBaseG,
      normalityN,
      massConcentrationGl: Number(((massAcidG + massBaseG) / volL).toFixed(2)),
      actualPh: input.targetPh,
      bufferCapacityNote: inEffectiveRange
        ? `Zone tampon optimale (|pH − pKa| = ${deltaPka.toFixed(2)} ≤ 1,0)`
        : `Hors zone optimale (|pH − pKa| = ${deltaPka.toFixed(2)} > 1,0)`,
      primaryLabel: 'Forme acide (HA)',
      primaryValue: `${massAcidG.toFixed(3)} g`,
      secondaryLabel: 'Base conjuguée (A⁻)',
      secondaryValue: `${massBaseG.toFixed(3)} g`,
      status: inEffectiveRange ? 'valide' : 'prudence',
      statusText: inEffectiveRange
        ? `● Tampon pH ${input.targetPh.toFixed(2)} optimal (pKa = ${preset.pKa.toFixed(2)})`
        : `▲ Pouvoir tampon affaibli à pH ${input.targetPh.toFixed(2)}`,
    };
  }

  // Reagent (e.g. I2 + excess KI)
  const molesI2 = conc * volL;
  const massI2G = Number(((molesI2 * preset.molarMassGmol) / purityFrac).toFixed(3));
  const massKiG = Number((molesI2 * 3.5 * preset.baseMolarMass).toFixed(2));

  return {
    preset,
    massToWeighG: massI2G,
    volumeToPipetteMl: 0,
    secondaryMassG: massKiG,
    normalityN,
    massConcentrationGl: massConcGl,
    actualPh: 7.0,
    bufferCapacityNote: 'Rapport KI / I₂ = 3,5 mol/mol pour complexation triiodure',
    primaryLabel: 'Masse I₂ à peser',
    primaryValue: `${massI2G.toFixed(3)} g`,
    secondaryLabel: 'KI solubilisant',
    secondaryValue: `${massKiG.toFixed(2)} g`,
    status: 'valide',
    statusText: `● Réactif ${preset.formula} ${conc.toFixed(2)} M (${normalityN.toFixed(2)} N)`,
  };
}
