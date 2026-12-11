export type BiochemistryTopicId =
  | 'enzymology'
  | 'amino_acids'
  | 'proteins'
  | 'carbohydrates'
  | 'lipids'
  | 'metabolism'
  | 'nucleic_acids'
  | 'physio_buffer';

export type EnzymeInhibitionType =
  | 'none'
  | 'competitive'
  | 'non_competitive'
  | 'uncompetitive'
  | 'substrate_excess';

export type EnzymePlotMode = 'mm' | 'lb' | 'eh' | 'temp_ph';

export interface EnzymePreset {
  id: string;
  name: string;
  ecClass?: string;
  substrate: string;
  inhibitorExample: string;
  cofactor?: string;
  vmax: number; // µmol/min
  km: number; // mmol/L
  ki: number; // mmol/L
  ksi?: number; // mmol/L (excess substrate constant)
  kcatS?: number; // s^-1
  kcatOverKm?: string; // Tableau 5.1 perfection cinétique
  optimalPh?: number; // Tableau 6.2
  optimalTempC?: number;
  defaultInhibition: EnzymeInhibitionType;
  clinicalNote: string;
}

export const ENZYME_PRESETS: EnzymePreset[] = [
  {
    id: 'hmg_coa_statine',
    name: 'HMG-CoA Réductase (Cible Statines)',
    ecClass: 'EC 1 · Oxydoréductase',
    substrate: 'HMG-CoA',
    inhibitorExample: 'Atorvastatine / Simvastatine',
    cofactor: '2 NADPH (Vit. B₃)',
    vmax: 85,
    km: 0.08,
    ki: 0.02,
    kcatS: 12,
    kcatOverKm: '1,5 × 10⁵ M⁻¹·s⁻¹',
    optimalPh: 7.4,
    optimalTempC: 37,
    defaultInhibition: 'competitive',
    clinicalNote:
      'Inhibition compétitive réversible : les statines miment le substrat HMG-CoA et augmentent Km apparent sans changer Vmax (Ch. 7 & 17).',
  },
  {
    id: 'ache_donepezil',
    name: 'Acétylcholinestérase (AChE)',
    ecClass: 'EC 3 · Hydrolase (Ser195-His-Glu)',
    substrate: 'Acétylcholine',
    inhibitorExample: 'Donépézil / Excès de substrat',
    cofactor: 'Triade catalytique Ser-His-Glu',
    vmax: 140,
    km: 0.25,
    ki: 0.08,
    ksi: 1.4,
    kcatS: 14000,
    kcatOverKm: '1,6 × 10⁸ M⁻¹·s⁻¹ (Tab. 5.1)',
    optimalPh: 7.5,
    optimalTempC: 37,
    defaultInhibition: 'uncompetitive',
    clinicalNote:
      'Enzyme à perfection cinétique (kcat/Km ≈ 1,6×10⁸ M⁻¹·s⁻¹). Présente une inhibition par excès de substrat et est bloquée irréversiblement par les organophosphorés (DFP).',
  },
  {
    id: 'hexokinase',
    name: 'Hexokinase (Adaptation induite Koshland)',
    ecClass: 'EC 2 · Transférase',
    substrate: 'D-Glucose',
    inhibitorExample: 'Glucose-6-Phosphate',
    cofactor: 'Mg²⁺-ATP',
    vmax: 120,
    km: 0.15,
    ki: 0.4,
    kcatS: 250,
    kcatOverKm: '1,7 × 10⁶ M⁻¹·s⁻¹',
    optimalPh: 7.4,
    optimalTempC: 37,
    defaultInhibition: 'non_competitive',
    clinicalNote:
      'Modèle d’adaptation induite de Koshland (Ch. 6) : la fixation du glucose referme les 2 lobes et exclut l’eau du site actif.',
  },
  {
    id: 'dhfr_methotrexate',
    name: 'DHFR (Cible Méthotrexate)',
    ecClass: 'EC 1 · Oxydoréductase',
    substrate: 'Dihydrofolate',
    inhibitorExample: 'Méthotrexate (Ki < 10⁻⁹ M)',
    cofactor: 'NADPH (Vit. B₃) / Folates B₉',
    vmax: 95,
    km: 0.05,
    ki: 0.01,
    kcatS: 45,
    kcatOverKm: '9,0 × 10⁵ M⁻¹·s⁻¹',
    optimalPh: 7.0,
    optimalTempC: 37,
    defaultInhibition: 'competitive',
    clinicalNote:
      'Antifolique majeur mimant le dihydrofolate (Ch. 7) : bloque la régénération du tétrahydrofolate et la synthèse du dTMP.',
  },
  {
    id: 'tim_glycolysis',
    name: 'Triose-Phosphate Isomérase (TIM)',
    ecClass: 'EC 5 · Isomérase',
    substrate: 'Glycéraldéhyde-3-P',
    inhibitorExample: 'Phosphoglycolohydroxamate',
    cofactor: 'His95 / Glu165 (acide-base)',
    vmax: 180,
    km: 0.35,
    ki: 0.05,
    kcatS: 4300,
    kcatOverKm: '2,4 × 10⁸ M⁻¹·s⁻¹ (Tab. 5.1)',
    optimalPh: 7.5,
    optimalTempC: 37,
    defaultInhibition: 'competitive',
    clinicalNote:
      'Catalyse acide-base générale (Ch. 6) stabilisant l’état de transition énediolate à la limite de la diffusion (perfection cinétique).',
  },
  {
    id: 'chymotrypsin_ser',
    name: 'Chymotrypsine (Protéase à Sérine)',
    ecClass: 'EC 3 · Hydrolase (Zymogène activé)',
    substrate: 'Peptide aromatique (Phe/Tyr/Trp)',
    inhibitorExample: 'TPCK (His57) / DFP (Ser195)',
    cofactor: 'Triade Asp102-His57-Ser195',
    vmax: 110,
    km: 0.45,
    ki: 0.12,
    kcatS: 100,
    kcatOverKm: '2,2 × 10⁵ M⁻¹·s⁻¹',
    optimalPh: 8.0,
    optimalTempC: 37,
    defaultInhibition: 'non_competitive',
    clinicalNote:
      'Catalyse covalente acyle-enzyme et trou oxyanion (Ch. 6 & 7). Activée par clivage protéolytique du chymotrypsinogène pancréatique.',
  },
  {
    id: 'pepsin_gastric',
    name: 'Pepsine Gastrique (Protéase Acide)',
    ecClass: 'EC 3 · Hydrolase (Aspartyl-protéase)',
    substrate: 'Protéines alimentaires',
    inhibitorExample: 'Pepstatine A',
    cofactor: 'Asp32 / Asp215',
    vmax: 90,
    km: 0.30,
    ki: 0.04,
    kcatS: 60,
    kcatOverKm: '2,0 × 10⁵ M⁻¹·s⁻¹',
    optimalPh: 2.0,
    optimalTempC: 37,
    defaultInhibition: 'competitive',
    clinicalNote:
      'Profil pH-activité extrême à pH optimum 2,0 (Tableau 6.2) : active dans l’estomac, dénaturée dans le duodénum alcalin.',
  },
];

export interface CoenzymeReferenceSpec {
  coenzyme: string;
  vitamin: string;
  reactionType: string;
  deficiency: string;
}

export const COENZYMES_TABLE: CoenzymeReferenceSpec[] = [
  { coenzyme: 'TPP (Thiamine pyrophosphate)', vitamin: 'B₁ (Thiamine)', reactionType: 'Décarboxylation α-cétoacides (PDH) & transcétolisation', deficiency: 'Béribéri / Wernicke' },
  { coenzyme: 'FMN / FAD', vitamin: 'B₂ (Riboflavine)', reactionType: 'Oxydoréduction (2e⁻ / 2H⁺, succinate DH)', deficiency: 'Chéilite, glossite' },
  { coenzyme: 'NAD⁺ / NADP⁺', vitamin: 'B₃ (Niacine / PP)', reactionType: 'Transfert d’hydrure H⁻ (catabolisme / biosynthèses)', deficiency: 'Pellagre' },
  { coenzyme: 'Coenzyme A (CoA-SH)', vitamin: 'B₅ (Pantothénate)', reactionType: 'Transfert de groupements acyles (liaison thioester)', deficiency: 'Rare (neuropathie)' },
  { coenzyme: 'PLP (Pyridoxal phosphate)', vitamin: 'B₆ (Pyridoxine)', reactionType: 'Transamination, décarboxylation AA, glycogène phosphorylase', deficiency: 'Neuropathie, anémie' },
  { coenzyme: 'Biotine (Biocytine)', vitamin: 'B₈ / H (Biotine)', reactionType: 'Carboxylation ATP-dépendante (Pyruvate / Acétyl-CoA carboxylase)', deficiency: 'Dermite, alopécie' },
  { coenzyme: 'THF (Tétrahydrofolate)', vitamin: 'B₉ (Acide folique)', reactionType: 'Transfert d’unités monocarbonées (purines, dTMP)', deficiency: 'Anémie mégaloblastique' },
  { coenzyme: '5’-Désoxyadénosyl / Méthyl-B₁₂', vitamin: 'B₁₂ (Cobalamine)', reactionType: 'Réarrangement intramoléculaire & méthylation homocystéine', deficiency: 'Anémie de Biermer' },
];

export interface AminoAcidSpec {
  id: string;
  name: string;
  code3: string;
  code1: string;
  mw: number;
  pka1: number; // alpha-COOH
  pka2: number; // alpha-NH3+
  pkaR?: number;
  sideChainNature?: 'acidic' | 'basic';
  polarity: 'Apolaire' | 'Polaire neutre' | 'Acide (-)' | 'Basique (+)';
  metabolicFate?: 'Glucogène' | 'Cétogène' | 'Gluco- & Cétogène';
  essential?: boolean;
}

export const AMINO_ACIDS_20: AminoAcidSpec[] = [
  { id: 'gly', name: 'Glycine', code3: 'Gly', code1: 'G', mw: 75.07, pka1: 2.34, pka2: 9.60, polarity: 'Apolaire', metabolicFate: 'Glucogène', essential: false },
  { id: 'ala', name: 'Alanine', code3: 'Ala', code1: 'A', mw: 89.09, pka1: 2.34, pka2: 9.69, polarity: 'Apolaire', metabolicFate: 'Glucogène', essential: false },
  { id: 'val', name: 'Valine', code3: 'Val', code1: 'V', mw: 117.15, pka1: 2.32, pka2: 9.62, polarity: 'Apolaire', metabolicFate: 'Glucogène', essential: true },
  { id: 'leu', name: 'Leucine', code3: 'Leu', code1: 'L', mw: 131.17, pka1: 2.36, pka2: 9.60, polarity: 'Apolaire', metabolicFate: 'Cétogène', essential: true },
  { id: 'ile', name: 'Isoleucine', code3: 'Ile', code1: 'I', mw: 131.17, pka1: 2.36, pka2: 9.68, polarity: 'Apolaire', metabolicFate: 'Gluco- & Cétogène', essential: true },
  { id: 'pro', name: 'Proline', code3: 'Pro', code1: 'P', mw: 115.13, pka1: 1.99, pka2: 10.60, polarity: 'Apolaire', metabolicFate: 'Glucogène', essential: false },
  { id: 'phe', name: 'Phénylalanine', code3: 'Phe', code1: 'F', mw: 165.19, pka1: 1.83, pka2: 9.13, polarity: 'Apolaire', metabolicFate: 'Gluco- & Cétogène', essential: true },
  { id: 'trp', name: 'Tryptophane', code3: 'Trp', code1: 'W', mw: 204.23, pka1: 2.38, pka2: 9.39, polarity: 'Apolaire', metabolicFate: 'Gluco- & Cétogène', essential: true },
  { id: 'met', name: 'Méthionine', code3: 'Met', code1: 'M', mw: 149.21, pka1: 2.28, pka2: 9.21, polarity: 'Apolaire', metabolicFate: 'Glucogène', essential: true },
  { id: 'ser', name: 'Sérine', code3: 'Ser', code1: 'S', mw: 105.09, pka1: 2.21, pka2: 9.15, polarity: 'Polaire neutre', metabolicFate: 'Glucogène', essential: false },
  { id: 'thr', name: 'Thréonine', code3: 'Thr', code1: 'T', mw: 119.12, pka1: 2.11, pka2: 9.62, polarity: 'Polaire neutre', metabolicFate: 'Glucogène', essential: true },
  { id: 'cys', name: 'Cystéine', code3: 'Cys', code1: 'C', mw: 121.16, pka1: 1.96, pka2: 10.28, pkaR: 8.18, sideChainNature: 'acidic', polarity: 'Polaire neutre', metabolicFate: 'Glucogène', essential: false },
  { id: 'tyr', name: 'Tyrosine', code3: 'Tyr', code1: 'Y', mw: 181.19, pka1: 2.20, pka2: 9.11, pkaR: 10.07, sideChainNature: 'acidic', polarity: 'Polaire neutre', metabolicFate: 'Gluco- & Cétogène', essential: false },
  { id: 'asn', name: 'Asparagine', code3: 'Asn', code1: 'N', mw: 132.12, pka1: 2.02, pka2: 8.80, polarity: 'Polaire neutre', metabolicFate: 'Glucogène', essential: false },
  { id: 'gln', name: 'Glutamine', code3: 'Gln', code1: 'Q', mw: 146.15, pka1: 2.17, pka2: 9.13, polarity: 'Polaire neutre', metabolicFate: 'Glucogène', essential: false },
  { id: 'asp', name: 'Acide aspartique', code3: 'Asp', code1: 'D', mw: 133.10, pka1: 1.88, pka2: 9.60, pkaR: 3.65, sideChainNature: 'acidic', polarity: 'Acide (-)', metabolicFate: 'Glucogène', essential: false },
  { id: 'glu', name: 'Acide glutamique', code3: 'Glu', code1: 'E', mw: 147.13, pka1: 2.19, pka2: 9.67, pkaR: 4.25, sideChainNature: 'acidic', polarity: 'Acide (-)', metabolicFate: 'Glucogène', essential: false },
  { id: 'lys', name: 'Lysine', code3: 'Lys', code1: 'K', mw: 146.19, pka1: 2.18, pka2: 8.95, pkaR: 10.53, sideChainNature: 'basic', polarity: 'Basique (+)', metabolicFate: 'Cétogène', essential: true },
  { id: 'arg', name: 'Arginine', code3: 'Arg', code1: 'R', mw: 174.20, pka1: 2.17, pka2: 9.04, pkaR: 12.48, sideChainNature: 'basic', polarity: 'Basique (+)', metabolicFate: 'Glucogène', essential: true },
  { id: 'his', name: 'Histidine', code3: 'His', code1: 'H', mw: 155.16, pka1: 1.82, pka2: 9.17, pkaR: 6.00, sideChainNature: 'basic', polarity: 'Basique (+)', metabolicFate: 'Glucogène', essential: true },
];

export interface RamachandranStructureSpec {
  id: string;
  name: string;
  phiDeg: number;
  psiDeg: number;
  omegaDeg: number;
  resPerTurn: number;
  risePerResA: number;
  pitchA: number;
  notes: string;
}

export const RAMACHANDRAN_PRESETS: RamachandranStructureSpec[] = [
  { id: 'alpha_right', name: 'Hélice α droite', phiDeg: -57, psiDeg: -47, omegaDeg: 180, resPerTurn: 3.6, risePerResA: 1.50, pitchA: 5.4, notes: 'Liaison H i → i+4 ; moment dipolaire global = n × 3,5 Debye.' },
  { id: 'helix_310', name: 'Hélice 3₁₀', phiDeg: -49, psiDeg: -26, omegaDeg: 180, resPerTurn: 3.0, risePerResA: 2.00, pitchA: 6.0, notes: 'Liaison H i → i+3 plus serrée, fréquente aux extrémités d’hélices α.' },
  { id: 'helix_pi', name: 'Hélice π', phiDeg: -57, psiDeg: -70, omegaDeg: 180, resPerTurn: 4.4, risePerResA: 1.15, pitchA: 5.1, notes: 'Liaison H i → i+5 plus large, rare en cœur de domaines.' },
  { id: 'beta_anti', name: 'Feuillet β antiparallèle', phiDeg: -139, psiDeg: 135, omegaDeg: 180, resPerTurn: 2.0, risePerResA: 3.40, pitchA: 6.8, notes: 'Liaisons H linéaires perpendiculaires aux brins ; grande stabilité.' },
  { id: 'beta_para', name: 'Feuillet β parallèle', phiDeg: -119, psiDeg: 113, omegaDeg: 180, resPerTurn: 2.0, risePerResA: 3.20, pitchA: 6.4, notes: 'Liaisons H obliques ; motifs β-α-β et tonneaux TIM.' },
  { id: 'collagen', name: 'Triple hélice Collagène', phiDeg: -51, psiDeg: 153, omegaDeg: 180, resPerTurn: 3.3, risePerResA: 2.90, pitchA: 9.6, notes: 'Motif répété Gly-X-Pro/Hyp (hélice gauche par brin, superhélice droite).' },
];

export type HemoglobinVariant = 'HbA' | 'HbF' | 'HbS';
export type ProteinSubView = 'oxygen' | 'allostery' | 'immunity';

export interface ImmunoglobulinClassSpec {
  cls: string;
  heavyChain: string;
  structure: string;
  mwKda: number;
  serumGL: string;
  complement: string;
  placenta: string;
  role: string;
}

export const IMMUNOGLOBULIN_CLASSES: ImmunoglobulinClassSpec[] = [
  { cls: 'IgG (1–4)', heavyChain: 'γ', structure: 'Monomère (2H + 2L)', mwKda: 150, serumGL: '8 – 16', complement: 'Oui (IgG1/3)', placenta: 'Oui (FcRn)', role: 'Réponse secondaire, opsonisation, neutralisation.' },
  { cls: 'IgA (1–2)', heavyChain: 'α', structure: 'Monomère / Dimère sécrétoire + pièce J', mwKda: 320, serumGL: '1,4 – 4,0', complement: 'Voie alterne', placenta: 'Non', role: 'Immunité muqueuse (salive, lait, tube digestif).' },
  { cls: 'IgM', heavyChain: 'μ', structure: 'Pentamère + chaîne J (10 paratopes)', mwKda: 900, serumGL: '0,5 – 2,0', complement: 'Très forte', placenta: 'Non', role: 'Réponse primaire précoce, agglutination forte.' },
  { cls: 'IgD', heavyChain: 'δ', structure: 'Monomère membranaire/sérique', mwKda: 180, serumGL: '0 – 0,4', complement: 'Non', placenta: 'Non', role: 'Récepteur de surface des lymphocytes B naïfs (BCR).' },
  { cls: 'IgE', heavyChain: 'ε', structure: 'Monomère (4 domaines CH)', mwKda: 190, serumGL: '0,0003', complement: 'Non', placenta: 'Non', role: 'Hypersensibilité immédiate (mastocytes) & antiparasitaire.' },
];

export interface CarbohydrateSpec {
  id: string;
  name: string;
  family: 'Aldohexose' | 'Cétohexose' | 'Disaccharide' | 'Polysaccharide / GAG';
  formula: string;
  mw: number;
  isReducing: boolean;
  alphaPct: number;
  betaPct: number;
  alphaRotAlpha: number; // [alpha]_D forme alpha pure
  betaRotAlpha: number; // [alpha]_D forme beta pure
  eqRotAlpha: number; // [alpha]_D équilibre
  linkageNote: string;
  clinicalNote: string;
}

export const CARBOHYDRATES_PRESETS: CarbohydrateSpec[] = [
  {
    id: 'd_glucose',
    name: 'D-Glucose (Glucopyranose)',
    family: 'Aldohexose',
    formula: 'C₆H₁₂O₆',
    mw: 180.16,
    isReducing: true,
    alphaPct: 36,
    betaPct: 64,
    alphaRotAlpha: 112.2,
    betaRotAlpha: 18.7,
    eqRotAlpha: 52.7,
    linkageNote: 'Hémiacétal C1–C5 (64 % anomère β équatorial le plus stable en chaise ⁴C₁).',
    clinicalNote: 'Substrat énergétique central (glycémie 4,5–5,5 mM). Réduit la liqueur de Fehling (Cu²⁺ → Cu₂O rouge).',
  },
  {
    id: 'd_fructose',
    name: 'D-Fructose',
    family: 'Cétohexose',
    formula: 'C₆H₁₂O₆',
    mw: 180.16,
    isReducing: true,
    alphaPct: 22,
    betaPct: 78,
    alphaRotAlpha: -21.0,
    betaRotAlpha: -133.5,
    eqRotAlpha: -92.0,
    linkageNote: 'Équilibre ~80 % β-D-fructopyranose / ~20 % fructofuranose en solution (Ch. 3).',
    clinicalNote: 'Réducteur en milieu alcalin par tautomérie ènediol. Métabolisme hépatique rapide via F1P-aldolase (GLUT5).',
  },
  {
    id: 'd_galactose',
    name: 'D-Galactose (Épimère C4 du Glc)',
    family: 'Aldohexose',
    formula: 'C₆H₁₂O₆',
    mw: 180.16,
    isReducing: true,
    alphaPct: 32,
    betaPct: 68,
    alphaRotAlpha: 150.7,
    betaRotAlpha: 52.8,
    eqRotAlpha: 80.2,
    linkageNote: 'OH en C4 axial ; épimère en C4 du D-glucose.',
    clinicalNote: 'Entre dans le lactose et les glycolipides cérébraux ; déficit GALT = galactosémie (Ch. 8).',
  },
  {
    id: 'maltose',
    name: 'Maltose (α-D-Glc-(1→4)-D-Glc)',
    family: 'Disaccharide',
    formula: 'C₁₂H₂₂O₁₁',
    mw: 342.30,
    isReducing: true,
    alphaPct: 38,
    betaPct: 62,
    alphaRotAlpha: 168.0,
    betaRotAlpha: 112.0,
    eqRotAlpha: 130.4,
    linkageNote: 'Liaison osidique α(1→4) laissant le C1’ du second glucose libre (mutarotation active).',
    clinicalNote: 'Produit d’hydrolyse de l’amidon et du glycogène par les α-amylases salivaires et pancréatiques.',
  },
  {
    id: 'lactose',
    name: 'Lactose (β-D-Gal-(1→4)-D-Glc)',
    family: 'Disaccharide',
    formula: 'C₁₂H₂₂O₁₁',
    mw: 342.30,
    isReducing: true,
    alphaPct: 37,
    betaPct: 63,
    alphaRotAlpha: 85.0,
    betaRotAlpha: 34.9,
    eqRotAlpha: 55.4,
    linkageNote: 'Liaison β(1→4) hydrolysée par la lactase intestinale (β-galactosidase).',
    clinicalNote: 'Disaccharide réducteur ; excipient très fréquent des comprimés et gélules (F.T.M.).',
  },
  {
    id: 'sucrose',
    name: 'Saccharose (α-D-Glc-(1↔2)-β-D-Fru)',
    family: 'Disaccharide',
    formula: 'C₁₂H₂₂O₁₁',
    mw: 342.30,
    isReducing: false,
    alphaPct: 100,
    betaPct: 0,
    alphaRotAlpha: 66.5,
    betaRotAlpha: 66.5,
    eqRotAlpha: 66.5,
    linkageNote: 'Liaison di-osidique bloquant les deux carbones anomériques C1(Glc) et C2(Fru) : aucune mutarotation.',
    clinicalNote: 'Disaccharide NON réducteur. L’invertase donne un mélange équimolaire lévogyre (« sucre inverti », -19,7°).',
  },
  {
    id: 'glycogen_gag',
    name: 'Glycogène & GAGs (Chondroïtine/Héparine)',
    family: 'Polysaccharide / GAG',
    formula: '(C₆H₁₀O₅)n',
    mw: 162.14,
    isReducing: false,
    alphaPct: 100,
    betaPct: 0,
    alphaRotAlpha: 196.0,
    betaRotAlpha: 196.0,
    eqRotAlpha: 196.0,
    linkageNote: 'Chaînes α(1→4) ramifiées en α(1→6) tous les 8–12 résidus ; GAGs liés aux protéines via Gal-Gal-Xyl-Ser.',
    clinicalNote: 'Réserve glucidique hépatique/musculaire rapidement mobilisable. L’héparine est un GAG fortement sulfaté anticoagulant.',
  },
];

export interface FattyAcidRefSpec {
  id: string;
  name: string;
  notation: string;
  carbons: number;
  doubleBonds: number;
  unsatProxyPct: number;
  meltingC: number;
  note: string;
}

export const FATTY_ACIDS_TABLE: FattyAcidRefSpec[] = [
  { id: 'lauric', name: 'Acide laurique', notation: '12:0', carbons: 12, doubleBonds: 0, unsatProxyPct: 0, meltingC: 44.2, note: 'Chaîne saturée courte, abondante dans l’huile de coprah.' },
  { id: 'myristic', name: 'Acide myristique', notation: '14:0', carbons: 14, doubleBonds: 0, unsatProxyPct: 0, meltingC: 54.4, note: 'Sert à la myristoylation N-terminale des protéines membranaires.' },
  { id: 'palmitic', name: 'Acide palmitique', notation: '16:0', carbons: 16, doubleBonds: 0, unsatProxyPct: 0, meltingC: 62.9, note: 'Produit terminal de l’acide gras synthase cytosolique (Ch. 9).' },
  { id: 'stearic', name: 'Acide stéarique', notation: '18:0', carbons: 18, doubleBonds: 0, unsatProxyPct: 0, meltingC: 69.6, note: 'Acide gras saturé majeur des membranes et excipients (stéarates).' },
  { id: 'oleic', name: 'Acide oléique (ω-9)', notation: '18:1(Δ⁹)', carbons: 18, doubleBonds: 1, unsatProxyPct: 35, meltingC: 13.4, note: 'Coude cis à 30° en Δ⁹ abaissant fortement le point de fusion.' },
  { id: 'linoleic', name: 'Acide linoléique (ω-6)', notation: '18:2(Δ⁹,¹²)', carbons: 18, doubleBonds: 2, unsatProxyPct: 55, meltingC: -5.0, note: 'Acide gras ESSENTIEL chez l’homme, précurseur de l’arachidonate.' },
  { id: 'linolenic', name: 'Acide α-linolénique (ω-3)', notation: '18:3(Δ⁹,¹²,¹⁵)', carbons: 18, doubleBonds: 3, unsatProxyPct: 70, meltingC: -11.0, note: 'Acide gras ESSENTIEL ω-3, précurseur EPA/DHA.' },
  { id: 'arachidonic', name: 'Acide arachidonique (ω-6)', notation: '20:4(Δ⁵,⁸,¹¹,¹⁴)', carbons: 20, doubleBonds: 4, unsatProxyPct: 80, meltingC: -49.5, note: 'Précurseur direct des eicosanoïdes (PG, TXA₂ via COX ; LT via LOX).' },
];

export interface LipoproteinSpec {
  id: string;
  name: string;
  densityGml: string;
  diameterNm: string;
  majorLipids: string;
  apoproteins: string;
  role: string;
}

export const LIPOPROTEINS_TABLE: LipoproteinSpec[] = [
  { id: 'chylo', name: 'Chylomicrons', densityGml: '< 0,95', diameterNm: '75 – 1200', majorLipids: '85 % Triglycérides exogènes', apoproteins: 'ApoB-48, C-II, E', role: 'Transport des lipides alimentaires (intestin → tissus via Lymphe).' },
  { id: 'vldl', name: 'VLDL', densityGml: '0,95 – 1,006', diameterNm: '30 – 80', majorLipids: '50 % Triglycérides endogènes', apoproteins: 'ApoB-100, C-II, E', role: 'Exportation hépatique des triglycérides néosynthétisés.' },
  { id: 'ldl', name: 'LDL', densityGml: '1,019 – 1,063', diameterNm: '18 – 25', majorLipids: '45 % Esters de cholestérol', apoproteins: 'ApoB-100', role: 'Distribution du cholestérol aux tissus (endocytose récepteur-LDL ; athérogène si oxydé).' },
  { id: 'hdl', name: 'HDL', densityGml: '1,063 – 1,210', diameterNm: '5 – 12', majorLipids: 'Phospholipides & Cholestérol (LCAT)', apoproteins: 'ApoA-I, A-II, C, E', role: 'Transport inverse du cholestérol des tissus périphériques vers le foie.' },
];

export type MetabolicPathwayId = string;

export interface MetabolicPathwaySpec {
  id: MetabolicPathwayId;
  name: string;
  compartment: string;
  equation: string;
  atpDirect: number; // positive = produced, negative = consumed
  nadh: number; // cytosolic or mitochondrial net NADH
  fadh2: number;
  nadph?: number;
  cytosolicNadhCount?: number; // affected by malate-aspartate vs glycerol-3-P shuttle
  requiresOxygen: boolean;
  summary: string;
}

export const METABOLIC_PATHWAYS: MetabolicPathwaySpec[] = [
  {
    id: 'aerobic_glucose',
    name: 'Respiration Aérobie Complète (1 Glucose)',
    compartment: 'Cytosol + Mitochondrie',
    equation: 'C₆H₁₂O₆ + 6 O₂ → 6 CO₂ + 6 H₂O',
    atpDirect: 4, // 2 glycolyse + 2 GTP Krebs
    nadh: 10, // 2 glycolyse + 2 PDH + 6 Krebs
    fadh2: 2, // 2 Krebs
    cytosolicNadhCount: 2,
    requiresOxygen: true,
    summary:
      'Bilan Ch. 12 : 32 ATP (navette malate-aspartate, P/O = 2,5) ou 30 ATP (navette glycérol-3-P dans le muscle/cerveau, P/O = 1,5).',
  },
  {
    id: 'glycolysis',
    name: 'Glycolyse Cytosolique (Glucose → 2 Pyruvate)',
    compartment: 'Cytosol (10 étapes)',
    equation: 'Glucose + 2 NAD⁺ + 2 ADP + 2 Pi → 2 Pyruvate + 2 NADH + 2 ATP',
    atpDirect: 2,
    nadh: 2,
    fadh2: 0,
    cytosolicNadhCount: 2,
    requiresOxygen: false,
    summary:
      'Régulation allostérique clé sur PFK1 (activée par AMP et F-2,6-BP, inhibée par ATP et Citrate).',
  },
  {
    id: 'gluconeogenesis',
    name: 'Néoglucogenèse (2 Pyruvate → Glucose)',
    compartment: 'Foie / Rein (Mitochondrie + Cytosol)',
    equation: '2 Pyruvate + 4 ATP + 2 GTP + 2 NADH + 6 H₂O → Glucose + 4 ADP + 2 GDP + 6 Pi + 2 NAD⁺',
    atpDirect: -6, // 4 ATP + 2 GTP consommés
    nadh: -2,
    fadh2: 0,
    requiresOxygen: true,
    summary:
      'Contourne les 3 étapes irréversibles (Pyruvate carboxylase/PEPCK, F-1,6-BPase, Glucose-6-Phosphatase). ΔG°’ = -38 kJ/mol.',
  },
  {
    id: 'pentose_phosphate',
    name: 'Voie des Pentoses Phosphate (Phase Oxydative)',
    compartment: 'Cytosol (Érythrocyte, Foie, Tissu adipeux)',
    equation: 'G6P + 2 NADP⁺ + H₂O → Ribulose-5-P + 2 NADPH + 2 H⁺ + CO₂',
    atpDirect: 0,
    nadh: 0,
    fadh2: 0,
    nadph: 2,
    requiresOxygen: false,
    summary:
      'Produit le NADPH réducteur (biosynthèses lipidiques + glutathion réductase) et le Ribose-5-P des nucléotides (Ch. 8).',
  },
  {
    id: 'krebs_cycle',
    name: 'Cycle de Krebs (2 Acétyl-CoA / Glucose)',
    compartment: 'Matrice mitochondriale (8 étapes)',
    equation: '2 Acétyl-CoA + 6 NAD⁺ + 2 FAD + 2 GDP → 4 CO₂ + 6 NADH + 2 FADH₂ + 2 GTP',
    atpDirect: 2,
    nadh: 6,
    fadh2: 2,
    requiresOxygen: true,
    summary:
      'Chaque Acétyl-CoA génère 10 ATP (3 NADH = 7,5 + 1 FADH₂ = 1,5 + 1 GTP = 1). Régulé par Ca²⁺, NADH et ATP (Ch. 11).',
  },
  {
    id: 'beta_oxidation_palmitate',
    name: 'β-Oxydation du Palmitate (C₁₆)',
    compartment: 'Matrice mitochondriale (Navette carnitine)',
    equation: 'Palmitoyl-CoA + 7 FAD + 7 NAD⁺ + 7 CoA → 8 Acétyl-CoA + 7 FADH₂ + 7 NADH',
    atpDirect: 6, // 8 GTP Krebs - 2 ATP équiv activation acyl-CoA -> AMP + PPi
    nadh: 31, // 7 hélice de Lynen + 8*3 Krebs
    fadh2: 15, // 7 hélice de Lynen + 8*1 Krebs
    requiresOxygen: true,
    summary:
      'Entrée CPT-I inhibée par le malonyl-CoA. Bilan complet : 7 tours + 8 Krebs − 2 ATP d’activation = 106 ATP nets (Ch. 9).',
  },
  {
    id: 'urea_cycle',
    name: 'Cycle de l’Urée (Uréogenèse Hépatique)',
    compartment: 'Mitochondrie + Cytosol (Hépatocytes)',
    equation: 'CO₂ + NH₄⁺ + 3 ATP + Aspartate + 2 H₂O → Urée + 2 ADP + AMP + 2 PPi + Fumarate',
    atpDirect: -4, // 2 ATP -> ADP + 1 ATP -> AMP+PPi (coût 4 éq ATP)
    nadh: 0,
    fadh2: 0,
    requiresOxygen: true,
    summary:
      'Détoxifie l’ammoniac neurotoxique (coût 4 équivalents ATP). Le fumarate libéré rejoint le cycle de Krebs (Ch. 10).',
  },
  {
    id: 'calvin_photosynthesis',
    name: 'Photosynthèse & Cycle de Calvin (1 Glucose)',
    compartment: 'Chloroplaste (Thylakoïde PS II/I + Stroma)',
    equation: '6 CO₂ + 18 ATP + 12 NADPH + 12 H₂O → C₆H₁₂O₆ + 18 ADP + 18 Pi + 12 NADP⁺',
    atpDirect: -18,
    nadh: 0,
    fadh2: 0,
    nadph: -12,
    requiresOxygen: false,
    summary:
      'Phase claire (PS II P₆₈₀ → Cyt b₆f → PS I P₇₀₀, ΔpH = 3) alimentant la carboxylation du RuBP par la Rubisco (Ch. 13).',
  },
  {
    id: 'lactic_fermentation',
    name: 'Fermentation Lactique (Anaérobiose)',
    compartment: 'Cytosol (Muscle en effort / Érythrocyte)',
    equation: 'Glucose + 2 ADP + 2 Pi → 2 Lactate + 2 ATP',
    atpDirect: 2,
    nadh: 0,
    fadh2: 0,
    requiresOxygen: false,
    summary:
      'La LDH régénère le NAD⁺ en réduisant le pyruvate en lactate (cycle de Cori foie–muscle, Ch. 8).',
  },
];

export interface RespiratoryComplexSpec {
  name: string;
  deltaG0Kj: number;
  protonsPumped: number;
  prostheticGroups: string;
  inhibitors: string;
}

export const RESPIRATORY_COMPLEXES_TABLE: RespiratoryComplexSpec[] = [
  { name: 'Complexe I (NADH déshydrogénase)', deltaG0Kj: -81, protonsPumped: 4, prostheticGroups: 'FMN, centres Fe-S', inhibitors: 'Roténone, Amytal' },
  { name: 'Complexe II (Succinate déshydrogénase)', deltaG0Kj: -19, protonsPumped: 0, prostheticGroups: 'FAD, 3 centres Fe-S, hème b', inhibitors: 'Malonate, TTFA' },
  { name: 'Complexe III (Cytochrome bc₁ · Cycle Q)', deltaG0Kj: -23, protonsPumped: 4, prostheticGroups: 'Hèmes bL/bH, Cyt c₁, Rieske 2Fe-2S', inhibitors: 'Antimycine A, Myxothiazol' },
  { name: 'Complexe IV (Cytochrome c oxydase)', deltaG0Kj: -115, protonsPumped: 2, prostheticGroups: 'Hèmes a/a₃, CuA, CuB', inhibitors: 'Cyanure (CN⁻), CO, Azoture (N₃⁻)' },
];

export interface NucleicPreset {
  id: string;
  name: string;
  sequence: string;
  clinicalContext: string;
}

export const NUCLEIC_PRESETS: NucleicPreset[] = [
  {
    id: 'hb_normal',
    name: 'β-Globine Humaine (HbA Normale)',
    sequence: 'ATGGTGCACCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCC',
    clinicalContext:
      'Allèle sauvage β-globine : le codon 6 (GAG) code un résidu Glutamate (Glu) hydrophile en surface (Ch. 21).',
  },
  {
    id: 'hb_sickle',
    name: 'β-Globine Drépanocytaire (HbS GAG→GTG)',
    sequence: 'ATGGTGCACCTGACTCCTGTGGAGAAGTCTGCCGTTACTGCC',
    clinicalContext:
      'Mutation faux-sens ponctuelle A→T au codon 6 (GTG) substituant Glu par Valine (Val) hydrophobe : polymérisation en désoxy-HbS et résistance au paludisme.',
  },
  {
    id: 'insulin_b',
    name: 'Fragment Chaîne B Pro-Insuline',
    sequence: 'ATGTTTGTGAACCAACACCTGTGCGGCTCACACCTGGTG',
    clinicalContext:
      'Séquence codante N-terminale riche en résidus hydrophobes et cystéine impliquée dans le pont disulfure inter-chaînes.',
  },
  {
    id: 'cyp2c9_ref',
    name: 'Pharmacogénétique CYP2C9 (Allèle *1)',
    sequence: 'ATGGATTCTCTTGTGGTCCTTGTGCTCTGTCTCTCATGT',
    clinicalContext:
      'Cytochrome P450 hépatique métabolisant les AVK (warfarine), AINS et phénytoïne ; un variant affecte la clairance.',
  },
];

export interface DnaFormSpec {
  form: 'B' | 'A' | 'Z';
  helixSense: string;
  diameterA: number;
  bpPerTurn: number;
  pitchA: number;
  sugarPucker: string;
  notes: string;
}

export const DNA_FORMS_TABLE: Record<'B' | 'A' | 'Z', DnaFormSpec> = {
  B: {
    form: 'B',
    helixSense: 'Droite (Watson-Crick physiologique)',
    diameterA: 20,
    bpPerTurn: 10.5,
    pitchA: 35.4,
    sugarPucker: 'C-2’ endo (anti)',
    notes: 'Sillon principal large (12 Å) accessible aux protéines régulatrices ; sillon mineur (6 Å).',
  },
  A: {
    form: 'A',
    helixSense: 'Droite (déshydratée / hybrides ADN-ARN)',
    diameterA: 26,
    bpPerTurn: 11.0,
    pitchA: 25.3,
    sugarPucker: 'C-3’ endo (anti)',
    notes: 'Plateaux de bases inclinés de 20° ; conformation adoptée par les doubles hélices d’ARN et hybrides ADN-ARN.',
  },
  Z: {
    form: 'Z',
    helixSense: 'Gauche (séquences alternées GC / méthylées)',
    diameterA: 18,
    bpPerTurn: 12.0,
    pitchA: 45.6,
    sugarPucker: 'C-2’ endo (pyr. anti) / C-3’ endo (pur. syn)',
    notes: 'Squelette phosphodiester en zigzag ; rôle biologique dans la transcription et le relâchement de supertours.',
  },
};

export interface BiochemistrySimInput {
  topic: BiochemistryTopicId;
  // Enzymology (Ch. 5-7)
  enzymePresetId: string;
  inhibitionType: EnzymeInhibitionType;
  enzymePlotMode?: EnzymePlotMode;
  substrateConcMmol: number;
  inhibitorConcMmol: number;
  kiMmol: number;
  enzymeTempC?: number;
  enzymePh?: number;
  // Amino acids & Peptides (Ch. 1)
  aminoAcidId: string;
  aaPh: number;
  peptideSequence?: string;
  ramachandranId?: string;
  // Proteins, O2 & Immunology (Ch. 1, 21, 22)
  proteinSubView?: ProteinSubView;
  hbVariant?: HemoglobinVariant;
  hbPh: number;
  bpgMmol: number;
  hbTempC: number;
  // Carbohydrates (Ch. 3)
  carbId?: string;
  carbTimeMin?: number;
  carbTempC?: number;
  // Lipids & membranes (Ch. 4 & 17)
  chainLengthC: number;
  unsatPct: number;
  cholPct: number;
  membraneTempC: number;
  lipoproteinId?: string;
  // Bioenergetics / metabolism / Calvin (Ch. 8-14)
  pathwayId: MetabolicPathwayId;
  oxygenPct: number;
  atpMmol: number;
  adpMmol: number;
  ampMmol?: number;
  piMmol: number;
  tempC: number;
  shuttleType?: 'malate_aspartate' | 'glycerol_3p';
  // Nucleic acids (Ch. 2, 16, 18-20)
  nucleicPresetId: string;
  dnaSequence: string;
  nucleicDnaForm?: 'B' | 'A' | 'Z';
  // Physio blood gas buffer
  pco2MmHg: number;
  hco3MmolL: number;
}

export function createDefaultBiochemistryInput(
  topic: BiochemistryTopicId = 'enzymology'
): BiochemistrySimInput {
  return {
    topic,
    enzymePresetId: 'hmg_coa_statine',
    inhibitionType: 'competitive',
    enzymePlotMode: 'mm',
    substrateConcMmol: 0.16,
    inhibitorConcMmol: 0.04,
    kiMmol: 0.02,
    enzymeTempC: 37,
    enzymePh: 7.4,
    aminoAcidId: 'his',
    aaPh: 7.4,
    peptideSequence: 'VHLTPVEK',
    ramachandranId: 'alpha_right',
    proteinSubView: 'oxygen',
    hbVariant: 'HbA',
    hbPh: 7.4,
    bpgMmol: 5.0,
    hbTempC: 37,
    carbId: 'd_glucose',
    carbTimeMin: 30,
    carbTempC: 25,
    chainLengthC: 16,
    unsatPct: 35,
    cholPct: 25,
    membraneTempC: 37,
    lipoproteinId: 'ldl',
    pathwayId: 'aerobic_glucose',
    oxygenPct: 100,
    atpMmol: 5.0,
    adpMmol: 0.5,
    ampMmol: 0.05,
    piMmol: 5.0,
    tempC: 37,
    shuttleType: 'malate_aspartate',
    nucleicPresetId: 'hb_normal',
    dnaSequence: NUCLEIC_PRESETS[0].sequence,
    nucleicDnaForm: 'B',
    pco2MmHg: 40,
    hco3MmolL: 24,
  };
}

// 1. ENZYMOLOGY CALCULATOR (Ch. 5-7: MM, LB, EH, Substrate Excess, Arrhenius/pH)
export interface EnzymologyResult {
  preset: EnzymePreset;
  kmApp: number;
  vmaxApp: number;
  vBasal: number;
  vCurrent: number;
  inhibitionPct: number;
  tempFactor: number;
  phFactor: number;
  lbXIntercept: number; // -1/Km_app
  lbYIntercept: number; // 1/Vmax_app
  curve: { s: number; vBasal: number; vInhibited: number }[];
  lbCurve: { invS: number; invVBasal: number; invVInhibited: number }[];
  ehCurve: { vOverS: number; vBasal: number; vInhibited: number }[];
  tempPhCurve: { tempC: number; relActivityPct: number }[];
}

export function computeEnzymology(
  input: BiochemistrySimInput,
  customEnzymes: EnzymePreset[] = []
): EnzymologyResult {
  const preset =
    customEnzymes.find((p) => p.id === input.enzymePresetId) ??
    ENZYME_PRESETS.find((p) => p.id === input.enzymePresetId) ??
    ENZYME_PRESETS[0];
  const ki = Math.max(0.001, input.kiMmol);
  const concI = Math.max(0, input.inhibitorConcMmol);
  const concS = Math.max(0.001, input.substrateConcMmol);
  const alpha = input.inhibitionType === 'none' ? 1 : 1 + concI / ki;
  const ksi = preset.ksi ?? Math.max(0.5, preset.km * 6);

  // Temperature (Arrhenius Q10 + thermal denaturation > 45°C -> 60°C, Ch. 5) & pH bell curve (Ch. 6)
  const tempC = input.enzymeTempC ?? 37;
  const optPh = preset.optimalPh ?? 7.4;
  const ph = input.enzymePh ?? optPh;
  const arrheniusGain = Math.pow(1.85, (tempC - 37) / 10);
  const baseDenat37 = 1 / (1 + Math.exp((37 - 53) / 2.6));
  const denaturationFactor = (1 / (1 + Math.exp((tempC - 53) / 2.6))) / baseDenat37;
  const tempFactor = Math.max(0.02, Math.min(2.2, arrheniusGain * denaturationFactor));
  const phDelta = ph - optPh;
  const phFactor = Math.max(0.05, Math.exp(-(phDelta * phDelta) / 3.2));
  const envScale =
    input.enzymeTempC === undefined && input.enzymePh === undefined
      ? 1
      : tempFactor * phFactor;

  const effectiveVmaxBase = preset.vmax * envScale;
  let kmApp = preset.km;
  let vmaxApp = effectiveVmaxBase;

  if (input.inhibitionType === 'competitive') {
    kmApp = preset.km * alpha;
  } else if (input.inhibitionType === 'non_competitive') {
    vmaxApp = effectiveVmaxBase / alpha;
  } else if (input.inhibitionType === 'uncompetitive') {
    kmApp = preset.km / alpha;
    vmaxApp = effectiveVmaxBase / alpha;
  }

  const evalVelocity = (s: number, isInhibited: boolean) => {
    if (s <= 0) return 0;
    if (!isInhibited) {
      return (effectiveVmaxBase * s) / (preset.km + s);
    }
    if (input.inhibitionType === 'substrate_excess') {
      return (effectiveVmaxBase * s) / (preset.km + s + (s * s) / ksi);
    }
    return (vmaxApp * s) / (kmApp + s);
  };

  const vBasal = evalVelocity(concS, false);
  const vCurrent = evalVelocity(concS, true);
  const inhibitionPct = vBasal > 0 ? Math.max(0, ((vBasal - vCurrent) / vBasal) * 100) : 0;

  const sMax = Math.max(1.0, preset.km * 6, concS * 1.4);
  const steps = 28;
  const curve: EnzymologyResult['curve'] = [];
  for (let i = 0; i <= steps; i++) {
    const s = Number(((sMax * i) / steps).toFixed(3));
    curve.push({
      s,
      vBasal: Number(evalVelocity(s, false).toFixed(2)),
      vInhibited: Number(evalVelocity(s, true).toFixed(2)),
    });
  }

  // Lineweaver-Burk (1/v vs 1/[S]) from [S] = 0.25*Km to 5*Km
  const lbCurve: EnzymologyResult['lbCurve'] = [];
  const lbMultipliers = [0.25, 0.35, 0.5, 0.75, 1.0, 1.5, 2.5, 5.0];
  for (const mult of lbMultipliers) {
    const s = preset.km * mult;
    const vb = Math.max(0.05, evalVelocity(s, false));
    const vi = Math.max(0.05, evalVelocity(s, true));
    lbCurve.push({
      invS: Number((1 / s).toFixed(2)),
      invVBasal: Number((1 / vb).toFixed(4)),
      invVInhibited: Number((1 / vi).toFixed(4)),
    });
  }
  lbCurve.sort((a, b) => a.invS - b.invS);

  // Eadie-Hofstee (v vs v/[S])
  const ehCurve: EnzymologyResult['ehCurve'] = [];
  for (const mult of lbMultipliers) {
    const s = preset.km * mult;
    const vb = evalVelocity(s, false);
    const vi = evalVelocity(s, true);
    ehCurve.push({
      vOverS: Number((vi / s).toFixed(1)),
      vBasal: Number(vb.toFixed(2)),
      vInhibited: Number(vi.toFixed(2)),
    });
  }
  ehCurve.sort((a, b) => a.vOverS - b.vOverS);

  // Temperature denaturation profile 10 °C -> 75 °C
  const tempPhCurve: EnzymologyResult['tempPhCurve'] = [];
  for (let t = 10; t <= 75; t += 5) {
    const gain = Math.pow(1.85, (t - 37) / 10);
    const denat = 1 / (1 + Math.exp((t - 53) / 2.6));
    tempPhCurve.push({
      tempC: t,
      relActivityPct: Number((Math.min(2.2, gain * denat) * 100).toFixed(1)),
    });
  }

  return {
    preset,
    kmApp: Number(kmApp.toFixed(4)),
    vmaxApp: Number(vmaxApp.toFixed(2)),
    vBasal: Number(vBasal.toFixed(2)),
    vCurrent: Number(vCurrent.toFixed(2)),
    inhibitionPct: Number(inhibitionPct.toFixed(1)),
    tempFactor: Number(tempFactor.toFixed(2)),
    phFactor: Number(phFactor.toFixed(2)),
    lbXIntercept: Number((-1 / kmApp).toFixed(2)),
    lbYIntercept: Number((1 / Math.max(0.01, vmaxApp)).toFixed(4)),
    curve,
    lbCurve,
    ehCurve,
    tempPhCurve,
  };
}

// 2. AMINO ACIDS, PEPTIDES & RAMACHANDRAN CALCULATOR (Ch. 1)
export function computeAminoAcidNetCharge(aa: AminoAcidSpec, ph: number): number {
  const qCooh = -1 / (1 + Math.pow(10, aa.pka1 - ph));
  const qNh3 = 1 / (1 + Math.pow(10, ph - aa.pka2));
  let qR = 0;
  if (aa.pkaR !== undefined && aa.sideChainNature) {
    if (aa.sideChainNature === 'acidic') {
      qR = -1 / (1 + Math.pow(10, aa.pkaR - ph));
    } else {
      qR = 1 / (1 + Math.pow(10, ph - aa.pkaR));
    }
  }
  return qCooh + qNh3 + qR;
}

export function computeAminoAcidPi(aa: AminoAcidSpec): number {
  let lo = 0;
  let hi = 14;
  for (let iter = 0; iter < 50; iter++) {
    const mid = (lo + hi) / 2;
    const z = computeAminoAcidNetCharge(aa, mid);
    if (z > 0) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return Number(((lo + hi) / 2).toFixed(2));
}

export interface PeptideAnalysisResult {
  cleanedSequence: string;
  lengthAa: number;
  mwDa: number;
  netCharge: number;
  peptidePi: number;
  alphaHelixDipoleDebye: number;
  a280Extinction: number;
}

export function analyzePeptideSequence(
  rawSeq: string,
  ph: number,
  customAminoAcids: AminoAcidSpec[] = []
): PeptideAnalysisResult {
  const allAa = [...customAminoAcids, ...AMINO_ACIDS_20];
  const byCode1 = new Map<string, AminoAcidSpec>();
  for (const aa of allAa) {
    if (!byCode1.has(aa.code1.toUpperCase())) {
      byCode1.set(aa.code1.toUpperCase(), aa);
    }
  }

  const cleaned = rawSeq
    .toUpperCase()
    .split('')
    .filter((c) => byCode1.has(c))
    .slice(0, 60)
    .join('') || 'VHLTPVEK';

  const residues = cleaned.split('').map((c) => byCode1.get(c)!);
  const lengthAa = residues.length;
  const sumMw = residues.reduce((acc, r) => acc + r.mw, 0);
  const mwDa = Number(Math.max(50, sumMw - (lengthAa - 1) * 18.015).toFixed(1));

  // Net peptide charge at a given pH: N-term NH3+ (pKa~8.0), C-term COOH (pKa~3.6) + ionizable R groups
  const peptideChargeAt = (p: number) => {
    let q = 1 / (1 + Math.pow(10, p - 8.0)) - 1 / (1 + Math.pow(10, 3.6 - p));
    for (const r of residues) {
      if (r.pkaR !== undefined && r.sideChainNature) {
        if (r.sideChainNature === 'acidic') {
          q -= 1 / (1 + Math.pow(10, r.pkaR - p));
        } else {
          q += 1 / (1 + Math.pow(10, p - r.pkaR));
        }
      }
    }
    return q;
  };

  let lo = 0;
  let hi = 14;
  for (let i = 0; i < 45; i++) {
    const mid = (lo + hi) / 2;
    if (peptideChargeAt(mid) > 0) lo = mid;
    else hi = mid;
  }

  let trpCount = 0;
  let tyrCount = 0;
  for (const c of cleaned) {
    if (c === 'W') trpCount += 1;
    else if (c === 'Y') tyrCount += 1;
  }

  return {
    cleanedSequence: cleaned,
    lengthAa,
    mwDa,
    netCharge: Number(peptideChargeAt(ph).toFixed(2)),
    peptidePi: Number(((lo + hi) / 2).toFixed(2)),
    alphaHelixDipoleDebye: Number((lengthAa * 3.5).toFixed(1)),
    a280Extinction: trpCount * 5500 + tyrCount * 1490,
  };
}

export interface AminoAcidStateResult {
  aa: AminoAcidSpec;
  pI: number;
  netCharge: number;
  dominantSpecies: string;
  migration: string;
  chargeCurve: { ph: number; charge: number }[];
}

export function computeAminoAcidState(
  aaId: string,
  ph: number,
  customAminoAcids: AminoAcidSpec[] = []
): AminoAcidStateResult {
  const aa =
    customAminoAcids.find((a) => a.id === aaId) ??
    AMINO_ACIDS_20.find((a) => a.id === aaId) ??
    AMINO_ACIDS_20[0];
  const pI = computeAminoAcidPi(aa);
  const netCharge = computeAminoAcidNetCharge(aa, ph);

  let dominantSpecies = 'Zwitterion / Forme neutre globale';
  let migration = 'Immobile (zone pI)';
  if (netCharge >= 0.08) {
    dominantSpecies = netCharge > 1.2 ? 'Polycation (+2)' : 'Cation net (+)';
    migration = 'Migration vers la Cathode (-)';
  } else if (netCharge <= -0.08) {
    dominantSpecies = netCharge < -1.2 ? 'Polyanion (-2)' : 'Anion net (-)';
    migration = 'Migration vers l’Anode (+)';
  }

  const chargeCurve: { ph: number; charge: number }[] = [];
  for (let p = 0; p <= 14; p += 0.5) {
    chargeCurve.push({
      ph: Number(p.toFixed(1)),
      charge: Number(computeAminoAcidNetCharge(aa, p).toFixed(3)),
    });
  }

  return {
    aa,
    pI,
    netCharge: Number(netCharge.toFixed(2)),
    dominantSpecies,
    migration,
    chargeCurve,
  };
}

// 3. METABOLISM, BIOENERGETICS, ATKINSON ENERGY CHARGE & CALVIN (Ch. 8-14)
export interface BioenergeticsResult {
  pathway: MetabolicPathwaySpec;
  atpDirect: number;
  atpFromNadh: number;
  atpFromFadh2: number;
  totalAtpYield: number;
  deltaGAtpKjMol: number;
  totalCapturedKjMol: number;
  energyCharge: number;
  energyChargeStatus: string;
  breakdownChart: { source: string; atp: number }[];
}

export function computeEnergyCharge(
  atpMmol: number,
  adpMmol: number,
  ampMmol: number = 0.05
): number {
  const denom = Math.max(0.01, atpMmol + adpMmol + ampMmol);
  return Number(((atpMmol + 0.5 * adpMmol) / denom).toFixed(2));
}

export function computeBioenergetics(
  input: BiochemistrySimInput,
  customPathways: MetabolicPathwaySpec[] = []
): BioenergeticsResult {
  const pathway =
    customPathways.find((p) => p.id === input.pathwayId) ??
    METABOLIC_PATHWAYS.find((p) => p.id === input.pathwayId) ??
    METABOLIC_PATHWAYS[0];

  const o2Factor = pathway.requiresOxygen
    ? Math.max(0, Math.min(1, input.oxygenPct / 100))
    : 1;

  // Shuttle choice affects cytosolic NADH P/O ratio (Malate-Aspartate: 2.5 vs Glycerol-3-P: 1.5, Ch. 12)
  const cytoNadh = pathway.cytosolicNadhCount ?? 0;
  const mitoNadh = Math.max(0, pathway.nadh - cytoNadh);
  const cytoNadhYield = input.shuttleType === 'glycerol_3p' ? 1.5 : 2.5;

  // Anaerobic fallback for complete aerobic glucose when O2 is near 0 -> yields 2 ATP glycolysis
  const atpDirect =
    pathway.id === 'aerobic_glucose' ||
    pathway.id === 'krebs_cycle' ||
    pathway.id === 'beta_oxidation_palmitate'
      ? pathway.id === 'aerobic_glucose'
        ? 2 + 2 * o2Factor
        : pathway.atpDirect * o2Factor
      : pathway.atpDirect;

  const atpFromNadh =
    pathway.nadh < 0
      ? pathway.nadh * 2.5
      : (mitoNadh * 2.5 + cytoNadh * cytoNadhYield) * o2Factor;
  const atpFromFadh2 = pathway.fadh2 * 1.5 * o2Factor;
  const totalAtpYield = Number((atpDirect + atpFromNadh + atpFromFadh2).toFixed(1));

  // Delta G' = Delta G0' + RT ln([ADP][Pi]/[ATP]), Delta G0' = -30.5 kJ/mol
  const R = 8.3145e-3; // kJ / (mol·K)
  const T = 273.15 + input.tempC;
  const atpM = Math.max(0.05, input.atpMmol) * 1e-3;
  const adpM = Math.max(0.05, input.adpMmol) * 1e-3;
  const piM = Math.max(0.1, input.piMmol) * 1e-3;
  const deltaGAtpKjMol = Number((-30.5 + R * T * Math.log((adpM * piM) / atpM)).toFixed(2));
  const totalCapturedKjMol = Number((Math.abs(totalAtpYield) * Math.abs(deltaGAtpKjMol)).toFixed(1));

  const ampVal = input.ampMmol ?? 0.05;
  const energyCharge = computeEnergyCharge(input.atpMmol, input.adpMmol, ampVal);
  let energyChargeStatus = 'Équilibre cellulaire physiologique (0,80–0,95)';
  if (energyCharge >= 0.88) {
    energyChargeStatus = 'Forte charge (≥ 0,88) : anabolisme activé, PFK1 freinée';
  } else if (energyCharge < 0.72) {
    energyChargeStatus = 'Déficit énergétique (< 0,72) : glycolyse & AMPK activées';
  }

  return {
    pathway,
    atpDirect: Number(atpDirect.toFixed(1)),
    atpFromNadh: Number(atpFromNadh.toFixed(1)),
    atpFromFadh2: Number(atpFromFadh2.toFixed(1)),
    totalAtpYield,
    deltaGAtpKjMol,
    totalCapturedKjMol,
    energyCharge,
    energyChargeStatus,
    breakdownChart: [
      { source: 'ATP/GTP directs', atp: Number(atpDirect.toFixed(1)) },
      { source: 'Chaîne resp. NADH', atp: Number(atpFromNadh.toFixed(1)) },
      { source: 'Chaîne resp. FADH₂', atp: Number(atpFromFadh2.toFixed(1)) },
    ],
  };
}

// 4. PROTEINS & HEMOGLOBIN ALLOSTERY / MWC / BOHR CALCULATOR (Ch. 1 & 21)
export interface HemoglobinResult {
  variant: HemoglobinVariant;
  p50MmHg: number;
  hillN: number;
  saO2Pct: number;
  svO2Pct: number;
  o2DeliveredPct: number;
  affinityShiftLabel: string;
  variantNote: string;
  curve: { po2: number; myoglobin: number; hbBasal: number; hbCurrent: number }[];
  hillPlot: { logPo2: number; logRatioHb: number; logRatioMb: number }[];
}

export function computeHemoglobinBinding(
  ph: number,
  bpgMmol: number,
  tempC: number,
  variant: HemoglobinVariant = 'HbA'
): HemoglobinResult {
  // HbF (α2γ2): His143→Ser143 lowers 2,3-BPG binding (~40% sensitivity), shifting P50 left (~19 mmHg)
  // HbS (Glu6→Val): polymerizes when deoxygenated, slightly higher P50 (~31 mmHg basal)
  const bpgSensitivity = variant === 'HbF' ? 0.008 : 0.025;
  const basalRef = variant === 'HbF' ? 19.5 : variant === 'HbS' ? 30.5 : 26.8;
  const logShift =
    -0.48 * (ph - 7.4) + bpgSensitivity * (bpgMmol - 5.0) + 0.024 * (tempC - 37.0);
  const p50 = Math.max(10, Math.min(65, basalRef * Math.pow(10, logShift)));
  const n = variant === 'HbS' ? 2.6 : 2.8;
  const p50Basal = 26.8;
  const p50Mb = 2.8;

  const hill = (po2: number, p50Val: number, hillN: number) =>
    po2 <= 0 ? 0 : (100 * Math.pow(po2, hillN)) / (Math.pow(p50Val, hillN) + Math.pow(po2, hillN));

  const saO2Pct = Number(hill(100, p50, n).toFixed(1));
  const svO2Pct = Number(hill(40, p50, n).toFixed(1));
  const o2DeliveredPct = Number(Math.max(0, saO2Pct - svO2Pct).toFixed(1));

  let affinityShiftLabel = 'Affinité standard (Basale)';
  if (p50 > 29) {
    affinityShiftLabel = 'Déplacement à droite (Effet Bohr / Libération O₂ tissulaire)';
  } else if (p50 < 24.5) {
    affinityShiftLabel = 'Déplacement à gauche (Affinité accrue, captation O₂ renforcée)';
  }

  let variantNote =
    'HbA (α₂β₂) : transition allostérique T ↔ R (modèle MWC), coopérativité nH = 2,8 et régulation par H⁺/CO₂/2,3-BPG.';
  if (variant === 'HbF') {
    variantNote =
      'HbF fœtale (α₂γ₂) : Ser143 remplace His143 dans la cavité centrale, réduisant la liaison du 2,3-BPG et facilitant le transfert placentaire d’O₂.';
  } else if (variant === 'HbS') {
    variantNote =
      'HbS drépanocytaire (β Glu6→Val) : la désoxy-HbS (état T) forme des fibres polymères falciformes ; les hétérozygotes résistent au paludisme.';
  }

  const curve: HemoglobinResult['curve'] = [];
  for (let po2 = 0; po2 <= 120; po2 += 5) {
    curve.push({
      po2,
      myoglobin: Number(hill(po2, p50Mb, 1).toFixed(1)),
      hbBasal: Number(hill(po2, p50Basal, 2.8).toFixed(1)),
      hbCurrent: Number(hill(po2, p50, n).toFixed(1)),
    });
  }

  // Hill plot log10(Y/(1-Y)) vs log10(pO2)
  const hillPlot: HemoglobinResult['hillPlot'] = [];
  for (const po2 of [5, 10, 15, 20, 26.8, 35, 50, 75, 100]) {
    const yHb = Math.min(0.995, Math.max(0.005, hill(po2, p50, n) / 100));
    const yMb = Math.min(0.995, Math.max(0.005, hill(po2, p50Mb, 1) / 100));
    hillPlot.push({
      logPo2: Number(Math.log10(po2).toFixed(2)),
      logRatioHb: Number(Math.log10(yHb / (1 - yHb)).toFixed(2)),
      logRatioMb: Number(Math.log10(yMb / (1 - yMb)).toFixed(2)),
    });
  }

  return {
    variant,
    p50MmHg: Number(p50.toFixed(1)),
    hillN: n,
    saO2Pct,
    svO2Pct,
    o2DeliveredPct,
    affinityShiftLabel,
    variantNote,
    curve,
    hillPlot,
  };
}

// 4B. CARBOHYDRATES & MUTAROTATION SIMULATOR (Ch. 3)
export interface CarbohydrateAnalysisResult {
  spec: CarbohydrateSpec;
  currentOpticalRot: number;
  anomericRatioLabel: string;
  fehlingResult: string;
  mutarotationCurve: { timeMin: number; fromAlphaDeg: number; fromBetaDeg: number }[];
}

export function computeCarbohydrateMutarotation(
  carbId: string,
  timeMin: number,
  tempC: number,
  customCarbs: CarbohydrateSpec[] = []
): CarbohydrateAnalysisResult {
  const spec =
    customCarbs.find((c) => c.id === carbId) ??
    CARBOHYDRATES_PRESETS.find((c) => c.id === carbId) ??
    CARBOHYDRATES_PRESETS[0];

  // Mutarotation first-order kinetics: k ~ 0.025 min^-1 at 25°C, Q10 ~ 2.1
  const kMuta = spec.isReducing ? 0.025 * Math.pow(2.1, (tempC - 25) / 10) : 0;
  const decayAtT = Math.exp(-kMuta * Math.max(0, timeMin));
  const currentOpticalRot = Number(
    (spec.eqRotAlpha + (spec.alphaRotAlpha - spec.eqRotAlpha) * decayAtT).toFixed(1)
  );

  const mutarotationCurve: CarbohydrateAnalysisResult['mutarotationCurve'] = [];
  for (let t = 0; t <= 120; t += 10) {
    const exp = Math.exp(-kMuta * t);
    mutarotationCurve.push({
      timeMin: t,
      fromAlphaDeg: Number((spec.eqRotAlpha + (spec.alphaRotAlpha - spec.eqRotAlpha) * exp).toFixed(1)),
      fromBetaDeg: Number((spec.eqRotAlpha + (spec.betaRotAlpha - spec.eqRotAlpha) * exp).toFixed(1)),
    });
  }

  return {
    spec,
    currentOpticalRot,
    anomericRatioLabel:
      spec.betaPct > 0
        ? `${spec.alphaPct} % α / ${spec.betaPct} % β à l’équilibre`
        : 'Forme bloquée sans mutarotation',
    fehlingResult: spec.isReducing
      ? 'Positif (+) : précipité rouge brique Cu₂O (hémiacétal libre)'
      : 'Négatif (−) : pas d’hémiacétal libre (sucre non réducteur)',
    mutarotationCurve,
  };
}

// 5. LIPIDS & BIOLOGICAL MEMBRANES CALCULATOR (Ch. 4 & 17)
export interface MembraneLipidsResult {
  tmC: number;
  fluidityIndex: number; // 0..100
  permeabilityRel: number;
  iodineIndex: number; // g I2 / 100 g
  saponificationIndex: number; // mg KOH / g
  stateLabel: string;
  thermalCurve: { temp: number; fluidity: number }[];
}

export function computeMembraneLipids(
  unsatPct: number,
  cholPct: number,
  chainLengthC: number,
  tempC: number
): MembraneLipidsResult {
  // Saturated phosphatidylcholine Tm calibrated near DPPC (C16 -> 41 °C)
  const tmSaturated = 41 + 7 * (chainLengthC - 16);
  const tmRaw = tmSaturated - 0.72 * unsatPct;
  // Cholesterol buffers extreme transitions toward ~22 °C
  const cholWeight = Math.min(0.45, cholPct / 100);
  const tmC = Number((tmRaw * (1 - cholWeight * 0.45) + 22 * (cholWeight * 0.45)).toFixed(1));

  const sharpness = Math.max(0.08, 0.28 - 0.004 * cholPct);
  const fluidityAtTemp = (t: number) => {
    const sigmoid = 1 / (1 + Math.exp(-sharpness * (t - tmC)));
    // Cholesterol buffers fluidity extremes (maintains intermediate fluidity)
    const buffered = sigmoid * (1 - cholWeight) + 0.52 * cholWeight;
    return Math.max(4, Math.min(98, buffered * 100));
  };

  const fluidityIndex = Number(fluidityAtTemp(tempC).toFixed(1));
  const permeabilityRel = Number(Math.max(5, Math.min(100, fluidityIndex * (1 - cholPct * 0.008))).toFixed(1));
  const iodineIndex = Number((unsatPct * 1.35).toFixed(1));
  const approxTriglycerideMw = 3 * (14 * chainLengthC + 46);
  const saponificationIndex = Number(((3 * 56105) / approxTriglycerideMw).toFixed(1));

  let stateLabel = 'Mosaïque fluide optimale';
  if (fluidityIndex < 32) {
    stateLabel = 'Phase gel rigide (ordre cristallin)';
  } else if (fluidityIndex > 78) {
    stateLabel = 'Phase fluide désordonnée élevée';
  }

  const thermalCurve: { temp: number; fluidity: number }[] = [];
  for (let t = 0; t <= 50; t += 2) {
    thermalCurve.push({
      temp: t,
      fluidity: Number(fluidityAtTemp(t).toFixed(1)),
    });
  }

  return {
    tmC,
    fluidityIndex,
    permeabilityRel,
    iodineIndex,
    saponificationIndex,
    stateLabel,
    thermalCurve,
  };
}

// 6. NUCLEIC ACIDS, DNA FORMS (A/B/Z), CHARGAFF & GENETIC CODE CALCULATOR (Ch. 2, 18-20)
const CODON_TABLE: Record<string, { aa1: string; aa3: string }> = {
  UUU: { aa1: 'F', aa3: 'Phe' }, UUC: { aa1: 'F', aa3: 'Phe' },
  UUA: { aa1: 'L', aa3: 'Leu' }, UUG: { aa1: 'L', aa3: 'Leu' },
  CUU: { aa1: 'L', aa3: 'Leu' }, CUC: { aa1: 'L', aa3: 'Leu' },
  CUA: { aa1: 'L', aa3: 'Leu' }, CUG: { aa1: 'L', aa3: 'Leu' },
  AUU: { aa1: 'I', aa3: 'Ile' }, AUC: { aa1: 'I', aa3: 'Ile' },
  AUA: { aa1: 'I', aa3: 'Ile' }, AUG: { aa1: 'M', aa3: 'Met' },
  GUU: { aa1: 'V', aa3: 'Val' }, GUC: { aa1: 'V', aa3: 'Val' },
  GUA: { aa1: 'V', aa3: 'Val' }, GUG: { aa1: 'V', aa3: 'Val' },
  UCU: { aa1: 'S', aa3: 'Ser' }, UCC: { aa1: 'S', aa3: 'Ser' },
  UCA: { aa1: 'S', aa3: 'Ser' }, UCG: { aa1: 'S', aa3: 'Ser' },
  CCU: { aa1: 'P', aa3: 'Pro' }, CCC: { aa1: 'P', aa3: 'Pro' },
  CCA: { aa1: 'P', aa3: 'Pro' }, CCG: { aa1: 'P', aa3: 'Pro' },
  ACU: { aa1: 'T', aa3: 'Thr' }, ACC: { aa1: 'T', aa3: 'Thr' },
  ACA: { aa1: 'T', aa3: 'Thr' }, ACG: { aa1: 'T', aa3: 'Thr' },
  GCU: { aa1: 'A', aa3: 'Ala' }, GCC: { aa1: 'A', aa3: 'Ala' },
  GCA: { aa1: 'A', aa3: 'Ala' }, GCG: { aa1: 'A', aa3: 'Ala' },
  UAU: { aa1: 'Y', aa3: 'Tyr' }, UAC: { aa1: 'Y', aa3: 'Tyr' },
  UAA: { aa1: '*', aa3: 'STOP' }, UAG: { aa1: '*', aa3: 'STOP' },
  CAU: { aa1: 'H', aa3: 'His' }, CAC: { aa1: 'H', aa3: 'His' },
  CAA: { aa1: 'Q', aa3: 'Gln' }, CAG: { aa1: 'Q', aa3: 'Gln' },
  AAU: { aa1: 'N', aa3: 'Asn' }, AAC: { aa1: 'N', aa3: 'Asn' },
  AAA: { aa1: 'K', aa3: 'Lys' }, AAG: { aa1: 'K', aa3: 'Lys' },
  GAU: { aa1: 'D', aa3: 'Asp' }, GAC: { aa1: 'D', aa3: 'Asp' },
  GAA: { aa1: 'E', aa3: 'Glu' }, GAG: { aa1: 'E', aa3: 'Glu' },
  UGU: { aa1: 'C', aa3: 'Cys' }, UGC: { aa1: 'C', aa3: 'Cys' },
  UGA: { aa1: '*', aa3: 'STOP' }, UGG: { aa1: 'W', aa3: 'Trp' },
  CGU: { aa1: 'R', aa3: 'Arg' }, CGC: { aa1: 'R', aa3: 'Arg' },
  CGA: { aa1: 'R', aa3: 'Arg' }, CGG: { aa1: 'R', aa3: 'Arg' },
  AGU: { aa1: 'S', aa3: 'Ser' }, AGC: { aa1: 'S', aa3: 'Ser' },
  AGA: { aa1: 'R', aa3: 'Arg' }, AGG: { aa1: 'R', aa3: 'Arg' },
  GGU: { aa1: 'G', aa3: 'Gly' }, GGC: { aa1: 'G', aa3: 'Gly' },
  GGA: { aa1: 'G', aa3: 'Gly' }, GGG: { aa1: 'G', aa3: 'Gly' },
};

export interface NucleicAnalysisResult {
  cleanedDna: string;
  complementaryDna: string;
  mrna: string;
  peptide3Letter: string[];
  peptide1Letter: string;
  gcPct: number;
  tmC: number;
  lengthNt: number;
  codonCount: number;
  mwKda: number;
  hasStopCodon: boolean;
  chargaff: { aPct: number; tPct: number; gPct: number; cPct: number };
  translationCostAtpEq: number;
  helixLengthNm: number;
}

export function sanitizeDnaSequence(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/U/g, 'T')
    .replace(/[^ATGC]/g, '')
    .slice(0, 300);
}

export function analyzeNucleicSequence(
  rawSeq: string,
  dnaForm: 'B' | 'A' | 'Z' = 'B'
): NucleicAnalysisResult {
  const cleanedDna = sanitizeDnaSequence(rawSeq) || 'ATGGCC';
  const lengthNt = cleanedDna.length;

  const compMap: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' };
  const complementaryDna = cleanedDna
    .split('')
    .map((b) => compMap[b] ?? 'N')
    .join('');

  const mrna = cleanedDna.replace(/T/g, 'U');

  let aCount = 0;
  let tCount = 0;
  let gCount = 0;
  let cCount = 0;
  for (const base of cleanedDna) {
    if (base === 'A') aCount += 1;
    else if (base === 'T') tCount += 1;
    else if (base === 'G') gCount += 1;
    else if (base === 'C') cCount += 1;
  }
  const gcCount = gCount + cCount;
  const gcPct = Number(((gcCount / lengthNt) * 100).toFixed(1));
  const atCount = lengthNt - gcCount;

  const tmRaw =
    lengthNt < 14
      ? 2 * atCount + 4 * gcCount
      : 64.9 + (41 * (gcCount - 16.4)) / lengthNt;
  const tmC = Number(Math.max(15, Math.min(105, tmRaw)).toFixed(1));

  const peptide3Letter: string[] = [];
  let peptide1Letter = '';
  let hasStopCodon = false;

  for (let i = 0; i + 2 < mrna.length; i += 3) {
    const codon = mrna.slice(i, i + 3);
    const decoded = CODON_TABLE[codon];
    if (decoded) {
      peptide3Letter.push(decoded.aa3);
      peptide1Letter += decoded.aa1;
      if (decoded.aa3 === 'STOP') {
        hasStopCodon = true;
        break;
      }
    }
  }

  const aaProduced = peptide3Letter.filter((a) => a !== 'STOP').length;
  // Ch. 20: 2 ATP equiv for aminoacyl-tRNA charging + 2 GTP for EF-Tu/EF-G per peptide bond
  const translationCostAtpEq = Math.max(0, aaProduced * 4 - (aaProduced > 0 ? 1 : 0));
  const formSpec = DNA_FORMS_TABLE[dnaForm];
  const helixLengthNm = Number(((lengthNt / formSpec.bpPerTurn) * (formSpec.pitchA / 10)).toFixed(2));

  return {
    cleanedDna,
    complementaryDna,
    mrna,
    peptide3Letter,
    peptide1Letter,
    gcPct,
    tmC,
    lengthNt,
    codonCount: Math.floor(lengthNt / 3),
    mwKda: Number(((lengthNt * 650) / 1000).toFixed(1)),
    hasStopCodon,
    chargaff: {
      aPct: Number(((aCount / lengthNt) * 100).toFixed(1)),
      tPct: Number(((tCount / lengthNt) * 100).toFixed(1)),
      gPct: Number(((gCount / lengthNt) * 100).toFixed(1)),
      cPct: Number(((cCount / lengthNt) * 100).toFixed(1)),
    },
    translationCostAtpEq,
    helixLengthNm,
  };
}

// 7. PHYSIOLOGICAL BLOOD GAS BUFFER (DAVENPORT / HENDERSON-HASSELBALCH)
export interface PhysioBloodGasResult {
  bloodPh: number;
  h2co3MmolL: number;
  ratioBaseAcid: number;
  disorderLabel: string;
  compensationNote: string;
  status: 'normal' | 'warning' | 'critical';
  davenportCurve: { ph: number; hco3CurrentPco2: number; hco3NormalPco2: number }[];
}

export function computePhysioBloodGas(
  pco2MmHg: number,
  hco3MmolL: number
): PhysioBloodGasResult {
  const safePco2 = Math.max(10, pco2MmHg);
  const safeHco3 = Math.max(4, hco3MmolL);
  const h2co3MmolL = 0.0301 * safePco2;
  const ratioBaseAcid = safeHco3 / h2co3MmolL;
  const bloodPh = Number((6.1 + Math.log10(ratioBaseAcid)).toFixed(2));

  let disorderLabel = 'Équilibre acido-basique normal';
  let compensationNote =
    'Rapport [HCO₃⁻] / (0,03·pCO₂) ≈ 20/1 assurant l’homéostasie sanguine (pH 7,35–7,45).';
  let status: PhysioBloodGasResult['status'] = 'normal';

  if (bloodPh < 7.35) {
    status = bloodPh < 7.20 ? 'critical' : 'warning';
    if (safePco2 > 45 && safeHco3 < 22) {
      disorderLabel = 'Acidose mixte (respiratoire & métabolique)';
      compensationNote = 'Hypercapnie et déficit en bicarbonates concomitants.';
    } else if (safePco2 > 45) {
      disorderLabel = 'Acidose respiratoire';
      compensationNote =
        safeHco3 > 26
          ? 'Compensation rénale en cours par réabsorption de HCO₃⁻.'
          : 'Hypoventilation alvéolaire (rétention de CO₂ sans compensation rénale complète).';
    } else if (safeHco3 < 22) {
      disorderLabel = 'Acidose métabolique';
      compensationNote =
        safePco2 < 35
          ? 'Compensation respiratoire (hyperventilation de Kussmaul abaissant pCO₂).'
          : 'Consommation de bicarbonates (acidocétose, acidose lactique ou rénale).';
    } else {
      disorderLabel = 'Acidémie légère';
    }
  } else if (bloodPh > 7.45) {
    status = bloodPh > 7.55 ? 'critical' : 'warning';
    if (safePco2 < 35 && safeHco3 > 26) {
      disorderLabel = 'Alcalose mixte';
      compensationNote = 'Hypocapnie et excès de bicarbonates associés.';
    } else if (safePco2 < 35) {
      disorderLabel = 'Alcalose respiratoire';
      compensationNote =
        safeHco3 < 22
          ? 'Compensation rénale par fuite urinaire de bicarbonates.'
          : 'Hyperventilation alvéolaire entraînant une hypocapnie aiguë.';
    } else if (safeHco3 > 26) {
      disorderLabel = 'Alcalose métabolique';
      compensationNote =
        safePco2 > 45
          ? 'Compensation respiratoire modérée par hypoventilation.'
          : 'Surcharge alcaline ou perte d’ions H⁺ gastriques / rénaux.';
    } else {
      disorderLabel = 'Alcalémie légère';
    }
  } else if (safePco2 < 35 || safePco2 > 45 || safeHco3 < 22 || safeHco3 > 26) {
    disorderLabel = 'Trouble acido-basique compensé';
    compensationNote = 'Le pH est maintenu dans la norme grâce à la compensation croisée poumon/rein.';
    status = 'warning';
  }

  const davenportCurve: PhysioBloodGasResult['davenportCurve'] = [];
  for (let p = 7.0; p <= 7.75; p += 0.05) {
    const phRounded = Number(p.toFixed(2));
    const factor = Math.pow(10, phRounded - 6.1);
    davenportCurve.push({
      ph: phRounded,
      hco3CurrentPco2: Number(Math.min(60, 0.0301 * safePco2 * factor).toFixed(1)),
      hco3NormalPco2: Number(Math.min(60, 0.0301 * 40 * factor).toFixed(1)),
    });
  }

  return {
    bloodPh,
    h2co3MmolL: Number(h2co3MmolL.toFixed(2)),
    ratioBaseAcid: Number(ratioBaseAcid.toFixed(1)),
    disorderLabel,
    compensationNote,
    status,
    davenportCurve,
  };
}
