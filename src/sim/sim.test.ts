import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePurityAssay,
  computeSpeciation,
  computeTitrationCurve,
  drugAssayToTitrationMolecule,
  getIndicatorSolutionColor,
  getMoleculeById,
  PRESET_DRUG_ASSAYS,
  solveTitrationPh,
} from './titration';
import { simulatePharmacokinetics } from './pharmacokinetics';
import { simulateStabilityKinetics } from './kinetics';
import { evaluateFormulation, FORMULATION_PRESETS } from './formulation';
import { formatNotebookCsv, SEED_NOTEBOOK_ENTRIES } from './storage';
import {
  assertValidCellRange,
  assertValidSpreadsheetId,
  notebookEntriesToSheetRows,
  parseSheetRowsToNotebookEntries,
} from '../services/googleSheets';
import { resolveFirebaseConfig } from '../utils/firebaseConfig';
import {
  EXPERIMENT_LIMITS,
  sanitizeExperimentId,
  sanitizeExperimentPayload,
} from '../services/experimentValidation';
import {
  CAPSULE_VOLUME_ML,
  checkGalenicCompatibility,
  computeDaviesHlb,
  computeFickPercutaneousFlux,
  computeGalenicPreparation,
  computePediatricDose,
  createDefaultGalenicInput,
} from './galenic';
import {
  computeSolutionPreparation,
  createDefaultSolutionInput,
} from './solutions';
import {
  AMINO_ACIDS_20,
  analyzeNucleicSequence,
  analyzePeptideSequence,
  computeAminoAcidState,
  computeBioenergetics,
  computeCarbohydrateMutarotation,
  computeEnergyCharge,
  computeEnzymology,
  computeHemoglobinBinding,
  computeMembraneLipids,
  computePhysioBloodGas,
  createDefaultBiochemistryInput,
} from './biochemistry';
import {
  CALIBRATION_PRESETS,
  computeBatchPartitionK,
  computeBeerLambert,
  computeBeerLambertCalibrationCurve,
  computeBeerLambertFromConc,
  computeCalibrationRegression,
  computeCapillaryElectrophoresis,
  computeChromatographyMetrics,
  computeConductivityResponse,
  computeStandardAddition,
  computeTlcMetrics,
  createDefaultInstrumentalInput,
  evaluateUvVisAtWavelength,
  generateFtirSpectrum,
  generateUvVisSpectrum,
  getUvVisBandInfo,
  UV_PHARMA_PRESETS,
} from './analyticalInstrumental';
import { createAdminSecurityController } from '../server/adminSecurity';
import {
  CHART_PALETTE_PRESETS,
  DEFAULT_CHART_PALETTE_SETTINGS,
  getChartAxisTokens,
  getChartContrastRatio,
  normalizeHexColor,
  sanitizeChartPaletteSettings,
} from '../utils/chartPalette';

test('titration solver yields pH ~ pKa at half-equivalence for weak acid', () => {
  const aspirin = getMoleculeById('aspirin');
  const pH = solveTitrationPh(aspirin, 0.1, 20, 0.1, 10, 25);
  assert.ok(Math.abs(pH - aspirin.pKa1) < 0.08, `Expected pH near ${aspirin.pKa1}, got ${pH}`);
});

test('titration solver yields alkaline pH at equivalence for weak acid + NaOH', () => {
  const aspirin = getMoleculeById('aspirin');
  const pH = solveTitrationPh(aspirin, 0.1, 20, 0.1, 20, 25);
  assert.ok(pH > 7.5 && pH < 9.0, `Expected equivalence pH ~8.1, got ${pH}`);
});

test('weak base titration starts basic and drops upon HCl addition', () => {
  const lidocaine = getMoleculeById('lidocaine');
  const phStart = solveTitrationPh(lidocaine, 0.1, 20, 0.1, 0, 25);
  const phPastEq = solveTitrationPh(lidocaine, 0.1, 20, 0.1, 25, 25);
  assert.ok(phStart > 9.5, `Expected lidocaine start pH > 9.5, got ${phStart}`);
  assert.ok(phPastEq < 3.0, `Expected lidocaine past-eq pH < 3.0, got ${phPastEq}`);
});

test('speciation fractions sum to 1 for ampholyte', () => {
  const amox = getMoleculeById('amoxicillin');
  const spec = computeSpeciation(amox, 5.0);
  const sum = spec.alpha0 + spec.alpha1 + (spec.alpha2 ?? 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
});

test('indicator color transitions across pH thresholds', () => {
  const acid = getIndicatorSolutionColor('phenolphthalein', 4.0);
  const base = getIndicatorSolutionColor('phenolphthalein', 11.0);
  assert.notEqual(acid.color, base.color);
  assert.ok(acid.zoneLabel.includes('Incolore'));
  assert.ok(base.zoneLabel.includes('Rose'));
});

test('titration curve returns derivative peak near equivalence volume', () => {
  const res = computeTitrationCurve({
    moleculeId: 'aspirin',
    analyteConc: 0.1,
    analyteVol: 20,
    titrantConc: 0.1,
    titrantVolAdded: 20,
    maxTitrantVol: 40,
    temperatureC: 25,
    indicatorId: 'phenolphthalein',
  });
  assert.equal(res.equivalenceVol, 20);
  const peak = res.points.reduce((best, p) => (p.dpHdV > best.dpHdV ? p : best), res.points[0]);
  assert.ok(Math.abs(peak.v - 20) <= 0.5, `Expected derivative peak near 20 mL, got ${peak.v}`);
});

test('pharmacokinetics multi-dose accumulates and detects toxic overload', () => {
  const nominal = simulatePharmacokinetics({
    drugId: 'theophylline_pk',
    route: 'oral',
    doseMg: 450,
    multiDose: true,
    intervalH: 12,
    durationH: 48,
    bioavailability: 0.96,
    ka: 1.1,
    vd: 35,
    clearance: 2.8,
    renalFunctionPct: 100,
    cme: 10,
    cmt: 20,
  });
  assert.equal(nominal.metrics.status, 'nominal');
  assert.ok(nominal.metrics.cMax > 10 && nominal.metrics.cMax < 20);

  const overdose = simulatePharmacokinetics({
    drugId: 'theophylline_pk',
    route: 'oral',
    doseMg: 900,
    multiDose: true,
    intervalH: 12,
    durationH: 48,
    bioavailability: 0.96,
    ka: 1.1,
    vd: 35,
    clearance: 2.8,
    renalFunctionPct: 100,
    cme: 10,
    cmt: 20,
  });
  assert.equal(overdose.metrics.status, 'toxic');
});

test('arrhenius kinetics accelerates degradation at 40C compared to 25C', () => {
  const sim25 = simulateStabilityKinetics({
    presetId: 'aspirin_solution',
    order: 1,
    temperatureC: 25,
    ph: 2.5,
    c0: 10,
    eaKjMol: 68.5,
    horizonDays: 60,
    specThresholdPct: 90,
  });
  const sim40 = simulateStabilityKinetics({
    presetId: 'aspirin_solution',
    order: 1,
    temperatureC: 40,
    ph: 2.5,
    c0: 10,
    eaKjMol: 68.5,
    horizonDays: 60,
    specThresholdPct: 90,
  });
  assert.ok(sim40.kCurrent > sim25.kCurrent * 2);
  assert.ok(sim40.t90Days < sim25.t90Days * 0.5);
});

test('formulation evaluator classifies paracetamol as BCS I and ibuprofen as BCS II', () => {
  const paracetamol = FORMULATION_PRESETS.find((m) => m.id === 'paracetamol_form')!;
  const ibuprofen = FORMULATION_PRESETS.find((m) => m.id === 'ibuprofen_form')!;
  const repP = evaluateFormulation(paracetamol);
  const repI = evaluateFormulation(ibuprofen);
  assert.equal(repP.bcsClass, 'I');
  assert.equal(repP.passesLipinski, true);
  assert.equal(repI.bcsClass, 'II');
});

test('CSV export formats all columns cleanly', () => {
  const csv = formatNotebookCsv(SEED_NOTEBOOK_ENTRIES);
  assert.ok(csv.includes('Horodatage,Module,Titre'));
  assert.ok(csv.includes('Aspirine'));
});

test('Google Sheets serialization and parsing round-trip notebook entries', () => {
  const rows = notebookEntriesToSheetRows(SEED_NOTEBOOK_ENTRIES);
  assert.equal(rows.length, SEED_NOTEBOOK_ENTRIES.length + 1);
  assert.equal(rows[0][0], 'Horodatage');

  const parsed = parseSheetRowsToNotebookEntries(rows);
  assert.equal(parsed.length, SEED_NOTEBOOK_ENTRIES.length);
  assert.equal(parsed[0].module, SEED_NOTEBOOK_ENTRIES[0].module);
  assert.equal(parsed[0].title, SEED_NOTEBOOK_ENTRIES[0].title);

  // Unknown modules fall back cleanly and empty rows are ignored
  const noisyRows = [
    ['Horodatage', 'Module', 'Titre', 'Paramètres', 'Métrique', 'Valeur', 'Statut'],
    ['', '', '', '', '', '', ''],
    ['12/05 · 09:30', 'unknown_mod', 'Essai externe', 'pH 7,0', 'Cmax', '12 mg/L', '● OK'],
  ];
  const parsedNoisy = parseSheetRowsToNotebookEntries(noisyRows);
  assert.equal(parsedNoisy.length, 1);
  assert.equal(parsedNoisy[0].module, 'titration');
  assert.equal(parsedNoisy[0].title, 'Essai externe');
});

test('Firestore experiment sanitization enforces ID format and field bounds', () => {
  assert.equal(sanitizeExperimentId('exp/bad id?123'), 'exp-bad-id-123');
  const oversizedTitle = 'A'.repeat(EXPERIMENT_LIMITS.titleMax + 50);
  const sanitized = sanitizeExperimentPayload(
    'user-123',
    {
      id: 'run-1',
      timestamp: '01/12 · 10:00',
      module: 'kinetics',
      title: oversizedTitle,
      summary: '   ',
      keyMetricLabel: 't90',
      keyMetricValue: '42 j',
      statusText: '● Stable',
    },
    'sheet_abc-123/extra'
  );
  assert.equal(sanitized.title.length, EXPERIMENT_LIMITS.titleMax);
  assert.equal(sanitized.summary, 'Paramètres standards');
  assert.equal(sanitized.module, 'kinetics');
  assert.equal(sanitized.sheetSpreadsheetId, 'sheet_abc-123extra');
});

test('purity assay computes active ingredient mass, purity %, and compliance', () => {
  const vitC = PRESET_DRUG_ASSAYS.find((d) => d.id === 'ascorbic_raw')!;
  // 350 mg pure ascorbic acid (MW 176.12) => ~1.9873 mmol => 19.87 mL of 0.1 M NaOH
  const ok = computePurityAssay(vitC, {
    sampleWeighedMg: 350,
    titrantConcMolL: 0.1,
    equivalenceVolMl: 19.87,
    dilutionFactor: 1,
    stoichRatio: 1,
  });
  assert.equal(ok.status, 'conforme');
  assert.ok(ok.purityPct >= 99 && ok.purityPct <= 100.5);

  const low = computePurityAssay(vitC, {
    sampleWeighedMg: 350,
    titrantConcMolL: 0.1,
    equivalenceVolMl: 15.0,
    dilutionFactor: 1,
    stoichRatio: 1,
  });
  assert.equal(low.status, 'sous_dose');
  assert.ok(low.activeMassFoundMg < 300);

  const customMol = drugAssayToTitrationMolecule({
    id: 'custom-vitc',
    specialtyName: 'Vitamine C 500',
    activeIngredient: 'Acide ascorbique',
    formula: 'C₆H₈O₆',
    therapeuticClass: 'Vitamine',
    type: 'weak_acid',
    pKa1: 4.17,
    molarMass: 176.12,
    labeledActiveMg: 500,
    expectedPurityMinPct: 95,
    expectedPurityMaxPct: 105,
    isCustom: true,
  });
  const curve = computeTitrationCurve(
    {
      moleculeId: 'custom-vitc',
      analyteConc: 0.1,
      analyteVol: 20,
      titrantConc: 0.1,
      titrantVolAdded: 10,
      maxTitrantVol: 40,
      temperatureC: 25,
      indicatorId: 'phenolphthalein',
    },
    [customMol]
  );
  assert.ok(Math.abs(curve.currentPh - 4.17) < 0.08);
});

test('admin security supports first-run scrypt claim, claim locking, and HMAC token verification', () => {
  const ctrl = createAdminSecurityController({
    getEnvCode: () => undefined,
    sessionSecret: 'unit-test-signing-secret-123456',
  });

  assert.equal(ctrl.getMode(), 'unclaimed');

  const shortFail = ctrl.claimCode('123');
  assert.equal(shortFail.ok, false);
  assert.equal(shortFail.status, 400);

  const claimed = ctrl.claimCode('TestAdminSecret99', 1000);
  assert.equal(claimed.ok, true);
  assert.equal(claimed.mode, 'claimed');
  assert.ok(claimed.token);

  // Subsequent claim must be rejected
  const secondClaim = ctrl.claimCode('AnotherSecret99');
  assert.equal(secondClaim.ok, false);
  assert.equal(secondClaim.status, 409);

  // Valid token check & tampering rejection
  const verified = ctrl.verifyToken(`Bearer ${claimed.token}`, 2000);
  assert.equal(verified.valid, true);
  const tampered = ctrl.verifyToken(`Bearer ${claimed.token}tamper`, 2000);
  assert.equal(tampered.valid, false);

  // Login works with claimed code, fails with wrong code, locks out after 5 failures
  const loginOk = ctrl.loginWithCode('TestAdminSecret99', 3000);
  assert.equal(loginOk.ok, true);

  for (let i = 0; i < 5; i++) {
    const bad = ctrl.loginWithCode('WrongPasscode', 4000 + i);
    assert.equal(bad.ok, false);
    assert.equal(bad.status, 401);
  }
  const lockedOut = ctrl.loginWithCode('TestAdminSecret99', 4010);
  assert.equal(lockedOut.ok, false);
  assert.equal(lockedOut.status, 429);
});

test('admin security honors ADMIN_ACCESS_CODE env override and sanitizes config updates', () => {
  let envVal: string | undefined = 'EnvOverridePass77';
  const ctrl = createAdminSecurityController({
    getEnvCode: () => envVal,
    sessionSecret: 'unit-test-signing-secret-abcdef',
  });

  assert.equal(ctrl.getMode(), 'env');
  assert.equal(ctrl.claimCode('AnyCode123').status, 409);
  assert.equal(ctrl.loginWithCode('WrongCode').ok, false);
  assert.equal(ctrl.loginWithCode('EnvOverridePass77').ok, true);

  const badTemp = ctrl.updateConfig({ defaultTemperatureC: 999 });
  assert.equal(badTemp.ok, false);
  assert.equal(badTemp.status, 400);

  const updated = ctrl.updateConfig({
    enabledModules: {
      pk: false,
      titration: true,
      purity: true,
      solutions: false,
      instrumental: true,
      kinetics: true,
      formulation: true,
      galenic: true,
      biochemistry: false,
    },
    allowCustomDrugs: false,
    maintenanceBanner: '  Maintenance  programmée\n20h  ',
    defaultTemperatureC: 37,
  });
  assert.equal(updated.ok, true);
  assert.equal(updated.config?.enabledModules.pk, false);
  assert.equal(updated.config?.enabledModules.solutions, false);
  assert.equal(updated.config?.enabledModules.instrumental, true);
  assert.equal(updated.config?.allowCustomDrugs, false);
  assert.equal(updated.config?.maintenanceBanner, 'Maintenance programmée 20h');
  assert.equal(updated.config?.defaultTemperatureC, 37);
  assert.ok(ctrl.getAuditLog().some((e) => e.action === 'CONFIG_UPDATE'));

  envVal = undefined;
  assert.equal(ctrl.getMode(), 'unclaimed');
});

test('galenic engine computes cream HLB, ointment water capacity, paste solids, solutions, Munzel suppositories, and capsules', () => {
  // 1. Cream H/E HLB balance
  const creamInput = createDefaultGalenicInput('cream_he_ketoconazole');
  const creamRes = computeGalenicPreparation(creamInput);
  assert.equal(creamRes.status, 'conforme');
  assert.ok(creamRes.hlbDelta <= 0.8);

  // 2. Hydrophilic vs Lipophilic ointment water incorporation limit
  const hydroOk = computeGalenicPreparation({
    ...createDefaultGalenicInput('ointment_hydro_peg'),
    addedWaterPct: 30,
  });
  assert.equal(hydroOk.status, 'conforme');

  const lipoExceed = computeGalenicPreparation({
    ...createDefaultGalenicInput('ointment_lipo_vaseline'),
    addedWaterPct: 45, // max 25%
  });
  assert.equal(lipoExceed.status, 'non_conforme');

  // 3. Paste >= 25% powder check
  const pasteLow = computeGalenicPreparation({
    ...createDefaultGalenicInput('paste_zno_water'),
    powderPct: 15,
    activePct: 2,
  });
  assert.equal(pasteLow.status, 'non_conforme');

  // 4. Solution NaCl isotonicity adjustment
  const solRes = computeGalenicPreparation(createDefaultGalenicInput('solution_sirop_isotonique'));
  assert.equal(solRes.status, 'conforme');
  assert.ok(solRes.totalBatchWithOverageG > 100);

  // 5. Suppository Munzel formula: M_exc = N * (1 + overage) * (M_mold - f * M_PA)
  const suppRes = computeGalenicPreparation({
    ...createDefaultGalenicInput('suppository_paracetamol'),
    suppositoryCount: 10,
    moldMassG: 2.0,
    activeDoseMgPerUnit: 500,
    displacementFactorF: 0.72,
    overagePct: 10,
  });
  // N_eff = 11; 2.0 - 0.72 * 0.5 = 1.64 g/u => 11 * 1.64 = 18.04 g excipient
  assert.equal(suppRes.excipientMassG, 18.04);
  assert.equal(suppRes.activeMassG, 5.5);

  // 6. Capsule volumetric overflow detection
  const capOverflow = computeGalenicPreparation({
    ...createDefaultGalenicInput('other_capsules_gel'),
    capsuleSize: '3', // 0.30 mL
    activeDoseMgPerUnit: 500, // 0.5 / 0.58 ~ 0.86 mL > 0.30 mL
  });
  assert.equal(capOverflow.status, 'non_conforme');
});

test('analytical solution prep computes solid mass, concentrated acid dilution volume, and Henderson-Hasselbalch buffers', () => {
  // 1. NaOH 0.1 M in 500 mL at 98.5% purity => ~ 2.0305 g
  const naoh = computeSolutionPreparation(createDefaultSolutionInput('sol_naoh_01m'));
  assert.equal(naoh.status, 'valide');
  assert.ok(Math.abs(naoh.massToWeighG - 2.0305) < 0.01);

  // 2. HCl 37% (d=1.19, C_stock ~ 12.08 M) -> 0.1 M in 1000 mL => ~8.28 mL
  const hcl = computeSolutionPreparation(createDefaultSolutionInput('sol_hcl_dilution'));
  assert.equal(hcl.status, 'valide');
  assert.ok(Math.abs(hcl.volumeToPipetteMl - 8.28) < 0.1);

  // 3. Acetate buffer at pH = pKa (4.76) => equimolar HA and A-
  const buf = computeSolutionPreparation(createDefaultSolutionInput('sol_buffer_acetate'));
  assert.equal(buf.status, 'valide');
  const molesAcid = buf.massToWeighG / 60.05;
  const molesBase = buf.secondaryMassG / 82.03;
  assert.ok(Math.abs(molesAcid - molesBase) < 0.002);
});

test('security hardening neutralizes CSV/Sheet formula injection and rejects oversized admin passcodes', () => {
  const dangerousEntries = [
    {
      id: 'inj-1',
      timestamp: '03/12 · 10:00',
      module: 'titration' as const,
      title: '=HYPERLINK("http://evil.example","Click")',
      summary: '+cmd|calc',
      keyMetricLabel: '@SUM',
      keyMetricValue: '-1+1',
      statusText: '● OK',
    },
  ];
  const csv = formatNotebookCsv(dangerousEntries);
  assert.ok(csv.includes('"\'=HYPERLINK'));
  assert.ok(csv.includes('"\'+cmd|calc"'));
  assert.ok(csv.includes('"\'@SUM"'));
  assert.ok(csv.includes('"\'-1+1"'));

  const sheetRows = notebookEntriesToSheetRows(dangerousEntries);
  assert.equal(sheetRows[1][2].startsWith("'="), true);
  assert.equal(sheetRows[1][3].startsWith("'+"), true);

  const ctrl = createAdminSecurityController({
    getEnvCode: () => 'SafeSecret123',
    sessionSecret: 'unit-test-signing-secret-123456',
  });
  const longCandidate = 'X'.repeat(500);
  const longAttempt = ctrl.loginWithCode(longCandidate);
  assert.equal(longAttempt.ok, false);
  assert.equal(longAttempt.status, 400);
});

test('biochemistry engine accurately models all 7 biochemistry pillars', () => {
  // 1. Enzymology: competitive inhibition increases Km_app without altering Vmax
  const enzComp = computeEnzymology({
    ...createDefaultBiochemistryInput('enzymology'),
    enzymePresetId: 'hmg_coa_statine',
    inhibitionType: 'competitive',
    inhibitorConcMmol: 0.04,
    kiMmol: 0.02,
  });
  assert.ok(Math.abs(enzComp.kmApp - 0.24) < 0.001);
  assert.equal(enzComp.vmaxApp, 85);
  assert.ok(enzComp.inhibitionPct > 20);

  // 2. Amino acids: all 20 AAs present, Glycine pI ~ 5.97, Arginine pI > 10.5
  assert.equal(AMINO_ACIDS_20.length, 20);
  const gly = computeAminoAcidState('gly', 5.97);
  assert.ok(Math.abs(gly.pI - 5.97) < 0.05);
  assert.ok(Math.abs(gly.netCharge) < 0.05);
  const arg = computeAminoAcidState('arg', 7.4);
  assert.ok(arg.pI > 10.5);
  assert.ok(arg.netCharge > 0.9);

  // 3. Bioenergetics: aerobic glucose 32 ATP, palmitate C16 106 ATP
  const aero = computeBioenergetics({
    ...createDefaultBiochemistryInput('metabolism'),
    pathwayId: 'aerobic_glucose',
    oxygenPct: 100,
  });
  assert.equal(aero.totalAtpYield, 32);
  assert.ok(aero.deltaGAtpKjMol < -40);
  const palm = computeBioenergetics({
    ...createDefaultBiochemistryInput('metabolism'),
    pathwayId: 'beta_oxidation_palmitate',
    oxygenPct: 100,
  });
  assert.equal(palm.totalAtpYield, 106);

  // 4. Hemoglobin Bohr shift: acidosis (pH 7.1) raises P50 compared to pH 7.4
  const hbNorm = computeHemoglobinBinding(7.4, 5.0, 37);
  const hbAcid = computeHemoglobinBinding(7.1, 5.0, 37);
  assert.ok(Math.abs(hbNorm.p50MmHg - 26.8) < 0.2);
  assert.ok(hbAcid.p50MmHg > hbNorm.p50MmHg + 6);

  // 5. Membrane lipids: high cis-unsaturation lowers Tm compared to saturated bilayer
  const sat = computeMembraneLipids(0, 0, 16, 37);
  const unsat = computeMembraneLipids(50, 0, 16, 37);
  assert.ok(unsat.tmC < sat.tmC - 20);

  // 6. Nucleic acids: ATGGCCTGA -> AUGGCCUGA -> Met-Ala-STOP
  const nuc = analyzeNucleicSequence('atggcctga');
  assert.equal(nuc.mrna, 'AUGGCCUGA');
  assert.deepEqual(nuc.peptide3Letter, ['Met', 'Ala', 'STOP']);
  assert.equal(nuc.hasStopCodon, true);

  // 7. Blood gas Henderson-Hasselbalch: pCO2=40, HCO3=24 -> pH ~ 7.40
  const bg = computePhysioBloodGas(40, 24);
  assert.ok(Math.abs(bg.bloodPh - 7.40) <= 0.02);
  assert.equal(bg.status, 'normal');
});

test('galenic syllabus calculations: Davies BHL, Stokes, PF depression, ovules, trituration 1/10, Carr/Hausner, incompatibilities & Clarke', () => {
  // 1. Davies BHL: Laurylsulfate sodium = 7 + 38.7 - 12 * 0.475 = 40.0
  const daviesLss = computeDaviesHlb({
    sulfateNaCount: 1,
    cooNaCount: 0,
    esterSorbitanCount: 0,
    esterFreeCount: 0,
    ohFreeCount: 0,
    eoUnitCount: 0,
    lipophilicCarbons: 12,
  });
  assert.equal(daviesLss.hlb, 40.0);

  // 2. Ionic & phenolic incompatibilities
  const phenolNonIonic = checkGalenicCompatibility({
    activeCharge: 'phenol',
    baseIonicType: 'non_ionique',
  });
  assert.ok(phenolNonIonic && phenolNonIonic.includes('Crème Hydrophile Anionique'));

  const carbomerCation = computeGalenicPreparation({
    ...createDefaultGalenicInput('gel_ftm_carbomer'),
    activeCharge: 'cationique',
  });
  assert.equal(carbomerCation.status, 'non_conforme');

  // 3. F.T.M. water paste 25/25/25/25 conformance (50% powders)
  const waterPaste = computeGalenicPreparation(createDefaultGalenicInput('paste_ftm_eau'));
  assert.equal(waterPaste.status, 'conforme');

  // 4. Stokes suspension sedimentation velocity & F = Vu/Vo
  const susp = computeGalenicPreparation({
    ...createDefaultGalenicInput('suspension_floculee_stokes'),
    particleRadiusUm: 5,
    viscosityMpas: 250,
    sedimentationRatioF: 0.94,
  });
  assert.equal(susp.status, 'conforme');
  assert.ok((susp.stokesVelocityUmSec ?? 99) < 1);

  // 5. Suppository melting point depression (-0.3 °C per 1% dissolved PA)
  const pfDropped = computeGalenicPreparation({
    ...createDefaultGalenicInput('suppository_paracetamol'),
    dissolvedActivePct: 8, // 34.8 - 2.4 = 32.4 °C < 33 °C => non_conforme
  });
  assert.ok((pfDropped.effectiveMeltingPointC ?? 40) < 33.0);
  assert.equal(pfDropped.status, 'non_conforme');

  // 6. Ovule gelatin-glycerin-water Ph. Belg 13/22/65
  const ovule = computeGalenicPreparation(createDefaultGalenicInput('ovule_gelatine_glycerine'));
  assert.equal(ovule.status, 'conforme');
  assert.ok(ovule.formulaLines.some((l) => l.name.includes('Ph. Belg.')));

  // 7. Capsule 0el volume & 1/10 trituration trigger (< 100 mg total PA weighed)
  assert.equal(CAPSULE_VOLUME_ML['0el'], 0.78);
  const lowDoseCap = computeGalenicPreparation({
    ...createDefaultGalenicInput('other_capsules_gel'),
    capsuleCount: 20,
    activeDoseMgPerUnit: 2, // 20 * 1.05 * 2 = 42 mg < 100 mg
    powderBulkDensityGml: 0.5,
    powderTapDensityGml: 0.58, // Carr = 13.8% (Excellent)
  });
  assert.equal(lowDoseCap.triturationRequired, true);
  assert.ok((lowDoseCap.carrIndexPct ?? 99) < 15);
  assert.ok((lowDoseCap.hausnerRatio ?? 99) < 1.2);

  // 8. Pediatric Clarke formula (P^(2/3)/70^(2/3)) & Fick flux
  const ped = computePediatricDose(700, 7, 20, 25);
  // 20^(2/3) / 70^(2/3) ~ 0.4337 * 700 ~ 303.6 mg
  assert.ok(ped.clarkeSurfaceMg > 295 && ped.clarkeSurfaceMg < 312);
  const fick = computeFickPercutaneousFlux({
    partitionCoeffK: 2,
    vehicleConcMgMl: 10,
    diffusivityCm2S: 5e-8,
    areaCm2: 100,
    thicknessUm: 15,
  });
  assert.ok(fick.fluxUgPerHour > 200);
});

test('analytical instrumental engine verifies course exercises across HPLC, TLC, IC/Calibration, CE, UV-Vis & FTIR', () => {
  // 1. Ex 1.1 batch partition: 6 mL silica + 40 mL solvent + 100 mg -> 12 mg in 10 mL => K = 7.22
  const batch = computeBatchPartitionK(6, 40, 100, 10, 12);
  assert.equal(batch.cmMgMl, 1.2);
  assert.equal(batch.msMg, 52);
  assert.equal(batch.kPartition, 7.22);

  // 2. Ex 1.2 HPLC: VR1=6, VR2=7, VM=1 => k'1=5, k'2=6, alpha=1.20
  const defInstr = createDefaultInstrumentalInput('hplc_gc');
  const hplc = computeChromatographyMetrics(defInstr.hplc);
  assert.equal(hplc.kA, 5);
  assert.equal(hplc.kB, 6);
  assert.equal(hplc.alpha, 1.2);
  assert.ok(hplc.resolutionDirect > 2.0);

  // 3. Ex 5.1 TLC: x0=60, xA=27 (w=2), xB=33 (w=2.5) => RfA=0.45, RfB=0.55, R=2.67
  const tlc = computeTlcMetrics(defInstr.tlc);
  assert.equal(tlc.rfA, 0.45);
  assert.equal(tlc.rfB, 0.55);
  assert.equal(tlc.resolutionR, 2.67);

  // 4. Ion chromatography suppressor vs indirect + Trans-anethole pastis calibration
  const supOn = computeConductivityResponse('cl_minus', 'oh_minus', 0.5, true);
  const supOff = computeConductivityResponse('cl_minus', 'oh_minus', 0.5, false);
  assert.equal(supOn.signalDirection, 'positif');
  assert.equal(supOff.signalDirection, 'negatif');

  const pastis = CALIBRATION_PRESETS.find((p) => p.id === 'trans_anethole_pastis')!;
  const reg = computeCalibrationRegression(
    pastis.points,
    pastis.unknownSignal,
    pastis.dilutionFactor,
    pastis.sampleVolumeL,
    pastis.sampleMassG
  );
  assert.ok(reg.rSquared > 0.9999);
  assert.ok(Math.abs(reg.cMeasured - 0.255) < 0.002);
  assert.ok(Math.abs(reg.cUndiluted - 2.55) < 0.02);
  assert.ok(Math.abs(reg.massInSampleMg - 1.785) < 0.02);

  // 5. Capillary electrophoresis field & TDM quantification
  const ce = computeCapillaryElectrophoresis(defInstr.ce);
  assert.ok(ce.fieldVCm > 400);
  assert.ok(ce.quantifiedConcMgL > 10 && ce.quantifiedConcMgL < 20);

  // 6. Beer-Lambert Paracetamol 257 nm & Standard Addition Ex 19-2 (3.04e-4 M) + FTIR axis
  const parac = UV_PHARMA_PRESETS.find((p) => p.id === 'paracetamol_257')!;
  const beer = computeBeerLambert({
    absorbance: parac.measuredAbsorbance,
    pathLengthCm: 1.0,
    a1Pct1Cm: parac.a1Pct1Cm,
    epsilonMol: parac.epsilonMol,
    molarMass: parac.molarMass,
    dilutionVolumeMl: parac.dilutionVolumeMl,
    sampleWeighedMg: parac.sampleWeighedMg,
  });
  assert.equal(beer.inOptimalWindow, true);
  assert.ok(beer.purityPct > 94 && beer.purityPct < 95.5);

  const stdAdd = computeStandardAddition({
    aUnknown: 0.412,
    aPlusStd: 0.91,
    vUnknownMl: 25,
    vStdMl: 10,
    vTotalMl: 50,
    cStdMolL: 1.5e-3,
  });
  assert.ok(Math.abs(stdAdd.cUnknownMolL - 1.7557e-4) < 1e-6);

  const ftir = generateFtirSpectrum('acide_butanoique');
  assert.equal(ftir[0].wavenumber, 4000);
  assert.equal(ftir[ftir.length - 1].wavenumber, 500);
});

import { buildNotebookEntryFromState } from './notebookEntryBuilder';
import { GALENIC_PRESETS } from './galenic';
import { createEmptyCustomCompoundsStore } from '../utils/customCompoundsStorage';

test('custom compounds simulate accurately across all sections and log to notebook', () => {
  const store = createEmptyCustomCompoundsStore();
  store.pk.push({
    id: 'custom-pk-cef',
    name: 'Céfuroxime Test',
    therapeuticClass: 'Antibiotique',
    route: 'iv_bolus',
    doseMg: 750,
    intervalH: 8,
    bioavailability: 1,
    ka: 1.5,
    vd: 15,
    clearance: 8,
    cme: 4,
    cmt: 60,
    renalFraction: 0.85,
  });
  store.kinetics.push({
    id: 'custom-kin-1',
    name: 'Amoxicilline Test',
    galenicForm: 'Suspension',
    order: 1,
    c0: 25,
    kRef25: 0.015,
    eaKjMol: 70,
    optimalPh: 6,
    phSensitivity: 0.25,
    specThresholdPct: 90,
  });
  store.solutions.push({
    id: 'custom-sol-1',
    mode: 'solid',
    modeLabel: 'Dissolution de solide',
    name: 'Acide borique custom',
    formula: 'H₃BO₃',
    pharmacopeiaRef: 'Ph. Eur.',
    molarMassGmol: 61.83,
    defaultPurityPct: 99.5,
    valenceZ: 1,
    stockWeightPct: 100,
    stockDensityGml: 1,
    pKa: 9.24,
    acidComponentName: '',
    acidMolarMass: 0,
    baseComponentName: '',
    baseMolarMass: 0,
    defaultTargetPh: 5.0,
    defaultConcMolL: 0.2,
    defaultVolumeMl: 250,
    safetyNote: 'Test custom solid',
    steps: ['Peser avec précision'],
  });
  store.galenic.push({
    ...GALENIC_PRESETS[0],
    id: 'custom-gal-1',
    name: 'Crème Aciclovir 5%',
    category: 'cream',
    categoryLabel: 'Crème H/E',
    activeIngredient: 'Aciclovir',
    defaultBatchG: 100,
    defaultActivePct: 5,
    requiredHlb: 10.5,
    emulsionType: 'H/E',
    conservationSpec: '30 jours à T° ambiante.',
    pharmacopeiaRef: 'Ph. Eur.',
  });
  store.biochemEnzymes.push({
    id: 'custom-enz-1',
    name: 'CYP3A4 Test',
    substrate: 'Midazolam',
    inhibitorExample: 'Kétoconazole',
    vmax: 120,
    km: 0.2,
    ki: 0.05,
    defaultInhibition: 'competitive',
    clinicalNote: 'Test enzyme',
  });
  store.biochemAminoAcids.push({
    id: 'custom-aa-1',
    name: 'Ornithine Test',
    code3: 'Orn',
    code1: 'O',
    mw: 132.16,
    pka1: 1.94,
    pka2: 8.65,
    pkaR: 10.76,
    sideChainNature: 'basic',
    polarity: 'Basique (+)',
  });
  store.instrIons.push({
    id: 'custom-ion-1',
    symbol: 'Li⁺',
    name: 'Lithium custom',
    chargeZ: 1,
    lambda0: 3.9,
    type: 'cation',
  });
  store.instrFtir.push({
    id: 'custom-ftir-1',
    label: 'Benzocaïne Test',
    formula: 'C₉H₁₁NO₂',
    summary: 'Ester aromatique + NH2',
    peaks: [
      { centerCm: 3340, depthPct: 65, widthCm: 30, assignment: 'NH2' },
      { centerCm: 1685, depthPct: 82, widthCm: 25, assignment: 'C=O ester' },
    ],
  });

  // 1. PK custom
  const pkSim = simulatePharmacokinetics(
    {
      drugId: 'custom-pk-cef',
      route: 'iv_bolus',
      doseMg: 750,
      multiDose: true,
      intervalH: 8,
      durationH: 48,
      bioavailability: 1,
      ka: 1.5,
      vd: 15,
      clearance: 8,
      renalFunctionPct: 100,
      cme: 4,
      cmt: 60,
    },
    store.pk
  );
  assert.ok(pkSim.metrics.cMax > 40);

  // 2. Kinetics custom
  const kinSim = simulateStabilityKinetics(
    {
      presetId: 'custom-kin-1',
      order: 1,
      temperatureC: 25,
      ph: 6,
      c0: 25,
      eaKjMol: 70,
      horizonDays: 30,
      specThresholdPct: 90,
    },
    store.kinetics
  );
  assert.ok(kinSim.t90Days > 5 && kinSim.t90Days < 10);

  // 3. Solution custom: 0.2 M * 0.25 L * 61.83 / 0.995 = 3.107 g
  const solSim = computeSolutionPreparation(
    {
      ...createDefaultSolutionInput('sol_naoh_01m'),
      presetId: 'custom-sol-1',
      targetConcMolL: 0.2,
      targetVolumeMl: 250,
      purityPct: 99.5,
    },
    store.solutions
  );
  assert.ok(Math.abs(solSim.massToWeighG - 3.107) < 0.02);

  // 4. Galenic custom
  const galInputCustom = {
    ...createDefaultGalenicInput('cream_he_ketoconazole'),
    presetId: 'custom-gal-1',
    batchMassG: 100,
    activePct: 5,
    overagePct: 0,
  };
  const galSim = computeGalenicPreparation(galInputCustom, store.galenic);
  assert.equal(galSim.preset.name, 'Crème Aciclovir 5%');
  assert.equal(galSim.activeMassG, 5);

  // 5. Biochem custom enzyme + AA
  const enzRes = computeEnzymology(
    {
      ...createDefaultBiochemistryInput('enzymology'),
      enzymePresetId: 'custom-enz-1',
      inhibitionType: 'competitive',
      inhibitorConcMmol: 0.05,
      kiMmol: 0.05,
    },
    store.biochemEnzymes
  );
  assert.equal(enzRes.kmApp, 0.4);
  const aaRes = computeAminoAcidState('custom-aa-1', 7.4, store.biochemAminoAcids);
  assert.ok(aaRes.pI > 9.5);

  // 6. Instrumental custom ion + FTIR
  const ionRes = computeConductivityResponse('custom-ion-1', 'h_plus', 1.0, false, store.instrIons);
  assert.equal(ionRes.signalDirection, 'negatif');
  const ftirCustom = generateFtirSpectrum('custom-ftir-1', store.instrFtir);
  assert.ok(ftirCustom.some((pt) => pt.transmittancePct < 35));

  // 7. Notebook entry builder resolves custom compounds cleanly
  const entry = buildNotebookEntryFromState({
    activeView: 'galenic',
    galenicInput: galInputCustom,
    solutionInput: createDefaultSolutionInput('sol_naoh_01m'),
    instrumentalInput: createDefaultInstrumentalInput('hplc_gc'),
    biochemistryInput: createDefaultBiochemistryInput('enzymology'),
    customDrugs: [],
    customCompounds: store,
    selectedPurityDrugId: 'aspirin',
    assayInput: {
      sampleWeighedMg: 500,
      titrantConcMolL: 0.1,
      equivalenceVolMl: 27.6,
      dilutionFactor: 1,
      stoichRatio: 1,
    },
    pkParams: {
      drugId: 'custom-pk-cef',
      route: 'iv_bolus',
      doseMg: 750,
      multiDose: true,
      intervalH: 8,
      durationH: 48,
      bioavailability: 1,
      ka: 1.5,
      vd: 15,
      clearance: 8,
      renalFunctionPct: 100,
      cme: 4,
      cmt: 60,
    },
    kineticsParams: {
      presetId: 'custom-kin-1',
      order: 1,
      temperatureC: 25,
      ph: 6,
      c0: 25,
      eaKjMol: 70,
      horizonDays: 30,
      specThresholdPct: 90,
    },
    formulationMol: FORMULATION_PRESETS[0],
    titrationParams: {
      moleculeId: 'aspirin',
      analyteConc: 0.1,
      analyteVol: 20,
      titrantConc: 0.1,
      titrantVolAdded: 10,
      maxTitrantVol: 40,
      temperatureC: 25,
      indicatorId: 'phenolphthalein',
    },
    customTitrationMolecules: [],
    titrationSim: computeTitrationCurve({
      moleculeId: 'aspirin',
      analyteConc: 0.1,
      analyteVol: 20,
      titrantConc: 0.1,
      titrantVolAdded: 10,
      maxTitrantVol: 40,
      temperatureC: 25,
      indicatorId: 'phenolphthalein',
    }),
  });
  assert.ok(entry.title.includes('Crème Aciclovir 5%'));
});

test('Dunod Toute la Biochimie additions: peptides, carbohydrates, shuttles, energy charge, HbF, substrate excess & DNA forms', () => {
  // 1. Peptide sequence MW & alpha-helix dipole (n * 3.5 D)
  const pep = analyzePeptideSequence('VHLTPVEK', 7.4);
  assert.equal(pep.lengthAa, 8);
  assert.equal(pep.alphaHelixDipoleDebye, 28);
  assert.ok(pep.mwDa > 800 && pep.mwDa < 1000);

  // 2. Carbohydrates: D-Glucose mutarotation (36/64, +52.7 eq) vs Sucrose (non-reducing)
  const glc0 = computeCarbohydrateMutarotation('d_glucose', 0, 25);
  const glc120 = computeCarbohydrateMutarotation('d_glucose', 120, 25);
  assert.equal(glc0.spec.isReducing, true);
  assert.ok(glc0.currentOpticalRot > 105);
  assert.ok(glc120.currentOpticalRot < 60);
  const suc = computeCarbohydrateMutarotation('sucrose', 60, 25);
  assert.equal(suc.spec.isReducing, false);
  assert.equal(suc.currentOpticalRot, 66.5);

  // 3. Metabolism: Malate-Aspartate (32 ATP) vs Glycerol-3-P (30 ATP), Urea (-4 ATP), Calvin (-18 ATP), Energy Charge
  const g3p = computeBioenergetics({
    ...createDefaultBiochemistryInput('metabolism'),
    pathwayId: 'aerobic_glucose',
    shuttleType: 'glycerol_3p',
    oxygenPct: 100,
  });
  assert.equal(g3p.totalAtpYield, 30);

  const urea = computeBioenergetics({
    ...createDefaultBiochemistryInput('metabolism'),
    pathwayId: 'urea_cycle',
  });
  assert.equal(urea.totalAtpYield, -4);

  const calvin = computeBioenergetics({
    ...createDefaultBiochemistryInput('metabolism'),
    pathwayId: 'calvin_photosynthesis',
  });
  assert.equal(calvin.totalAtpYield, -18);

  // CE = (ATP + 0.5*ADP) / (ATP + ADP + AMP)
  const ceHigh = computeEnergyCharge(8, 1.5, 0.5);
  assert.equal(ceHigh, 0.88);

  // 4. Hemoglobin HbF has higher affinity (lower P50) than HbA under high 2,3-BPG
  const hba = computeHemoglobinBinding(7.4, 8.0, 37, 'HbA');
  const hbf = computeHemoglobinBinding(7.4, 8.0, 37, 'HbF');
  assert.ok(hbf.p50MmHg < hba.p50MmHg - 8);

  // 5. Substrate excess inhibition lowers velocity at very high [S]
  const acheHighS = computeEnzymology({
    ...createDefaultBiochemistryInput('enzymology'),
    enzymePresetId: 'ache_donepezil',
    inhibitionType: 'substrate_excess',
    substrateConcMmol: 3.0,
  });
  assert.ok(acheHighS.vCurrent < acheHighS.vBasal * 0.65);

  // 6. Nucleic acids: Chargaff & translation cost & DNA-B vs DNA-A helix length
  const dnaB = analyzeNucleicSequence('ATGGCCCTGGAGTAG', 'B');
  const dnaA = analyzeNucleicSequence('ATGGCCCTGGAGTAG', 'A');
  assert.ok(dnaA.helixLengthNm < dnaB.helixLengthNm);
  assert.equal(dnaB.chargaff.aPct + dnaB.chargaff.tPct + dnaB.chargaff.gPct + dnaB.chargaff.cPct, 100);
  assert.ok(dnaB.translationCostAtpEq > 0);
});

test('UV-Visible 200-800 nm spectral sweep, complementary visible bands, and bidirectional Beer-Lambert', () => {
  const b12 = UV_PHARMA_PRESETS.find((p) => p.id === 'vitamine_b12_361')!;
  const mb = UV_PHARMA_PRESETS.find((p) => p.id === 'methylene_blue_664')!;
  const kmno4 = UV_PHARMA_PRESETS.find((p) => p.id === 'kmno4_525')!;

  // 1. Full 200-800 nm sweep boundaries and Vitamin B12 secondary visible peak (550 nm)
  const specB12 = generateUvVisSpectrum(b12, b12.measuredAbsorbance);
  assert.equal(specB12[0].lambdaNm, 200);
  assert.equal(specB12[specB12.length - 1].lambdaNm, 800);
  const pt550 = specB12.find((p) => p.lambdaNm === 550)!;
  assert.ok(pt550.absorbance > 0.3);

  // 2. Visible dye presets (Methylene Blue 664 nm, KMnO4 525 nm)
  const specMb = generateUvVisSpectrum(mb, mb.measuredAbsorbance);
  const pt665 = specMb.find((p) => p.lambdaNm === 665)!;
  assert.ok(pt665.absorbance > 0.55);

  const kmno4Band = getUvVisBandInfo(kmno4.lambdaMaxNm);
  assert.equal(kmno4Band.isVisible, true);
  assert.ok(kmno4Band.absorbedColorLabel.includes('Vert'));
  assert.ok(kmno4Band.observedColorLabel.includes('Pourpre'));

  // 3. Single-wavelength evaluation & transmittance relation A = 2 - log10(%T)
  const eval664 = evaluateUvVisAtWavelength(mb, mb.measuredAbsorbance, 664);
  assert.ok(eval664.absorbance >= mb.measuredAbsorbance && eval664.absorbance < mb.measuredAbsorbance + 0.04);
  assert.ok(Math.abs(2 - Math.log10(eval664.transmittancePct) - eval664.absorbance) < 0.02);

  // 4. Bidirectional Beer-Lambert round-trip C -> A -> C
  const fromC = computeBeerLambertFromConc({
    concMgL: 7.15,
    pathLengthCm: 1.0,
    a1Pct1Cm: 715,
    epsilonMol: 10808,
    molarMass: 151.16,
    dilutionVolumeMl: 20000,
    sampleWeighedMg: 151.3,
  });
  assert.ok(Math.abs(fromC.absorbance - 0.5112) < 0.002);
  assert.equal(fromC.inOptimalWindow, true);

  // 5. Beer-Lambert linearity vs stray-light deviation at high absorbance
  const curve = computeBeerLambertCalibrationCurve({
    pathLengthCm: 1.0,
    a1Pct1Cm: 715,
    epsilonMol: 10808,
    molarMass: 151.16,
    currentConcMgL: 7.15,
  });
  assert.equal(curve[0].idealAbsorbance, 0);
  const lastPt = curve[curve.length - 1];
  assert.ok(lastPt.apparentAbsorbance < lastPt.idealAbsorbance);
});

test('multi-user admin security isolates lockout per IP and revokes jti on logout', () => {
  const ctrl = createAdminSecurityController({
    getEnvCode: () => 'TestAdminCode!2026',
    sessionSecret: 'test-session-secret-minimum-32-chars',
  });

  const now = 1_700_000_000_000;
  for (let i = 0; i < 5; i++) {
    const fail = ctrl.loginWithCode('wrong-guess', now + i * 100, '203.0.113.10');
    assert.equal(fail.ok, false);
    assert.equal(fail.status, 401);
  }

  // IP A is locked out on 6th attempt
  const locked = ctrl.loginWithCode('TestAdminCode!2026', now + 600, '203.0.113.10');
  assert.equal(locked.ok, false);
  assert.equal(locked.status, 429);

  // Different user/IP B is NOT locked out and gets a valid token
  const okB = ctrl.loginWithCode('TestAdminCode!2026', now + 700, '198.51.100.42');
  assert.equal(okB.ok, true);
  assert.equal(okB.status, 200);
  assert.ok(okB.token);

  const authHeader = `Bearer ${okB.token}`;
  const verifiedBefore = ctrl.verifyToken(authHeader, now + 800);
  assert.equal(verifiedBefore.valid, true);
  assert.ok(verifiedBefore.payload?.jti);

  // Revoking on logout invalidates subsequent uses of that jti
  assert.equal(ctrl.revokeToken(authHeader, now + 900), true);
  const verifiedAfter = ctrl.verifyToken(authHeader, now + 1000);
  assert.equal(verifiedAfter.valid, false);
});

test('all 9 simulation modules are preserved across validation, sheets parsing, and notebook builder', () => {
  const allModules = [
    'titration',
    'purity',
    'solutions',
    'instrumental',
    'galenic',
    'pk',
    'kinetics',
    'formulation',
    'biochemistry',
  ] as const;

  for (const mod of allModules) {
    const entry = buildNotebookEntryFromState({
      activeView: mod,
      galenicInput: createDefaultGalenicInput('cream_he_cetomacrogol'),
      solutionInput: createDefaultSolutionInput('sol_naoh_01m'),
      instrumentalInput: createDefaultInstrumentalInput('hplc_gc'),
      biochemistryInput: createDefaultBiochemistryInput('enzymology'),
      customDrugs: [],
      selectedPurityDrugId: 'aspirin',
      assayInput: {
        sampleWeighedMg: 500,
        titrantConcMolL: 0.1,
        equivalenceVolMl: 27.6,
        dilutionFactor: 1,
        stoichRatio: 1,
      },
      pkParams: {
        drugId: 'amoxicillin',
        route: 'oral',
        doseMg: 500,
        multiDose: true,
        intervalH: 8,
        durationH: 48,
        bioavailability: 0.85,
        ka: 1.5,
        vd: 20,
        clearance: 10,
        renalFunctionPct: 100,
        cme: 2,
        cmt: 40,
      },
      kineticsParams: {
        presetId: 'amox_susp',
        order: 1,
        temperatureC: 25,
        ph: 6,
        c0: 25,
        eaKjMol: 70,
        horizonDays: 30,
        specThresholdPct: 90,
      },
      formulationMol: FORMULATION_PRESETS[0],
      titrationParams: {
        moleculeId: 'aspirin',
        analyteConc: 0.1,
        analyteVol: 20,
        titrantConc: 0.1,
        titrantVolAdded: 10,
        maxTitrantVol: 40,
        temperatureC: 25,
        indicatorId: 'phenolphthalein',
      },
      customTitrationMolecules: [],
      titrationSim: computeTitrationCurve({
        moleculeId: 'aspirin',
        analyteConc: 0.1,
        analyteVol: 20,
        titrantConc: 0.1,
        titrantVolAdded: 10,
        maxTitrantVol: 40,
        temperatureC: 25,
        indicatorId: 'phenolphthalein',
      }),
    });
    assert.equal(entry.module, mod);

    const sanitized = sanitizeExperimentPayload('user-123', entry);
    assert.equal(sanitized.module, mod);

    const rows = notebookEntriesToSheetRows([entry]);
    const parsed = parseSheetRowsToNotebookEntries(rows);
    assert.equal(parsed[0].module, mod);
  }
});

test('chart palette presets meet WCAG AA contrast on dark instrument canvas and sanitize invalid colors', () => {
  // Every accessible preset curve role must achieve >= 4.5:1 contrast against #0A120F
  for (const preset of CHART_PALETTE_PRESETS) {
    for (const [role, hex] of Object.entries(preset.colors)) {
      const ratio = getChartContrastRatio(hex, '#0A120F');
      assert.ok(
        ratio >= 4.5,
        `Expected ${preset.id}.${role} (${hex}) contrast >= 4.5:1, got ${ratio}:1`
      );
    }
  }

  // High contrast preset must outperform standard contrast & brighten axis ticks
  const stdAxis = getChartAxisTokens(false);
  const hcAxis = getChartAxisTokens(true);
  assert.ok(
    getChartContrastRatio(hcAxis.tickFill, '#0A120F') >
      getChartContrastRatio(stdAxis.tickFill, '#0A120F')
  );

  // Sanitization rejects malformed hex values and unknown presets cleanly
  assert.equal(normalizeHexColor('javascript:alert(1)', '#2DD4BF'), '#2DD4BF');
  assert.equal(normalizeHexColor('#56b4e9', '#2DD4BF'), '#56B4E9');

  const sanitized = sanitizeChartPaletteSettings({
    presetId: 'unknown_preset',
    colors: {
      primary: 'not-a-color',
      secondary: '#facc15',
    },
    highContrastAxes: 'yes',
    strokeBoostPx: 99,
  });

  assert.equal(sanitized.presetId, DEFAULT_CHART_PALETTE_SETTINGS.presetId);
  assert.equal(sanitized.colors.primary, DEFAULT_CHART_PALETTE_SETTINGS.colors.primary);
  assert.equal(sanitized.colors.secondary, '#FACC15');
  assert.equal(sanitized.highContrastAxes, false);
  assert.equal(sanitized.strokeBoostPx, 0);
});

test('resolveFirebaseConfig prefers valid localConfig over corrupted env vars, falls back to valid VITE_FIREBASE_* env vars, and rejects malformed config', () => {
  const envTestKey = ['AIza', 'SyTestKeyFromEnv1234567890'].join('');
  const localTestKey = ['AIza', 'SyLocalProvisionedKey1234567'].join('');

  const fromEnvOnly = resolveFirebaseConfig({
    env: {
      VITE_FIREBASE_API_KEY: envTestKey,
      VITE_FIREBASE_AUTH_DOMAIN: 'demo-app.firebaseapp.com',
      VITE_FIREBASE_PROJECT_ID: 'demo-proj-123',
      VITE_FIREBASE_APP_ID: '1:123456:web:abc123def',
      VITE_FIREBASE_FIRESTORE_DATABASE_ID: 'demo-db-1',
    },
    localConfig: null,
  });
  assert.equal(fromEnvOnly.apiKey, envTestKey);
  assert.equal(fromEnvOnly.firestoreDatabaseId, 'demo-db-1');

  const localBeatsCorruptedEnv = resolveFirebaseConfig({
    env: {
      VITE_FIREBASE_API_KEY: 'ojo,ol.io743378ufhgqm',
      VITE_FIREBASE_PROJECT_ID: '][poihgfytd5466568gy9jio8wq09cj/./',
      VITE_FIREBASE_AUTH_DOMAIN: ';[p.l0o,9jik8g78hy',
      VITE_FIREBASE_APP_ID: "=]'/P2090-,XN  XN  NKSDFH Z",
      VITE_FIREBASE_FIRESTORE_DATABASE_ID: '20983QUSCJAQEINAM',
    },
    localConfig: {
      apiKey: localTestKey,
      authDomain: 'local-proj.firebaseapp.com',
      projectId: 'local-proj',
      appId: '1:999888:web:xyz789',
      firestoreDatabaseId: 'ai-studio-db-1',
    },
  });
  assert.equal(localBeatsCorruptedEnv.apiKey, localTestKey);
  assert.equal(localBeatsCorruptedEnv.projectId, 'local-proj');
  assert.equal(localBeatsCorruptedEnv.firestoreDatabaseId, 'ai-studio-db-1');

  assert.throws(() =>
    resolveFirebaseConfig({
      env: {
        VITE_FIREBASE_API_KEY: 'MY_FIREBASE_API_KEY',
      },
      localConfig: null,
    })
  );
});

test('Google Sheets validators reject path traversal IDs and malformed A1 cell ranges', () => {
  assert.equal(assertValidSpreadsheetId('sheet_123-ABC'), 'sheet_123-ABC');
  assert.throws(() => assertValidSpreadsheetId('../etc/passwd'));
  assert.throws(() => assertValidSpreadsheetId('abc?fields=all'));

  assert.equal(assertValidCellRange('a1:g100'), 'A1:G100');
  assert.throws(() => assertValidCellRange('A1:G100?alt=json'));
  assert.throws(() => assertValidCellRange('=IMPORTXML()'));
});

