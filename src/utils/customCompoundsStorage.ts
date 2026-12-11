import type {
  CalibrationPreset,
  CapillaryEpPreset,
  FtirPeakSpec,
  HplcGcPreset,
  KohlrauschIon,
  TlcPreset,
  UvPharmaPreset,
} from '../sim/analyticalInstrumental';
import type {
  AminoAcidSpec,
  CarbohydrateSpec,
  EnzymePreset,
  MetabolicPathwaySpec,
  NucleicPreset,
} from '../sim/biochemistry';
import type { GalenicFormPreset } from '../sim/galenic';
import type { AnalyticalSolutionPreset } from '../sim/solutions';
import type {
  FormulationMolecule,
  PkDrugPreset,
  StabilityPreset,
} from '../sim/types';

export interface CustomFtirMolecule {
  id: string;
  label: string;
  formula: string;
  summary: string;
  peaks: FtirPeakSpec[];
}

export interface CustomCompoundsStore {
  pk: PkDrugPreset[];
  kinetics: StabilityPreset[];
  formulation: FormulationMolecule[];
  solutions: AnalyticalSolutionPreset[];
  galenic: GalenicFormPreset[];
  biochemEnzymes: EnzymePreset[];
  biochemAminoAcids: AminoAcidSpec[];
  biochemCarbs: CarbohydrateSpec[];
  biochemPathways: MetabolicPathwaySpec[];
  biochemNucleic: NucleicPreset[];
  instrHplc: HplcGcPreset[];
  instrTlc: TlcPreset[];
  instrIons: KohlrauschIon[];
  instrCalib: CalibrationPreset[];
  instrCe: CapillaryEpPreset[];
  instrUv: UvPharmaPreset[];
  instrFtir: CustomFtirMolecule[];
}

export const CUSTOM_COMPOUNDS_STORAGE_KEY = 'pharmachimie_custom_compounds_v1';

function getScopedStorageKey(userScope?: string): string {
  const safeScope = (userScope ?? 'guest').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'guest';
  return `pharmachimie_custom_compounds_v2_${safeScope}`;
}

export function createEmptyCustomCompoundsStore(): CustomCompoundsStore {
  return {
    pk: [],
    kinetics: [],
    formulation: [],
    solutions: [],
    galenic: [],
    biochemEnzymes: [],
    biochemAminoAcids: [],
    biochemCarbs: [],
    biochemPathways: [],
    biochemNucleic: [],
    instrHplc: [],
    instrTlc: [],
    instrIons: [],
    instrCalib: [],
    instrCe: [],
    instrUv: [],
    instrFtir: [],
  };
}

function safeArray<T>(val: unknown, isValid: (x: unknown) => x is T): T[] {
  if (!Array.isArray(val)) return [];
  return val.filter(isValid).slice(0, 40);
}

function hasIdAndName(x: unknown, nameField: string = 'name'): x is Record<string, unknown> {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return false;
  const r = x as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    r.id.length > 0 &&
    r.id.length <= 80 &&
    typeof r[nameField] === 'string' &&
    (r[nameField] as string).trim().length > 0
  );
}

export function loadCustomCompoundsStore(userScope?: string): CustomCompoundsStore {
  const empty = createEmptyCustomCompoundsStore();
  try {
    const scopedKey = getScopedStorageKey(userScope);
    let raw = window.localStorage.getItem(scopedKey);
    if (!raw && userScope) {
      const legacy = window.localStorage.getItem(CUSTOM_COMPOUNDS_STORAGE_KEY);
      if (legacy) {
        raw = legacy;
        window.localStorage.setItem(scopedKey, legacy);
        window.localStorage.removeItem(CUSTOM_COMPOUNDS_STORAGE_KEY);
      }
    }
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return empty;

    return {
      pk: safeArray<PkDrugPreset>(parsed.pk, (x): x is PkDrugPreset => hasIdAndName(x)),
      kinetics: safeArray<StabilityPreset>(parsed.kinetics, (x): x is StabilityPreset => hasIdAndName(x)),
      formulation: safeArray<FormulationMolecule>(parsed.formulation, (x): x is FormulationMolecule =>
        hasIdAndName(x)
      ),
      solutions: safeArray<AnalyticalSolutionPreset>(
        parsed.solutions,
        (x): x is AnalyticalSolutionPreset => hasIdAndName(x)
      ),
      galenic: safeArray<GalenicFormPreset>(parsed.galenic, (x): x is GalenicFormPreset =>
        hasIdAndName(x)
      ),
      biochemEnzymes: safeArray<EnzymePreset>(parsed.biochemEnzymes, (x): x is EnzymePreset =>
        hasIdAndName(x)
      ),
      biochemAminoAcids: safeArray<AminoAcidSpec>(parsed.biochemAminoAcids, (x): x is AminoAcidSpec =>
        hasIdAndName(x)
      ),
      biochemCarbs: safeArray<CarbohydrateSpec>(parsed.biochemCarbs, (x): x is CarbohydrateSpec =>
        hasIdAndName(x)
      ),
      biochemPathways: safeArray<MetabolicPathwaySpec>(
        parsed.biochemPathways,
        (x): x is MetabolicPathwaySpec => hasIdAndName(x)
      ),
      biochemNucleic: safeArray<NucleicPreset>(parsed.biochemNucleic, (x): x is NucleicPreset =>
        hasIdAndName(x)
      ),
      instrHplc: safeArray<HplcGcPreset>(parsed.instrHplc, (x): x is HplcGcPreset =>
        hasIdAndName(x, 'label')
      ),
      instrTlc: safeArray<TlcPreset>(parsed.instrTlc, (x): x is TlcPreset =>
        hasIdAndName(x, 'label')
      ),
      instrIons: safeArray<KohlrauschIon>(parsed.instrIons, (x): x is KohlrauschIon =>
        hasIdAndName(x)
      ),
      instrCalib: safeArray<CalibrationPreset>(parsed.instrCalib, (x): x is CalibrationPreset =>
        hasIdAndName(x, 'label')
      ),
      instrCe: safeArray<CapillaryEpPreset>(parsed.instrCe, (x): x is CapillaryEpPreset =>
        hasIdAndName(x, 'label')
      ),
      instrUv: safeArray<UvPharmaPreset>(parsed.instrUv, (x): x is UvPharmaPreset =>
        hasIdAndName(x, 'label')
      ),
      instrFtir: safeArray<CustomFtirMolecule>(parsed.instrFtir, (x): x is CustomFtirMolecule =>
        hasIdAndName(x, 'label')
      ),
    };
  } catch {
    return empty;
  }
}

export function saveCustomCompoundsStore(store: CustomCompoundsStore, userScope?: string): void {
  try {
    window.localStorage.setItem(getScopedStorageKey(userScope), JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}
