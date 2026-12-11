import type { DrugAssaySpec, MoleculeAcidBaseType } from '../sim/types';

export const CUSTOM_DRUGS_STORAGE_KEY = 'pharmachimie_custom_drugs_v1';

function getScopedDrugStorageKey(userScope?: string): string {
  const safeScope = (userScope ?? 'guest').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'guest';
  return `pharmachimie_custom_drugs_v2_${safeScope}`;
}

const VALID_TYPES: ReadonlySet<MoleculeAcidBaseType> = new Set([
  'weak_acid',
  'weak_base',
  'ampholyte',
]);

function isValidDrugItem(item: unknown): item is DrugAssaySpec {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  const d = item as Record<string, unknown>;
  return (
    typeof d.id === 'string' &&
    d.id.length > 0 &&
    d.id.length <= 80 &&
    typeof d.specialtyName === 'string' &&
    d.specialtyName.trim().length > 0 &&
    typeof d.activeIngredient === 'string' &&
    typeof d.type === 'string' &&
    VALID_TYPES.has(d.type as MoleculeAcidBaseType) &&
    typeof d.pKa1 === 'number' &&
    Number.isFinite(d.pKa1) &&
    typeof d.molarMass === 'number' &&
    Number.isFinite(d.molarMass) &&
    d.molarMass > 0 &&
    typeof d.labeledActiveMg === 'number' &&
    Number.isFinite(d.labeledActiveMg) &&
    d.labeledActiveMg > 0
  );
}

export function loadSavedCustomDrugs(userScope?: string): DrugAssaySpec[] {
  try {
    const scopedKey = getScopedDrugStorageKey(userScope);
    let raw = window.localStorage.getItem(scopedKey);
    if (!raw && userScope) {
      const legacy = window.localStorage.getItem(CUSTOM_DRUGS_STORAGE_KEY);
      if (legacy) {
        raw = legacy;
        window.localStorage.setItem(scopedKey, legacy);
        window.localStorage.removeItem(CUSTOM_DRUGS_STORAGE_KEY);
      }
    }
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidDrugItem).slice(0, 50).map((d) => ({
      ...d,
      specialtyName: d.specialtyName.trim().slice(0, 120),
      activeIngredient: d.activeIngredient.trim().slice(0, 120),
      formula: typeof d.formula === 'string' ? d.formula.slice(0, 60) : 'CₓHᵧN₂O',
      therapeuticClass:
        typeof d.therapeuticClass === 'string'
          ? d.therapeuticClass.slice(0, 120)
          : 'Spécialité pharmaceutique',
      expectedPurityMinPct:
        typeof d.expectedPurityMinPct === 'number' && Number.isFinite(d.expectedPurityMinPct)
          ? d.expectedPurityMinPct
          : 95,
      expectedPurityMaxPct:
        typeof d.expectedPurityMaxPct === 'number' && Number.isFinite(d.expectedPurityMaxPct)
          ? d.expectedPurityMaxPct
          : 105,
      isCustom: true,
    }));
  } catch {
    return [];
  }
}

export function saveCustomDrugs(drugs: DrugAssaySpec[], userScope?: string): void {
  try {
    window.localStorage.setItem(
      getScopedDrugStorageKey(userScope),
      JSON.stringify(drugs.slice(0, 50))
    );
  } catch {
    // Ignore storage quota errors
  }
}
