import type { KineticsParams, KineticsPoint, ReactionOrder, StabilityPreset } from './types';

export const STABILITY_PRESETS: StabilityPreset[] = [
  {
    id: 'aspirin_solution',
    name: 'Aspirine (Hydrolyse ester)',
    galenicForm: 'Solution hydro-alcoolique',
    order: 1,
    c0: 10.0,
    kRef25: 0.012, // day^-1
    eaKjMol: 68.5,
    optimalPh: 2.5,
    phSensitivity: 0.35,
    specThresholdPct: 90,
  },
  {
    id: 'amoxicillin_susp',
    name: 'Amoxicilline (Suspension pédiatrique)',
    galenicForm: 'Suspension reconstituée 250 mg/5 mL',
    order: 0,
    c0: 50.0,
    kRef25: 0.38, // mg/(mL·day)
    eaKjMol: 82.0,
    optimalPh: 6.0,
    phSensitivity: 0.42,
    specThresholdPct: 90,
  },
  {
    id: 'penicillin_g',
    name: 'Pénicilline G (Ouverture β-lactame)',
    galenicForm: 'Solution injectable reconstituée',
    order: 1,
    c0: 25.0,
    kRef25: 0.045, // day^-1
    eaKjMol: 76.0,
    optimalPh: 6.5,
    phSensitivity: 0.55,
    specThresholdPct: 90,
  },
  {
    id: 'ascorbic_acid',
    name: 'Acide ascorbique (Oxydation)',
    galenicForm: 'Ampoule buvable',
    order: 2,
    c0: 20.0,
    kRef25: 0.00045, // mL/(mg·day)
    eaKjMol: 58.0,
    optimalPh: 4.0,
    phSensitivity: 0.28,
    specThresholdPct: 90,
  },
];

const R_KJ_MOL_K = 0.0083144626; // kJ/(mol·K)
const T_REF_K = 298.15; // 25°C

export function getStabilityPresetById(
  id: string,
  customPresets: StabilityPreset[] = []
): StabilityPreset {
  return (
    customPresets.find((p) => p.id === id) ??
    STABILITY_PRESETS.find((p) => p.id === id) ??
    STABILITY_PRESETS[0]
  );
}

export function computeArrheniusK(
  kRef25: number,
  eaKjMol: number,
  temperatureC: number,
  ph: number,
  optimalPh: number,
  phSensitivity: number
): number {
  const tK = temperatureC + 273.15;
  const arrheniusFactor = Math.exp((-eaKjMol / R_KJ_MOL_K) * (1 / tK - 1 / T_REF_K));
  // Acid/base catalyzed U-shaped pH rate profile around optimal pH
  const phDelta = Math.abs(ph - optimalPh);
  const phFactor = Math.exp(phSensitivity * phDelta);
  return kRef25 * arrheniusFactor * phFactor;
}

export function concentrationAtDay(
  order: ReactionOrder,
  c0: number,
  k: number,
  day: number
): number {
  if (order === 0) {
    return Math.max(0, c0 - k * day);
  }
  if (order === 1) {
    return c0 * Math.exp(-k * day);
  }
  // Order 2: 1/C = 1/C0 + k*t
  return c0 / (1 + c0 * k * day);
}

export function computeShelfLifeT90(
  order: ReactionOrder,
  c0: number,
  k: number,
  specThresholdPct = 90
): number {
  const frac = Math.min(0.99, Math.max(0.5, specThresholdPct / 100));
  if (k <= 1e-12) return Infinity;
  if (order === 0) {
    return ((1 - frac) * c0) / k;
  }
  if (order === 1) {
    return -Math.log(frac) / k;
  }
  // Order 2: t = (1/frac - 1) / (k * c0)
  return (1 / frac - 1) / (k * c0);
}

export function computeHalfLife(order: ReactionOrder, c0: number, k: number): number {
  if (k <= 1e-12) return Infinity;
  if (order === 0) return c0 / (2 * k);
  if (order === 1) return Math.LN2 / k;
  return 1 / (k * c0);
}

export function simulateStabilityKinetics(
  params: KineticsParams,
  customPresets: StabilityPreset[] = []
): {
  points: KineticsPoint[];
  kCurrent: number;
  kRef25: number;
  t90Days: number;
  t90RefDays: number;
  halfLifeDays: number;
  arrheniusPoints: { invT: number; tempC: number; lnK: number }[];
} {
  const preset = getStabilityPresetById(params.presetId, customPresets);
  const kRef25 = computeArrheniusK(
    preset.kRef25,
    params.eaKjMol,
    25,
    preset.optimalPh,
    preset.optimalPh,
    preset.phSensitivity
  );
  const kCurrent = computeArrheniusK(
    preset.kRef25,
    params.eaKjMol,
    params.temperatureC,
    params.ph,
    preset.optimalPh,
    preset.phSensitivity
  );

  const steps = 120;
  const points: KineticsPoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const day = (params.horizonDays * i) / steps;
    const concCurrent = concentrationAtDay(params.order, params.c0, kCurrent, day);
    const concRef25 = concentrationAtDay(params.order, params.c0, kRef25, day);
    points.push({
      day,
      concCurrent,
      pctCurrent: (concCurrent / params.c0) * 100,
      concRef25,
      pctRef25: (concRef25 / params.c0) * 100,
    });
  }

  const t90Days = computeShelfLifeT90(params.order, params.c0, kCurrent, params.specThresholdPct);
  const t90RefDays = computeShelfLifeT90(params.order, params.c0, kRef25, params.specThresholdPct);
  const halfLifeDays = computeHalfLife(params.order, params.c0, kCurrent);

  const temps = [4, 15, 25, 30, 40, 50, 60];
  const arrheniusPoints = temps.map((tempC) => {
    const k = computeArrheniusK(
      preset.kRef25,
      params.eaKjMol,
      tempC,
      params.ph,
      preset.optimalPh,
      preset.phSensitivity
    );
    return {
      tempC,
      invT: 1000 / (tempC + 273.15),
      lnK: Math.log(Math.max(1e-12, k)),
    };
  });

  return {
    points,
    kCurrent,
    kRef25,
    t90Days,
    t90RefDays,
    halfLifeDays,
    arrheniusPoints,
  };
}
