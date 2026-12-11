import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Atom,
  Beaker,
  Dna,
  FlaskConical,
  Layers,
  Lock,
  Pill,
  Radio,
  TestTube2,
  Timer,
} from 'lucide-react';
import type { EnabledModulesMap } from '../server/adminSecurity';
import type { InstrumentalTopicId } from '../sim/analyticalInstrumental';
import type { BiochemistryTopicId } from '../sim/biochemistry';
import type { GalenicFormCategory } from '../sim/galenic';

export type SimulationDisciplineId = 'galenique' | 'analytique' | 'biochimie';
export type HomePresetHint =
  | 'biochem_ampholyte'
  | GalenicFormCategory
  | { biochemTopic: BiochemistryTopicId }
  | { instrumentalTopic: InstrumentalTopicId; spectroSubMode?: 'uv_vis' | 'ftir' | 'atomic' };

interface DisciplineSimulationOption {
  id: string;
  targetView: keyof EnabledModulesMap;
  title: string;
  description: string;
  presetHint?: HomePresetHint;
  quickForms?: { label: string; category: GalenicFormCategory }[];
  quickTopics?: { label: string; topic: BiochemistryTopicId }[];
  quickInstrTopics?: {
    label: string;
    topic: InstrumentalTopicId;
    spectroSubMode?: 'uv_vis' | 'ftir' | 'atomic';
  }[];
  Icon: typeof FlaskConical;
}

interface DisciplineCategory {
  id: SimulationDisciplineId;
  title: string;
  subtitle: string;
  description: string;
  Icon: typeof Beaker;
  simulations: DisciplineSimulationOption[];
}

const DISCIPLINES: DisciplineCategory[] = [
  {
    id: 'galenique',
    title: 'Galénique',
    subtitle: 'Formes pharmaceutiques, formulation & stabilité',
    description:
      'Préparation des crèmes, pommades hydrophiles/lipophiles, pâtes, solutions, suppositoires, gélules, classification BCS et stabilité ICH.',
    Icon: Layers,
    simulations: [
      {
        id: 'gal-compounding',
        targetView: 'galenic',
        title: 'Préparations Galéniques (F.T.M. / Ph. Eur.)',
        description:
          'Formules maîtresses F.T.M., BHL Davies & ATLAS, hydrogels Carbomère, suspensions (Stokes & F=Vu/Vo), facteur f de Denoël, ovules, gélules 000–5, trituration 1/10 et posologie pédiatrique.',
        Icon: Layers,
        quickForms: [
          { label: 'Crèmes H/E & E/H', category: 'cream' },
          { label: 'Pommade Hydro & Gel', category: 'ointment_hydro' },
          { label: 'Pommade Hydrophobe', category: 'ointment_lipo' },
          { label: 'Pâtes F.T.M.', category: 'paste' },
          { label: 'Solutions & Suspensions', category: 'solution' },
          { label: 'Suppositoires & Ovules', category: 'suppository' },
          { label: 'Gélules & Poudres', category: 'capsule_gel' },
        ],
      },
      {
        id: 'gal-formulation',
        targetView: 'formulation',
        title: 'Formulation & Classe BCS',
        description:
          'Évaluation de la solubilité, perméabilité, règles de Lipinski et fraction absorbée.',
        Icon: Atom,
      },
      {
        id: 'gal-kinetics',
        targetView: 'kinetics',
        title: 'Stabilité & Cinétique ICH',
        description:
          'Modélisation de dégradation d’Arrhenius (t90), influence du pH et essais accélérés.',
        Icon: Timer,
      },
    ],
  },
  {
    id: 'analytique',
    title: 'Chimie Analytique',
    subtitle: 'Dosage, solutions, chromatographies & spectroscopies',
    description:
      'Dosage quantitatif du principe actif, solutions titrées, titrage pH, CLHP/CPG, CCM, ionique, électrophorèse capillaire, UV-Vis, FTIR et SAA/ICP.',
    Icon: FlaskConical,
    simulations: [
      {
        id: 'ana-instrumental',
        targetView: 'instrumental',
        title: 'Analyse Instrumentale & Spectroscopies (CHAN II)',
        description:
          'CLHP & CPG (Purnell, Van Deemter, 6 détecteurs), CCM planaire, CEI & étalonnage (pastis trans-anéthole, sel de régime), EC, UV-Vis (paracétamol, B12, tétracycline, quinine), FTIR et SAA/ICP.',
        Icon: Radio,
        quickInstrTopics: [
          { label: 'UV-Visible (200–800 nm)', topic: 'spectroscopy', spectroSubMode: 'uv_vis' },
          { label: 'CLHP & CPG', topic: 'hplc_gc' },
          { label: 'CCM Planaire', topic: 'tlc' },
          { label: 'Ionique & Étalonnage', topic: 'ion_calib' },
          { label: 'Électrophorèse Cap.', topic: 'capillary_ep' },
          { label: 'FTIR & Atomique', topic: 'spectroscopy', spectroSubMode: 'ftir' },
        ],
      },
      {
        id: 'ana-purity',
        targetView: 'purity',
        title: 'Médicament, Dosage & Pureté',
        description:
          'Ajout de spécialités pharmaceutiques, teneur réelle en principe actif et verdict Ph. Eur.',
        Icon: Pill,
      },
      {
        id: 'ana-solutions',
        targetView: 'solutions',
        title: 'Préparation de Solutions',
        description:
          'Pesée de solides (NaOH, KHP), dilution d’acides concentrés (HCl, H₂SO₄), tampons pH et réactifs.',
        Icon: TestTube2,
      },
      {
        id: 'ana-titration',
        targetView: 'titration',
        title: 'Titrage Acido-Basique pH',
        description:
          'Calcul exact par bilan de charges, courbe pH = f(V), dérivée dpH/dV et indicateurs.',
        Icon: FlaskConical,
      },
    ],
  },
  {
    id: 'biochimie',
    title: 'Biochimie',
    subtitle: 'Enzymologie, métabolisme, macromolécules & ADME',
    description:
      'Cinétique enzymatique, 20 acides aminés & pI, bioénergétique (Glycolyse, Krebs, β-oxydation), hémoglobine, lipides membranaires, ADN/ARN, gaz du sang et PK.',
    Icon: Dna,
    simulations: [
      {
        id: 'bio-complete',
        targetView: 'biochemistry',
        title: 'Biochimie Fondamentale & Métabolique (Toute la Biochimie)',
        description:
          'Programme complet (22 chapitres) : enzymologie & coenzymes, 20 acides aminés & peptides, protéines/O₂/immunité Ig, glucides & mutarotation, lipides/lipoprotéines, métabolisme/Calvin, ADN-A/B/Z & gaz du sang.',
        Icon: Dna,
        quickTopics: [
          { label: 'Enzymologie', topic: 'enzymology' },
          { label: 'Acides Aminés', topic: 'amino_acids' },
          { label: 'Protéines, O₂ & Ig', topic: 'proteins' },
          { label: 'Glucides & GAG', topic: 'carbohydrates' },
          { label: 'Lipides & Lipoprot.', topic: 'lipids' },
          { label: 'Métabolisme & Calvin', topic: 'metabolism' },
          { label: 'ADN / ARN & Codons', topic: 'nucleic_acids' },
          { label: 'Gaz du Sang', topic: 'physio_buffer' },
        ],
      },
      {
        id: 'bio-pk',
        targetView: 'pk',
        title: 'Pharmacocinétique ADME',
        description:
          'Profils plasmatiques mono/multi-doses, fenêtre thérapeutique CME/CMT et ajustement rénal.',
        Icon: Activity,
      },
      {
        id: 'bio-speciation',
        targetView: 'titration',
        presetHint: 'biochem_ampholyte',
        title: 'Spéciation Ionique & pH Physiologique',
        description:
          'Étude des ampholytes (amoxicilline à 37 °C) et fraction neutre pour l’absorption membranaire.',
        Icon: Dna,
      },
    ],
  },
];

interface HomeHubProps {
  enabledModules: EnabledModulesMap;
  isAdminActive: boolean;
  onLaunchSimulation: (
    view: keyof EnabledModulesMap,
    presetHint?: HomePresetHint
  ) => void;
}

export function HomeHub({
  enabledModules,
  isAdminActive,
  onLaunchSimulation,
}: HomeHubProps) {
  const [selectedDiscipline, setSelectedDiscipline] =
    useState<SimulationDisciplineId>('galenique');

  const activeCategory =
    DISCIPLINES.find((d) => d.id === selectedDiscipline) ?? DISCIPLINES[0];

  return (
    <div className="space-y-6" data-testid="home-hub">
      {/* Header Intro */}
      <section className="bg-[#111C18]/92 backdrop-blur-xs border border-[#1F322B] rounded-2xl p-5 sm:p-6">
        <div className="max-w-2xl space-y-1.5">
          <h2 className="text-lg sm:text-xl font-display font-bold text-[#F1F7F4]">
            Choisissez un domaine de simulation
          </h2>
          <p className="text-xs sm:text-sm text-[#8FA89F] leading-relaxed">
            Sélectionnez une discipline pharmaceutique ci-dessous ou lancez directement un sous-module.
          </p>
        </div>

        {/* 3 Discipline Selection Cards */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          {DISCIPLINES.map((disc) => {
            const isSelected = selectedDiscipline === disc.id;
            const Icon = disc.Icon;
            return (
              <button
                key={disc.id}
                type="button"
                data-testid={`discipline-btn-${disc.id}`}
                aria-pressed={isSelected}
                onClick={() => setSelectedDiscipline(disc.id)}
                className={`text-left rounded-2xl p-5 border transition-all duration-150 cursor-pointer flex flex-col justify-between gap-4 ${
                  isSelected
                    ? 'bg-[#132A22] border-[#2DD4BF] shadow-md'
                    : 'bg-[#0A120F] border-[#1D2F28] hover:border-[#2C4A3E] hover:bg-[#0F1B17]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[#16B384] text-[#031912]'
                          : 'bg-[#132A22] text-[#2DD4BF] border border-[#235C48]'
                      }`}
                    >
                      <Icon className="w-5 h-5" aria-hidden={true} />
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-[#8FA89F]">
                      {disc.simulations.length} simulations
                    </span>
                  </div>

                  <div>
                    <div className="text-base font-display font-bold text-[#F1F7F4]">
                      {disc.title}
                    </div>
                    <div className="text-xs font-medium text-[#2DD4BF] mt-0.5">
                      {disc.subtitle}
                    </div>
                  </div>

                  <p className="text-xs text-[#9BB3AA] leading-relaxed">
                    {disc.description}
                  </p>
                </div>

                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F1F7F4]">
                  <span>{isSelected ? 'Masquer les simulations' : 'Voir les simulations'}</span>
                  <ArrowRight
                    className={`w-3.5 h-3.5 text-[#2DD4BF] transition-transform ${
                      isSelected ? 'rotate-90' : ''
                    }`}
                    aria-hidden={true}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Revealed Simulations for the Selected Discipline */}
      {activeCategory && (
        <section
          data-testid={`discipline-panel-${activeCategory.id}`}
          className="bg-[#111C18]/92 backdrop-blur-xs border border-[#235C48] rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-display font-bold text-[#F1F7F4]">
                Simulations — {activeCategory.title}
              </h3>
              <p className="text-xs text-[#8FA89F]">
                Cliquez sur une simulation pour ouvrir son laboratoire interactif.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeCategory.simulations.map((sim) => {
              const SimIcon = sim.Icon;
              const isLocked = !enabledModules[sim.targetView] && !isAdminActive;
              return (
                <div
                  key={sim.id}
                  className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-4 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-9 h-9 rounded-xl bg-[#132A22] border border-[#235C48] text-[#2DD4BF] flex items-center justify-center shrink-0">
                      <SimIcon className="w-4 h-4" aria-hidden={true} />
                    </span>
                    <div className="space-y-1">
                      <div className="text-sm font-semibold text-[#F1F7F4] flex items-center gap-2">
                        <span>{sim.title}</span>
                        {isLocked && (
                          <Lock className="w-3.5 h-3.5 text-amber-400" aria-hidden={true} />
                        )}
                      </div>
                      <p className="text-xs text-[#8FA89F] leading-relaxed">
                        {sim.description}
                      </p>
                      {sim.quickForms && (
                        <div className="pt-2 flex flex-wrap gap-1.5">
                          {sim.quickForms.map((qf) => (
                            <button
                              key={qf.category}
                              type="button"
                              disabled={isLocked}
                              data-testid={`quick-galenic-${qf.category}`}
                              onClick={() => onLaunchSimulation(sim.targetView, qf.category)}
                              className="px-2.5 py-1 text-[11px] font-medium text-[#C5D6CF] bg-[#111C18] border border-[#1F322B] hover:border-[#2DD4BF] hover:text-[#2DD4BF] disabled:opacity-45 rounded-lg transition-colors cursor-pointer"
                            >
                              {qf.label}
                            </button>
                          ))}
                        </div>
                      )}
                      {sim.quickInstrTopics && (
                        <div className="pt-2 flex flex-wrap gap-1.5">
                          {sim.quickInstrTopics.map((qt) => (
                            <button
                              key={`${qt.topic}-${qt.spectroSubMode ?? 'default'}`}
                              type="button"
                              disabled={isLocked}
                              data-testid={`quick-instr-${qt.topic}${qt.spectroSubMode ? `-${qt.spectroSubMode}` : ''}`}
                              onClick={() =>
                                onLaunchSimulation(sim.targetView, {
                                  instrumentalTopic: qt.topic,
                                  spectroSubMode: qt.spectroSubMode,
                                })
                              }
                              className="px-2.5 py-1 text-[11px] font-medium text-[#C5D6CF] bg-[#111C18] border border-[#1F322B] hover:border-[#2DD4BF] hover:text-[#2DD4BF] disabled:opacity-45 rounded-lg transition-colors cursor-pointer"
                            >
                              {qt.label}
                            </button>
                          ))}
                        </div>
                      )}
                      {sim.quickTopics && (
                        <div className="pt-2 flex flex-wrap gap-1.5">
                          {sim.quickTopics.map((qt) => (
                            <button
                              key={qt.topic}
                              type="button"
                              disabled={isLocked}
                              data-testid={`quick-biochem-${qt.topic}`}
                              onClick={() =>
                                onLaunchSimulation(sim.targetView, { biochemTopic: qt.topic })
                              }
                              className="px-2.5 py-1 text-[11px] font-medium text-[#C5D6CF] bg-[#111C18] border border-[#1F322B] hover:border-[#2DD4BF] hover:text-[#2DD4BF] disabled:opacity-45 rounded-lg transition-colors cursor-pointer"
                            >
                              {qt.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={isLocked}
                      data-testid={`launch-sim-${sim.id}`}
                      onClick={() => onLaunchSimulation(sim.targetView, sim.presetHint)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#031912] bg-[#16B384] hover:bg-[#1CC994] disabled:opacity-45 disabled:cursor-not-allowed rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>{isLocked ? 'Verrouillé par Admin' : 'Ouvrir la simulation'}</span>
                      {!isLocked && <ArrowRight className="w-3.5 h-3.5" aria-hidden={true} />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
