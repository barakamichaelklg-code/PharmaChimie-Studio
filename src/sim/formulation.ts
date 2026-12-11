import type { BcsClass, FormulationMolecule } from './types';

export const FORMULATION_PRESETS: FormulationMolecule[] = [
  {
    id: 'paracetamol_form',
    name: 'Paracétamol',
    mw: 151.16,
    logP: 0.46,
    hbd: 2,
    hba: 2,
    psa: 49.3,
    rotatableBonds: 1,
    pKa: 9.38,
    acidBase: 'acid',
    intrinsicSolubilityMgMl: 14.0,
    doseMg: 500,
  },
  {
    id: 'ibuprofen_form',
    name: 'Ibuprofène',
    mw: 206.28,
    logP: 3.97,
    hbd: 1,
    hba: 2,
    psa: 37.3,
    rotatableBonds: 4,
    pKa: 4.91,
    acidBase: 'acid',
    intrinsicSolubilityMgMl: 0.021,
    doseMg: 400,
  },
  {
    id: 'atenolol_form',
    name: 'Aténolol',
    mw: 266.34,
    logP: 0.16,
    hbd: 3,
    hba: 4,
    psa: 84.6,
    rotatableBonds: 8,
    pKa: 9.6,
    acidBase: 'base',
    intrinsicSolubilityMgMl: 13.5,
    doseMg: 50,
  },
  {
    id: 'atorvastatin_form',
    name: 'Atorvastatine',
    mw: 558.64,
    logP: 5.7,
    hbd: 4,
    hba: 6,
    psa: 111.8,
    rotatableBonds: 12,
    pKa: 4.46,
    acidBase: 'acid',
    intrinsicSolubilityMgMl: 0.02,
    doseMg: 40,
  },
  {
    id: 'furosemide_form',
    name: 'Furosémide',
    mw: 330.74,
    logP: 2.03,
    hbd: 3,
    hba: 5,
    psa: 131.0,
    rotatableBonds: 5,
    pKa: 3.8,
    acidBase: 'acid',
    intrinsicSolubilityMgMl: 0.018,
    doseMg: 40,
  },
];

export interface LipinskiReport {
  violations: number;
  passesLipinski: boolean;
  passesVeber: boolean;
  checks: {
    label: string;
    value: string;
    threshold: string;
    passed: boolean;
  }[];
  doseNumber: number; // D0 = Dose / (S_intestinal * 250 mL)
  highSolubility: boolean;
  highPermeability: boolean;
  bcsClass: BcsClass;
  bcsDescription: string;
  estimatedAbsorptionPct: number;
  giProfile: {
    pH: number;
    compartment: string;
    logD: number;
    solubilityMgMl: number;
  }[];
  radarAxes: {
    label: string;
    normalized: number; // 0..1 (1 = optimal drug-like)
    rawDisplay: string;
  }[];
}

export function computeLogDAtPh(mol: FormulationMolecule, pH: number): number {
  if (mol.acidBase === 'neutral') return mol.logP;
  if (mol.acidBase === 'acid') {
    return mol.logP - Math.log10(1 + Math.pow(10, pH - mol.pKa));
  }
  return mol.logP - Math.log10(1 + Math.pow(10, mol.pKa - pH));
}

export function computeSolubilityAtPh(mol: FormulationMolecule, pH: number): number {
  const s0 = Math.max(0.0005, mol.intrinsicSolubilityMgMl);
  if (mol.acidBase === 'neutral') return s0;
  if (mol.acidBase === 'acid') {
    // Cap enhancement factor at 1000x for realistic salt-limited plateau
    const factor = Math.min(1000, 1 + Math.pow(10, pH - mol.pKa));
    return s0 * factor;
  }
  const factor = Math.min(1000, 1 + Math.pow(10, mol.pKa - pH));
  return s0 * factor;
}

export function evaluateFormulation(mol: FormulationMolecule): LipinskiReport {
  const checks = [
    {
      label: 'Masse molaire (MW)',
      value: `${mol.mw.toFixed(1)} g/mol`,
      threshold: '≤ 500 g/mol',
      passed: mol.mw <= 500,
    },
    {
      label: 'Lipophilie (log P)',
      value: mol.logP.toFixed(2),
      threshold: '≤ 5,0',
      passed: mol.logP <= 5,
    },
    {
      label: 'Donneurs H (HBD)',
      value: `${mol.hbd}`,
      threshold: '≤ 5',
      passed: mol.hbd <= 5,
    },
    {
      label: 'Accepteurs H (HBA)',
      value: `${mol.hba}`,
      threshold: '≤ 10',
      passed: mol.hba <= 10,
    },
    {
      label: 'Surface polaire (PSA)',
      value: `${mol.psa.toFixed(1)} Å²`,
      threshold: '≤ 140 Å²',
      passed: mol.psa <= 140,
    },
    {
      label: 'Liaisons rotatives',
      value: `${mol.rotatableBonds}`,
      threshold: '≤ 10',
      passed: mol.rotatableBonds <= 10,
    },
  ];

  const lipinskiViolations = checks.slice(0, 4).filter((c) => !c.passed).length;
  const passesLipinski = lipinskiViolations <= 1; // Lipinski allows max 1 violation
  const passesVeber = mol.psa <= 140 && mol.rotatableBonds <= 10;

  // BCS Dose number D0 evaluated at minimum solubility across pH 1.2..6.8 (250 mL standard glass of water)
  const solStomach = computeSolubilityAtPh(mol, 1.2);
  const solDuodenum = computeSolubilityAtPh(mol, 5.5);
  const solIntestine = computeSolubilityAtPh(mol, 6.8);
  const minGiSolubility = Math.min(solStomach, solDuodenum, solIntestine);
  const doseNumber = mol.doseMg / (Math.max(0.0005, minGiSolubility) * 250);
  const highSolubility = doseNumber <= 1.0;

  // Permeability proxy based on logD at pH 6.8 and PSA
  const logD68 = computeLogDAtPh(mol, 6.8);
  const highPermeability = logD68 >= 0.3 && mol.psa <= 115 && mol.mw <= 550;

  let bcsClass: BcsClass = 'I';
  let bcsDescription = 'Haute solubilité · Haute perméabilité — Absorption rapide complète.';
  if (highSolubility && !highPermeability) {
    bcsClass = 'III';
    bcsDescription = 'Haute solubilité · Faible perméabilité — Absorption limitée par le passage membranaire.';
  } else if (!highSolubility && highPermeability) {
    bcsClass = 'II';
    bcsDescription = 'Faible solubilité · Haute perméabilité — Dissolution limitante (micronisation / sels recommandés).';
  } else if (!highSolubility && !highPermeability) {
    bcsClass = 'IV';
    bcsDescription = 'Faible solubilité · Faible perméabilité — Formulation complexe (nanocristaux / lipides).';
  }

  // Empirical oral fraction absorbed estimate (Fa %) using intestinal pH 6.5 dissolution
  const intestinalDoseNumber = mol.doseMg / (Math.max(0.0005, computeSolubilityAtPh(mol, 6.5)) * 250);
  const permScore = 1 / (1 + Math.exp(-(logD68 - 0.1) * 1.4 - (110 - mol.psa) * 0.025));
  const dissScore = 1 / (1 + Math.pow(intestinalDoseNumber / 2.2, 0.85));
  const estimatedAbsorptionPct = Math.round(Math.min(99, Math.max(4, permScore * dissScore * 100)));

  const giCompartments = [
    { pH: 1.2, compartment: 'Estomac' },
    { pH: 4.5, compartment: 'Duodénum' },
    { pH: 6.5, compartment: 'Jéjunum' },
    { pH: 7.4, compartment: 'Plasma' },
    { pH: 8.0, compartment: 'Côlon' },
  ];

  const giProfile = giCompartments.map((c) => ({
    pH: c.pH,
    compartment: c.compartment,
    logD: computeLogDAtPh(mol, c.pH),
    solubilityMgMl: computeSolubilityAtPh(mol, c.pH),
  }));

  const clamp01 = (v: number) => Math.max(0.08, Math.min(1, v));
  const radarAxes = [
    {
      label: 'MW',
      normalized: clamp01(1 - Math.max(0, mol.mw - 150) / 550),
      rawDisplay: `${mol.mw.toFixed(0)}`,
    },
    {
      label: 'LOG P',
      normalized: clamp01(1 - Math.abs(mol.logP - 2.2) / 4.5),
      rawDisplay: mol.logP.toFixed(1),
    },
    {
      label: 'PSA',
      normalized: clamp01(1 - mol.psa / 180),
      rawDisplay: `${mol.psa.toFixed(0)} Å²`,
    },
    {
      label: 'HBD',
      normalized: clamp01(1 - mol.hbd / 7),
      rawDisplay: `${mol.hbd}`,
    },
    {
      label: 'HBA',
      normalized: clamp01(1 - mol.hba / 12),
      rawDisplay: `${mol.hba}`,
    },
    {
      label: 'SOLUB.',
      normalized: clamp01(Math.log10(minGiSolubility * 1000 + 1) / 4.5),
      rawDisplay: `${minGiSolubility.toFixed(2)}`,
    },
  ];

  return {
    violations: lipinskiViolations,
    passesLipinski,
    passesVeber,
    checks,
    doseNumber,
    highSolubility,
    highPermeability,
    bcsClass,
    bcsDescription,
    estimatedAbsorptionPct,
    giProfile,
    radarAxes,
  };
}
