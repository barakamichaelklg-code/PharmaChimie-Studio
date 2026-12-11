import {
  type InstrumentalSimInput,
  summarizeInstrumentalRun,
} from './analyticalInstrumental';
import {
  analyzeNucleicSequence,
  type BiochemistrySimInput,
  computeAminoAcidState,
  computeBioenergetics,
  computeCarbohydrateMutarotation,
  computeEnzymology,
  computeHemoglobinBinding,
  computeMembraneLipids,
  computePhysioBloodGas,
} from './biochemistry';
import { evaluateFormulation } from './formulation';
import { computeGalenicPreparation, type GalenicSimInput } from './galenic';
import { getStabilityPresetById, simulateStabilityKinetics } from './kinetics';
import { getPkPresetById, simulatePharmacokinetics } from './pharmacokinetics';
import { computeSolutionPreparation, type SolutionPrepInput } from './solutions';
import {
  computePurityAssay,
  computeTitrationCurve,
  getMoleculeById,
  PRESET_DRUG_ASSAYS,
} from './titration';
import type {
  DrugAssaySpec,
  FormulationMolecule,
  KineticsParams,
  LabNotebookEntry,
  PkParams,
  PurityAssayInput,
  TitrationMolecule,
  TitrationParams,
  WorkspaceViewId,
} from './types';

import type { CustomCompoundsStore } from '../utils/customCompoundsStorage';

export interface BuildNotebookEntryParams {
  activeView: WorkspaceViewId | null;
  galenicInput: GalenicSimInput;
  solutionInput: SolutionPrepInput;
  instrumentalInput: InstrumentalSimInput;
  biochemistryInput: BiochemistrySimInput;
  customDrugs: DrugAssaySpec[];
  customCompounds?: CustomCompoundsStore;
  selectedPurityDrugId: string;
  assayInput: PurityAssayInput;
  pkParams: PkParams;
  kineticsParams: KineticsParams;
  formulationMol: FormulationMolecule;
  titrationParams: TitrationParams;
  customTitrationMolecules: TitrationMolecule[];
  titrationSim: ReturnType<typeof computeTitrationCurve>;
}

function formatShortTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)} · ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function buildNotebookEntryFromState(params: BuildNotebookEntryParams): LabNotebookEntry {
  const timestamp = formatShortTimestamp(new Date());
  const id = `run-${Date.now()}`;

  const cc = params.customCompounds;

  switch (params.activeView) {
    case 'galenic': {
      const res = computeGalenicPreparation(params.galenicInput, cc?.galenic);
      return {
        id,
        timestamp,
        module: 'galenic',
        title: `Galénique — ${res.preset.name}`,
        summary: `${res.preset.categoryLabel} · Lot ${res.totalBatchWithOverageG.toFixed(1)} g · PA ${res.activeMassG.toFixed(2)} g`,
        keyMetricLabel: res.primaryMetricLabel,
        keyMetricValue: res.primaryMetricValue,
        statusText: res.statusText,
      };
    }

    case 'solutions': {
      const res = computeSolutionPreparation(params.solutionInput, cc?.solutions);
      return {
        id,
        timestamp,
        module: 'solutions',
        title: `Solution — ${res.preset.name}`,
        summary: `C = ${params.solutionInput.targetConcMolL.toFixed(3)} mol/L · Fiole ${params.solutionInput.targetVolumeMl} mL`,
        keyMetricLabel: res.primaryLabel,
        keyMetricValue: res.primaryValue,
        statusText: res.statusText,
      };
    }

    case 'instrumental': {
      const res = summarizeInstrumentalRun(params.instrumentalInput, {
        calib: cc?.instrCalib,
        ce: cc?.instrCe,
        uv: cc?.instrUv,
        ftir: cc?.instrFtir,
      });
      return {
        id,
        timestamp,
        module: 'instrumental',
        title: res.title,
        summary: res.summary,
        keyMetricLabel: res.keyMetricLabel,
        keyMetricValue: res.keyMetricValue,
        statusText: res.statusText,
      };
    }

    case 'biochemistry': {
      const bi = params.biochemistryInput;
      if (bi.topic === 'enzymology') {
        const res = computeEnzymology(bi, cc?.biochemEnzymes);
        return {
          id,
          timestamp,
          module: 'biochemistry',
          title: `Biochimie — ${res.preset.name}`,
          summary: `Inhibition ${bi.inhibitionType} · [S]=${bi.substrateConcMmol} mM · [I]=${bi.inhibitorConcMmol} mM`,
          keyMetricLabel: 'Km app',
          keyMetricValue: `${res.kmApp.toFixed(3).replace('.', ',')} mM`,
          statusText: `● Inhib. ${res.inhibitionPct.toFixed(1)} %`,
        };
      }
      if (bi.topic === 'amino_acids') {
        const res = computeAminoAcidState(bi.aminoAcidId, bi.aaPh, cc?.biochemAminoAcids);
        return {
          id,
          timestamp,
          module: 'biochemistry',
          title: `Biochimie — ${res.aa.name} (${res.aa.code3})`,
          summary: `pH ${bi.aaPh.toFixed(1)} · ${res.dominantSpecies}`,
          keyMetricLabel: 'pI',
          keyMetricValue: `${res.pI.toFixed(2).replace('.', ',')}`,
          statusText: `● Z = ${res.netCharge > 0 ? '+' : ''}${res.netCharge.toFixed(2)}`,
        };
      }
      if (bi.topic === 'metabolism') {
        const res = computeBioenergetics(bi, cc?.biochemPathways);
        return {
          id,
          timestamp,
          module: 'biochemistry',
          title: `Biochimie — ${res.pathway.name}`,
          summary: `O₂ ${bi.oxygenPct} % · CE ${res.energyCharge.toFixed(2)} · ΔG' ATP = ${res.deltaGAtpKjMol} kJ/mol`,
          keyMetricLabel: 'Rendement',
          keyMetricValue: `${res.totalAtpYield} ATP`,
          statusText: `● ${res.totalCapturedKjMol} kJ/mol`,
        };
      }
      if (bi.topic === 'proteins') {
        const variant = bi.hbVariant ?? 'HbA';
        const res = computeHemoglobinBinding(bi.hbPh, bi.bpgMmol, bi.hbTempC, variant);
        return {
          id,
          timestamp,
          module: 'biochemistry',
          title: `Biochimie — Allostérie ${variant}`,
          summary: `pH ${bi.hbPh.toFixed(2)} · 2,3-BPG ${bi.bpgMmol} mM · ${bi.hbTempC} °C`,
          keyMetricLabel: 'P50',
          keyMetricValue: `${res.p50MmHg} mmHg`,
          statusText: `● O₂ cédé ${res.o2DeliveredPct} %`,
        };
      }
      if (bi.topic === 'carbohydrates') {
        const res = computeCarbohydrateMutarotation(
          bi.carbId ?? 'd_glucose',
          bi.carbTimeMin ?? 30,
          bi.carbTempC ?? 25,
          cc?.biochemCarbs
        );
        return {
          id,
          timestamp,
          module: 'biochemistry',
          title: `Biochimie — ${res.spec.name}`,
          summary: `${res.spec.family} · ${res.anomericRatioLabel}`,
          keyMetricLabel: '[α]D',
          keyMetricValue: `${res.currentOpticalRot > 0 ? '+' : ''}${res.currentOpticalRot}°`,
          statusText: res.spec.isReducing ? '● Fehling (+)' : '● Non réducteur',
        };
      }
      if (bi.topic === 'lipids') {
        const res = computeMembraneLipids(bi.unsatPct, bi.cholPct, bi.chainLengthC, bi.membraneTempC);
        return {
          id,
          timestamp,
          module: 'biochemistry',
          title: `Biochimie — Bicouche Lipidique C${bi.chainLengthC}`,
          summary: `Insat. ${bi.unsatPct} % · Chol. ${bi.cholPct} % · ${bi.membraneTempC} °C`,
          keyMetricLabel: 'Tm',
          keyMetricValue: `${res.tmC} °C`,
          statusText: `● Fluidité ${res.fluidityIndex} %`,
        };
      }
      if (bi.topic === 'nucleic_acids') {
        const dnaForm = bi.nucleicDnaForm ?? 'B';
        const res = analyzeNucleicSequence(bi.dnaSequence, dnaForm);
        return {
          id,
          timestamp,
          module: 'biochemistry',
          title: `Biochimie — ADN-${dnaForm} / ARN (${res.lengthNt} nt)`,
          summary: `Peptide ${res.peptide1Letter.slice(0, 18)}`,
          keyMetricLabel: '% GC / Tm',
          keyMetricValue: `${res.gcPct}% · ${res.tmC}°C`,
          statusText: res.hasStopCodon ? '● Codon STOP' : '● Traduction complète',
        };
      }
      const res = computePhysioBloodGas(bi.pco2MmHg, bi.hco3MmolL);
      return {
        id,
        timestamp,
        module: 'biochemistry',
        title: `Biochimie — Gaz du Sang Sanguin`,
        summary: `pCO₂ ${bi.pco2MmHg} mmHg · HCO₃⁻ ${bi.hco3MmolL} mmol/L`,
        keyMetricLabel: 'pH sang',
        keyMetricValue: `${res.bloodPh.toFixed(2).replace('.', ',')}`,
        statusText: res.status === 'normal' ? `● ${res.disorderLabel}` : `▲ ${res.disorderLabel}`,
      };
    }

    case 'purity': {
      const allDrugs = [...params.customDrugs, ...PRESET_DRUG_ASSAYS];
      const drug = allDrugs.find((d) => d.id === params.selectedPurityDrugId) ?? allDrugs[0];
      const res = computePurityAssay(drug, params.assayInput);
      return {
        id,
        timestamp,
        module: 'purity',
        title: `Pureté ${drug.specialtyName} (${drug.activeIngredient})`,
        summary: `Pesée ${params.assayInput.sampleWeighedMg} mg · Veq ${params.assayInput.equivalenceVolMl.toFixed(2)} mL · PA ${res.activeMassFoundMg.toFixed(1)} mg`,
        keyMetricLabel: 'Pureté',
        keyMetricValue: `${res.purityPct.toFixed(1).replace('.', ',')} % (${res.activeMassFoundMg.toFixed(1).replace('.', ',')} mg)`,
        statusText: res.verdictText,
      };
    }

    case 'pk': {
      const preset = getPkPresetById(params.pkParams.drugId, cc?.pk);
      const sim = simulatePharmacokinetics(params.pkParams, cc?.pk);
      const statusText =
        sim.metrics.status === 'toxic'
          ? '✖ Seuil toxique dépassé'
          : sim.metrics.status === 'subtherapeutic'
            ? '▲ Sous-dosage'
            : '● Dans la cible';
      return {
        id,
        timestamp,
        module: 'pk',
        title: `${preset.name} ${params.pkParams.doseMg} mg`,
        summary: `${params.pkParams.multiDose ? `Toutes les ${params.pkParams.intervalH} h` : 'Dose unique'} · ClCr ${params.pkParams.renalFunctionPct} %`,
        keyMetricLabel: 'Cmax',
        keyMetricValue: `${sim.metrics.cMax.toFixed(2).replace('.', ',')} mg/L`,
        statusText,
      };
    }

    case 'kinetics': {
      const preset = getStabilityPresetById(params.kineticsParams.presetId, cc?.kinetics);
      const sim = simulateStabilityKinetics(params.kineticsParams, cc?.kinetics);
      return {
        id,
        timestamp,
        module: 'kinetics',
        title: `${preset.name} (${params.kineticsParams.temperatureC} °C)`,
        summary: `Ordre ${params.kineticsParams.order} · pH ${params.kineticsParams.ph.toFixed(1)} · Ea ${params.kineticsParams.eaKjMol} kJ/mol`,
        keyMetricLabel: 't90',
        keyMetricValue:
          sim.t90Days >= 365
            ? `${(sim.t90Days / 365).toFixed(1).replace('.', ',')} ans`
            : `${sim.t90Days.toFixed(1).replace('.', ',')} j`,
        statusText:
          sim.t90Days >= 90
            ? '● Stable (t90 ≥ 90 j)'
            : sim.t90Days >= 14
              ? '▲ Péremption modérée'
              : '✖ Dégradation rapide',
      };
    }

    case 'formulation': {
      const report = evaluateFormulation(params.formulationMol);
      return {
        id,
        timestamp,
        module: 'formulation',
        title: `${params.formulationMol.name} — Classe BCS ${report.bcsClass}`,
        summary: `MW ${params.formulationMol.mw} · logP ${params.formulationMol.logP.toFixed(1)} · PSA ${params.formulationMol.psa} Å²`,
        keyMetricLabel: 'Fa',
        keyMetricValue: `${report.estimatedAbsorptionPct} %`,
        statusText: report.passesLipinski ? '● Conforme Lipinski' : '✖ Non conforme Lipinski',
      };
    }

    default: {
      const mol = getMoleculeById(
        params.titrationParams.moleculeId,
        params.customTitrationMolecules
      );
      const sim = params.titrationSim;
      return {
        id,
        timestamp,
        module: 'titration',
        title: `Titrage ${mol.name}`,
        summary: `V = ${params.titrationParams.titrantVolAdded.toFixed(1)} mL · Ca = ${params.titrationParams.analyteConc.toFixed(2)} mol/L · T = ${params.titrationParams.temperatureC} °C`,
        keyMetricLabel: 'pH',
        keyMetricValue: `${sim.currentPh.toFixed(2).replace('.', ',')} (Veq ${sim.equivalenceVol.toFixed(1)} mL)`,
        statusText:
          Math.abs(params.titrationParams.titrantVolAdded - sim.equivalenceVol) <= 0.4
            ? '● Équivalence atteinte'
            : '● Mesure enregistrée',
      };
    }
  }
}
