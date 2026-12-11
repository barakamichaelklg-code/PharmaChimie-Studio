export type SimulationModuleId =
  | 'titration'
  | 'purity'
  | 'solutions'
  | 'instrumental'
  | 'galenic'
  | 'pk'
  | 'kinetics'
  | 'formulation'
  | 'biochemistry';

export type WorkspaceViewId =
  | SimulationModuleId
  | 'home'
  | 'sheets'
  | 'notebook'
  | 'admin';

export type MoleculeAcidBaseType = 'weak_acid' | 'weak_base' | 'ampholyte';

export interface TitrationMolecule {
  id: string;
  name: string;
  formula: string;
  therapeuticClass: string;
  type: MoleculeAcidBaseType;
  pKa1: number;
  pKa2?: number;
  molarMass: number; // g/mol
  description: string;
  isCustom?: boolean;
}

export interface DrugAssaySpec {
  id: string;
  specialtyName: string;
  activeIngredient: string;
  formula: string;
  therapeuticClass: string;
  type: MoleculeAcidBaseType;
  pKa1: number;
  pKa2?: number;
  molarMass: number; // g/mol
  labeledActiveMg: number; // Teneur théorique annoncée en principe actif (mg)
  expectedPurityMinPct: number;
  expectedPurityMaxPct: number;
  isCustom?: boolean;
}

export interface PurityAssayInput {
  sampleWeighedMg: number;
  titrantConcMolL: number;
  equivalenceVolMl: number;
  dilutionFactor: number;
  stoichRatio: number; // mol PA / mol titrant (généralement 1)
}

export interface PurityAssayResult {
  molesTitrantMmol: number;
  molesActiveMmol: number;
  activeMassFoundMg: number;
  purityPct: number;
  excipientOrImpurityPct: number;
  recoveryVsLabeledPct: number;
  theoreticalVeqMl: number;
  status: 'conforme' | 'sous_dose' | 'sur_dose';
  verdictText: string;
}

export type IndicatorId = 'phenolphthalein' | 'bromothymol' | 'methyl_orange' | 'methyl_red';

export interface IndicatorSpec {
  id: IndicatorId;
  name: string;
  pHLow: number;
  pHHigh: number;
  colorAcid: string;
  colorMid: string;
  colorBase: string;
  labelAcid: string;
  labelBase: string;
}

export interface TitrationParams {
  moleculeId: string;
  analyteConc: number; // mol/L
  analyteVol: number; // mL
  titrantConc: number; // mol/L
  titrantVolAdded: number; // mL
  maxTitrantVol: number; // mL
  temperatureC: number; // °C
  indicatorId: IndicatorId;
}

export interface TitrationPoint {
  v: number;
  pH: number;
  dpHdV: number;
}

export interface SpeciationState {
  alpha0: number; // protonated form (HA, BH+, H2A+)
  alpha1: number; // intermediate / deprotonated (A-, B, HA±)
  alpha2?: number; // fully deprotonated for ampholyte (A-)
  unionizedPercent: number; // neutral species percentage (important for passive absorption)
}

export type RouteOfAdministration = 'oral' | 'iv_bolus';

export interface PkDrugPreset {
  id: string;
  name: string;
  therapeuticClass: string;
  route: RouteOfAdministration;
  doseMg: number;
  intervalH: number;
  bioavailability: number; // 0..1
  ka: number; // h^-1
  vd: number; // L
  clearance: number; // L/h
  cme: number; // mg/L (Minimum Effective Concentration)
  cmt: number; // mg/L (Minimum Toxic Concentration)
  renalFraction: number; // 0..1 fraction excreted unchanged by kidney
}

export interface PkParams {
  drugId: string;
  route: RouteOfAdministration;
  doseMg: number;
  multiDose: boolean;
  intervalH: number;
  durationH: number;
  bioavailability: number; // 0..1
  ka: number; // h^-1
  vd: number; // L
  clearance: number; // L/h
  renalFunctionPct: number; // 10..120 %
  cme: number; // mg/L
  cmt: number; // mg/L
}

export interface PkPoint {
  t: number; // hours
  conc: number; // mg/L
  gutMassMg: number;
  plasmaMassMg: number;
  eliminatedMassMg: number;
}

export interface PkMetrics {
  ke: number; // h^-1
  effectiveClearance: number; // L/h
  halfLifeH: number; // h
  cMax: number; // mg/L
  tMax: number; // h
  cMinSteady: number; // mg/L
  cAvgSteady: number; // mg/L
  aucTotal: number; // mg·h/L
  timeInWindowPct: number; // % of simulation in [CME, CMT]
  status: 'nominal' | 'subtherapeutic' | 'toxic' | 'narrow_margin';
}

export type ReactionOrder = 0 | 1 | 2;

export interface StabilityPreset {
  id: string;
  name: string;
  galenicForm: string;
  order: ReactionOrder;
  c0: number; // mg/mL
  kRef25: number; // rate constant at 25°C and optimal pH (units depend on order, per day)
  eaKjMol: number; // Activation energy in kJ/mol
  optimalPh: number;
  phSensitivity: number; // sensitivity factor for pH deviation
  specThresholdPct: number; // e.g., 90%
}

export interface KineticsParams {
  presetId: string;
  order: ReactionOrder;
  temperatureC: number;
  ph: number;
  c0: number; // mg/mL
  eaKjMol: number;
  horizonDays: number;
  specThresholdPct: number;
}

export interface KineticsPoint {
  day: number;
  concCurrent: number;
  pctCurrent: number;
  concRef25: number;
  pctRef25: number;
}

export interface FormulationMolecule {
  id: string;
  name: string;
  mw: number; // g/mol
  logP: number;
  hbd: number;
  hba: number;
  psa: number; // Å²
  rotatableBonds: number;
  pKa: number;
  acidBase: 'acid' | 'base' | 'neutral';
  intrinsicSolubilityMgMl: number; // S0 in mg/mL
  doseMg: number;
}

export type BcsClass = 'I' | 'II' | 'III' | 'IV';

export interface LabNotebookEntry {
  id: string;
  timestamp: string;
  module: SimulationModuleId;
  title: string;
  summary: string;
  keyMetricLabel: string;
  keyMetricValue: string;
  statusText: string;
}
