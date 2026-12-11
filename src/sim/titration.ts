import type {
  DrugAssaySpec,
  IndicatorId,
  IndicatorSpec,
  PurityAssayInput,
  PurityAssayResult,
  SpeciationState,
  TitrationMolecule,
  TitrationParams,
  TitrationPoint,
} from './types';

export const TITRATION_MOLECULES: TitrationMolecule[] = [
  {
    id: 'aspirin',
    name: 'Acide acétylsalicylique (Aspirine)',
    formula: 'C₉H₈O₄',
    therapeuticClass: 'AINS / Antiagrégant',
    type: 'weak_acid',
    pKa1: 3.49,
    molarMass: 180.16,
    description: 'Acide carboxylique faible absorbé majoritairement sous forme non ionisée dans l’estomac.',
  },
  {
    id: 'ibuprofen',
    name: 'Ibuprofène',
    formula: 'C₁₃H₁₈O₂',
    therapeuticClass: 'AINS propionique',
    type: 'weak_acid',
    pKa1: 4.91,
    molarMass: 206.28,
    description: 'Acide faible lipophile dont la solubilité augmente fortement à pH intestinal.',
  },
  {
    id: 'paracetamol',
    name: 'Paracétamol (Acétaminophène)',
    formula: 'C₈H₉NO₂',
    therapeuticClass: 'Antalgique / Antipyrétique',
    type: 'weak_acid',
    pKa1: 9.38,
    molarMass: 151.16,
    description: 'Phénol très faiblement acide restant non ionisé sur toute la plage physiologique.',
  },
  {
    id: 'lidocaine',
    name: 'Lidocaïne (Base faible)',
    formula: 'C₁₄H₂₂N₂O',
    therapeuticClass: 'Anesthésique local',
    type: 'weak_base',
    pKa1: 7.92,
    molarMass: 234.34,
    description: 'Amine tertiaire ; la forme neutre traverse l’axolemme tandis que l’ion bloque le canal Na⁺.',
  },
  {
    id: 'amoxicillin',
    name: 'Amoxicilline (Amphotère)',
    formula: 'C₁₆H₁₉N₃O₅S',
    therapeuticClass: 'Antibiotique β-lactamine',
    type: 'ampholyte',
    pKa1: 2.67,
    pKa2: 7.11,
    molarMass: 365.4,
    description: 'Molécule zwitterionique présentant une fonction carboxyle acide et une amine basique.',
  },
  {
    id: 'morphine',
    name: 'Morphine (Amphotère)',
    formula: 'C₁₇H₁₉NO₃',
    therapeuticClass: 'Analgésique opioïde',
    type: 'ampholyte',
    pKa1: 8.21,
    pKa2: 9.85,
    molarMass: 285.34,
    description: 'Alcaloïde amphotère combinant une amine tertiaire et un groupement phénolique.',
  },
];

export const INDICATORS: IndicatorSpec[] = [
  {
    id: 'phenolphthalein',
    name: 'Phénolphtaléine (8,2 – 10,0)',
    pHLow: 8.2,
    pHHigh: 10.0,
    colorAcid: '#F1F5F9',
    colorMid: '#FBCFE8',
    colorBase: '#DB2777',
    labelAcid: 'Incolore',
    labelBase: 'Rose violacé',
  },
  {
    id: 'bromothymol',
    name: 'Bleu de bromothymol (6,0 – 7,6)',
    pHLow: 6.0,
    pHHigh: 7.6,
    colorAcid: '#FACC15',
    colorMid: '#10B981',
    colorBase: '#2563EB',
    labelAcid: 'Jaune',
    labelBase: 'Bleu',
  },
  {
    id: 'methyl_red',
    name: 'Rouge de méthyle (4,4 – 6,2)',
    pHLow: 4.4,
    pHHigh: 6.2,
    colorAcid: '#EF4444',
    colorMid: '#F59E0B',
    colorBase: '#FDE047',
    labelAcid: 'Rouge',
    labelBase: 'Jaune',
  },
  {
    id: 'methyl_orange',
    name: 'Hélianthine (3,1 – 4,4)',
    pHLow: 3.1,
    pHHigh: 4.4,
    colorAcid: '#E11D48',
    colorMid: '#F97316',
    colorBase: '#FBBF24',
    labelAcid: 'Rouge',
    labelBase: 'Jaune orangé',
  },
];

export const PRESET_DRUG_ASSAYS: DrugAssaySpec[] = [
  {
    id: 'aspirin',
    specialtyName: 'Aspirine 500 mg (Comprimé)',
    activeIngredient: 'Acide acétylsalicylique',
    formula: 'C₉H₈O₄',
    therapeuticClass: 'AINS / Antiagrégant',
    type: 'weak_acid',
    pKa1: 3.49,
    molarMass: 180.16,
    labeledActiveMg: 500,
    expectedPurityMinPct: 95,
    expectedPurityMaxPct: 105,
  },
  {
    id: 'ascorbic_raw',
    specialtyName: 'Vitamine C Matière Première (Ph. Eur.)',
    activeIngredient: 'Acide ascorbique',
    formula: 'C₆H₈O₆',
    therapeuticClass: 'Vitamine hydrosoluble',
    type: 'weak_acid',
    pKa1: 4.17,
    molarMass: 176.12,
    labeledActiveMg: 350,
    expectedPurityMinPct: 99,
    expectedPurityMaxPct: 100.5,
  },
  {
    id: 'ibuprofen',
    specialtyName: 'Ibuprofène 400 mg',
    activeIngredient: 'Ibuprofène',
    formula: 'C₁₃H₁₈O₂',
    therapeuticClass: 'AINS propionique',
    type: 'weak_acid',
    pKa1: 4.91,
    molarMass: 206.28,
    labeledActiveMg: 400,
    expectedPurityMinPct: 95,
    expectedPurityMaxPct: 105,
  },
  {
    id: 'paracetamol',
    specialtyName: 'Paracétamol 500 mg',
    activeIngredient: 'Paracétamol',
    formula: 'C₈H₉NO₂',
    therapeuticClass: 'Antalgique / Antipyrétique',
    type: 'weak_acid',
    pKa1: 9.38,
    molarMass: 151.16,
    labeledActiveMg: 500,
    expectedPurityMinPct: 95,
    expectedPurityMaxPct: 105,
  },
  {
    id: 'lidocaine',
    specialtyName: 'Lidocaïne Chlorhydrate 2 %',
    activeIngredient: 'Lidocaïne',
    formula: 'C₁₄H₂₂N₂O',
    therapeuticClass: 'Anesthésique local',
    type: 'weak_base',
    pKa1: 7.92,
    molarMass: 234.34,
    labeledActiveMg: 200,
    expectedPurityMinPct: 95,
    expectedPurityMaxPct: 105,
  },
  {
    id: 'amoxicillin',
    specialtyName: 'Amoxicilline 500 mg',
    activeIngredient: 'Amoxicilline trihydrate',
    formula: 'C₁₆H₁₉N₃O₅S',
    therapeuticClass: 'Antibiotique β-lactamine',
    type: 'ampholyte',
    pKa1: 2.67,
    pKa2: 7.11,
    molarMass: 365.4,
    labeledActiveMg: 500,
    expectedPurityMinPct: 95,
    expectedPurityMaxPct: 105,
  },
];

export function drugAssayToTitrationMolecule(drug: DrugAssaySpec): TitrationMolecule {
  const isPureSame = drug.specialtyName.toLowerCase().includes(drug.activeIngredient.toLowerCase());
  return {
    id: drug.id,
    name: isPureSame ? drug.specialtyName : `${drug.specialtyName} (${drug.activeIngredient})`,
    formula: drug.formula || 'CₓHᵧO₂',
    therapeuticClass: drug.therapeuticClass || 'Principe actif personnalisé',
    type: drug.type,
    pKa1: drug.pKa1,
    pKa2: drug.type === 'ampholyte' ? drug.pKa2 : undefined,
    molarMass: drug.molarMass,
    description: `Médicament ajouté : principe actif ${drug.activeIngredient} (M = ${drug.molarMass.toFixed(
      2
    )} g/mol, teneur théorique ${drug.labeledActiveMg} mg).`,
    isCustom: drug.isCustom,
  };
}

export function computePurityAssay(
  drug: DrugAssaySpec,
  input: PurityAssayInput
): PurityAssayResult {
  const sampleMg = Math.max(0.01, input.sampleWeighedMg);
  const titrantConc = Math.max(0.001, input.titrantConcMolL);
  const eqVol = Math.max(0, input.equivalenceVolMl);
  const dil = Math.max(1, input.dilutionFactor);
  const stoich = Math.max(0.1, input.stoichRatio);

  // n(titrant) in mmol = C (mol/L) * V (mL)
  const molesTitrantMmol = titrantConc * eqVol;
  const molesActiveMmol = molesTitrantMmol * stoich * dil;
  const activeMassFoundMg = molesActiveMmol * drug.molarMass;
  const purityPct = (activeMassFoundMg / sampleMg) * 100;
  const excipientOrImpurityPct = Math.max(0, 100 - purityPct);
  const recoveryVsLabeledPct =
    drug.labeledActiveMg > 0 ? (activeMassFoundMg / drug.labeledActiveMg) * 100 : purityPct;

  const theoreticalMmolActive = drug.labeledActiveMg / Math.max(1, drug.molarMass);
  const theoreticalVeqMl = theoreticalMmolActive / (titrantConc * stoich * dil);

  let status: PurityAssayResult['status'] = 'conforme';
  let verdictText = `● Conforme (${drug.expectedPurityMinPct.toFixed(1)}–${drug.expectedPurityMaxPct.toFixed(1)} %)`;

  const referencePct =
    Math.abs(sampleMg - drug.labeledActiveMg) < 1e-6 || drug.expectedPurityMinPct >= 98
      ? purityPct
      : recoveryVsLabeledPct;

  if (referencePct < drug.expectedPurityMinPct) {
    status = 'sous_dose';
    verdictText = `▲ Sous-dosage / Impureté (< ${drug.expectedPurityMinPct.toFixed(1)} %)`;
  } else if (referencePct > drug.expectedPurityMaxPct) {
    status = 'sur_dose';
    verdictText = `✖ Surdosage / Excès (> ${drug.expectedPurityMaxPct.toFixed(1)} %)`;
  }

  return {
    molesTitrantMmol,
    molesActiveMmol,
    activeMassFoundMg,
    purityPct,
    excipientOrImpurityPct,
    recoveryVsLabeledPct,
    theoreticalVeqMl,
    status,
    verdictText,
  };
}

export function getMoleculeById(
  id: string,
  customMolecules: TitrationMolecule[] = []
): TitrationMolecule {
  return (
    customMolecules.find((m) => m.id === id) ??
    TITRATION_MOLECULES.find((m) => m.id === id) ??
    TITRATION_MOLECULES[0]
  );
}

export function getIndicatorById(id: IndicatorId): IndicatorSpec {
  return INDICATORS.find((i) => i.id === id) ?? INDICATORS[0];
}

export function computePKw(temperatureC: number): number {
  // Temperature correction around 25°C (accurate from 0°C to 60°C)
  return 14.0 - 0.033 * (temperatureC - 25);
}

/**
 * Exact charge-balance solver for titration pH using bisection.
 * For weak_acid & ampholyte: titrant is strong base (NaOH).
 * For weak_base: titrant is strong acid (HCl).
 */
export function solveTitrationPh(
  molecule: TitrationMolecule,
  analyteConc: number,
  analyteVol: number,
  titrantConc: number,
  titrantVol: number,
  temperatureC = 25
): number {
  const totalVol = Math.max(0.001, analyteVol + titrantVol);
  const cAnalyte = (analyteConc * analyteVol) / totalVol;
  const cTitrant = (titrantConc * titrantVol) / totalVol;

  const pKw = computePKw(temperatureC);
  const kw = Math.pow(10, -pKw);
  const ka1 = Math.pow(10, -molecule.pKa1);
  const ka2 = molecule.pKa2 !== undefined ? Math.pow(10, -molecule.pKa2) : 0;

  const evalChargeBalance = (pH: number): number => {
    const h = Math.pow(10, -pH);
    const oh = kw / h;

    if (molecule.type === 'weak_acid') {
      const alpha1 = ka1 / (h + ka1);
      // [H+] + [Na+] - [OH-] - [A-] = 0
      return h + cTitrant - oh - cAnalyte * alpha1;
    }

    if (molecule.type === 'weak_base') {
      const alpha0 = h / (h + ka1);
      // [H+] + [BH+] - [OH-] - [Cl-] = 0
      return h + cAnalyte * alpha0 - oh - cTitrant;
    }

    // Ampholyte (starts as neutral zwitterion HA±, titrated with NaOH)
    const denom = h * h + ka1 * h + ka1 * ka2;
    const alpha0 = (h * h) / denom;
    const alpha2 = (ka1 * ka2) / denom;
    // [H+] + [Na+] + [H2A+] - [OH-] - [A-] = 0
    return h + cTitrant + cAnalyte * alpha0 - oh - cAnalyte * alpha2;
  };

  let low = -0.5;
  let high = 14.5;
  for (let i = 0; i < 64; i++) {
    const mid = 0.5 * (low + high);
    if (evalChargeBalance(mid) > 0) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return Number((0.5 * (low + high)).toFixed(3));
}

export function computeSpeciation(molecule: TitrationMolecule, pH: number): SpeciationState {
  const h = Math.pow(10, -pH);
  const ka1 = Math.pow(10, -molecule.pKa1);

  if (molecule.type === 'weak_acid') {
    const alpha0 = h / (h + ka1); // HA (neutral)
    const alpha1 = ka1 / (h + ka1); // A- (ionized)
    return {
      alpha0,
      alpha1,
      unionizedPercent: alpha0 * 100,
    };
  }

  if (molecule.type === 'weak_base') {
    const alpha0 = h / (h + ka1); // BH+ (ionized)
    const alpha1 = ka1 / (h + ka1); // B (neutral)
    return {
      alpha0,
      alpha1,
      unionizedPercent: alpha1 * 100,
    };
  }

  const ka2 = Math.pow(10, -(molecule.pKa2 ?? 14));
  const denom = h * h + ka1 * h + ka1 * ka2;
  const alpha0 = (h * h) / denom; // H2A+
  const alpha1 = (ka1 * h) / denom; // HA± (zwitterion / net neutral)
  const alpha2 = (ka1 * ka2) / denom; // A-
  return {
    alpha0,
    alpha1,
    alpha2,
    unionizedPercent: alpha1 * 100,
  };
}

export function computeTitrationCurve(
  params: TitrationParams,
  customMolecules: TitrationMolecule[] = []
): {
  points: TitrationPoint[];
  equivalenceVol: number;
  equivalencePh: number;
  halfEquivalencePh: number;
  currentPh: number;
  speciation: SpeciationState;
  titrantLabel: string;
} {
  const molecule = getMoleculeById(params.moleculeId, customMolecules);
  const steps = 160;
  const raw: { v: number; pH: number }[] = [];

  for (let i = 0; i <= steps; i++) {
    const v = (params.maxTitrantVol * i) / steps;
    const pH = solveTitrationPh(
      molecule,
      params.analyteConc,
      params.analyteVol,
      params.titrantConc,
      v,
      params.temperatureC
    );
    raw.push({ v, pH });
  }

  const points: TitrationPoint[] = raw.map((pt, idx) => {
    let dpHdV = 0;
    if (idx > 0 && idx < raw.length - 1) {
      const dv = raw[idx + 1].v - raw[idx - 1].v;
      dpHdV = dv > 0 ? Math.abs(raw[idx + 1].pH - raw[idx - 1].pH) / dv : 0;
    } else if (idx === 0 && raw.length > 1) {
      dpHdV = Math.abs(raw[1].pH - raw[0].pH) / Math.max(0.01, raw[1].v - raw[0].v);
    }
    return { v: pt.v, pH: pt.pH, dpHdV };
  });

  const equivalenceVol = (params.analyteConc * params.analyteVol) / Math.max(0.001, params.titrantConc);
  const equivalencePh = solveTitrationPh(
    molecule,
    params.analyteConc,
    params.analyteVol,
    params.titrantConc,
    equivalenceVol,
    params.temperatureC
  );
  const halfEquivalencePh = solveTitrationPh(
    molecule,
    params.analyteConc,
    params.analyteVol,
    params.titrantConc,
    equivalenceVol * 0.5,
    params.temperatureC
  );

  const currentPh = solveTitrationPh(
    molecule,
    params.analyteConc,
    params.analyteVol,
    params.titrantConc,
    params.titrantVolAdded,
    params.temperatureC
  );

  const speciation = computeSpeciation(molecule, currentPh);
  const titrantLabel = molecule.type === 'weak_base' ? 'HCl (Acide fort)' : 'NaOH (Base forte)';

  return {
    points,
    equivalenceVol,
    equivalencePh,
    halfEquivalencePh,
    currentPh,
    speciation,
    titrantLabel,
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function lerpColor(c1: string, c2: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const [r1, g1, b1] = hexToRgb(c1);
  const [r2, g2, b2] = hexToRgb(c2);
  const r = Math.round(r1 + (r2 - r1) * clamped);
  const g = Math.round(g1 + (g2 - g1) * clamped);
  const b = Math.round(b1 + (b2 - b1) * clamped);
  return `rgb(${r}, ${g}, ${b})`;
}

export function getIndicatorSolutionColor(indicatorId: IndicatorId, pH: number): {
  color: string;
  zoneLabel: string;
} {
  const spec = getIndicatorById(indicatorId);
  if (pH <= spec.pHLow) {
    return { color: spec.colorAcid, zoneLabel: `${spec.labelAcid} (forme acide)` };
  }
  if (pH >= spec.pHHigh) {
    return { color: spec.colorBase, zoneLabel: `${spec.labelBase} (forme basique)` };
  }
  const t = (pH - spec.pHLow) / Math.max(0.01, spec.pHHigh - spec.pHLow);
  const color =
    t < 0.5 ? lerpColor(spec.colorAcid, spec.colorMid, t * 2) : lerpColor(spec.colorMid, spec.colorBase, (t - 0.5) * 2);
  return { color, zoneLabel: 'Zone de virage' };
}
