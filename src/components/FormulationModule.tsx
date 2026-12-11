import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  evaluateFormulation,
  FORMULATION_PRESETS,
} from '../sim/formulation';
import type { FormulationMolecule } from '../sim/types';
import { CustomCompoundModal } from './CustomCompoundModal';
import { ParameterSlider } from './ParameterSlider';
import { RadialKpiCard } from './RadialKpiCard';

interface FormulationModuleProps {
  molecule: FormulationMolecule;
  onChange: (next: FormulationMolecule) => void;
  customMolecules?: FormulationMolecule[];
  allowCustomCompounds?: boolean;
  onAddCustomMolecule?: (mol: FormulationMolecule) => void;
  onDeleteCustomMolecule?: (id: string) => void;
}

export function FormulationModule({
  molecule,
  onChange,
  customMolecules = [],
  allowCustomCompounds = true,
  onAddCustomMolecule,
  onDeleteCustomMolecule,
}: FormulationModuleProps) {
  const report = useMemo(() => evaluateFormulation(molecule), [molecule]);
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAcidBase, setNewAcidBase] = useState<'acid' | 'base' | 'neutral'>('acid');
  const [newMw, setNewMw] = useState('320');
  const [newLogP, setNewLogP] = useState('2.8');
  const [newPsa, setNewPsa] = useState('65');
  const [newHbd, setNewHbd] = useState('2');
  const [newHba, setNewHba] = useState('4');
  const [newPka, setNewPka] = useState('4.5');
  const [newSol, setNewSol] = useState('0.5');
  const [newDose, setNewDose] = useState('200');
  const [formError, setFormError] = useState<string | null>(null);

  const isCustomSelected = customMolecules.some((m) => m.id === molecule.id);

  const handleSelectPreset = (id: string) => {
    const found =
      customMolecules.find((m) => m.id === id) ??
      FORMULATION_PRESETS.find((m) => m.id === id);
    if (found) onChange({ ...found });
  };

  const handleSubmitCompound = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    const mw = Number(newMw);
    const logP = Number(newLogP);
    const psa = Number(newPsa);
    const hbd = Number(newHbd);
    const hba = Number(newHba);
    const pKa = Number(newPka);
    const intrinsicSolubilityMgMl = Number(newSol);
    const doseMg = Number(newDose);

    if (!cleanName) {
      setFormError('Veuillez saisir le nom de la molécule.');
      return;
    }
    if (!Number.isFinite(mw) || mw <= 20 || !Number.isFinite(doseMg) || doseMg <= 0) {
      setFormError('Vérifiez la masse molaire et la dose unitaire.');
      return;
    }

    const created: FormulationMolecule = {
      id: `custom-bcs-${Date.now()}`,
      name: cleanName,
      mw,
      logP: Number.isFinite(logP) ? logP : 2.0,
      hbd: Math.max(0, Math.round(hbd || 0)),
      hba: Math.max(0, Math.round(hba || 0)),
      psa: Math.max(0, psa || 60),
      rotatableBonds: 4,
      pKa: Number.isFinite(pKa) ? pKa : 7.0,
      acidBase: newAcidBase,
      intrinsicSolubilityMgMl: Math.max(0.001, intrinsicSolubilityMgMl || 0.5),
      doseMg,
    };

    onAddCustomMolecule?.(created);
    onChange({ ...created });
    setNewName('');
    setFormError(null);
    setModalOpen(false);
  };

  // 6-axis Spider / Radar Chart
  const RSize = 260;
  const rCx = RSize / 2;
  const rCy = RSize / 2;
  const rMax = 84;
  const axisCount = report.radarAxes.length;

  const radarPolygonPoints = useMemo(() => {
    return report.radarAxes
      .map((axis, idx) => {
        const angle = (Math.PI * 2 * idx) / axisCount - Math.PI / 2;
        const r = axis.normalized * rMax;
        return `${(rCx + r * Math.cos(angle)).toFixed(1)},${(rCy + r * Math.sin(angle)).toFixed(1)}`;
      })
      .join(' ');
  }, [report.radarAxes, axisCount]);

  // BCS 4-quadrant scatter coordinate
  const bcsX = Math.max(10, Math.min(86, (1 - Math.min(1, Math.log10(report.doseNumber + 1) / 2.2)) * 100));
  const logD68 = report.giProfile.find((g) => g.pH === 6.5)?.logD ?? molecule.logP;
  const bcsY = Math.max(22, Math.min(84, (1 - Math.max(0, Math.min(1, (logD68 + 1.5) / 5.5))) * 100));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Control Column */}
      <aside className="lg:col-span-4 xl:col-span-3 bg-[#111C18]/92 backdrop-blur-[2px] border border-[#1F322B] rounded-2xl p-5 space-y-5">
        <div>
          <h2 className="text-sm font-display font-bold text-[#F1F7F4]">Descripteurs physico-chimiques</h2>
          <p className="text-xs text-[#8FA89F] mt-1">
            Règles de Lipinski, Veber et classification BCS.
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="formulation-preset" className="block text-xs font-medium text-[#C5D6CF]">
                Molécule de référence
              </label>
              {allowCustomCompounds && onAddCustomMolecule && (
                <button
                  type="button"
                  data-testid="formulation-add-compound-btn"
                  onClick={() => {
                    setFormError(null);
                    setModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2DD4BF] hover:text-[#5EEAD4] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3 h-3" aria-hidden={true} />
                  <span>Ajouter un composé</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <select
                id="formulation-preset"
                value={molecule.id}
                onChange={(e) => handleSelectPreset(e.target.value)}
                className="flex-1 min-w-0 px-3 py-2 text-xs font-medium text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
              >
                {customMolecules.length > 0 && (
                  <optgroup label="Composés ajoutés">
                    {customMolecules.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Molécules de référence">
                  {FORMULATION_PRESETS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </optgroup>
              </select>
              {isCustomSelected && onDeleteCustomMolecule && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteCustomMolecule(molecule.id);
                    handleSelectPreset(FORMULATION_PRESETS[0].id);
                  }}
                  aria-label="Supprimer ce composé"
                  className="p-2 text-rose-400 bg-[#0A120F] border border-[#1D2F28] hover:border-rose-500/50 rounded-xl cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 bg-[#0A120F] border border-[#1D2F28] rounded-xl">
            {(['acid', 'base', 'neutral'] as const).map((ab) => (
              <button
                key={ab}
                type="button"
                onClick={() => onChange({ ...molecule, acidBase: ab })}
                className={`py-1.5 px-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  molecule.acidBase === ab
                    ? 'bg-[#16B384] text-[#031912] font-semibold shadow-xs'
                    : 'text-[#8FA89F] hover:text-[#F1F7F4]'
                }`}
              >
                {ab === 'acid' ? 'Acide' : ab === 'base' ? 'Base' : 'Neutre'}
              </button>
            ))}
          </div>

          <hr className="border-[#1D2F28]" />

          <ParameterSlider
            label="Masse molaire (MW)"
            value={molecule.mw}
            min={100}
            max={750}
            step={5}
            unit="g/mol"
            decimals={0}
            onChange={(val) => onChange({ ...molecule, mw: val })}
          />

          <ParameterSlider
            label="Lipophilie (log P)"
            value={molecule.logP}
            min={-1.5}
            max={7.0}
            step={0.1}
            decimals={1}
            onChange={(val) => onChange({ ...molecule, logP: val })}
          />

          <ParameterSlider
            label="Surface polaire (PSA)"
            value={molecule.psa}
            min={15}
            max={190}
            step={2}
            unit="Å²"
            decimals={0}
            onChange={(val) => onChange({ ...molecule, psa: val })}
          />

          <ParameterSlider
            label="Solubilité intrinsèque (S₀)"
            value={molecule.intrinsicSolubilityMgMl}
            min={0.01}
            max={20}
            step={0.05}
            unit="mg/mL"
            decimals={2}
            onChange={(val) => onChange({ ...molecule, intrinsicSolubilityMgMl: val })}
          />

          <ParameterSlider
            label="Dose orale unitaire"
            value={molecule.doseMg}
            min={10}
            max={1000}
            step={10}
            unit="mg"
            decimals={0}
            onChange={(val) => onChange({ ...molecule, doseMg: val })}
          />

          <div className="grid grid-cols-2 gap-3">
            <ParameterSlider
              label="Donneurs H"
              value={molecule.hbd}
              min={0}
              max={8}
              step={1}
              decimals={0}
              onChange={(val) => onChange({ ...molecule, hbd: val })}
            />
            <ParameterSlider
              label="Accepteurs H"
              value={molecule.hba}
              min={0}
              max={14}
              step={1}
              decimals={0}
              onChange={(val) => onChange({ ...molecule, hba: val })}
            />
          </div>
        </div>
      </aside>

      {/* Main Stage */}
      <div className="lg:col-span-8 xl:col-span-9 space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <RadialKpiCard
            label="Classe BCS"
            value={`Classe ${report.bcsClass}`}
            subtitle="Biopharmaceutique"
            progressPct={report.bcsClass === 'I' ? 100 : report.bcsClass === 'II' || report.bcsClass === 'III' ? 65 : 30}
            highlight={true}
            ringColor="#2DD4BF"
            valueClassName="text-[#F1F7F4]"
            testId="formulation-bcs-class"
          />
          <RadialKpiCard
            label="Absorption orale (Fa)"
            value={`${report.estimatedAbsorptionPct}`}
            unit="%"
            subtitle="Fraction absorbée"
            progressPct={report.estimatedAbsorptionPct}
            ringColor="#38BDF8"
          />
          <RadialKpiCard
            label="Nombre de dose (D₀)"
            value={report.doseNumber.toFixed(2).replace('.', ',')}
            unit="≤ 1 cible"
            subtitle={report.doseNumber <= 1 ? 'Solubilité élevée' : 'Dose limitante'}
            progressPct={Math.max(10, Math.min(100, (1 / Math.max(0.2, report.doseNumber)) * 100))}
            ringColor={report.doseNumber <= 1 ? '#A3E635' : '#FBBF24'}
          />
          <RadialKpiCard
            label="Règles de Veber"
            value={report.passesVeber ? 'Validées' : 'Hors cible'}
            subtitle={`PSA ${molecule.psa} Å²`}
            progressPct={report.passesVeber ? 100 : 45}
            ringColor={report.passesVeber ? '#2DD4BF' : '#FBBF24'}
            valueClassName={report.passesVeber ? 'text-[#2DD4BF]' : 'text-amber-400'}
          />
        </div>

        <div className="bg-[#111C18]/92 backdrop-blur-[2px] border border-[#1F322B] rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1D2F28] pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#8FA89F]">
                <span>Classification Biopharmaceutique</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">Indice de dose D₀ = {report.doseNumber.toFixed(2).replace('.', ',')}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">pKa = {molecule.pKa.toFixed(2).replace('.', ',')}</span>
              </div>
              <h1 className="text-xl font-bold text-[#F1F7F4] mt-1">
                {molecule.name} — Classe BCS {report.bcsClass}
              </h1>
              <p className="text-xs text-[#9BB3AA] mt-1">{report.bcsDescription}</p>
            </div>
            <div
              data-testid="formulation-lipinski-status"
              className={`text-xs font-medium whitespace-nowrap ${
                report.passesLipinski ? 'text-[#2DD4BF]' : 'text-rose-400'
              }`}
            >
              {report.passesLipinski
                ? `● Conforme Lipinski (${report.violations} violation)`
                : `✖ Non conforme Lipinski (${report.violations} violations)`}
            </div>
          </div>

          {/* Radar + BCS Quadrant Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            {/* Radar Chart */}
            <div className="xl:col-span-5 border border-[#1D2F28] rounded-xl p-4 bg-[#0A120F] flex flex-col items-center justify-between">
              <div className="w-full text-xs font-semibold text-[#F1F7F4] mb-1">
                Profil radial ADME (6 axes)
              </div>
              <svg
                viewBox={`0 0 ${RSize} ${RSize}`}
                className="w-full max-w-[260px] h-auto"
                role="img"
                aria-label="Diagramme radar des 6 descripteurs physico-chimiques"
              >
                {[0.25, 0.5, 0.75, 1].map((ring) => {
                  const pts = report.radarAxes
                    .map((_, idx) => {
                      const angle = (Math.PI * 2 * idx) / axisCount - Math.PI / 2;
                      const r = ring * rMax;
                      return `${(rCx + r * Math.cos(angle)).toFixed(1)},${(
                        rCy +
                        r * Math.sin(angle)
                      ).toFixed(1)}`;
                    })
                    .join(' ');
                  return (
                    <polygon
                      key={ring}
                      points={pts}
                      fill="none"
                      stroke="#1F322B"
                      strokeWidth={1}
                    />
                  );
                })}

                {report.radarAxes.map((axis, idx) => {
                  const angle = (Math.PI * 2 * idx) / axisCount - Math.PI / 2;
                  const x2 = rCx + rMax * Math.cos(angle);
                  const y2 = rCy + rMax * Math.sin(angle);
                  const lx = rCx + (rMax + 20) * Math.cos(angle);
                  const ly = rCy + (rMax + 20) * Math.sin(angle);
                  return (
                    <g key={axis.label}>
                      <line x1={rCx} y1={rCy} x2={x2} y2={y2} stroke="#2B463C" strokeWidth={1} />
                      <text
                        x={lx}
                        y={ly + 3}
                        textAnchor="middle"
                        className="fill-[#9BB3AA] text-[9px] font-mono font-semibold"
                      >
                        {axis.label}
                      </text>
                    </g>
                  );
                })}

                <polygon
                  points={radarPolygonPoints}
                  fill="rgba(45, 212, 191, 0.24)"
                  stroke="#2DD4BF"
                  strokeWidth={2}
                />
              </svg>
              <div className="w-full text-[11px] text-[#8FA89F] text-center">
                Surface optimale vers la périphérie (biodisponibilité orale maximale).
              </div>
            </div>

            {/* BCS 4-Quadrant Matrix + GI Solubility Table */}
            <div className="xl:col-span-7 space-y-4">
              <div className="border border-[#1D2F28] rounded-xl p-4 bg-[#0A120F]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-[#F1F7F4]">
                    Matrice BCS (Solubilité vs Perméabilité)
                  </span>
                  <span className="text-[11px] font-mono text-[#8FA89F]">
                    Seuil D₀ = 1,0
                  </span>
                </div>

                <div className="relative h-44 border border-[#1F322B] rounded-lg bg-[#111C18] overflow-hidden">
                  {/* Quadrant dividers */}
                  <div className="absolute inset-y-0 left-1/2 w-px bg-[#2B463C]" />
                  <div className="absolute inset-x-0 top-1/2 h-px bg-[#2B463C]" />

                  {/* Quadrant labels */}
                  <div className="absolute top-2 left-3 text-[11px] font-mono text-[#8FA89F]">
                    Classe II · Faible solubilité
                  </div>
                  <div className="absolute top-2 right-3 text-[11px] font-mono font-semibold text-[#2DD4BF]">
                    Classe I · Idéal
                  </div>
                  <div className="absolute bottom-2 left-3 text-[11px] font-mono text-rose-400">
                    Classe IV · Complexe
                  </div>
                  <div className="absolute bottom-2 right-3 text-[11px] font-mono text-[#8FA89F]">
                    Classe III · Faible perméabilité
                  </div>

                  {/* Molecule coordinate dot */}
                  <div
                    style={{ left: `${bcsX}%`, top: `${bcsY}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-150 flex items-center gap-1.5"
                  >
                    <span className="w-3.5 h-3.5 rounded-full bg-[#2DD4BF] border-2 border-[#0A120F] shadow" />
                    <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-[#132A22] border border-[#235C48] text-[#F1F7F4] rounded whitespace-nowrap">
                      {molecule.name}
                    </span>
                  </div>
                </div>
              </div>

              {/* GI Tract pH Profile */}
              <div className="border border-[#1D2F28] rounded-xl overflow-hidden bg-[#0A120F]">
                <div className="px-4 py-2 bg-[#132A22]/70 border-b border-[#1D2F28] text-xs font-semibold text-[#F1F7F4]">
                  Profil tractus gastro-intestinal (log D et Solubilité selon le pH)
                </div>
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#1D2F28] text-[11px] text-[#8FA89F]">
                      <th className="py-2 px-3 font-medium">Compartiment</th>
                      <th className="py-2 px-3 font-medium text-right">pH</th>
                      <th className="py-2 px-3 font-medium text-right">log D(pH)</th>
                      <th className="py-2 px-3 font-medium text-right">Solubilité</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#172721] font-mono tabular-nums">
                    {report.giProfile.map((row) => (
                      <tr key={row.compartment}>
                        <td className="py-1.5 px-3 font-sans font-medium text-[#F1F7F4]">
                          {row.compartment}
                        </td>
                        <td className="py-1.5 px-3 text-right text-[#9BB3AA]">
                          {row.pH.toFixed(1).replace('.', ',')}
                        </td>
                        <td className="py-1.5 px-3 text-right text-[#F1F7F4]">
                          {row.logD.toFixed(2).replace('.', ',')}
                        </td>
                        <td className="py-1.5 px-3 text-right text-[#2DD4BF] font-semibold">
                          {row.solubilityMgMl.toFixed(2).replace('.', ',')} mg/mL
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Lipinski & Veber Criteria Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-1">
            {report.checks.map((c) => (
              <div key={c.label} className="p-3 border border-[#1D2F28] rounded-xl bg-[#0A120F]">
                <div className="text-[11px] text-[#8FA89F] truncate">{c.label}</div>
                <div className="mt-1 text-sm font-mono font-semibold tabular-nums text-[#F1F7F4]">
                  {c.value}
                </div>
                <div
                  className={`mt-1 text-[11px] font-medium ${
                    c.passed ? 'text-[#2DD4BF]' : 'text-rose-400'
                  }`}
                >
                  {c.passed ? '● OK' : '✖ Hors'} ({c.threshold})
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <CustomCompoundModal
        open={modalOpen}
        title="Ajouter un composé (Biopharmacie BCS & Lipinski)"
        subtitle="Saisissez les descripteurs physico-chimiques pour évaluer la classe BCS et la perméabilité."
        error={formError}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitCompound}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[#C5D6CF] font-medium">Nom du composé *</span>
            <input
              type="text"
              data-testid="formulation-custom-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ex. Atorvastatine, Ciprofloxacine..."
              className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Caractère ionisable</span>
            <select
              value={newAcidBase}
              onChange={(e) => setNewAcidBase(e.target.value as 'acid' | 'base' | 'neutral')}
              className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            >
              <option value="acid">Acide faible</option>
              <option value="base">Base faible</option>
              <option value="neutral">Neutre</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">pKa</span>
            <input
              type="number"
              step="0.1"
              value={newPka}
              onChange={(e) => setNewPka(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Masse molaire MW (g/mol)</span>
            <input
              type="number"
              step="1"
              value={newMw}
              onChange={(e) => setNewMw(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">log P</span>
            <input
              type="number"
              step="0.1"
              value={newLogP}
              onChange={(e) => setNewLogP(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">PSA (Å²)</span>
            <input
              type="number"
              step="1"
              value={newPsa}
              onChange={(e) => setNewPsa(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Solubilité S₀ (mg/mL)</span>
            <input
              type="number"
              step="any"
              value={newSol}
              onChange={(e) => setNewSol(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Dose orale (mg)</span>
            <input
              type="number"
              step="10"
              value={newDose}
              onChange={(e) => setNewDose(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[#9BB3AA]">HBD</span>
              <input
                type="number"
                min="0"
                value={newHbd}
                onChange={(e) => setNewHbd(e.target.value)}
                className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#9BB3AA]">HBA</span>
              <input
                type="number"
                min="0"
                value={newHba}
                onChange={(e) => setNewHba(e.target.value)}
                className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
              />
            </label>
          </div>
        </div>
      </CustomCompoundModal>
    </div>
  );
}
