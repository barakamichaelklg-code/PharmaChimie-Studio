export type GalenicFormCategory =
  | 'cream'
  | 'ointment_hydro'
  | 'ointment_lipo'
  | 'paste'
  | 'solution'
  | 'suppository'
  | 'capsule_gel';

export type CapsuleSizeCode = '000' | '00' | '0el' | '0' | '1' | '2' | '3' | '4' | '5';

export type OvulePharmacopeiaCode = 'ph_belg' | 'ph_franc' | 'usp';

export type IonicChargeClass = 'non_ionique' | 'anionique' | 'cationique' | 'phenol';

export interface GalenicFormPreset {
  id: string;
  category: GalenicFormCategory;
  categoryLabel: string;
  name: string;
  pharmacopeiaRef: string;
  coursePageRef: string;
  activeIngredient: string;
  activeCharge: IonicChargeClass;
  defaultActivePct: number;
  defaultBatchG: number;
  // Emulsion / Cream specifics
  oilPhasePct: number;
  requiredHlb: number;
  emulsifierPct: number;
  emulsifierHlbLow: number;
  emulsifierHlbHigh: number;
  emulsionType?: 'H/E' | 'E/H';
  baseIonicType: IonicChargeClass;
  preservativeNote: string;
  // Ointment & Gel specifics
  isCarbomerGel?: boolean;
  waterIncorporationPct: number;
  // Paste specifics
  isWaterPaste?: boolean;
  powderPct: number;
  // Solution & Suspension specifics
  isSuspension?: boolean;
  densityGml: number;
  naclEquivalentE: number;
  particleRadiusUm: number;
  solidDensityGml: number;
  viscosityMpas: number;
  // Suppository & Ovule specifics
  isOvule?: boolean;
  isPegSuppository?: boolean;
  suppositoryCount: number;
  moldMassG: number;
  activeDoseMgPerUnit: number;
  displacementFactorF: number;
  baseMeltingPointC: number;
  disintegrationMaxMin: number;
  excipientBaseName: string;
  // Capsule / Powder specifics
  capsuleOrGelSubType: 'capsule' | 'gel' | 'powder';
  capsuleSize: CapsuleSizeCode;
  capsuleCount: number;
  activeDensityTapGml: number;
  defaultBulkDensityGml: number;
  defaultTapDensityGml: number;
  conservationSpec: string;
  usageLabel: 'Usage Externe (étiquette rouge)' | 'Usage Interne (étiquette blanche)';
  protocolSteps: string[];
}

export interface GalenicSimInput {
  presetId: string;
  batchMassG: number;
  activePct: number;
  // Cream HLB & compatibility tuning
  oilPhasePct: number;
  highHlbFractionPct: number;
  activeCharge: IonicChargeClass;
  // Ointment, Gel & Paste tuning
  addedWaterPct: number;
  powderPct: number;
  // Solution & Suspension Stokes tuning
  particleRadiusUm: number;
  viscosityMpas: number;
  sedimentationRatioF: number;
  // Suppository & Ovule tuning
  suppositoryCount: number;
  moldMassG: number;
  activeDoseMgPerUnit: number;
  displacementFactorF: number;
  dissolvedActivePct: number;
  ovulePharmacopeia: OvulePharmacopeiaCode;
  overagePct: number;
  // Capsule & Powder Rheology tuning
  capsuleCount: number;
  capsuleSize: CapsuleSizeCode;
  powderBulkDensityGml: number;
  powderTapDensityGml: number;
}

export interface GalenicIngredientLine {
  name: string;
  role: string;
  percentOrSpec: string;
  massG: number;
}

export interface GalenicSimResult {
  preset: GalenicFormPreset;
  totalBatchWithOverageG: number;
  activeMassG: number;
  excipientMassG: number;
  waterPhaseG: number;
  oilPhaseG: number;
  emulsifierLowG: number;
  emulsifierHighG: number;
  achievedHlb: number;
  hlbDelta: number;
  estimatedViscosityLabel: string;
  primaryMetricLabel: string;
  primaryMetricValue: string;
  secondaryMetricLabel: string;
  secondaryMetricValue: string;
  tertiaryInsightTitle?: string;
  tertiaryInsightText?: string;
  compatibilityAlert?: string | null;
  triturationRequired?: boolean;
  carrIndexPct?: number;
  hausnerRatio?: number;
  flowClassLabel?: string;
  effectiveMeltingPointC?: number;
  stokesVelocityUmSec?: number;
  status: 'conforme' | 'alerte' | 'non_conforme';
  statusText: string;
  verdictDetail: string;
  formulaLines: GalenicIngredientLine[];
}

export const CAPSULE_VOLUME_ML: Record<CapsuleSizeCode, number> = {
  '000': 1.37,
  '00': 0.95,
  '0el': 0.78,
  '0': 0.68,
  '1': 0.5,
  '2': 0.37,
  '3': 0.3,
  '4': 0.21,
  '5': 0.13,
};

export const CAPSULE_SIZE_ORDER: CapsuleSizeCode[] = [
  '000',
  '00',
  '0el',
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
];

export const OVULE_FORMULAS: Record<
  OvulePharmacopeiaCode,
  { label: string; gelatinPct: number; waterPct: number; glycerinPct: number }
> = {
  ph_belg: { label: 'Ph. Belg. (13 / 22 / 65)', gelatinPct: 13, waterPct: 22, glycerinPct: 65 },
  ph_franc: { label: 'Ph. Franç. (10 / 30 / 60)', gelatinPct: 10, waterPct: 30, glycerinPct: 60 },
  usp: { label: 'U.S.P. (20 / 10 / 70)', gelatinPct: 20, waterPct: 10, glycerinPct: 70 },
};

export const DENOEL_FACTORS_REF = [
  { label: 'Organiques usuels (Paracétamol, phénols)', f: 0.7 },
  { label: 'Inorganiques denses (moyenne)', f: 0.28 },
  { label: 'Oxyde de zinc (ZnO)', f: 0.25 },
  { label: 'Sels de bismuth', f: 0.3 },
  { label: 'Chlorhydrate de lidocaïne', f: 1.0 },
];

export const GALENIC_PRESETS: GalenicFormPreset[] = [
  {
    id: 'cream_he_ketoconazole',
    category: 'cream',
    categoryLabel: 'Crème (Émulsion H/E)',
    name: 'Crème H/E Hydrocortisone 1 % (Tween/Span)',
    pharmacopeiaRef: 'Ph. Eur. — Émulsions semi-solides H/E',
    coursePageRef: 'pp. 53–56, 289, 297',
    activeIngredient: 'Hydrocortisone micronisée',
    activeCharge: 'non_ionique',
    defaultActivePct: 1.0,
    defaultBatchG: 100,
    oilPhasePct: 24,
    requiredHlb: 10.5,
    emulsifierPct: 6,
    emulsifierHlbLow: 4.7, // Span 60
    emulsifierHlbHigh: 14.9, // Tween 60
    emulsionType: 'H/E',
    baseIonicType: 'non_ionique',
    preservativeNote: 'Acide sorbique 0,15 % (éviter parabènes si Tween > 2 %)',
    waterIncorporationPct: 70,
    powderPct: 0,
    densityGml: 0.98,
    naclEquivalentE: 0,
    particleRadiusUm: 5,
    solidDensityGml: 1.3,
    viscosityMpas: 1500,
    suppositoryCount: 10,
    moldMassG: 2,
    activeDoseMgPerUnit: 0,
    displacementFactorF: 0.7,
    baseMeltingPointC: 35,
    disintegrationMaxMin: 30,
    excipientBaseName: 'Paraffine liquide / Alcool cétylique (BHL req. 10,5)',
    capsuleOrGelSubType: 'gel',
    capsuleSize: '1',
    capsuleCount: 30,
    activeDensityTapGml: 0.6,
    defaultBulkDensityGml: 0.45,
    defaultTapDensityGml: 0.55,
    conservationSpec: '15–25 °C · Tube aluminium fermé',
    usageLabel: 'Usage Externe (étiquette rouge)',
    protocolSteps: [
      'Chauffer séparément la phase grasse (paraffine, alcool cétylique, Span 60) et la phase aqueuse (eau, Tween 60, conservateur) à 70 °C.',
      'Verser la phase aqueuse dans la phase grasse sous agitation modérée (éviter l’incorporation d’air) jusqu’à émulsion H/E fine.',
      'Laisser refroidir sous agitation lente jusqu’à 35 °C puis léviger l’hydrocortisone micronisée avec un peu de glycérol ou de base.',
      'Compléter à masse finale, contrôler l’homogénéité au microscope et conditionner en tube.',
    ],
  },
  {
    id: 'cream_ftm_cetomacrogol',
    category: 'cream',
    categoryLabel: 'Crème Hydrophile H/E (F.T.M.)',
    name: 'Crème au Cétomacrogol tamponnée pH 5 (F.T.M.)',
    pharmacopeiaRef: 'F.T.M. 1re éd. — Crème hydrophile non-ionique',
    coursePageRef: 'pp. 291–292, 297',
    activeIngredient: 'Kétoconazole / PA neutre ou cationique',
    activeCharge: 'cationique',
    defaultActivePct: 2.0,
    defaultBatchG: 100,
    oilPhasePct: 21, // Vaseline 15% + Paraffine liquide 6%
    requiredHlb: 11.5,
    emulsifierPct: 9.0, // Alcool cétostéarylique 7,2% + Cétomacrogol 1000 1,8%
    emulsifierHlbLow: 5.0,
    emulsifierHlbHigh: 15.7, // Cétomacrogol 1000
    emulsionType: 'H/E',
    baseIonicType: 'non_ionique',
    preservativeNote: 'Sorbate de potassium 0,27 % + NaH₂PO₄·2H₂O 0,30 % (tampon pH 5)',
    waterIncorporationPct: 70,
    powderPct: 0,
    densityGml: 0.99,
    naclEquivalentE: 0,
    particleRadiusUm: 5,
    solidDensityGml: 1.3,
    viscosityMpas: 1800,
    suppositoryCount: 10,
    moldMassG: 2,
    activeDoseMgPerUnit: 0,
    displacementFactorF: 0.7,
    baseMeltingPointC: 35,
    disintegrationMaxMin: 30,
    excipientBaseName: 'Cire émulsifiante au cétomacrogol + Vaseline / Paraffine',
    capsuleOrGelSubType: 'gel',
    capsuleSize: '1',
    capsuleCount: 30,
    activeDensityTapGml: 0.6,
    defaultBulkDensityGml: 0.45,
    defaultTapDensityGml: 0.55,
    conservationSpec: '15–25 °C · Validité 2 mois (non ouverte 6 mois)',
    usageLabel: 'Usage Externe (étiquette rouge)',
    protocolSteps: [
      'Fondre la cire au cétomacrogol (7,2 % alcool cétostéarylique + 1,8 % cétomacrogol 1000), la vaseline blanche (15 %) et la paraffine liquide (6 %) à 70 °C.',
      'Dissoudre le sorbate de potassium (0,27 %) et le dihydrogénophosphate de sodium (0,30 %) dans l’eau purifiée chauffée à 70 °C (pH ≈ 5).',
      'Émulsionner par addition lente de l’eau sous agitation constante jusqu’au refroidissement (< 35 °C) puis triturer le PA.',
      'Important : proscrire les parabènes (Nipagine/Nipasol) qui sont inactivés par micellisation dans le Cétomacrogol 1000.',
    ],
  },
  {
    id: 'cream_ftm_anionique',
    category: 'cream',
    categoryLabel: 'Crème Hydrophile Anionique (F.T.M.)',
    name: 'Crème Hydrophile Anionique F.T.M. (spéciale Phénols)',
    pharmacopeiaRef: 'F.T.M. — Crème au Laurylsulfate de sodium',
    coursePageRef: 'pp. 291, 297',
    activeIngredient: 'Résorcine / Hydroquinone / Acide salicylique',
    activeCharge: 'phenol',
    defaultActivePct: 2.0,
    defaultBatchG: 100,
    oilPhasePct: 15, // Alcool cétostéarylique 15%
    requiredHlb: 12.0,
    emulsifierPct: 1.5, // Laurylsulfate de sodium 1,5%
    emulsifierHlbLow: 4.5,
    emulsifierHlbHigh: 40.0, // Laurylsulfate sodique (Davies = 40!)
    emulsionType: 'H/E',
    baseIonicType: 'anionique',
    preservativeNote: 'Aqua conservans F.N. V (Nipagine 0,08 % + Nipasol 0,02 %)',
    waterIncorporationPct: 78,
    powderPct: 0,
    densityGml: 0.99,
    naclEquivalentE: 0,
    particleRadiusUm: 5,
    solidDensityGml: 1.3,
    viscosityMpas: 1600,
    suppositoryCount: 10,
    moldMassG: 2,
    activeDoseMgPerUnit: 0,
    displacementFactorF: 0.7,
    baseMeltingPointC: 35,
    disintegrationMaxMin: 30,
    excipientBaseName: 'Alcool cétostéarylique 15 % · Glycérol 5 % · Laurylsulfate Na 1,5 %',
    capsuleOrGelSubType: 'gel',
    capsuleSize: '1',
    capsuleCount: 30,
    activeDensityTapGml: 0.6,
    defaultBulkDensityGml: 0.45,
    defaultTapDensityGml: 0.55,
    conservationSpec: '15–25 °C · À l’abri de la lumière',
    usageLabel: 'Usage Externe (étiquette rouge)',
    protocolSteps: [
      'Fondre l’alcool cétostéarylique (15 %) au bain-marie à 70 °C.',
      'Dissoudre le laurylsulfate de sodium (1,5 %, HLB Davies = 40) dans l’Aqua conservans + glycérol (5 %) à 70 °C.',
      'Émulsionner sous agitation douce (éviter la mousse due au LSS) jusqu’à refroidissement complet.',
      'Indiquée pour les dérivés phénoliques (résorcine, hydroquinone) qui rompent les crèmes non-ioniques au cétomacrogol.',
    ],
  },
  {
    id: 'cream_ftm_sorbitane_eh',
    category: 'cream',
    categoryLabel: 'Crème Lipophile E/H (F.T.M.)',
    name: 'Vaseline au Sesquioléate de Sorbitane Hydratée (F.T.M.)',
    pharmacopeiaRef: 'F.T.M. — Crème lipophile E/H occlusive',
    coursePageRef: 'pp. 296–297',
    activeIngredient: 'Dex-panthénol / Bétaméthasone',
    activeCharge: 'non_ionique',
    defaultActivePct: 5.0,
    defaultBatchG: 100,
    oilPhasePct: 54,
    requiredHlb: 4.5,
    emulsifierPct: 6,
    emulsifierHlbLow: 3.7, // Sesquioléate de sorbitane (Arlacel 83)
    emulsifierHlbHigh: 15.0,
    emulsionType: 'E/H',
    baseIonicType: 'non_ionique',
    preservativeNote: 'Acide sorbique 0,15 %',
    waterIncorporationPct: 38,
    powderPct: 0,
    densityGml: 0.95,
    naclEquivalentE: 0,
    particleRadiusUm: 5,
    solidDensityGml: 1.3,
    viscosityMpas: 2800,
    suppositoryCount: 10,
    moldMassG: 2,
    activeDoseMgPerUnit: 0,
    displacementFactorF: 0.7,
    baseMeltingPointC: 35,
    disintegrationMaxMin: 30,
    excipientBaseName: 'Vaseline blanche 54 % + Sesquioléate de sorbitane 6 %',
    capsuleOrGelSubType: 'gel',
    capsuleSize: '1',
    capsuleCount: 30,
    activeDensityTapGml: 0.6,
    defaultBulkDensityGml: 0.45,
    defaultTapDensityGml: 0.55,
    conservationSpec: '15–25 °C · Effet barrière prolongé',
    usageLabel: 'Usage Externe (étiquette rouge)',
    protocolSteps: [
      'Fondre la vaseline blanche (54 %) et le sesquioléate de sorbitane (6 %, bas HLB = 3,7) à 65–70 °C.',
      'Dissoudre l’acide sorbique (0,15 %) et le PA hydrosoluble dans l’eau purifiée à 70 °C.',
      'Incorporer la phase aqueuse très progressivement dans la phase grasse sous malaxage lent jusqu’à prise crémeuse E/H.',
    ],
  },
  {
    id: 'ointment_hydro_peg',
    category: 'ointment_hydro',
    categoryLabel: 'Pommade Hydrophile (F.T.M.)',
    name: 'Pommade Hydrophile aux Macrogols F.T.M. (PEG 4000 / 400)',
    pharmacopeiaRef: 'F.T.M. / Ph. Eur. — Pommade miscible à l’eau',
    coursePageRef: 'pp. 295–296',
    activeIngredient: 'Povidone iodée / Antibactérien hydrosoluble',
    activeCharge: 'non_ionique',
    defaultActivePct: 10.0,
    defaultBatchG: 100,
    oilPhasePct: 0,
    requiredHlb: 14.0,
    emulsifierPct: 0,
    emulsifierHlbLow: 4.7,
    emulsifierHlbHigh: 14.9,
    baseIonicType: 'non_ionique',
    preservativeNote: 'Auto-conservée si teneur en eau < 15 %',
    waterIncorporationPct: 85,
    powderPct: 0,
    densityGml: 1.12,
    naclEquivalentE: 0,
    particleRadiusUm: 5,
    solidDensityGml: 1.3,
    viscosityMpas: 2400,
    suppositoryCount: 10,
    moldMassG: 2,
    activeDoseMgPerUnit: 0,
    displacementFactorF: 0.7,
    baseMeltingPointC: 50,
    disintegrationMaxMin: 60,
    excipientBaseName: 'Macrogol 4000 (25 %) + Macrogol 400 (55 %)',
    capsuleOrGelSubType: 'gel',
    capsuleSize: '1',
    capsuleCount: 30,
    activeDensityTapGml: 0.6,
    defaultBulkDensityGml: 0.45,
    defaultTapDensityGml: 0.55,
    conservationSpec: '15–25 °C · Lavable à l’eau · Incompat. phénols/tannins/plastiques',
    usageLabel: 'Usage Externe (étiquette rouge)',
    protocolSteps: [
      'Peser le Macrogol 4000 (25 g) et le Macrogol 400 (55 g) puis fondre à 65 °C au bain-marie jusqu’à limpidité.',
      'Refroidir sous agitation douce jusque vers 40 °C pour obtenir une consistance lisse sans cristaux.',
      'Incorporer l’eau purifiée (10 g max dans la formule F.T.M. usuelle) et le PA sans dépasser la capacité de solubilité.',
      'Alerte F.T.M. : les Macrogols inactivent certains conservateurs (parabènes, ammoniums) et ramollissent le PVC.',
    ],
  },
  {
    id: 'gel_ftm_carbomer',
    category: 'ointment_hydro',
    categoryLabel: 'Gel Hydrophile (F.T.M.)',
    name: 'Gel Hydrophile au Carbomère 980 / Trométamol (F.T.M.)',
    pharmacopeiaRef: 'F.T.M. / Ph. Eur. — Hydrogel (benzène < 2 ppm)',
    coursePageRef: 'pp. 298–299',
    activeIngredient: 'Kétoprofène / Métronidazole',
    activeCharge: 'anionique',
    defaultActivePct: 2.5,
    defaultBatchG: 100,
    oilPhasePct: 0,
    requiredHlb: 16.0,
    emulsifierPct: 0,
    emulsifierHlbLow: 4.7,
    emulsifierHlbHigh: 14.9,
    baseIonicType: 'anionique',
    preservativeNote: 'Édétate Na₂ (EDTA) + Propylène glycol 10 % (éviter sorbate à pH > 5,5)',
    isCarbomerGel: true,
    waterIncorporationPct: 95,
    powderPct: 0,
    densityGml: 1.02,
    naclEquivalentE: 0,
    particleRadiusUm: 5,
    solidDensityGml: 1.3,
    viscosityMpas: 4500,
    suppositoryCount: 10,
    moldMassG: 2,
    activeDoseMgPerUnit: 0,
    displacementFactorF: 0.7,
    baseMeltingPointC: 50,
    disintegrationMaxMin: 60,
    excipientBaseName: 'Carbomère 980 (1 %) + Trométamol (pH 6,0–6,5) + PG (10 %)',
    capsuleOrGelSubType: 'gel',
    capsuleSize: '1',
    capsuleCount: 30,
    activeDensityTapGml: 0.6,
    defaultBulkDensityGml: 0.45,
    defaultTapDensityGml: 0.55,
    conservationSpec: '15–25 °C · Tolère max 45 % éthanol / 35 % isopropanol',
    usageLabel: 'Usage Externe (étiquette rouge)',
    protocolSteps: [
      'Saupoudrer lentement le Carbomère 980 (1 %, anionique, spécification Ph. Eur. benzène < 2 ppm) sur la surface de l’eau agitée.',
      'Laisser hydrater complètement 30 min sans former de grumeaux puis ajouter le propylène glycol (10 %) et le PA (non cationique).',
      'Neutraliser au Trométamol (ou NaOH 10 %) pour amener le pH entre 6,0 et 6,5 : la viscosité maximale apparaît instantanément.',
      'Incompatibilités : électrolytes forts, pH < 4,5 et substances cationiques liquéfient le gel.',
    ],
  },
  {
    id: 'ointment_lipo_vaseline',
    category: 'ointment_lipo',
    categoryLabel: 'Pommade Absorbant l’Eau',
    name: 'Pommade Lipophile Absorbant l’Eau (Vaseline / Lanoline)',
    pharmacopeiaRef: 'Ph. Eur. — Pommade hydrophobe absorbant l’eau',
    coursePageRef: 'pp. 294–295',
    activeIngredient: 'Acide salicylique',
    activeCharge: 'phenol',
    defaultActivePct: 2.0,
    defaultBatchG: 100,
    oilPhasePct: 98,
    requiredHlb: 4.0,
    emulsifierPct: 0,
    emulsifierHlbLow: 4.0,
    emulsifierHlbHigh: 14.0,
    baseIonicType: 'non_ionique',
    preservativeNote: 'Anhydre : stable ; conserver si eau incorporée',
    waterIncorporationPct: 25,
    powderPct: 0,
    densityGml: 0.89,
    naclEquivalentE: 0,
    particleRadiusUm: 5,
    solidDensityGml: 1.3,
    viscosityMpas: 3500,
    suppositoryCount: 10,
    moldMassG: 2,
    activeDoseMgPerUnit: 0,
    displacementFactorF: 0.7,
    baseMeltingPointC: 48,
    disintegrationMaxMin: 30,
    excipientBaseName: 'Vaseline blanche (75 %) + Graisse de laine / Lanoline (25 %)',
    capsuleOrGelSubType: 'gel',
    capsuleSize: '1',
    capsuleCount: 30,
    activeDensityTapGml: 0.6,
    defaultBulkDensityGml: 0.45,
    defaultTapDensityGml: 0.55,
    conservationSpec: '15–25 °C · Tube étanche · Occlusive',
    usageLabel: 'Usage Externe (étiquette rouge)',
    protocolSteps: [
      'Léviger l’acide salicylique au mortier avec quelques gouttes de paraffine liquide pour supprimer toute granulation.',
      'Fondre la vaseline et la lanoline à ≤ 55 °C puis incorporer par fractions géométriques.',
      'La lanoline (alcools de graisse de laine) permet d’absorber jusqu’à 25 % d’eau sans déphasage (pommade E/H absorbant l’eau).',
    ],
  },
  {
    id: 'ointment_ftm_hydrophobe',
    category: 'ointment_lipo',
    categoryLabel: 'Pommade Hydrophobe (F.T.M.)',
    name: 'Pommade Hydrophobe F.T.M. (Vaseline 70 / Paraffine 30)',
    pharmacopeiaRef: 'F.T.M. — Pommade hydrophobe simple (hypophile)',
    coursePageRef: 'p. 294',
    activeIngredient: 'Bétaméthasone dipropionate / Vaseline simple',
    activeCharge: 'non_ionique',
    defaultActivePct: 0.5,
    defaultBatchG: 100,
    oilPhasePct: 99.5,
    requiredHlb: 4.0,
    emulsifierPct: 0,
    emulsifierHlbLow: 4.0,
    emulsifierHlbHigh: 14.0,
    baseIonicType: 'non_ionique',
    preservativeNote: 'Formule strictement anhydre (< 5 % eau tolérée)',
    waterIncorporationPct: 5,
    powderPct: 0,
    densityGml: 0.87,
    naclEquivalentE: 0,
    particleRadiusUm: 5,
    solidDensityGml: 1.3,
    viscosityMpas: 3800,
    suppositoryCount: 10,
    moldMassG: 2,
    activeDoseMgPerUnit: 0,
    displacementFactorF: 0.7,
    baseMeltingPointC: 46,
    disintegrationMaxMin: 30,
    excipientBaseName: 'Vaseline blanche (70 %) + Paraffine liquide (30 %)',
    capsuleOrGelSubType: 'gel',
    capsuleSize: '1',
    capsuleCount: 30,
    activeDensityTapGml: 0.6,
    defaultBulkDensityGml: 0.45,
    defaultTapDensityGml: 0.55,
    conservationSpec: '15–25 °C · Effet occlusif maximal (hydratation cornée)',
    usageLabel: 'Usage Externe (étiquette rouge)',
    protocolSteps: [
      'Peser la vaseline blanche (70 %) et la paraffine liquide (30 %) selon la formule F.T.M.',
      'Fondre doucement à 55 °C et agiter jusqu’à refroidissement pour éviter la synérèse d’huile.',
      'N’absorbe pratiquement pas l’eau (≤ 5 %) : crée un film occlusif augmentant l’hydratation de la couche cornée et la diffusion de Fick.',
    ],
  },
  {
    id: 'paste_zno_water',
    category: 'paste',
    categoryLabel: 'Pâte Lipophile (Lassar)',
    name: 'Pâte à l’Oxyde de Zinc / Amidon (Pâte de Lassar)',
    pharmacopeiaRef: 'Ph. Eur. — Pâtes dermiques (≥ 25 % de poudres)',
    coursePageRef: 'pp. 299–301',
    activeIngredient: 'Acide salicylique (kératolytique)',
    activeCharge: 'phenol',
    defaultActivePct: 2.0,
    defaultBatchG: 100,
    oilPhasePct: 48,
    requiredHlb: 4.5,
    emulsifierPct: 0,
    emulsifierHlbLow: 4.5,
    emulsifierHlbHigh: 14.0,
    baseIonicType: 'non_ionique',
    preservativeNote: 'Anhydre : aucune eau ajoutée',
    isWaterPaste: false,
    waterIncorporationPct: 5,
    powderPct: 50,
    densityGml: 1.32,
    naclEquivalentE: 0,
    particleRadiusUm: 10,
    solidDensityGml: 2.2,
    viscosityMpas: 12000,
    suppositoryCount: 10,
    moldMassG: 2,
    activeDoseMgPerUnit: 0,
    displacementFactorF: 0.7,
    baseMeltingPointC: 45,
    disintegrationMaxMin: 30,
    excipientBaseName: 'Vaseline blanche / Lanoline',
    capsuleOrGelSubType: 'gel',
    capsuleSize: '1',
    capsuleCount: 30,
    activeDensityTapGml: 0.6,
    defaultBulkDensityGml: 0.45,
    defaultTapDensityGml: 0.55,
    conservationSpec: '15–25 °C · Pot bien fermé · Non occlusive par capillarité',
    usageLabel: 'Usage Externe (étiquette rouge)',
    protocolSteps: [
      'Tamiser séparément l’oxyde de zinc (tamis 125 µm), l’amidon et l’acide salicylique.',
      'Réaliser un mélange géométrique à sec au mortier puis léviger avec une fraction d’excipient tiédi à 50 °C.',
      'Laisser refroidir sur plaque de porphyre et lisser à la spatule jusqu’à pâte ferme exempte de grains.',
    ],
  },
  {
    id: 'paste_ftm_eau',
    category: 'paste',
    categoryLabel: 'Pâte à l’Eau (F.T.M.)',
    name: 'Pâte à l’Eau F.T.M. (ZnO 25 / Talc 25 / Glycérol 25 / Eau 25)',
    pharmacopeiaRef: 'F.T.M. 1re éd. — Pâte dermique hydrophile non grasse',
    coursePageRef: 'pp. 300–301',
    activeIngredient: 'Oxyde de zinc + Talc (50 % poudres)',
    activeCharge: 'non_ionique',
    defaultActivePct: 25.0, // ZnO 25%
    defaultBatchG: 100,
    oilPhasePct: 0,
    requiredHlb: 14.0,
    emulsifierPct: 0,
    emulsifierHlbLow: 4.5,
    emulsifierHlbHigh: 14.0,
    baseIonicType: 'non_ionique',
    preservativeNote: 'Effet rafraîchissant · Éviter dessiccation (pot hermétique)',
    isWaterPaste: true,
    waterIncorporationPct: 50,
    powderPct: 25, // Talc 25% (total solides = 25 + 25 = 50%)
    densityGml: 1.45,
    naclEquivalentE: 0,
    particleRadiusUm: 10,
    solidDensityGml: 2.7,
    viscosityMpas: 8500,
    suppositoryCount: 10,
    moldMassG: 2,
    activeDoseMgPerUnit: 0,
    displacementFactorF: 0.7,
    baseMeltingPointC: 45,
    disintegrationMaxMin: 30,
    excipientBaseName: 'Glycérol 25 % + Eau purifiée 25 % (véhicule 1:1)',
    capsuleOrGelSubType: 'gel',
    capsuleSize: '1',
    capsuleCount: 30,
    activeDensityTapGml: 0.6,
    defaultBulkDensityGml: 0.45,
    defaultTapDensityGml: 0.55,
    conservationSpec: '15–25 °C · Effet rafraîchissant sur lésions suintantes',
    usageLabel: 'Usage Externe (étiquette rouge)',
    protocolSteps: [
      'Tamiser à 125 µm l’oxyde de zinc (25 g) et le talc officinal (25 g) puis mélanger au mortier.',
      'Mélanger à part le glycérol (25 g, humectant empêchant le croûtage) et l’eau purifiée (25 g).',
      'Incorporer progressivement le liquide sur les poudres en triturant longuement jusqu’à pâte homogène lisse.',
      'Propriété F.T.M. : non occlusive, rafraîchissante par évaporation d’eau et absorbante sur dermatoses suintantes.',
    ],
  },
  {
    id: 'paste_ftm_lipophile',
    category: 'paste',
    categoryLabel: 'Pâte Lipophile (F.T.M.)',
    name: 'Pâte Lipophile F.T.M. (ZnO 30 / Vaseline 50 / Huile Sésame 20)',
    pharmacopeiaRef: 'F.T.M. 1re éd. — Pâte grasse protectrice',
    coursePageRef: 'p. 301',
    activeIngredient: 'Oxyde de zinc micronisé',
    activeCharge: 'non_ionique',
    defaultActivePct: 30.0,
    defaultBatchG: 100,
    oilPhasePct: 70,
    requiredHlb: 4.5,
    emulsifierPct: 0,
    emulsifierHlbLow: 4.5,
    emulsifierHlbHigh: 14.0,
    baseIonicType: 'non_ionique',
    preservativeNote: 'Anhydre · Huile végétale sensible à l’oxydation',
    isWaterPaste: false,
    waterIncorporationPct: 5,
    powderPct: 0, // PA is the 30% ZnO powder
    densityGml: 1.24,
    naclEquivalentE: 0,
    particleRadiusUm: 10,
    solidDensityGml: 5.6,
    viscosityMpas: 9500,
    suppositoryCount: 10,
    moldMassG: 2,
    activeDoseMgPerUnit: 0,
    displacementFactorF: 0.7,
    baseMeltingPointC: 44,
    disintegrationMaxMin: 30,
    excipientBaseName: 'Vaseline blanche (50 %) + Huile de sésame (20 %)',
    capsuleOrGelSubType: 'gel',
    capsuleSize: '1',
    capsuleCount: 30,
    activeDensityTapGml: 0.6,
    defaultBulkDensityGml: 0.45,
    defaultTapDensityGml: 0.55,
    conservationSpec: '15–25 °C · À l’abri de la lumière',
    usageLabel: 'Usage Externe (étiquette rouge)',
    protocolSteps: [
      'Tamiser l’oxyde de zinc (30 %) au mortier et léviger avec l’huile de sésame (20 %) jusqu’à pâte fluide sans amas.',
      'Fondre doucement la vaseline blanche (50 %) et l’incorporer par petites fractions sous agitation jusqu’à prise.',
    ],
  },
  {
    id: 'solution_sirop_isotonique',
    category: 'solution',
    categoryLabel: 'Sirop & Aqua Conservans',
    name: 'Sirop Médicamenteux (65/35) & Aqua Conservans FN V',
    pharmacopeiaRef: 'Ph. Eur. / F.N. V — Sirop simple (d = 1,32) & Eau conservante',
    coursePageRef: 'pp. 77, 192–201',
    activeIngredient: 'Paracétamol pédiatrique / Saccharose',
    activeCharge: 'non_ionique',
    defaultActivePct: 2.4,
    defaultBatchG: 100,
    oilPhasePct: 0,
    requiredHlb: 16.0,
    emulsifierPct: 0,
    emulsifierHlbLow: 4.7,
    emulsifierHlbHigh: 14.9,
    baseIonicType: 'non_ionique',
    preservativeNote: 'Aqua conservans F.N. V : Nipagine 0,08 % + Nipasol 0,02 %',
    isSuspension: false,
    waterIncorporationPct: 100,
    powderPct: 0,
    densityGml: 1.32,
    naclEquivalentE: 0.22,
    particleRadiusUm: 0,
    solidDensityGml: 1.5,
    viscosityMpas: 180,
    suppositoryCount: 10,
    moldMassG: 2,
    activeDoseMgPerUnit: 0,
    displacementFactorF: 0.7,
    baseMeltingPointC: 35,
    disintegrationMaxMin: 30,
    excipientBaseName: 'Sirop simple (65 % saccharose / 35 % eau · d = 1,32)',
    capsuleOrGelSubType: 'gel',
    capsuleSize: '1',
    capsuleCount: 30,
    activeDensityTapGml: 0.6,
    defaultBulkDensityGml: 0.45,
    defaultTapDensityGml: 0.55,
    conservationSpec: '15–25 °C · Flacon brun · Éviter surchauffe (caramélisation)',
    usageLabel: 'Usage Interne (étiquette blanche)',
    protocolSteps: [
      'Préparer l’Aqua conservans F.N. V à chaud (0,08 % Nipagine + 0,02 % Nipasol dans eau bouillante puis refroidie).',
      'Pour le sirop simple Ph. Eur. : dissoudre 65 g de saccharose dans 35 g d’eau à froid ou tiède (densité finale 1,32 à 20 °C).',
      'Dissoudre le PA dans le cosolvant glycérol/eau avant mélange avec le sirop, puis contrôler l’ajustement isotonique NaCl si usage parentéral/ophtalmique.',
    ],
  },
  {
    id: 'solution_ftm_dalibour',
    category: 'solution',
    categoryLabel: 'Eau Dermatologique (F.N. VI)',
    name: 'Eau de Dalibour Forte / Faible (CuSO₄ / ZnSO₄)',
    pharmacopeiaRef: 'F.N. VI / F.T.M. — Solution antiseptique cutanée',
    coursePageRef: 'pp. 195–198',
    activeIngredient: 'Sulfate de cuivre + Sulfate de zinc',
    activeCharge: 'cationique',
    defaultActivePct: 0.5, // 0,1% CuSO4 + 0,4% ZnSO4
    defaultBatchG: 200,
    oilPhasePct: 0,
    requiredHlb: 16.0,
    emulsifierPct: 0,
    emulsifierHlbLow: 4.7,
    emulsifierHlbHigh: 14.9,
    baseIonicType: 'non_ionique',
    preservativeNote: 'Auto-conservée par Cu²⁺/Zn²⁺ et éthanol camphré',
    isSuspension: false,
    waterIncorporationPct: 100,
    powderPct: 0,
    densityGml: 1.01,
    naclEquivalentE: 0.16,
    particleRadiusUm: 0,
    solidDensityGml: 2.0,
    viscosityMpas: 1.1,
    suppositoryCount: 10,
    moldMassG: 2,
    activeDoseMgPerUnit: 0,
    displacementFactorF: 0.7,
    baseMeltingPointC: 35,
    disintegrationMaxMin: 30,
    excipientBaseName: 'Alcool camphré (1 %) + Eau purifiée q.s.p.',
    capsuleOrGelSubType: 'gel',
    capsuleSize: '1',
    capsuleCount: 30,
    activeDensityTapGml: 0.6,
    defaultBulkDensityGml: 0.45,
    defaultTapDensityGml: 0.55,
    conservationSpec: '15–25 °C · Agiter et filtrer le camphre excédentaire après 24 h',
    usageLabel: 'Usage Externe (étiquette rouge)',
    protocolSteps: [
      'Dissoudre le sulfate de cuivre (0,1 %) et le sulfate de zinc (0,4 %) dans l’eau purifiée.',
      'Ajouter progressivement l’alcool camphré sous agitation (le camphre précipite partiellement à saturation).',
      'Laisser reposer 24 h puis filtrer sur papier jusqu’à limpidité bleu-pâle caractéristique.',
    ],
  },
  {
    id: 'suspension_floculee_stokes',
    category: 'solution',
    categoryLabel: 'Suspension & Loi de Stokes',
    name: 'Suspension Floculée (Loi de Stokes & F = Vu / Vo)',
    pharmacopeiaRef: 'Cours Galénique — Sédimentation contrôlée & Anti-caking',
    coursePageRef: 'pp. 277–288',
    activeIngredient: 'Sous-nitrate de bismuth / Sulfaméthoxazole micronisé',
    activeCharge: 'non_ionique',
    defaultActivePct: 5.0,
    defaultBatchG: 100,
    oilPhasePct: 0,
    requiredHlb: 15.0,
    emulsifierPct: 0,
    emulsifierHlbLow: 4.7,
    emulsifierHlbHigh: 14.9,
    baseIonicType: 'non_ionique',
    preservativeNote: 'Mouillant + Peptisateur + Gomme xanthane 0,3 % (thixotrope)',
    isSuspension: true,
    waterIncorporationPct: 100,
    powderPct: 0,
    densityGml: 1.05,
    naclEquivalentE: 0,
    particleRadiusUm: 5,
    solidDensityGml: 1.45,
    viscosityMpas: 250,
    suppositoryCount: 10,
    moldMassG: 2,
    activeDoseMgPerUnit: 0,
    displacementFactorF: 0.7,
    baseMeltingPointC: 35,
    disintegrationMaxMin: 30,
    excipientBaseName: 'Véhicule structuré (Gomme xanthane 0,3 % / Sirop / Eau)',
    capsuleOrGelSubType: 'gel',
    capsuleSize: '1',
    capsuleCount: 30,
    activeDensityTapGml: 0.6,
    defaultBulkDensityGml: 0.45,
    defaultTapDensityGml: 0.55,
    conservationSpec: '15–25 °C · Mention « Agiter avant l’emploi » · F1h & F24h > 0,9',
    usageLabel: 'Usage Interne (étiquette blanche)',
    protocolSteps: [
      'Mouiller la poudre micronisée (rayon r ≤ 5 µm) avec du glycérol et un mouillant (Tween 80 0,1 %) pour éliminer l’air adsorbé.',
      'Disperser dans le véhicule viscosifiant thixotrope (Gomme xanthane / Veegum) afin de réduire la vitesse de Stokes v.',
      'Contrôler la floculation (potentiel Zêta modéré) : exiger un volume de sédimentation F = Vu/Vo > 0,9 à 1 h et 24 h sans caking.',
    ],
  },
  {
    id: 'suppository_paracetamol',
    category: 'suppository',
    categoryLabel: 'Suppositoires Gras (Denoël)',
    name: 'Suppositoires Paracétamol 500 mg (Witepsol H15)',
    pharmacopeiaRef: 'Ph. Eur. / Cours — Facteur de déplacement de Denoël',
    coursePageRef: 'pp. 224–245',
    activeIngredient: 'Paracétamol cristallin (Organique · f ≈ 0,7)',
    activeCharge: 'non_ionique',
    defaultActivePct: 25.0,
    defaultBatchG: 30,
    oilPhasePct: 100,
    requiredHlb: 4.0,
    emulsifierPct: 0,
    emulsifierHlbLow: 4.0,
    emulsifierHlbHigh: 14.0,
    baseIonicType: 'non_ionique',
    preservativeNote: 'Anhydre · Surfusion max 40–42 °C (polymorphisme)',
    waterIncorporationPct: 5,
    powderPct: 0,
    densityGml: 0.96,
    naclEquivalentE: 0,
    particleRadiusUm: 20,
    solidDensityGml: 1.3,
    viscosityMpas: 0,
    suppositoryCount: 12,
    moldMassG: 2.0,
    activeDoseMgPerUnit: 500,
    displacementFactorF: 0.72,
    baseMeltingPointC: 34.8,
    disintegrationMaxMin: 30,
    excipientBaseName: 'Adeps solidus (Witepsol H15 · PF 33–36 °C)',
    capsuleOrGelSubType: 'gel',
    capsuleSize: '1',
    capsuleCount: 30,
    activeDensityTapGml: 0.6,
    defaultBulkDensityGml: 0.45,
    defaultTapDensityGml: 0.55,
    conservationSpec: '8–15 °C ou 15–25 °C · Désintégration Ph. Eur. ≤ 30 min',
    usageLabel: 'Usage Externe (étiquette rouge)',
    protocolSteps: [
      'Étalonner le moule à l’excipient pur (M_moule). Appliquer Denoël/Münzel : M_exc = N × (M_moule − f × M_PA) × (1 + surplus).',
      'Repères du cours : f ≈ 0,70 pour substances organiques, 0,15–0,40 pour inorganiques (ZnO 0,25 ; Bismuth 0,30 ; Lidocaïne 1,0).',
      'Fondre Witepsol H15 (PF 33–36 °C) à 40 °C max sans surchauffer, incorporer le PA et couler vers 36 °C.',
      'Vérifier la dépression du PF (−0,3 °C par 1 % de PA dissous) et le temps de désintégration (≤ 30 min en eau à 37 °C).',
    ],
  },
  {
    id: 'suppository_peg_hydro',
    category: 'suppository',
    categoryLabel: 'Suppositoires PEG (Hydrosolubles)',
    name: 'Suppositoires Hydrosolubles aux Macrogols (PEG Types I–V)',
    pharmacopeiaRef: 'F.T.M. / Cours — Mélange PEG 1500 / 4000 / Eau',
    coursePageRef: 'pp. 230–232',
    activeIngredient: 'Indométacine / Chloramphénicol',
    activeCharge: 'non_ionique',
    defaultActivePct: 5.0,
    defaultBatchG: 30,
    oilPhasePct: 0,
    requiredHlb: 14.0,
    emulsifierPct: 0,
    emulsifierHlbLow: 4.0,
    emulsifierHlbHigh: 14.0,
    baseIonicType: 'non_ionique',
    preservativeNote: 'Humecter à l’eau avant insertion rectale (évite irritation osmotique)',
    isPegSuppository: true,
    waterIncorporationPct: 15,
    powderPct: 0,
    densityGml: 1.15,
    naclEquivalentE: 0,
    particleRadiusUm: 15,
    solidDensityGml: 1.3,
    viscosityMpas: 0,
    suppositoryCount: 12,
    moldMassG: 2.4,
    activeDoseMgPerUnit: 100,
    displacementFactorF: 0.7,
    baseMeltingPointC: 52.0,
    disintegrationMaxMin: 60,
    excipientBaseName: 'Mélange PEG 4000 (33 %) / PEG 1500 (47 %) / PEG 400 (20 %)',
    capsuleOrGelSubType: 'gel',
    capsuleSize: '1',
    capsuleCount: 30,
    activeDensityTapGml: 0.6,
    defaultBulkDensityGml: 0.45,
    defaultTapDensityGml: 0.55,
    conservationSpec: '15–25 °C (résiste aux climats tropicaux) · Désintégration ≤ 60 min',
    usageLabel: 'Usage Externe (étiquette rouge)',
    protocolSteps: [
      'Fondre le mélange PEG Type I–V au bain-marie à 60–65 °C.',
      'Incorporer le PA et couler dans un moule non graissé à l’huile minérale (utiliser lubrifiant silicone/huile végétale si nécessaire).',
      'Avantage tropical : ne fond pas < 50 °C mais se dissout lentement dans le liquide rectal (test Ph. Eur. ≤ 60 min).',
    ],
  },
  {
    id: 'ovule_gelatine_glycerine',
    category: 'suppository',
    categoryLabel: 'Ovules Gélatine-Glycérine',
    name: 'Ovules Vaginaux Gélatine-Glycérine-Eau (Ph. Belg / Fr / USP)',
    pharmacopeiaRef: 'Ph. Belg. (13/22/65) · Ph. Fr. (10/30/60) · USP (20/10/70)',
    coursePageRef: 'pp. 253–256',
    activeIngredient: 'Acide borique / Métronidazole / Nystatine',
    activeCharge: 'non_ionique',
    defaultActivePct: 5.0,
    defaultBatchG: 60,
    oilPhasePct: 0,
    requiredHlb: 14.0,
    emulsifierPct: 0,
    emulsifierHlbLow: 4.0,
    emulsifierHlbHigh: 14.0,
    baseIonicType: 'non_ionique',
    preservativeNote: 'Incompatibilité tannins/sels ferriques avec la gélatine',
    isOvule: true,
    waterIncorporationPct: 30,
    powderPct: 0,
    densityGml: 1.18,
    naclEquivalentE: 0,
    particleRadiusUm: 15,
    solidDensityGml: 1.3,
    viscosityMpas: 0,
    suppositoryCount: 10,
    moldMassG: 4.0, // Ovules 4 g à 16 g
    activeDoseMgPerUnit: 500,
    displacementFactorF: 0.65,
    baseMeltingPointC: 35.2,
    disintegrationMaxMin: 60,
    excipientBaseName: 'Masse Gélatine-Glycérine-Eau (moule 4 à 16 g)',
    capsuleOrGelSubType: 'gel',
    capsuleSize: '1',
    capsuleCount: 30,
    activeDensityTapGml: 0.6,
    defaultBulkDensityGml: 0.45,
    defaultTapDensityGml: 0.55,
    conservationSpec: '8–15 °C (endroit frais) · Moule 4–16 g · Désintégration ≤ 60 min',
    usageLabel: 'Usage Externe (étiquette rouge)',
    protocolSteps: [
      'Imbiber la gélatine en poudre dans l’eau purifiée (selon Ph. Belg 13/22/65, Ph. Franç 10/30/60 ou USP 20/10/70) pendant 15 min.',
      'Ajouter le glycérol préchauffé et dissoudre doucement au bain-marie (< 70 °C) sans agiter brutalement (éviter les bulles d’air).',
      'Incorporer le PA et couler en moules à ovules (4 g à 16 g) légèrement huilés à la paraffine liquide.',
    ],
  },
  {
    id: 'other_capsules_gel',
    category: 'capsule_gel',
    categoryLabel: 'Gélules Dures (Coni-snap)',
    name: 'Gélules Gélatine Dure (000 à 5 + Trituration 1/10)',
    pharmacopeiaRef: 'Ph. Eur. / Cours — Capsules dures & Dilution géométrique',
    coursePageRef: 'pp. 135–162',
    activeIngredient: 'Amoxicilline ou PA faible dose (trituration si < 100 mg)',
    activeCharge: 'non_ionique',
    defaultActivePct: 40.0,
    defaultBatchG: 50,
    oilPhasePct: 0,
    requiredHlb: 12.0,
    emulsifierPct: 0,
    emulsifierHlbLow: 4.7,
    emulsifierHlbHigh: 14.9,
    baseIonicType: 'non_ionique',
    preservativeNote: 'H.R. optimale 50–80 % · Désintégration ≥ 34 °C · Incompat. tannins/phénols',
    capsuleOrGelSubType: 'capsule',
    capsuleSize: '1',
    capsuleCount: 30,
    activeDoseMgPerUnit: 250,
    displacementFactorF: 0.7,
    baseMeltingPointC: 37,
    disintegrationMaxMin: 30,
    waterIncorporationPct: 0,
    powderPct: 100,
    densityGml: 0.62,
    naclEquivalentE: 0,
    particleRadiusUm: 40,
    solidDensityGml: 1.3,
    viscosityMpas: 0,
    suppositoryCount: 30,
    moldMassG: 0.5,
    excipientBaseName: 'Lactose / Cellulose microcristalline + Stéarate Mg (0,5 %)',
    activeDensityTapGml: 0.58,
    defaultBulkDensityGml: 0.48,
    defaultTapDensityGml: 0.58,
    conservationSpec: '15–25 °C · H.R. 50–80 % (évite fragilisation < 40 % ou ramollissement > 80 %)',
    usageLabel: 'Usage Interne (étiquette blanche)',
    protocolSteps: [
      'Règle du cours (pp. 141–142) : si la masse totale de PA à peser est < 100 mg, préparer obligatoirement une trituration 1/10 (ou 1/100) par dilution géométrique.',
      'Choisir la capsule (000 = 1,37 mL ; 00 = 0,95 mL ; 0 el = 0,78 mL ; 0 = 0,68 mL ; 1 = 0,50 mL ; 2 = 0,37 mL ; 3 = 0,30 mL ; 4 = 0,21 mL ; 5 = 0,13 mL).',
      'Vérifier l’écoulement de la poudre (Indice de Carr < 20 % ; Hausner < 1,25) avant répartition au gélulier et essai d’uniformité de masse.',
      'Incompatibilités enveloppe gélatine : phénol, tannins, acide salicylique, chloralhydrate et solutions aqueuses.',
    ],
  },
  {
    id: 'powder_sro_fn6',
    category: 'capsule_gel',
    categoryLabel: 'Poudres & Sachets (F.N. VI)',
    name: 'Sel Réhydratant F.N. VI & Rhéologie Poudres (Carr / Hausner)',
    pharmacopeiaRef: 'F.N. VI — Poudre orale réhydratante / Paquets & Sachets',
    coursePageRef: 'pp. 135–148',
    activeIngredient: 'NaCl 3,5 g + KCl 1,5 g + Citrate Na₃ 2,9 g + Glucose 20 g / L',
    activeCharge: 'non_ionique',
    defaultActivePct: 100.0,
    defaultBatchG: 27.9,
    oilPhasePct: 0,
    requiredHlb: 12.0,
    emulsifierPct: 0,
    emulsifierHlbLow: 4.7,
    emulsifierHlbHigh: 14.9,
    baseIonicType: 'non_ionique',
    preservativeNote: 'Sachets scellés étanches à l’humidité (glucose hygroscopique)',
    capsuleOrGelSubType: 'powder',
    capsuleSize: '00',
    capsuleCount: 10, // number of 1-L sachets (27.9 g each)
    activeDoseMgPerUnit: 27900, // 27.9 g per sachet
    displacementFactorF: 0.7,
    baseMeltingPointC: 37,
    disintegrationMaxMin: 5,
    waterIncorporationPct: 0,
    powderPct: 100,
    densityGml: 0.85,
    naclEquivalentE: 0,
    particleRadiusUm: 120,
    solidDensityGml: 1.54,
    viscosityMpas: 0,
    suppositoryCount: 10,
    moldMassG: 27.9,
    excipientBaseName: 'Mélange électrolytique isotonique F.N. VI (27,9 g / sachet de 1 L)',
    activeDensityTapGml: 0.92,
    defaultBulkDensityGml: 0.78,
    defaultTapDensityGml: 0.92,
    conservationSpec: '15–25 °C · Sachet aluminium étanche (solution reconstituée max 24 h au frais)',
    usageLabel: 'Usage Interne (étiquette blanche)',
    protocolSteps: [
      'Tamiser les sels (NaCl 3,5 g, KCl 1,5 g, Citrate trisodique 2,9 g) et le glucose anhydre (20,0 g) pour casser tout agglomérat.',
      'Procéder au mélange géométrique du plus petit constituant (KCl) jusqu’au glucose majoritaire.',
      'Contrôler la coulabilité via l’indice de Hausner (ρ_t/ρ_b) et l’indice de Carr ((ρ_t−ρ_b)/ρ_t × 100) avant répartition en sachets de 27,9 g.',
    ],
  },
];

export function getGalenicPresetById(
  id: string,
  customPresets: GalenicFormPreset[] = []
): GalenicFormPreset {
  return (
    customPresets.find((p) => p.id === id) ??
    GALENIC_PRESETS.find((p) => p.id === id) ??
    GALENIC_PRESETS[0]
  );
}

export function createDefaultGalenicInput(
  presetId: string,
  customPresets: GalenicFormPreset[] = []
): GalenicSimInput {
  const p = getGalenicPresetById(presetId, customPresets);
  const initialHighFrac =
    p.emulsifierHlbHigh !== p.emulsifierHlbLow
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(
              ((p.requiredHlb - p.emulsifierHlbLow) /
                (p.emulsifierHlbHigh - p.emulsifierHlbLow)) *
                100
            )
          )
        )
      : 50;

  return {
    presetId: p.id,
    batchMassG: p.defaultBatchG,
    activePct: p.defaultActivePct,
    oilPhasePct: p.oilPhasePct,
    highHlbFractionPct: initialHighFrac,
    activeCharge: p.activeCharge,
    addedWaterPct:
      p.id === 'gel_ftm_carbomer'
        ? 85
        : p.category === 'ointment_hydro'
          ? 10
          : p.category === 'ointment_lipo'
            ? p.waterIncorporationPct <= 5
              ? 0
              : 10
            : 0,
    powderPct: p.powderPct,
    particleRadiusUm: p.particleRadiusUm || 5,
    viscosityMpas: p.viscosityMpas || 250,
    sedimentationRatioF: 0.94,
    suppositoryCount: p.suppositoryCount,
    moldMassG: p.moldMassG,
    activeDoseMgPerUnit: p.activeDoseMgPerUnit || 500,
    displacementFactorF: p.displacementFactorF,
    dissolvedActivePct: 0,
    ovulePharmacopeia: 'ph_belg',
    overagePct: p.category === 'suppository' ? 10 : 5,
    capsuleCount: p.capsuleCount,
    capsuleSize: p.capsuleSize,
    powderBulkDensityGml: p.defaultBulkDensityGml,
    powderTapDensityGml: p.defaultTapDensityGml,
  };
}

export function checkGalenicCompatibility(params: {
  activeCharge: IonicChargeClass;
  baseIonicType: IonicChargeClass;
  isCarbomerGel?: boolean;
  isMacrogol?: boolean;
  preservativeNote?: string;
}): string | null {
  const { activeCharge, baseIonicType, isCarbomerGel, isMacrogol } = params;
  if (isCarbomerGel && activeCharge === 'cationique') {
    return 'Incompatibilité ionique (p. 298) : le Carbomère 980 est anionique — un PA cationique provoque la rupture du gel.';
  }
  if (baseIonicType === 'anionique' && activeCharge === 'cationique') {
    return 'Incompatibilité ionique (p. 291) : PA cationique incompatible avec une base anionique (Laurylsulfate Na) → précipitation.';
  }
  if (baseIonicType === 'non_ionique' && activeCharge === 'phenol') {
    return 'Incompatibilité Phénol / Non-ionique (p. 297) : les phénols (résorcine, hydroquinone) complexent les PEG/Cétomacrogol → préférer la Crème Hydrophile Anionique F.T.M.';
  }
  if (isMacrogol && activeCharge === 'phenol') {
    return 'Incompatibilité Macrogol + Phénols/Tannins (p. 295) : risque de liquéfaction ou précipitation.';
  }
  return null;
}

export function classifyPowderFlow(carrPct: number): { label: string; isAcceptable: boolean } {
  if (carrPct <= 15) return { label: 'Excellent (5–15 %)', isAcceptable: true };
  if (carrPct <= 18) return { label: 'Bon (12–18 %)', isAcceptable: true };
  if (carrPct <= 22) return { label: 'Passable (18–22 %)', isAcceptable: true };
  if (carrPct <= 32) return { label: 'Faible — glidant requis (23–32 %)', isAcceptable: false };
  if (carrPct <= 38) return { label: 'Très faible (33–38 %)', isAcceptable: false };
  return { label: 'Très mauvais (> 38 %)', isAcceptable: false };
}

export function computeGalenicPreparation(
  input: GalenicSimInput,
  customPresets: GalenicFormPreset[] = []
): GalenicSimResult {
  const preset = getGalenicPresetById(input.presetId, customPresets);
  const overageFactor = 1 + Math.max(0, Math.min(30, input.overagePct)) / 100;

  if (preset.category === 'cream') {
    const totalBatch = Number((input.batchMassG * overageFactor).toFixed(2));
    const activeMass = Number(((totalBatch * input.activePct) / 100).toFixed(2));
    const emulsifierTotal = Number(((totalBatch * preset.emulsifierPct) / 100).toFixed(2));
    const fracHigh = Math.max(0, Math.min(100, input.highHlbFractionPct)) / 100;
    const emulsifierHigh = Number((emulsifierTotal * fracHigh).toFixed(2));
    const emulsifierLow = Number((emulsifierTotal * (1 - fracHigh)).toFixed(2));

    const oilPhase = Number(((totalBatch * input.oilPhasePct) / 100).toFixed(2));
    const waterPhase = Number(
      Math.max(0, totalBatch - activeMass - oilPhase - emulsifierTotal).toFixed(2)
    );

    const achievedHlb = Number(
      (
        fracHigh * preset.emulsifierHlbHigh +
        (1 - fracHigh) * preset.emulsifierHlbLow
      ).toFixed(2)
    );
    const hlbDelta = Number(Math.abs(achievedHlb - preset.requiredHlb).toFixed(2));
    const compatAlert = checkGalenicCompatibility({
      activeCharge: input.activeCharge,
      baseIonicType: preset.baseIonicType,
      preservativeNote: preset.preservativeNote,
    });

    const isHeOk =
      preset.emulsionType === 'H/E'
        ? achievedHlb >= 8 && hlbDelta <= 1.2
        : achievedHlb <= 7 && hlbDelta <= 1.2;

    const status: GalenicSimResult['status'] = compatAlert
      ? 'non_conforme'
      : hlbDelta <= 0.8 && isHeOk
        ? 'conforme'
        : hlbDelta <= 1.8
          ? 'alerte'
          : 'non_conforme';

    return {
      preset,
      totalBatchWithOverageG: totalBatch,
      activeMassG: activeMass,
      excipientMassG: Number((totalBatch - activeMass).toFixed(2)),
      waterPhaseG: waterPhase,
      oilPhaseG: oilPhase,
      emulsifierLowG: emulsifierLow,
      emulsifierHighG: emulsifierHigh,
      achievedHlb,
      hlbDelta,
      compatibilityAlert: compatAlert,
      estimatedViscosityLabel:
        input.oilPhasePct > 45
          ? `Crème riche E/H · ${preset.preservativeNote}`
          : `Crème fluide H/E · ${preset.preservativeNote}`,
      primaryMetricLabel: 'HLB obtenu',
      primaryMetricValue: `${achievedHlb.toFixed(1)} / ${preset.requiredHlb.toFixed(1)} req.`,
      secondaryMetricLabel: 'Masse lot totale',
      secondaryMetricValue: `${totalBatch.toFixed(1)} g`,
      status,
      statusText: compatAlert
        ? '✖ Incompatibilité ionique / phénolique détectée'
        : status === 'conforme'
          ? `● Émulsion ${preset.emulsionType ?? 'H/E'} stable (ΔHLB = ${hlbDelta.toFixed(1)})`
          : status === 'alerte'
            ? `▲ Écart HLB modéré (ΔHLB = ${hlbDelta.toFixed(1)})`
            : `✖ Risque de déphasage (ΔHLB = ${hlbDelta.toFixed(1)})`,
      verdictDetail: compatAlert
        ? compatAlert
        : status === 'conforme'
          ? `Le couple tensioactif atteint HLB ${achievedHlb.toFixed(1)}, adapté au sens ${preset.emulsionType ?? 'H/E'} requis (${preset.requiredHlb.toFixed(1)}). Conservation : ${preset.preservativeNote}.`
          : `Ajustez la proportion d’émulsifiant haut HLB pour rapprocher HLB ${achievedHlb.toFixed(1)} du HLB critique (${preset.requiredHlb.toFixed(1)}).`,
      formulaLines: [
        {
          name: `${preset.activeIngredient} (${input.activeCharge.replace('_', ' ')})`,
          role: 'Principe actif',
          percentOrSpec: `${input.activePct.toFixed(1)} %`,
          massG: activeMass,
        },
        {
          name: preset.excipientBaseName,
          role: 'Phase lipophile',
          percentOrSpec: `${input.oilPhasePct.toFixed(1)} %`,
          massG: oilPhase,
        },
        {
          name: `Émulsifiant bas HLB (${preset.emulsifierHlbLow})`,
          role: 'Tensioactif lipophile',
          percentOrSpec: `${((1 - fracHigh) * preset.emulsifierPct).toFixed(2)} %`,
          massG: emulsifierLow,
        },
        {
          name: `Émulsifiant haut HLB (${preset.emulsifierHlbHigh})`,
          role: 'Tensioactif hydrophile',
          percentOrSpec: `${(fracHigh * preset.emulsifierPct).toFixed(2)} %`,
          massG: emulsifierHigh,
        },
        {
          name: `Eau purifiée + ${preset.preservativeNote.split('(')[0].trim()}`,
          role: 'Phase aqueuse q.s.p.',
          percentOrSpec: `${((waterPhase / Math.max(0.01, totalBatch)) * 100).toFixed(1)} %`,
          massG: waterPhase,
        },
      ],
    };
  }

  if (preset.category === 'ointment_hydro' || preset.category === 'ointment_lipo') {
    const totalBatch = Number((input.batchMassG * overageFactor).toFixed(2));
    const activeMass = Number(((totalBatch * input.activePct) / 100).toFixed(2));
    const waterMass = Number(((totalBatch * input.addedWaterPct) / 100).toFixed(2));
    const excipientMass = Number(Math.max(0, totalBatch - activeMass - waterMass).toFixed(2));

    const maxWater = preset.waterIncorporationPct;
    const withinCapacity = input.addedWaterPct <= maxWater;
    const isHydro = preset.category === 'ointment_hydro';
    const isCarbomer = Boolean(preset.isCarbomerGel);

    const compatAlert = checkGalenicCompatibility({
      activeCharge: input.activeCharge,
      baseIonicType: preset.baseIonicType,
      isCarbomerGel: isCarbomer,
      isMacrogol: isHydro && !isCarbomer,
    });

    const status: GalenicSimResult['status'] = compatAlert
      ? 'non_conforme'
      : withinCapacity
        ? 'conforme'
        : input.addedWaterPct <= maxWater + 10
          ? 'alerte'
          : 'non_conforme';

    return {
      preset,
      totalBatchWithOverageG: totalBatch,
      activeMassG: activeMass,
      excipientMassG: excipientMass,
      waterPhaseG: waterMass,
      oilPhaseG: isHydro ? 0 : excipientMass,
      emulsifierLowG: 0,
      emulsifierHighG: 0,
      achievedHlb: preset.requiredHlb,
      hlbDelta: 0,
      compatibilityAlert: compatAlert,
      estimatedViscosityLabel: isCarbomer
        ? 'Hydrogel thixotrope pH 6,0–6,5 (Carbomère 980 < 2 ppm benzène)'
        : isHydro
          ? 'Pommade hydrophile aux Macrogols · Lavable à l’eau'
          : maxWater <= 5
            ? 'Pommade hydrophobe anhydre · Effet occlusif maximal'
            : 'Pommade hydrophobe absorbant l’eau (E/H)',
      primaryMetricLabel: isHydro ? 'Phase aqueuse / Miscibilité' : 'Indice d’eau max',
      primaryMetricValue: `${input.addedWaterPct.toFixed(0)} % / ${maxWater} %`,
      secondaryMetricLabel: 'Masse excipient',
      secondaryMetricValue: `${excipientMass.toFixed(1)} g`,
      status,
      statusText: compatAlert
        ? '✖ Incompatibilité chimique avec l’excipient'
        : withinCapacity
          ? `● ${isCarbomer ? 'Hydrogel' : isHydro ? 'Pommade hydrophile' : 'Pommade hydrophobe/lipophile'} conforme`
          : '✖ Capacité d’incorporation aqueuse dépassée (exsudation)',
      verdictDetail: compatAlert
        ? compatAlert
        : withinCapacity
          ? `La base ${preset.excipientBaseName} incorpore ${input.addedWaterPct.toFixed(0)} % d’eau sans synérèse (limite ${maxWater} %).`
          : `Réduisez l’eau sous ${maxWater} % (une pommade hydrophobe simple Vaseline/Paraffine tolère ≤ 5 %, contre 25 % avec lanoline).`,
      formulaLines: [
        {
          name: preset.activeIngredient,
          role: 'Principe actif',
          percentOrSpec: `${input.activePct.toFixed(1)} %`,
          massG: activeMass,
        },
        {
          name: preset.excipientBaseName,
          role: isCarbomer ? 'Polymère gélifiant + neutralisant' : isHydro ? 'Base PEG' : 'Base lipophile',
          percentOrSpec: `${((excipientMass / Math.max(0.01, totalBatch)) * 100).toFixed(1)} %`,
          massG: excipientMass,
        },
        {
          name: 'Eau purifiée',
          role: isCarbomer ? 'Phase dispersante' : 'Eau incorporée',
          percentOrSpec: `${input.addedWaterPct.toFixed(1)} %`,
          massG: waterMass,
        },
      ],
    };
  }

  if (preset.category === 'paste') {
    const totalBatch = Number((input.batchMassG * overageFactor).toFixed(2));
    const activeMass = Number(((totalBatch * input.activePct) / 100).toFixed(2));
    const powderMass = Number(((totalBatch * input.powderPct) / 100).toFixed(2));
    const excipientMass = Number(Math.max(0, totalBatch - activeMass - powderMass).toFixed(2));
    const totalSolidPct = input.powderPct + input.activePct;

    const status: GalenicSimResult['status'] =
      totalSolidPct >= 25 && totalSolidPct <= 60
        ? 'conforme'
        : totalSolidPct >= 20
          ? 'alerte'
          : 'non_conforme';

    return {
      preset,
      totalBatchWithOverageG: totalBatch,
      activeMassG: activeMass,
      excipientMassG: excipientMass,
      waterPhaseG: preset.isWaterPaste ? Number((excipientMass * 0.5).toFixed(2)) : 0,
      oilPhaseG: preset.isWaterPaste ? 0 : excipientMass,
      emulsifierLowG: 0,
      emulsifierHighG: 0,
      achievedHlb: 4.5,
      hlbDelta: 0,
      estimatedViscosityLabel: preset.isWaterPaste
        ? 'Pâte à l’eau F.T.M. · Non occlusive & rafraîchissante'
        : totalSolidPct >= 40
          ? 'Pâte lipophile ferme · Canaux capillaires non occlusifs'
          : 'Pâte souple',
      primaryMetricLabel: 'Taux de poudres',
      primaryMetricValue: `${totalSolidPct.toFixed(1)} %`,
      secondaryMetricLabel: 'Poudres à tamiser (125 µm)',
      secondaryMetricValue: `${(powderMass + activeMass).toFixed(1)} g`,
      status,
      statusText:
        status === 'conforme'
          ? '● Pâte dermique conforme Ph. Eur. (≥ 25 % poudres)'
          : status === 'alerte'
            ? '▲ Taux de phase dispersée limite'
            : '✖ Taux de poudres < 25 % (reclassé en pommade)',
      verdictDetail:
        totalSolidPct > 60
          ? 'Attention (seuil d’Enslin) : au-delà de 60 % de poudres, le liquide ne sature plus la poudre et la pâte devient friable.'
          : totalSolidPct >= 25
            ? 'La forte proportion de poudres tamisées (≥ 25 %) forme une structure poreuse absorbante et protectrice sans occlusion totale.'
            : 'Une pâte officinale exige au moins 25 % de poudres finement dispersées.',
      formulaLines: [
        {
          name: preset.activeIngredient,
          role: 'Principe actif / poudre',
          percentOrSpec: `${input.activePct.toFixed(1)} %`,
          massG: activeMass,
        },
        ...(powderMass > 0
          ? [
              {
                name: preset.isWaterPaste ? 'Talc officinal tamisé' : 'Oxyde de zinc + Amidon tamisés',
                role: 'Phase pulvérulente insoluble',
                percentOrSpec: `${input.powderPct.toFixed(1)} %`,
                massG: powderMass,
              },
            ]
          : []),
        {
          name: preset.excipientBaseName,
          role: preset.isWaterPaste ? 'Véhicule glycérol / eau (1:1)' : 'Excipient gras liant',
          percentOrSpec: `${((excipientMass / Math.max(0.01, totalBatch)) * 100).toFixed(1)} %`,
          massG: excipientMass,
        },
      ],
    };
  }

  if (preset.category === 'solution') {
    const totalVolMl = Number((input.batchMassG * overageFactor).toFixed(1));
    const totalMassG = Number((totalVolMl * preset.densityGml).toFixed(2));

    if (preset.isSuspension) {
      // Stokes sedimentation law: v = 2 * r^2 * (rho_s - rho_l) * g / (9 * eta)
      const rM = Math.max(0.5, input.particleRadiusUm) * 1e-6;
      const deltaRho = Math.max(50, (preset.solidDensityGml - preset.densityGml) * 1000); // kg/m3
      const etaPaS = Math.max(1, input.viscosityMpas) * 1e-3;
      const g = 9.81;
      const vMs = (2 * rM * rM * deltaRho * g) / (9 * etaPaS);
      const vUmSec = Number((vMs * 1e6).toFixed(3));
      const fRatio = Number(input.sedimentationRatioF.toFixed(2));
      const activeMass = Number(((totalMassG * input.activePct) / 100).toFixed(2));
      const polymerG = Number((totalMassG * 0.003).toFixed(2));
      const vehicleG = Number(Math.max(0, totalMassG - activeMass - polymerG).toFixed(2));

      const status: GalenicSimResult['status'] =
        fRatio >= 0.9 && vUmSec <= 5
          ? 'conforme'
          : fRatio >= 0.75 && vUmSec <= 25
            ? 'alerte'
            : 'non_conforme';

      return {
        preset,
        totalBatchWithOverageG: totalMassG,
        activeMassG: activeMass,
        excipientMassG: Number((totalMassG - activeMass).toFixed(2)),
        waterPhaseG: vehicleG,
        oilPhaseG: 0,
        emulsifierLowG: 0,
        emulsifierHighG: 0,
        achievedHlb: 15,
        hlbDelta: 0,
        stokesVelocityUmSec: vUmSec,
        estimatedViscosityLabel: `Stokes v = ${vUmSec.toFixed(2)} µm/s · F = Vu/Vo = ${fRatio.toFixed(2)}`,
        primaryMetricLabel: 'Vitesse de Stokes',
        primaryMetricValue: `${vUmSec.toFixed(2)} µm/s`,
        secondaryMetricLabel: 'Volume sédimentation F',
        secondaryMetricValue: `${fRatio.toFixed(2)} (cible > 0,90)`,
        status,
        statusText:
          status === 'conforme'
            ? '● Suspension floculée stable sans caking (F > 0,90)'
            : status === 'alerte'
              ? '▲ Sédimentation modérée : optimiser η ou taille r'
              : '✖ Risque de caking irréversible (v élevée ou F < 0,75)',
        verdictDetail: `Loi de Stokes (p. 279) : réduire r (${input.particleRadiusUm} µm) divise v par r², et augmenter la viscosité (${input.viscosityMpas} mPa·s) par gomme xanthane maintient F = Vu/Vo = ${fRatio.toFixed(2)}.`,
        formulaLines: [
          {
            name: preset.activeIngredient,
            role: `Phase dispersée (r = ${input.particleRadiusUm} µm)`,
            percentOrSpec: `${input.activePct.toFixed(1)} %`,
            massG: activeMass,
          },
          {
            name: 'Gomme xanthane + Tween 80',
            role: 'Viscosifiant thixotrope & mouillant',
            percentOrSpec: '0.3 %',
            massG: polymerG,
          },
          {
            name: 'Aqua conservans F.N. V / Sirop',
            role: 'Phase dispersante q.s.p.',
            percentOrSpec: 'q.s.p. 100 %',
            massG: vehicleG,
          },
        ],
      };
    }

    const activeMass = Number(((totalMassG * input.activePct) / 100).toFixed(2));
    const isSirop = preset.id === 'solution_sirop_isotonique';
    const sucroseG = isSirop ? Number((totalMassG * 0.65).toFixed(2)) : Number((totalMassG * 0.01).toFixed(2));
    const nipagineG = Number(((totalMassG * 0.08) / 100).toFixed(3));
    const nipasolG = Number(((totalMassG * 0.02) / 100).toFixed(3));
    const solventG = Number(Math.max(0, totalMassG - activeMass - sucroseG).toFixed(2));

    const activeIn100Ml = (input.activePct / 100) * 100 * preset.densityGml;
    const naclNeededPer100Ml = Math.max(
      0,
      Number((0.9 - preset.naclEquivalentE * activeIn100Ml).toFixed(3))
    );

    return {
      preset,
      totalBatchWithOverageG: totalMassG,
      activeMassG: activeMass,
      excipientMassG: Number((totalMassG - activeMass).toFixed(2)),
      waterPhaseG: solventG,
      oilPhaseG: 0,
      emulsifierLowG: 0,
      emulsifierHighG: 0,
      achievedHlb: 16,
      hlbDelta: 0,
      estimatedViscosityLabel: `Solution limpide · d = ${preset.densityGml.toFixed(2)}`,
      primaryMetricLabel: 'Masse totale lot',
      primaryMetricValue: `${totalMassG.toFixed(1)} g (${totalVolMl.toFixed(0)} mL)`,
      secondaryMetricLabel: isSirop ? 'Ajust. NaCl / 100 mL' : 'Aqua conservans',
      secondaryMetricValue: isSirop
        ? `${naclNeededPer100Ml.toFixed(2)} g`
        : `${(nipagineG + nipasolG).toFixed(2)} g`,
      status: 'conforme',
      statusText: '● Solution limpide homogène prête à filtrer',
      verdictDetail: isSirop
        ? `Pour ${totalVolMl.toFixed(0)} mL (d = 1,32), associer ${sucroseG.toFixed(1)} g de saccharose (65 %) et ${solventG.toFixed(1)} g d’Aqua conservans (Nipagine 0,08 % / Nipasol 0,02 %).`
        : `Dissoudre ${activeMass.toFixed(2)} g de ${preset.activeIngredient} dans ${solventG.toFixed(1)} g de phase aqueuse avant filtration clarifiante après 24 h.`,
      formulaLines: [
        {
          name: preset.activeIngredient,
          role: 'Principe actif dissous',
          percentOrSpec: `${input.activePct.toFixed(1)} %`,
          massG: activeMass,
        },
        {
          name: isSirop ? 'Saccharose (Sirop simple 65/35)' : 'Alcool camphré (F.N. VI)',
          role: isSirop ? 'Édulcorant & conservateur osmotique' : 'Cosolvant aromatique',
          percentOrSpec: isSirop ? '65.0 %' : '1.0 %',
          massG: sucroseG,
        },
        {
          name: 'Aqua conservans (Nipagine 0,08 % + Nipasol 0,02 %)',
          role: 'Solvant q.s.p.',
          percentOrSpec: 'q.s.p. 100 %',
          massG: solventG,
        },
      ],
    };
  }

  if (preset.category === 'suppository') {
    const count = Math.max(1, Math.round(input.suppositoryCount));
    const activeUnitG = input.activeDoseMgPerUnit / 1000;
    const f = Math.max(0.15, Math.min(2.0, input.displacementFactorF));
    const moldG = Math.max(0.5, input.moldMassG);

    const effectiveCount = count * overageFactor;
    const activeMassTotal = Number((effectiveCount * activeUnitG).toFixed(2));
    const excipientPerUnit = Math.max(0, moldG - f * activeUnitG);
    const excipientMassTotal = Number((effectiveCount * excipientPerUnit).toFixed(2));
    const totalBatch = Number((activeMassTotal + excipientMassTotal).toFixed(2));
    const activeLoadingPct = Number(((activeUnitG / moldG) * 100).toFixed(1));

    // Course rule (p. 228): 1% dissolved PA lowers melting point by 0.3 °C
    const pfDepression = Number((0.3 * Math.max(0, input.dissolvedActivePct)).toFixed(2));
    const effectivePf = Number((preset.baseMeltingPointC - pfDepression).toFixed(2));
    const isFattyBase = !preset.isPegSuppository && !preset.isOvule;

    const pfTooLow = isFattyBase && effectivePf < 33.0;
    const pfTooHigh = isFattyBase && effectivePf > 36.0;

    const status: GalenicSimResult['status'] =
      excipientPerUnit <= 0.1 || pfTooLow || pfTooHigh
        ? 'non_conforme'
        : activeLoadingPct > 35
          ? 'alerte'
          : 'conforme';

    let formulaLines: GalenicIngredientLine[] = [
      {
        name: preset.activeIngredient,
        role: `${input.activeDoseMgPerUnit} mg / unité`,
        percentOrSpec: `f = ${f.toFixed(2)}`,
        massG: activeMassTotal,
      },
      {
        name: preset.excipientBaseName,
        role: 'Masse d’excipient calculée',
        percentOrSpec: `${excipientPerUnit.toFixed(3)} g / u`,
        massG: excipientMassTotal,
      },
    ];

    if (preset.isOvule) {
      const ov = OVULE_FORMULAS[input.ovulePharmacopeia];
      const gelG = Number(((excipientMassTotal * ov.gelatinPct) / 100).toFixed(2));
      const watG = Number(((excipientMassTotal * ov.waterPct) / 100).toFixed(2));
      const glyG = Number(((excipientMassTotal * ov.glycerinPct) / 100).toFixed(2));
      formulaLines = [
        formulaLines[0],
        {
          name: `Gélatine officinale (${ov.label})`,
          role: 'Agent gélifiant',
          percentOrSpec: `${ov.gelatinPct} % masse`,
          massG: gelG,
        },
        {
          name: 'Glycérol pur',
          role: 'Plastifiant & vecteur',
          percentOrSpec: `${ov.glycerinPct} % masse`,
          massG: glyG,
        },
        {
          name: 'Eau purifiée',
          role: 'Hydratation gélatine',
          percentOrSpec: `${ov.waterPct} % masse`,
          massG: watG,
        },
      ];
    }

    return {
      preset,
      totalBatchWithOverageG: totalBatch,
      activeMassG: activeMassTotal,
      excipientMassG: excipientMassTotal,
      waterPhaseG: preset.isOvule
        ? Number(((excipientMassTotal * OVULE_FORMULAS[input.ovulePharmacopeia].waterPct) / 100).toFixed(2))
        : 0,
      oilPhaseG: isFattyBase ? excipientMassTotal : 0,
      emulsifierLowG: 0,
      emulsifierHighG: 0,
      achievedHlb: 4.0,
      hlbDelta: 0,
      effectiveMeltingPointC: effectivePf,
      estimatedViscosityLabel: preset.isOvule
        ? `Ovules ${OVULE_FORMULAS[input.ovulePharmacopeia].label} · Moule ${moldG.toFixed(1)} g · Désint. ≤ 60 min`
        : preset.isPegSuppository
          ? `PEG hydrosoluble · Dissolution ≤ 60 min · Moule ${moldG.toFixed(1)} g`
          : `PF estimé ${effectivePf.toFixed(1)} °C (Δ = −${pfDepression.toFixed(1)} °C) · Désint. ≤ 30 min`,
      primaryMetricLabel: preset.isOvule ? 'Masse gélatine-glycérine' : 'Excipient calculé',
      primaryMetricValue: `${excipientMassTotal.toFixed(2)} g`,
      secondaryMetricLabel: isFattyBase ? 'Point de fusion final' : 'PA à peser (lot)',
      secondaryMetricValue: isFattyBase
        ? `${effectivePf.toFixed(1)} °C`
        : `${activeMassTotal.toFixed(2)} g`,
      status,
      statusText: pfTooLow
        ? `✖ PF abaissé à ${effectivePf.toFixed(1)} °C (< 33 °C : ramollissement)`
        : excipientPerUnit <= 0.1
          ? '✖ Dose PA incompatible avec la capacité du moule'
          : status === 'conforme'
            ? `● Formule Denoël valide (f = ${f.toFixed(2)} · ${count} u. + ${input.overagePct} %)`
            : '▲ Taux de poudre > 35 % : homogénéiser à la coulée',
      verdictDetail: `M_excipient = ${effectiveCount.toFixed(1)} × (${moldG.toFixed(2)} − ${f.toFixed(2)} × ${activeUnitG.toFixed(3)}) = ${excipientMassTotal.toFixed(2)} g. ${
        isFattyBase && input.dissolvedActivePct > 0
          ? `Dépression de fusion (−0,3 °C × ${input.dissolvedActivePct} % PA dissous) → PF = ${effectivePf.toFixed(1)} °C.`
          : ''
      }`,
      formulaLines,
    };
  }

  // Category: capsule_gel (Capsules 000–5 + Trituration 1/10 + Powders Carr/Hausner)
  const bulkD = Math.max(0.15, Math.min(2.0, input.powderBulkDensityGml || 0.48));
  const tapD = Math.max(bulkD, Math.min(2.5, input.powderTapDensityGml || 0.58));
  const hausnerRatio = Number((tapD / bulkD).toFixed(2));
  const carrIndexPct = Number((((tapD - bulkD) / tapD) * 100).toFixed(1));
  const flowInfo = classifyPowderFlow(carrIndexPct);

  if (preset.capsuleOrGelSubType === 'powder') {
    const sachetCount = Math.max(1, Math.round(input.capsuleCount));
    const effectiveCount = sachetCount * overageFactor;
    const totalBatch = Number((effectiveCount * 27.9).toFixed(2));
    const glucoseG = Number((effectiveCount * 20.0).toFixed(2));
    const naclG = Number((effectiveCount * 3.5).toFixed(2));
    const citrateG = Number((effectiveCount * 2.9).toFixed(2));
    const kclG = Number((effectiveCount * 1.5).toFixed(2));

    const status: GalenicSimResult['status'] = flowInfo.isAcceptable ? 'conforme' : 'alerte';

    return {
      preset,
      totalBatchWithOverageG: totalBatch,
      activeMassG: totalBatch,
      excipientMassG: 0,
      waterPhaseG: 0,
      oilPhaseG: 0,
      emulsifierLowG: 0,
      emulsifierHighG: 0,
      achievedHlb: 12,
      hlbDelta: 0,
      carrIndexPct,
      hausnerRatio,
      flowClassLabel: flowInfo.label,
      estimatedViscosityLabel: `Sachets F.N. VI (27,9 g / L) · Hausner ${hausnerRatio.toFixed(2)}`,
      primaryMetricLabel: 'Indice de Carr',
      primaryMetricValue: `${carrIndexPct.toFixed(1)} %`,
      secondaryMetricLabel: 'Indice de Hausner',
      secondaryMetricValue: `${hausnerRatio.toFixed(2)}`,
      status,
      statusText: flowInfo.isAcceptable
        ? `● Écoulement ${flowInfo.label}`
        : `▲ Écoulement ${flowInfo.label}`,
      verdictDetail: `Mélange géométrique pour ${sachetCount} sachets (+${input.overagePct} % excédent) : reconstituer 1 sachet de 27,9 g dans 1 L d’eau potable.`,
      formulaLines: [
        { name: 'Glucose anhydre', role: 'Substrat cotransport Na⁺/glucose', percentOrSpec: '20,0 g / sachet', massG: glucoseG },
        { name: 'Chlorure de sodium (NaCl)', role: 'Apport sodique', percentOrSpec: '3,5 g / sachet', massG: naclG },
        { name: 'Citrate trisodique · 2H₂O', role: 'Correction acidose', percentOrSpec: '2,9 g / sachet', massG: citrateG },
        { name: 'Chlorure de potassium (KCl)', role: 'Apport potassique (tamis initial)', percentOrSpec: '1,5 g / sachet', massG: kclG },
      ],
    };
  }

  const count = Math.max(1, Math.round(input.capsuleCount));
  const effectiveCount = count * overageFactor;
  const activeUnitG = input.activeDoseMgPerUnit / 1000;
  const activeMassTotal = Number((effectiveCount * activeUnitG).toFixed(3));
  const activeMassTotalMg = activeMassTotal * 1000;
  // Course rule (p. 141): total weighed active mass < 100 mg requires 1/10 geometric trituration
  const triturationRequired = activeMassTotalMg < 100;

  const capVolMl = CAPSULE_VOLUME_ML[input.capsuleSize];
  const activeVolPerCapMl = activeUnitG / Math.max(0.2, tapD);
  const diluentVolPerCapMl = Math.max(0, capVolMl - activeVolPerCapMl);
  const diluentMassTotal = Number((effectiveCount * diluentVolPerCapMl * 0.55).toFixed(2));
  const lubMassTotal = Number(((activeMassTotal + diluentMassTotal) * 0.005).toFixed(2));
  const totalBatch = Number((activeMassTotal + diluentMassTotal + lubMassTotal).toFixed(2));

  const fitsCapsule = activeVolPerCapMl <= capVolMl;
  const status: GalenicSimResult['status'] = !fitsCapsule
    ? 'non_conforme'
    : !flowInfo.isAcceptable || activeVolPerCapMl > capVolMl * 0.9
      ? 'alerte'
      : 'conforme';

  const triturationMassG = Number((activeMassTotal * 10).toFixed(3));

  return {
    preset,
    totalBatchWithOverageG: totalBatch,
    activeMassG: Number(activeMassTotal.toFixed(2)),
    excipientMassG: Number((diluentMassTotal + lubMassTotal).toFixed(2)),
    waterPhaseG: 0,
    oilPhaseG: 0,
    emulsifierLowG: 0,
    emulsifierHighG: 0,
    achievedHlb: 12,
    hlbDelta: 0,
    triturationRequired,
    carrIndexPct,
    hausnerRatio,
    flowClassLabel: flowInfo.label,
    estimatedViscosityLabel: `Gélule n° ${input.capsuleSize} (${capVolMl.toFixed(2)} mL) · Carr ${carrIndexPct.toFixed(1)} % (${flowInfo.label})`,
    primaryMetricLabel: 'Volume PA / gélule',
    primaryMetricValue: `${activeVolPerCapMl.toFixed(2)} / ${capVolMl.toFixed(2)} mL`,
    secondaryMetricLabel: 'Diluant q.s.p.',
    secondaryMetricValue: `${diluentMassTotal.toFixed(2)} g`,
    status,
    statusText: !fitsCapsule
      ? `✖ Volume PA (${activeVolPerCapMl.toFixed(2)} mL) > capacité n° ${input.capsuleSize}`
      : triturationRequired
        ? `● Taille ${input.capsuleSize} adaptée · Trituration 1/10 requise (< 100 mg)`
        : status === 'alerte'
          ? `▲ Écoulement ${flowInfo.label} · Ajouter silice/talc`
          : `● Taille ${input.capsuleSize} adaptée (${count} gélules · Carr ${carrIndexPct.toFixed(0)} %)`,
    verdictDetail: !fitsCapsule
      ? `Choisissez une taille supérieure (ex: 0, 0el, 00 ou 000) ou réduisez la dose unitaire.`
      : triturationRequired
        ? `Masse totale de PA = ${activeMassTotalMg.toFixed(1)} mg (< 100 mg seuil de précision balance) : utiliser ${triturationMassG.toFixed(2)} g de trituration au 1/10 (lactose) puis compléter à ${diluentMassTotal.toFixed(2)} g.`
        : `Compléter les ${effectiveCount.toFixed(1)} gélules avec ${diluentMassTotal.toFixed(2)} g de diluant et ${lubMassTotal.toFixed(2)} g de stéarate Mg. Indice de Hausner = ${hausnerRatio.toFixed(2)}.`,
    formulaLines: [
      {
        name: triturationRequired
          ? `${preset.activeIngredient} (via trituration 1/10)`
          : preset.activeIngredient,
        role: `${input.activeDoseMgPerUnit} mg / gélule`,
        percentOrSpec: `${activeVolPerCapMl.toFixed(2)} mL`,
        massG: Number(activeMassTotal.toFixed(2)),
      },
      {
        name: 'Lactose / Cellulose microcristalline',
        role: triturationRequired
          ? 'Diluant géométrique (incl. trituration)'
          : 'Diluant q.s.p. volume',
        percentOrSpec: `${diluentVolPerCapMl.toFixed(2)} mL/u`,
        massG: diluentMassTotal,
      },
      {
        name: 'Stéarate de magnésium',
        role: 'Lubrifiant d’écoulement (0,5 %)',
        percentOrSpec: '0.5 %',
        massG: lubMassTotal,
      },
    ],
  };
}

// ---------- Syllabus Tool 1: Davies HLB Group Method & ATLAS Required HLB ----------

export interface DaviesInput {
  sulfateNaCount: number; // +38.7
  cooNaCount: number; // +19.1
  esterSorbitanCount: number; // +6.8
  esterFreeCount: number; // +2.4
  ohFreeCount: number; // +1.9
  eoUnitCount: number; // -(CH2CH2O)- = +0.33
  lipophilicCarbons: number; // -0.475 per CH2/CH3
}

export function computeDaviesHlb(d: DaviesInput): {
  hlb: number;
  sumHydrophilic: number;
  sumLipophilic: number;
  classification: string;
} {
  const sumH = Number(
    (
      d.sulfateNaCount * 38.7 +
      d.cooNaCount * 19.1 +
      d.esterSorbitanCount * 6.8 +
      d.esterFreeCount * 2.4 +
      d.ohFreeCount * 1.9 +
      d.eoUnitCount * 0.33
    ).toFixed(2)
  );
  const sumL = Number((d.lipophilicCarbons * 0.475).toFixed(2));
  const hlb = Number((7 + sumH - sumL).toFixed(2));

  let classification = 'Antimoussant (1–3)';
  if (hlb >= 15) classification = 'Solubilisant / Détergent (≥ 15)';
  else if (hlb >= 13) classification = 'Détergent (13–15)';
  else if (hlb >= 8) classification = 'Émulsifiant H/E (8–18)';
  else if (hlb >= 7) classification = 'Agent mouillant (7–9)';
  else if (hlb >= 3) classification = 'Émulsifiant E/H (3–6)';

  return { hlb, sumHydrophilic: sumH, sumLipophilic: sumL, classification };
}

export interface AtlasOilIngredient {
  id: string;
  name: string;
  hlbRequiredHE: number;
  hlbRequiredEH: number;
}

export const ATLAS_OIL_TABLE: AtlasOilIngredient[] = [
  { id: 'stearic_acid', name: 'Acide stéarique', hlbRequiredHE: 15.0, hlbRequiredEH: 6.0 },
  { id: 'cetyl_alcohol', name: 'Alcool cétylique', hlbRequiredHE: 15.0, hlbRequiredEH: 4.5 },
  { id: 'beeswax', name: 'Cire d’abeille', hlbRequiredHE: 10.5, hlbRequiredEH: 5.0 },
  { id: 'lanolin', name: 'Lanoline anhydre', hlbRequiredHE: 12.0, hlbRequiredEH: 8.0 },
  { id: 'paraffin_liq', name: 'Paraffine liquide', hlbRequiredHE: 10.5, hlbRequiredEH: 4.0 },
  { id: 'vaseline', name: 'Vaseline blanche', hlbRequiredHE: 7.5, hlbRequiredEH: 4.0 },
  { id: 'castor_oil', name: 'Huile de ricin', hlbRequiredHE: 14.0, hlbRequiredEH: 6.0 },
];

// ---------- Syllabus Tool 2: Pediatric Posology & Fick Percutaneous Diffusion ----------

export interface PediatricDoseResult {
  weightRuleMg: number;
  clarkeSurfaceMg: number;
  youngAgeMg: number;
  tsp3Ml: number;
  dessert5Ml: number;
  tbsp15Ml: number;
}

export function computePediatricDose(
  adultDoseMg: number,
  ageYears: number,
  weightKg: number,
  solutionConcMgMl = 25
): PediatricDoseResult {
  const w = Math.max(2, Math.min(100, weightKg));
  const a = Math.max(0.5, Math.min(18, ageYears));
  const weightRuleMg = Number((adultDoseMg * (w / 70)).toFixed(1));
  // Clarke surface-area approximation: P^(2/3) / 70^(2/3)
  const clarkeSurfaceMg = Number(
    (adultDoseMg * (Math.pow(w, 2 / 3) / Math.pow(70, 2 / 3))).toFixed(1)
  );
  const youngAgeMg = Number((adultDoseMg * (a / (a + 12))).toFixed(1));

  const volMl = clarkeSurfaceMg / Math.max(0.1, solutionConcMgMl);
  return {
    weightRuleMg,
    clarkeSurfaceMg,
    youngAgeMg,
    tsp3Ml: Number((volMl / 3).toFixed(2)),
    dessert5Ml: Number((volMl / 5).toFixed(2)),
    tbsp15Ml: Number((volMl / 15).toFixed(2)),
  };
}

export function computeFickPercutaneousFlux(params: {
  partitionCoeffK: number;
  vehicleConcMgMl: number;
  diffusivityCm2S: number; // typical 1e-8 to 1e-6
  areaCm2: number;
  thicknessUm: number; // stratum corneum ~ 15-20 µm
}): { fluxUgPerHour: number; fluxUgCm2Hour: number } {
  const hCm = Math.max(1, params.thicknessUm) * 1e-4;
  // dQ/dt (mg/s) = K * Cv(mg/cm3) * Ds(cm2/s) * A(cm2) / h(cm)
  const fluxMgPerSec =
    (params.partitionCoeffK *
      params.vehicleConcMgMl *
      params.diffusivityCm2S *
      params.areaCm2) /
    hCm;
  const fluxUgPerHour = Number((fluxMgPerSec * 1000 * 3600).toFixed(2));
  const fluxUgCm2Hour = Number((fluxUgPerHour / Math.max(0.1, params.areaCm2)).toFixed(2));
  return { fluxUgPerHour, fluxUgCm2Hour };
}

export const PHARMACOPEIA_CONSERVATION_TEMPS = [
  { label: 'Congélateur', range: '≤ −15 °C', note: 'Vaccins / produits thermolabiles' },
  { label: 'Réfrigérateur', range: '2 °C à 8 °C', note: 'Collyres, insulines, antibiotiques reconstitués' },
  { label: 'Endroit frais', range: '8 °C à 15 °C', note: 'Ovules gélatine-glycérine, suppositoires' },
  { label: 'Température ambiante', range: '15 °C à 25 °C', note: 'Majorité des comprimés, gélules, pommades' },
];
