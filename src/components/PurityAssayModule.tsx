import { useMemo, useState } from 'react';
import {
  ArrowRight,
  FlaskConical,
  Pill,
  Plus,
  Trash2,
} from 'lucide-react';
import { computePurityAssay, PRESET_DRUG_ASSAYS } from '../sim/titration';
import type {
  DrugAssaySpec,
  MoleculeAcidBaseType,
  PurityAssayInput,
} from '../sim/types';
import { RadialKpiCard } from './RadialKpiCard';

interface PurityAssayModuleProps {
  customDrugs: DrugAssaySpec[];
  selectedDrugId: string;
  assayInput: PurityAssayInput;
  titrationVeqMl: number;
  titrationTitrantConc: number;
  onSelectDrug: (drugId: string) => void;
  onAddCustomDrug: (drug: DrugAssaySpec) => void;
  onDeleteCustomDrug: (drugId: string) => void;
  onChangeAssayInput: (next: PurityAssayInput) => void;
  onLaunchTitrationForDrug: (drug: DrugAssaySpec) => void;
  allowCustomDrugs?: boolean;
}

export function PurityAssayModule({
  customDrugs,
  selectedDrugId,
  assayInput,
  titrationVeqMl,
  titrationTitrantConc,
  onSelectDrug,
  onAddCustomDrug,
  onDeleteCustomDrug,
  onChangeAssayInput,
  onLaunchTitrationForDrug,
  allowCustomDrugs = true,
}: PurityAssayModuleProps) {
  const allDrugs = useMemo(
    () => [...customDrugs, ...PRESET_DRUG_ASSAYS],
    [customDrugs]
  );

  const selectedDrug = useMemo(
    () => allDrugs.find((d) => d.id === selectedDrugId) ?? allDrugs[0],
    [allDrugs, selectedDrugId]
  );

  const result = useMemo(
    () => computePurityAssay(selectedDrug, assayInput),
    [selectedDrug, assayInput]
  );

  const [showAddForm, setShowAddForm] = useState(false);
  const [specialtyName, setSpecialtyName] = useState('');
  const [activeIngredient, setActiveIngredient] = useState('');
  const [formula, setFormula] = useState('');
  const [therapeuticClass, setTherapeuticClass] = useState('');
  const [acidBaseType, setAcidBaseType] = useState<MoleculeAcidBaseType>('weak_acid');
  const [pKa1, setPKa1] = useState('4.20');
  const [pKa2, setPKa2] = useState('7.50');
  const [molarMass, setMolarMass] = useState('176.12');
  const [labeledActiveMg, setLabeledActiveMg] = useState('500');
  const [normPreset, setNormPreset] = useState<'galenic' | 'raw'>('galenic');
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmitNewDrug = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSpecialty = specialtyName.trim();
    const cleanActive = activeIngredient.trim() || cleanSpecialty;
    const parsedMw = Number(molarMass);
    const parsedPka1 = Number(pKa1);
    const parsedPka2 = Number(pKa2);
    const parsedDose = Number(labeledActiveMg);

    if (!cleanSpecialty) {
      setFormError('Veuillez saisir le nom du médicament à doser.');
      return;
    }
    if (!Number.isFinite(parsedMw) || parsedMw <= 10 || parsedMw > 3000) {
      setFormError('La masse molaire doit être comprise entre 10 et 3000 g/mol.');
      return;
    }
    if (!Number.isFinite(parsedPka1) || parsedPka1 < 0 || parsedPka1 > 14) {
      setFormError('Le pKa₁ doit être compris entre 0 et 14.');
      return;
    }
    if (!Number.isFinite(parsedDose) || parsedDose <= 0) {
      setFormError('La teneur théorique en principe actif (mg) doit être positive.');
      return;
    }

    const newDrug: DrugAssaySpec = {
      id: `custom-${Date.now()}`,
      specialtyName: cleanSpecialty,
      activeIngredient: cleanActive,
      formula: formula.trim() || 'CₓHᵧN₂O',
      therapeuticClass: therapeuticClass.trim() || 'Spécialité pharmaceutique ajoutée',
      type: acidBaseType,
      pKa1: parsedPka1,
      pKa2:
        acidBaseType === 'ampholyte' && Number.isFinite(parsedPka2)
          ? parsedPka2
          : undefined,
      molarMass: parsedMw,
      labeledActiveMg: parsedDose,
      expectedPurityMinPct: normPreset === 'raw' ? 99.0 : 95.0,
      expectedPurityMaxPct: normPreset === 'raw' ? 100.5 : 105.0,
      isCustom: true,
    };

    onAddCustomDrug(newDrug);
    onChangeAssayInput({
      ...assayInput,
      sampleWeighedMg: parsedDose,
      equivalenceVolMl: Number(
        (
          (parsedDose / Math.max(1, parsedMw)) /
          Math.max(0.001, assayInput.titrantConcMolL * assayInput.dilutionFactor * assayInput.stoichRatio)
        ).toFixed(2)
      ),
    });

    setSpecialtyName('');
    setActiveIngredient('');
    setFormula('');
    setTherapeuticClass('');
    setFormError(null);
    setShowAddForm(false);
  };

  const statusColor =
    result.status === 'conforme'
      ? { text: 'text-[#2DD4BF]', ring: '#2DD4BF' }
      : result.status === 'sous_dose'
        ? { text: 'text-amber-400', ring: '#FBBF24' }
        : { text: 'text-rose-400', ring: '#FB7185' };

  const activeFractionBarPct = Math.max(0, Math.min(100, result.purityPct));
  const impurityFractionBarPct = Math.max(0, 100 - activeFractionBarPct);

  const gaugeMin = 80;
  const gaugeMax = 115;
  const toGaugePct = (val: number) =>
    Math.max(0, Math.min(100, ((val - gaugeMin) / (gaugeMax - gaugeMin)) * 100));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Drug Selection + Add Drug Form + Experimental Assay Inputs */}
      <aside className="lg:col-span-5 xl:col-span-4 space-y-5">
        <div className="bg-[#111C18]/92 backdrop-blur-xs border border-[#1F322B] rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-display font-bold text-[#F1F7F4]">
                Médicament & Principe Actif
              </h2>
              <p className="text-xs text-[#8FA89F] mt-0.5">
                Ajoutez un médicament pour le doser et vérifier sa pureté.
              </p>
            </div>
            {allowCustomDrugs ? (
              <button
                type="button"
                data-testid="toggle-add-drug-btn"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#031912] bg-[#16B384] hover:bg-[#1CC994] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden={true} />
                <span>{showAddForm ? 'Fermer' : 'Ajouter'}</span>
              </button>
            ) : (
              <span className="px-2.5 py-1 text-[10px] font-mono text-amber-300 bg-amber-950/50 border border-amber-500/35 rounded-lg whitespace-nowrap shrink-0">
                Verrouillé Admin
              </span>
            )}
          </div>

          {showAddForm && allowCustomDrugs && (
            <form
              onSubmit={handleSubmitNewDrug}
              data-testid="add-drug-form"
              className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3.5 space-y-3"
            >
              <div className="text-xs font-semibold text-[#F1F7F4]">
                Nouveau médicament à doser
              </div>

              <div className="space-y-1">
                <label htmlFor="new-drug-name" className="block text-[11px] font-medium text-[#C5D6CF]">
                  Nom du médicament / spécialité *
                </label>
                <input
                  id="new-drug-name"
                  type="text"
                  required
                  value={specialtyName}
                  onChange={(e) => setSpecialtyName(e.target.value)}
                  placeholder="Ex: Ciprofloxacine 500 mg"
                  className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#111C18] border border-[#1F322B] rounded-xl placeholder:text-[#6E877E] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label htmlFor="new-drug-dci" className="block text-[11px] font-medium text-[#C5D6CF]">
                    Principe actif (DCI)
                  </label>
                  <input
                    id="new-drug-dci"
                    type="text"
                    value={activeIngredient}
                    onChange={(e) => setActiveIngredient(e.target.value)}
                    placeholder="Ex: Ciprofloxacine"
                    className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#111C18] border border-[#1F322B] rounded-xl placeholder:text-[#6E877E] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="new-drug-formula" className="block text-[11px] font-medium text-[#C5D6CF]">
                    Formule chimique
                  </label>
                  <input
                    id="new-drug-formula"
                    type="text"
                    value={formula}
                    onChange={(e) => setFormula(e.target.value)}
                    placeholder="Ex: C₁₇H₁₈FN₃O₃"
                    className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#111C18] border border-[#1F322B] rounded-xl placeholder:text-[#6E877E] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label htmlFor="new-drug-type" className="block text-[11px] font-medium text-[#C5D6CF]">
                    Nature acido-basique
                  </label>
                  <select
                    id="new-drug-type"
                    value={acidBaseType}
                    onChange={(e) => setAcidBaseType(e.target.value as MoleculeAcidBaseType)}
                    className="w-full px-2.5 py-2 text-xs text-[#F1F7F4] bg-[#111C18] border border-[#1F322B] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                  >
                    <option value="weak_acid">Acide faible</option>
                    <option value="weak_base">Base faible</option>
                    <option value="ampholyte">Amphotère</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="new-drug-class" className="block text-[11px] font-medium text-[#C5D6CF]">
                    Classe thérapeutique
                  </label>
                  <input
                    id="new-drug-class"
                    type="text"
                    value={therapeuticClass}
                    onChange={(e) => setTherapeuticClass(e.target.value)}
                    placeholder="Ex: Antibiotique"
                    className="w-full px-2.5 py-2 text-xs text-[#F1F7F4] bg-[#111C18] border border-[#1F322B] rounded-xl placeholder:text-[#6E877E] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label htmlFor="new-drug-mw" className="block text-[11px] font-medium text-[#C5D6CF]">
                    M (g/mol)
                  </label>
                  <input
                    id="new-drug-mw"
                    type="number"
                    step="0.01"
                    min="10"
                    max="3000"
                    value={molarMass}
                    onChange={(e) => setMolarMass(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#111C18] border border-[#1F322B] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="new-drug-pka1" className="block text-[11px] font-medium text-[#C5D6CF]">
                    pKa₁
                  </label>
                  <input
                    id="new-drug-pka1"
                    type="number"
                    step="0.01"
                    min="0"
                    max="14"
                    value={pKa1}
                    onChange={(e) => setPKa1(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#111C18] border border-[#1F322B] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="new-drug-dose" className="block text-[11px] font-medium text-[#C5D6CF]">
                    Dose (mg)
                  </label>
                  <input
                    id="new-drug-dose"
                    type="number"
                    step="1"
                    min="1"
                    value={labeledActiveMg}
                    onChange={(e) => setLabeledActiveMg(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#111C18] border border-[#1F322B] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                  />
                </div>
              </div>

              {acidBaseType === 'ampholyte' && (
                <div className="space-y-1">
                  <label htmlFor="new-drug-pka2" className="block text-[11px] font-medium text-[#C5D6CF]">
                    pKa₂ (fonction basique)
                  </label>
                  <input
                    id="new-drug-pka2"
                    type="number"
                    step="0.01"
                    min="0"
                    max="14"
                    value={pKa2}
                    onChange={(e) => setPKa2(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#111C18] border border-[#1F322B] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                  />
                </div>
              )}

              <div className="space-y-1">
                <span className="block text-[11px] font-medium text-[#C5D6CF]">
                  Critère de pureté pharmacopée
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNormPreset('galenic')}
                    className={`px-2.5 py-1.5 text-[11px] font-medium rounded-xl border cursor-pointer transition-colors ${
                      normPreset === 'galenic'
                        ? 'bg-[#132A22] border-[#2DD4BF] text-[#F1F7F4]'
                        : 'bg-[#111C18] border-[#1F322B] text-[#8FA89F]'
                    }`}
                  >
                    Forme finie (95–105 %)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNormPreset('raw')}
                    className={`px-2.5 py-1.5 text-[11px] font-medium rounded-xl border cursor-pointer transition-colors ${
                      normPreset === 'raw'
                        ? 'bg-[#132A22] border-[#2DD4BF] text-[#F1F7F4]'
                        : 'bg-[#111C18] border-[#1F322B] text-[#8FA89F]'
                    }`}
                  >
                    Matière pure (99–100,5 %)
                  </button>
                </div>
              </div>

              {formError && (
                <div className="text-[11px] text-rose-400 font-medium">{formError}</div>
              )}

              <button
                type="submit"
                data-testid="submit-new-drug-btn"
                className="w-full py-2 px-3 text-xs font-semibold text-[#031912] bg-[#16B384] hover:bg-[#1CC994] rounded-xl transition-colors cursor-pointer"
              >
                Enregistrer et analyser ce médicament
              </button>
            </form>
          )}

          {/* Drug Selector */}
          <div className="space-y-1.5">
            <label htmlFor="purity-drug-select" className="block text-xs font-medium text-[#C5D6CF]">
              Médicament sélectionné
            </label>
            <div className="flex items-center gap-2">
              <select
                id="purity-drug-select"
                value={selectedDrug.id}
                onChange={(e) => onSelectDrug(e.target.value)}
                className="flex-1 px-3 py-2 text-xs font-medium text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
              >
                {customDrugs.length > 0 && (
                  <optgroup label="Médicaments ajoutés">
                    {customDrugs.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.specialtyName} — {d.activeIngredient}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Référentiel pharmacopée">
                  {PRESET_DRUG_ASSAYS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.specialtyName}
                    </option>
                  ))}
                </optgroup>
              </select>

              {selectedDrug.isCustom && (
                <button
                  type="button"
                  onClick={() => onDeleteCustomDrug(selectedDrug.id)}
                  title="Supprimer ce médicament personnalisé"
                  aria-label={`Supprimer ${selectedDrug.specialtyName}`}
                  className="p-2 text-[#8FA89F] hover:text-rose-400 bg-[#0A120F] border border-[#1D2F28] rounded-xl transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" aria-hidden={true} />
                </button>
              )}
            </div>
          </div>

          <hr className="border-[#1D2F28]" />

          {/* Experimental Assay Inputs */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#F1F7F4]">
                Données du dosage (Paillasse)
              </span>
              <button
                type="button"
                onClick={() =>
                  onChangeAssayInput({
                    ...assayInput,
                    equivalenceVolMl: Number(titrationVeqMl.toFixed(2)),
                    titrantConcMolL: Number(titrationTitrantConc.toFixed(3)),
                  })
                }
                className="text-[11px] font-medium text-[#2DD4BF] hover:text-[#5EEAD4] underline underline-offset-2 cursor-pointer"
              >
                Importer Veq du Titrage
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label htmlFor="assay-sample-mg" className="block text-[11px] font-medium text-[#9BB3AA]">
                  Masse pesée (mg)
                </label>
                <input
                  id="assay-sample-mg"
                  type="number"
                  step="0.5"
                  min="1"
                  value={assayInput.sampleWeighedMg}
                  onChange={(e) =>
                    onChangeAssayInput({
                      ...assayInput,
                      sampleWeighedMg: Math.max(0.1, Number(e.target.value) || 0.1),
                    })
                  }
                  className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="assay-veq-ml" className="block text-[11px] font-medium text-[#9BB3AA]">
                  Veq mesuré (mL)
                </label>
                <input
                  id="assay-veq-ml"
                  type="number"
                  step="0.05"
                  min="0"
                  value={assayInput.equivalenceVolMl}
                  onChange={(e) =>
                    onChangeAssayInput({
                      ...assayInput,
                      equivalenceVolMl: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="assay-cb" className="block text-[11px] font-medium text-[#9BB3AA]">
                  Titrant Cb (mol/L)
                </label>
                <input
                  id="assay-cb"
                  type="number"
                  step="0.01"
                  min="0.005"
                  value={assayInput.titrantConcMolL}
                  onChange={(e) =>
                    onChangeAssayInput({
                      ...assayInput,
                      titrantConcMolL: Math.max(0.001, Number(e.target.value) || 0.1),
                    })
                  }
                  className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="assay-dil" className="block text-[11px] font-medium text-[#9BB3AA]">
                  Facteur dilution
                </label>
                <input
                  id="assay-dil"
                  type="number"
                  step="1"
                  min="1"
                  max="100"
                  value={assayInput.dilutionFactor}
                  onChange={(e) =>
                    onChangeAssayInput({
                      ...assayInput,
                      dilutionFactor: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="w-full px-3 py-1.5 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                />
              </div>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => onLaunchTitrationForDrug(selectedDrug)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#031912] bg-[#16B384] hover:bg-[#1CC994] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5" aria-hidden={true} />
                <span>Doser dans Titrage pH</span>
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Column: Radial KPIs + Purity & Active Ingredient Analytical Workbench */}
      <div className="lg:col-span-7 xl:col-span-8 space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <RadialKpiCard
            label="Pureté mesurée"
            value={result.purityPct.toFixed(1).replace('.', ',')}
            unit="%"
            subtitle={`Norme ${selectedDrug.expectedPurityMinPct}–${selectedDrug.expectedPurityMaxPct} %`}
            progressPct={Math.min(100, result.purityPct)}
            highlight={true}
            ringColor={statusColor.ring}
            testId="purity-percent"
          />
          <RadialKpiCard
            label="Principe actif dosé"
            value={result.activeMassFoundMg.toFixed(1).replace('.', ',')}
            unit="mg"
            subtitle={selectedDrug.activeIngredient}
            progressPct={Math.min(
              100,
              (result.activeMassFoundMg / Math.max(1, assayInput.sampleWeighedMg)) * 100
            )}
            ringColor="#38BDF8"
            testId="purity-active-mg"
          />
          <RadialKpiCard
            label="Recouvrement / Dose"
            value={result.recoveryVsLabeledPct.toFixed(1).replace('.', ',')}
            unit="%"
            subtitle={`Théorique : ${selectedDrug.labeledActiveMg} mg`}
            progressPct={Math.min(100, result.recoveryVsLabeledPct)}
            ringColor="#A3E635"
          />
          <RadialKpiCard
            label="Veq théorique"
            value={result.theoreticalVeqMl.toFixed(2).replace('.', ',')}
            unit="mL"
            subtitle={`Mesuré : ${assayInput.equivalenceVolMl.toFixed(2).replace('.', ',')} mL`}
            progressPct={Math.min(
              100,
              (assayInput.equivalenceVolMl / Math.max(0.1, result.theoreticalVeqMl)) * 100
            )}
            ringColor="#16B384"
            valueClassName="text-[#2DD4BF]"
          />
        </div>

        {/* Main Analytical Report Card */}
        <div className="bg-[#111C18]/92 backdrop-blur-xs border border-[#1F322B] rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1D2F28] pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#8FA89F]">
                <span className="font-mono text-[#C5D6CF]">{selectedDrug.formula}</span>
                <span aria-hidden="true">·</span>
                <span>Principe actif : {selectedDrug.activeIngredient}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  M = {selectedDrug.molarMass.toFixed(2).replace('.', ',')} g/mol
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  pKa₁ = {selectedDrug.pKa1.toFixed(2).replace('.', ',')}
                </span>
              </div>
              <h1 className="text-xl font-bold text-[#F1F7F4] mt-1">
                {selectedDrug.specialtyName}
              </h1>
              <p className="text-xs text-[#9BB3AA] mt-0.5">
                {selectedDrug.therapeuticClass} · Teneur annoncée {selectedDrug.labeledActiveMg} mg
              </p>
            </div>
            <div data-testid="purity-verdict" className={`text-xs font-semibold ${statusColor.text}`}>
              {result.verdictText}
            </div>
          </div>

          {/* Mass Composition Bar */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#F1F7F4]">
                Fraction massique dans l’échantillon pesé ({assayInput.sampleWeighedMg.toFixed(1)} mg)
              </span>
              <div className="flex items-center gap-4 font-mono text-[11px] text-[#9BB3AA]">
                <span className="text-[#2DD4BF] font-semibold">
                  Principe actif : {activeFractionBarPct.toFixed(1).replace('.', ',')} % (
                  {result.activeMassFoundMg.toFixed(1).replace('.', ',')} mg)
                </span>
                <span>
                  Excipients / Impuretés : {impurityFractionBarPct.toFixed(1).replace('.', ',')} %
                </span>
              </div>
            </div>

            <div className="h-3.5 w-full rounded-full overflow-hidden bg-[#0A120F] border border-[#1D2F28] flex">
              <div
                style={{ width: `${activeFractionBarPct}%` }}
                className="bg-[#2DD4BF] transition-all duration-300"
                title="Principe actif dosé"
              />
              <div
                style={{ width: `${impurityFractionBarPct}%` }}
                className="bg-[#A3E635]/40 transition-all duration-300"
                title="Excipients ou impuretés"
              />
            </div>
          </div>

          {/* Pharmacopeia Acceptance Range Gauge */}
          <div className="border border-[#1D2F28] rounded-xl p-4 bg-[#0A120F] space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#F1F7F4]">
                Position sur la plage d’acceptation pharmacopée
              </span>
              <span className="font-mono text-[#9BB3AA]">
                [{selectedDrug.expectedPurityMinPct.toFixed(1)} % –{' '}
                {selectedDrug.expectedPurityMaxPct.toFixed(1)} %]
              </span>
            </div>

            <div className="relative h-7 rounded-full bg-[#111C18] border border-[#1F322B] overflow-hidden">
              <div
                className="absolute top-0 bottom-0 bg-[#16B384]/25 border-x border-[#2DD4BF]/60"
                style={{
                  left: `${toGaugePct(selectedDrug.expectedPurityMinPct)}%`,
                  width: `${Math.max(
                    3,
                    toGaugePct(selectedDrug.expectedPurityMaxPct) -
                      toGaugePct(selectedDrug.expectedPurityMinPct)
                  )}%`,
                }}
              />
              <div
                className="absolute top-0 bottom-0 w-px bg-[#47665B]"
                style={{ left: `${toGaugePct(100)}%` }}
              />
              <div
                className="absolute top-1 bottom-1 w-2.5 -ml-1.5 rounded-full bg-[#F1F7F4] ring-2 ring-[#0A120F] shadow-xs transition-all duration-300"
                style={{ left: `${toGaugePct(result.purityPct)}%` }}
                title={`Pureté mesurée : ${result.purityPct.toFixed(1)} %`}
              />
            </div>

            <div className="flex justify-between text-[11px] font-mono text-[#6E877E]">
              <span>80 %</span>
              <span>90 %</span>
              <span className="text-[#2DD4BF] font-semibold">100 %</span>
              <span>110 %</span>
              <span>115 %</span>
            </div>
          </div>

          {/* Analytical Stoichiometry Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-xl border border-[#1D2F28] bg-[#0A120F]">
              <div className="text-[11px] text-[#8FA89F]">Quantité de titrant versée</div>
              <div className="text-base font-mono font-bold text-[#F1F7F4] mt-1 tabular-nums">
                {result.molesTitrantMmol.toFixed(3).replace('.', ',')} mmol
              </div>
              <div className="text-[11px] text-[#6E877E] mt-0.5">
                Cb × Veq ({assayInput.titrantConcMolL} × {assayInput.equivalenceVolMl} mL)
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-[#1D2F28] bg-[#0A120F]">
              <div className="text-[11px] text-[#8FA89F]">Moles de principe actif</div>
              <div className="text-base font-mono font-bold text-[#2DD4BF] mt-1 tabular-nums">
                {result.molesActiveMmol.toFixed(3).replace('.', ',')} mmol
              </div>
              <div className="text-[11px] text-[#6E877E] mt-0.5">
                Dilution ×{assayInput.dilutionFactor} · Stœchio {assayInput.stoichRatio}:1
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-[#1D2F28] bg-[#0A120F] flex flex-col justify-between">
              <div>
                <div className="text-[11px] text-[#8FA89F]">Passage paillasse</div>
                <div className="text-xs font-semibold text-[#F1F7F4] mt-1">
                  Courbe de titrage pH = f(V)
                </div>
              </div>
              <button
                type="button"
                onClick={() => onLaunchTitrationForDrug(selectedDrug)}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#2DD4BF] hover:text-[#5EEAD4] cursor-pointer"
              >
                <Pill className="w-3.5 h-3.5" aria-hidden={true} />
                <span>Simuler ce médicament</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden={true} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
