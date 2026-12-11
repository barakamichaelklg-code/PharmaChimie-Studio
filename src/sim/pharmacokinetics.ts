import type { PkDrugPreset, PkMetrics, PkParams, PkPoint } from './types';

export const PK_DRUG_PRESETS: PkDrugPreset[] = [
  {
    id: 'paracetamol_pk',
    name: 'Paracétamol (VO)',
    therapeuticClass: 'Antalgique / Antipyrétique',
    route: 'oral',
    doseMg: 1000,
    intervalH: 6,
    bioavailability: 0.88,
    ka: 1.8,
    vd: 65,
    clearance: 18,
    cme: 5,
    cmt: 25,
    renalFraction: 0.05,
  },
  {
    id: 'amoxicillin_pk',
    name: 'Amoxicilline (VO)',
    therapeuticClass: 'Antibiotique β-lactamine',
    route: 'oral',
    doseMg: 500,
    intervalH: 8,
    bioavailability: 0.85,
    ka: 1.5,
    vd: 21,
    clearance: 12.5,
    cme: 4,
    cmt: 32,
    renalFraction: 0.75,
  },
  {
    id: 'theophylline_pk',
    name: 'Théophylline (Marge étroite)',
    therapeuticClass: 'Bronchodilatateur',
    route: 'oral',
    doseMg: 450,
    intervalH: 12,
    bioavailability: 0.96,
    ka: 1.1,
    vd: 35,
    clearance: 2.8,
    cme: 10,
    cmt: 20,
    renalFraction: 0.15,
  },
  {
    id: 'vancomycin_pk',
    name: 'Vancomycine (IV Bolus)',
    therapeuticClass: 'Glycopeptide hospitalier',
    route: 'iv_bolus',
    doseMg: 1000,
    intervalH: 12,
    bioavailability: 1.0,
    ka: 3.0,
    vd: 45,
    clearance: 4.8,
    cme: 10,
    cmt: 30,
    renalFraction: 0.9,
  },
  {
    id: 'digoxin_pk',
    name: 'Digoxine (Marge très étroite)',
    therapeuticClass: 'Glucoside cardiotonique',
    route: 'oral',
    doseMg: 0.25,
    intervalH: 24,
    bioavailability: 0.75,
    ka: 1.3,
    vd: 420,
    clearance: 7.5,
    cme: 0.0005,
    cmt: 0.002,
    renalFraction: 0.75,
  },
];

export function getPkPresetById(
  id: string,
  customPresets: PkDrugPreset[] = []
): PkDrugPreset {
  return (
    customPresets.find((p) => p.id === id) ??
    PK_DRUG_PRESETS.find((p) => p.id === id) ??
    PK_DRUG_PRESETS[0]
  );
}

/**
 * Computes 1-compartment pharmacokinetic profile using superposition for multi-dose regimens.
 * Handles oral (Bateman) and IV bolus routes, plus renal clearance adjustment.
 */
export function simulatePharmacokinetics(
  params: PkParams,
  customPresets: PkDrugPreset[] = []
): {
  points: PkPoint[];
  metrics: PkMetrics;
} {
  const preset = getPkPresetById(params.drugId, customPresets);
  const renalScale = Math.max(0.1, params.renalFunctionPct / 100);
  const effectiveClearance =
    params.clearance * (1 - preset.renalFraction + preset.renalFraction * renalScale);
  const ke = Math.max(0.002, effectiveClearance / Math.max(1, params.vd));
  const halfLifeH = Math.LN2 / ke;

  // Avoid exact ka === ke singularity in Bateman formula
  const kaEff = Math.abs(params.ka - ke) < 1e-4 ? params.ka + 1e-3 : params.ka;
  const fEff = params.route === 'iv_bolus' ? 1.0 : params.bioavailability;

  const doseTimes: number[] = [0];
  if (params.multiDose && params.intervalH > 0) {
    for (let td = params.intervalH; td < params.durationH - 1e-6; td += params.intervalH) {
      doseTimes.push(td);
    }
  }

  const steps = 240;
  const dt = params.durationH / steps;
  const points: PkPoint[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = Number((i * dt).toFixed(3));
    let conc = 0;
    let gutMassMg = 0;

    for (const td of doseTimes) {
      if (t < td) continue;
      const tau = t - td;
      if (params.route === 'iv_bolus') {
        conc += (params.doseMg / params.vd) * Math.exp(-ke * tau);
      } else {
        const cSingle =
          ((fEff * params.doseMg * kaEff) / (params.vd * (kaEff - ke))) *
          (Math.exp(-ke * tau) - Math.exp(-kaEff * tau));
        conc += Math.max(0, cSingle);
        gutMassMg += fEff * params.doseMg * Math.exp(-kaEff * tau);
      }
    }

    const plasmaMassMg = conc * params.vd;
    const totalBioavailableDelivered = doseTimes.filter((td) => td <= t).length * fEff * params.doseMg;
    const eliminatedMassMg = Math.max(0, totalBioavailableDelivered - gutMassMg - plasmaMassMg);

    points.push({
      t,
      conc,
      gutMassMg,
      plasmaMassMg,
      eliminatedMassMg,
    });
  }

  let cMax = 0;
  let tMax = 0;
  let inWindowCount = 0;
  let aucTrap = 0;

  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    if (pt.conc > cMax) {
      cMax = pt.conc;
      tMax = pt.t;
    }
    if (pt.conc >= params.cme && pt.conc <= params.cmt) {
      inWindowCount++;
    }
    if (i > 0) {
      aucTrap += 0.5 * (points[i - 1].conc + pt.conc) * (pt.t - points[i - 1].t);
    }
  }

  // Theoretical AUC_inf for single dose, or AUC over duration for multi-dose
  const aucTotal = params.multiDose
    ? aucTrap
    : (fEff * params.doseMg) / Math.max(0.01, effectiveClearance);

  // Steady-state trough / average for multi-dose
  const lastIntervalStart = Math.max(0, params.durationH - params.intervalH);
  const steadyPoints = points.filter((p) => p.t >= lastIntervalStart);
  const cMinSteady = steadyPoints.length
    ? Math.min(...steadyPoints.map((p) => p.conc))
    : 0;
  const cAvgSteady = params.multiDose
    ? (fEff * params.doseMg) / (effectiveClearance * Math.max(1, params.intervalH))
    : aucTotal / Math.max(1, params.durationH);

  const timeInWindowPct = (inWindowCount / points.length) * 100;

  let status: PkMetrics['status'] = 'nominal';
  if (cMax > params.cmt) {
    status = 'toxic';
  } else if (cMax < params.cme) {
    status = 'subtherapeutic';
  } else if (timeInWindowPct < 35) {
    status = 'narrow_margin';
  }

  return {
    points,
    metrics: {
      ke,
      effectiveClearance,
      halfLifeH,
      cMax,
      tMax,
      cMinSteady,
      cAvgSteady,
      aucTotal,
      timeInWindowPct,
      status,
    },
  };
}
