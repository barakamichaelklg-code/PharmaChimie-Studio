import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, Plus, RotateCcw, StepForward } from 'lucide-react';
import {
  computeTitrationCurve,
  getIndicatorById,
  getIndicatorSolutionColor,
  getMoleculeById,
  INDICATORS,
  TITRATION_MOLECULES,
} from '../sim/titration';
import type {
  DrugAssaySpec,
  IndicatorId,
  MoleculeAcidBaseType,
  TitrationMolecule,
  TitrationParams,
} from '../sim/types';
import { CustomCompoundModal } from './CustomCompoundModal';
import { ParameterSlider } from './ParameterSlider';
import { RadialKpiCard } from './RadialKpiCard';

interface TitrationModuleProps {
  params: TitrationParams;
  onChange: (next: TitrationParams) => void;
  customMolecules?: TitrationMolecule[];
  onOpenAddDrug?: () => void;
  onAddCustomDrug?: (drug: DrugAssaySpec) => void;
  allowCustomCompounds?: boolean;
}

export function TitrationModule({
  params,
  onChange,
  customMolecules = [],
  onOpenAddDrug,
  onAddCustomDrug,
  allowCustomCompounds = true,
}: TitrationModuleProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [showDerivative, setShowDerivative] = useState(true);
  const [hoverVol, setHoverVol] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newFormula, setNewFormula] = useState('');
  const [newClass, setNewClass] = useState('');
  const [newType, setNewType] = useState<MoleculeAcidBaseType>('weak_acid');
  const [newPka1, setNewPka1] = useState('4.20');
  const [newPka2, setNewPka2] = useState('7.50');
  const [newMw, setNewMw] = useState('180.16');
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmitCompound = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    const mw = Number(newMw);
    const pka1 = Number(newPka1);
    const pka2 = Number(newPka2);
    if (!cleanName) {
      setFormError('Veuillez saisir le nom du composé à titrer.');
      return;
    }
    if (!Number.isFinite(mw) || mw <= 10 || mw > 3000) {
      setFormError('La masse molaire doit être comprise entre 10 et 3000 g/mol.');
      return;
    }
    if (!Number.isFinite(pka1) || pka1 < 0 || pka1 > 14) {
      setFormError('Le pKa₁ doit être compris entre 0 et 14.');
      return;
    }
    if (newType === 'ampholyte' && (!Number.isFinite(pka2) || pka2 < 0 || pka2 > 14)) {
      setFormError('Le pKa₂ doit être compris entre 0 et 14.');
      return;
    }

    const drug: DrugAssaySpec = {
      id: `custom-tit-${Date.now()}`,
      specialtyName: cleanName,
      activeIngredient: cleanName,
      formula: newFormula.trim() || 'CₓHᵧN₂O',
      therapeuticClass: newClass.trim() || 'Composé ajouté',
      type: newType,
      pKa1: pka1,
      pKa2: newType === 'ampholyte' ? pka2 : undefined,
      molarMass: mw,
      labeledActiveMg: 500,
      expectedPurityMinPct: 95,
      expectedPurityMaxPct: 105,
      isCustom: true,
    };

    onAddCustomDrug?.(drug);
    setIsPlaying(false);
    onChange({ ...params, moleculeId: drug.id, titrantVolAdded: 0 });
    setNewName('');
    setNewFormula('');
    setNewClass('');
    setFormError(null);
    setModalOpen(false);
  };

  const molecule = useMemo(
    () => getMoleculeById(params.moleculeId, customMolecules),
    [params.moleculeId, customMolecules]
  );
  const indicator = useMemo(() => getIndicatorById(params.indicatorId), [params.indicatorId]);
  const sim = useMemo(
    () => computeTitrationCurve(params, customMolecules),
    [params, customMolecules]
  );
  const indicatorAppearance = useMemo(
    () => getIndicatorSolutionColor(params.indicatorId, sim.currentPh),
    [params.indicatorId, sim.currentPh]
  );

  // Auto-titration playback loop
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      onChange({
        ...params,
        titrantVolAdded:
          params.titrantVolAdded + 0.25 >= params.maxTitrantVol
            ? params.maxTitrantVol
            : Number((params.titrantVolAdded + 0.25).toFixed(2)),
      });
      if (params.titrantVolAdded + 0.25 >= params.maxTitrantVol) {
        setIsPlaying(false);
      }
    }, 90);
    return () => window.clearInterval(id);
  }, [isPlaying, params, onChange]);

  // Chart geometry
  const W = 640;
  const H = 340;
  const padL = 48;
  const padR = 48;
  const padT = 20;
  const padB = 40;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xOfV = (v: number) => padL + (v / params.maxTitrantVol) * plotW;
  const yOfPh = (pH: number) => padT + ((14 - Math.max(0, Math.min(14, pH))) / 14) * plotH;

  const maxDeriv = useMemo(
    () => Math.max(2, ...sim.points.map((p) => p.dpHdV)),
    [sim.points]
  );
  const yOfDeriv = (d: number) => padT + (1 - Math.min(1, d / (maxDeriv * 1.1))) * plotH;

  const phPath = useMemo(() => {
    return sim.points
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${xOfV(pt.v).toFixed(1)} ${yOfPh(pt.pH).toFixed(1)}`)
      .join(' ');
  }, [sim.points, params.maxTitrantVol]);

  const derivPath = useMemo(() => {
    return sim.points
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${xOfV(pt.v).toFixed(1)} ${yOfDeriv(pt.dpHdV).toFixed(1)}`)
      .join(' ');
  }, [sim.points, maxDeriv, params.maxTitrantVol]);

  const probedPoint = useMemo(() => {
    if (hoverVol === null) return null;
    let best = sim.points[0];
    let minDist = Infinity;
    for (const pt of sim.points) {
      const dist = Math.abs(pt.v - hoverVol);
      if (dist < minDist) {
        minDist = dist;
        best = pt;
      }
    }
    return best;
  }, [hoverVol, sim.points]);

  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const clampedX = Math.max(padL, Math.min(W - padR, relX));
    const v = ((clampedX - padL) / plotW) * params.maxTitrantVol;
    setHoverVol(v);
  };

  const eqDelta = Math.abs(params.titrantVolAdded - sim.equivalenceVol);
  const titrationStatus =
    eqDelta <= 0.4
      ? { text: '● Point équivalent atteint', color: 'text-[#2DD4BF]' }
      : params.titrantVolAdded > sim.equivalenceVol
        ? { text: '▲ Excès de titrant', color: 'text-amber-400' }
        : { text: '● Titrage en cours', color: 'text-[#C5D6CF]' };

  const buretteFillPct = Math.max(8, 100 - (params.titrantVolAdded / params.maxTitrantVol) * 86);
  const beakerLiquidHeight = Math.min(108, 56 + (params.titrantVolAdded / params.maxTitrantVol) * 44);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Control Column */}
      <aside className="lg:col-span-4 xl:col-span-3 bg-[#111C18]/92 backdrop-blur-[2px] border border-[#1F322B] rounded-2xl p-5 space-y-5">
        <div>
          <h2 className="text-sm font-display font-bold text-[#F1F7F4]">Paramètres du titrage</h2>
          <p className="text-xs text-[#8FA89F] mt-1">
            Équilibre acido-basique exact par bilan des charges.
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="titration-molecule" className="block text-xs font-medium text-[#C5D6CF]">
                Principe actif (Analyte)
              </label>
              <div className="flex items-center gap-2">
                {allowCustomCompounds && onAddCustomDrug && (
                  <button
                    type="button"
                    data-testid="titration-add-compound-btn"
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
                {onOpenAddDrug && (
                  <button
                    type="button"
                    onClick={onOpenAddDrug}
                    className="text-[11px] font-medium text-[#8FA89F] hover:text-[#2DD4BF] cursor-pointer whitespace-nowrap"
                  >
                    Pureté
                  </button>
                )}
              </div>
            </div>
            <select
              id="titration-molecule"
              value={params.moleculeId}
              onChange={(e) => {
                setIsPlaying(false);
                onChange({ ...params, moleculeId: e.target.value, titrantVolAdded: 0 });
              }}
              className="w-full px-3 py-2 text-xs font-medium text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
            >
              {customMolecules.length > 0 && (
                <optgroup label="Médicaments ajoutés">
                  {customMolecules.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Molécules de référence">
                {TITRATION_MOLECULES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="titration-indicator" className="block text-xs font-medium text-[#C5D6CF]">
              Indicateur coloré
            </label>
            <select
              id="titration-indicator"
              value={params.indicatorId}
              onChange={(e) => onChange({ ...params, indicatorId: e.target.value as IndicatorId })}
              className="w-full px-3 py-2 text-xs font-medium text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
            >
              {INDICATORS.map((ind) => (
                <option key={ind.id} value={ind.id}>
                  {ind.name}
                </option>
              ))}
            </select>
          </div>

          <hr className="border-[#1D2F28]" />

          <ParameterSlider
            label="Volume titrant versé (V)"
            value={params.titrantVolAdded}
            min={0}
            max={params.maxTitrantVol}
            step={0.1}
            unit="mL"
            decimals={1}
            onChange={(val) => {
              setIsPlaying(false);
              onChange({ ...params, titrantVolAdded: val });
            }}
            helperText={`Titrant : ${sim.titrantLabel}`}
          />

          <ParameterSlider
            label="Concentration analyte (Ca)"
            value={params.analyteConc}
            min={0.02}
            max={0.2}
            step={0.01}
            unit="mol/L"
            decimals={2}
            onChange={(val) => onChange({ ...params, analyteConc: val })}
          />

          <ParameterSlider
            label="Volume prise d'essai (Va)"
            value={params.analyteVol}
            min={10}
            max={35}
            step={1}
            unit="mL"
            decimals={0}
            onChange={(val) => onChange({ ...params, analyteVol: val })}
          />

          <ParameterSlider
            label="Concentration titrant (Cb)"
            value={params.titrantConc}
            min={0.05}
            max={0.25}
            step={0.01}
            unit="mol/L"
            decimals={2}
            onChange={(val) => onChange({ ...params, titrantConc: val })}
          />

          <ParameterSlider
            label="Température (T)"
            value={params.temperatureC}
            min={5}
            max={50}
            step={1}
            unit="°C"
            decimals={0}
            onChange={(val) => onChange({ ...params, temperatureC: val })}
          />

          <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showDerivative}
              onChange={(e) => setShowDerivative(e.target.checked)}
              className="w-3.5 h-3.5 rounded border-[#2B463C] bg-[#0A120F] accent-[#16B384]"
            />
            <span className="text-xs text-[#C5D6CF]">Afficher courbe dérivée dpH/dV</span>
          </label>
        </div>

        {/* Playback Controls */}
        <div className="pt-3 border-t border-[#1D2F28] flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (params.titrantVolAdded >= params.maxTitrantVol) {
                onChange({ ...params, titrantVolAdded: 0 });
              }
              setIsPlaying((p) => !p);
            }}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#031912] bg-[#16B384] rounded-xl hover:bg-[#1CC994] transition-colors whitespace-nowrap cursor-pointer"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                Pause
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                Lancer
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              onChange({
                ...params,
                titrantVolAdded: Math.min(
                  params.maxTitrantVol,
                  Number((params.titrantVolAdded + 0.5).toFixed(1))
                ),
              });
            }}
            aria-label="Ajouter 0,5 mL"
            className="px-2.5 py-2 text-xs font-mono font-medium text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl hover:bg-[#162620] transition-colors whitespace-nowrap cursor-pointer"
          >
            <StepForward className="w-3.5 h-3.5 inline mr-1" aria-hidden="true" />
            +0,5
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              onChange({ ...params, titrantVolAdded: 0 });
            }}
            aria-label="Réinitialiser le volume versé"
            className="p-2 text-[#9BB3AA] bg-[#0A120F] border border-[#1D2F28] rounded-xl hover:bg-[#162620] hover:text-[#F1F7F4] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </aside>

      {/* Main Viewport Stage */}
      <div className="lg:col-span-8 xl:col-span-9 space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <RadialKpiCard
            label="pH mesuré"
            value={sim.currentPh.toFixed(2).replace('.', ',')}
            unit="pH"
            subtitle={`T = ${params.temperatureC} °C`}
            progressPct={(sim.currentPh / 14) * 100}
            highlight={true}
            ringColor="#2DD4BF"
            testId="titration-current-ph"
          />
          <RadialKpiCard
            label="Volume équivalent"
            value={sim.equivalenceVol.toFixed(1).replace('.', ',')}
            unit="mL"
            subtitle={`Versé : ${params.titrantVolAdded.toFixed(1).replace('.', ',')} mL`}
            progressPct={Math.min(100, (params.titrantVolAdded / Math.max(0.1, sim.equivalenceVol)) * 100)}
            ringColor="#38BDF8"
          />
          <RadialKpiCard
            label="pH à l’équivalence"
            value={sim.equivalencePh.toFixed(2).replace('.', ',')}
            unit="pH"
            subtitle={indicator.name.split(' ')[0]}
            progressPct={(sim.equivalencePh / 14) * 100}
            ringColor="#A3E635"
          />
          <RadialKpiCard
            label="Forme non ionisée"
            value={sim.speciation.unionizedPercent.toFixed(1).replace('.', ',')}
            unit="%"
            subtitle="Fraction neutre"
            progressPct={sim.speciation.unionizedPercent}
            ringColor="#16B384"
            valueClassName="text-[#2DD4BF]"
          />
        </div>

        <div className="bg-[#111C18]/92 backdrop-blur-[2px] border border-[#1F322B] rounded-2xl p-5 space-y-5">
          {/* Header & Metadata */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1D2F28] pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#8FA89F]">
                <span className="font-mono font-medium text-[#C5D6CF]">{molecule.formula}</span>
                <span aria-hidden="true">·</span>
                <span>{molecule.therapeuticClass}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  pKa₁ = {molecule.pKa1.toFixed(2).replace('.', ',')}
                  {molecule.pKa2 !== undefined
                    ? ` / pKa₂ = ${molecule.pKa2.toFixed(2).replace('.', ',')}`
                    : ''}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{molecule.molarMass.toFixed(2).replace('.', ',')} g/mol</span>
              </div>
              <h1 className="text-xl font-bold text-[#F1F7F4] mt-1">{molecule.name}</h1>
              <p className="text-xs text-[#9BB3AA] mt-1 max-w-2xl">{molecule.description}</p>
            </div>
            <div className={`text-xs font-medium whitespace-nowrap ${titrationStatus.color}`}>
              {titrationStatus.text}
            </div>
          </div>

          {/* Chart + Live Burette & Beaker Bench */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            {/* Interactive Titration SVG Plot */}
            <div className="xl:col-span-8 border border-[#1D2F28] rounded-xl p-3.5 bg-[#0A120F] relative">
              <div className="flex items-center justify-between text-xs text-[#8FA89F] mb-2 px-1">
                <span className="font-semibold text-[#F1F7F4]">
                  Courbe de titrage pH = f(V)
                </span>
                <div className="flex items-center gap-4 font-mono text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-[#2DD4BF]">
                    <span className="w-3 h-0.5 bg-[#2DD4BF] inline-block" /> pH
                  </span>
                  {showDerivative && (
                    <span className="inline-flex items-center gap-1.5 text-amber-400">
                      <span className="w-3 h-0.5 bg-amber-400 inline-block border-t border-dashed border-amber-400" />{' '}
                      dpH/dV
                    </span>
                  )}
                </div>
              </div>

              <svg
                viewBox={`0 0 ${W} ${H}`}
                className="w-full h-auto cursor-crosshair select-none"
                role="img"
                aria-label="Graphique de la courbe de titrage acido-basique"
                onMouseMove={handleSvgMouseMove}
                onMouseLeave={() => setHoverVol(null)}
              >
                {/* Horizontal indicator transition band */}
                <rect
                  x={padL}
                  y={yOfPh(indicator.pHHigh)}
                  width={plotW}
                  height={Math.max(2, yOfPh(indicator.pHLow) - yOfPh(indicator.pHHigh))}
                  fill="#2DD4BF"
                  opacity={0.14}
                />

                {/* Gridlines */}
                {[0, 2, 4, 6, 7, 8, 10, 12, 14].map((pHVal) => (
                  <g key={pHVal}>
                    <line
                      x1={padL}
                      x2={W - padR}
                      y1={yOfPh(pHVal)}
                      y2={yOfPh(pHVal)}
                      stroke={pHVal === 7 ? '#3B5E51' : '#1B2D26'}
                      strokeDasharray={pHVal === 7 ? '4 4' : undefined}
                      strokeWidth={1}
                    />
                    <text
                      x={padL - 8}
                      y={yOfPh(pHVal) + 3.5}
                      textAnchor="end"
                      className="fill-[#8FA89F] text-[10px] font-mono"
                    >
                      {pHVal}
                    </text>
                  </g>
                ))}

                {[0, 10, 20, 30, 40].map((vVal) => (
                  <g key={vVal}>
                    <line
                      x1={xOfV(vVal)}
                      x2={xOfV(vVal)}
                      y1={padT}
                      y2={H - padB}
                      stroke="#1B2D26"
                      strokeWidth={1}
                    />
                    <text
                      x={vVal === 0 ? xOfV(vVal) + 4 : xOfV(vVal)}
                      y={H - padB + 16}
                      textAnchor={vVal === 0 ? 'start' : 'middle'}
                      className="fill-[#8FA89F] text-[10px] font-mono"
                    >
                      {vVal} mL
                    </text>
                  </g>
                ))}

                {/* Axes */}
                <line x1={padL} x2={padL} y1={padT} y2={H - padB} stroke="#47665B" strokeWidth={1.2} />
                <line
                  x1={padL}
                  x2={W - padR}
                  y1={H - padB}
                  y2={H - padB}
                  stroke="#47665B"
                  strokeWidth={1.2}
                />

                {/* Derivative curve */}
                {showDerivative && (
                  <path
                    d={derivPath}
                    fill="none"
                    stroke="#FBBF24"
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                    opacity={0.9}
                  />
                )}

                {/* Main pH curve */}
                <path d={phPath} fill="none" stroke="#2DD4BF" strokeWidth={2.5} />

                {/* Equivalence reference */}
                {sim.equivalenceVol <= params.maxTitrantVol && (
                  <g>
                    <line
                      x1={xOfV(sim.equivalenceVol)}
                      x2={xOfV(sim.equivalenceVol)}
                      y1={padT}
                      y2={H - padB}
                      stroke="#A3E635"
                      strokeDasharray="3 3"
                      strokeWidth={1.2}
                    />
                    <circle
                      cx={xOfV(sim.equivalenceVol)}
                      cy={yOfPh(sim.equivalencePh)}
                      r={4.5}
                      fill="#A3E635"
                      stroke="#0A120F"
                      strokeWidth={1.5}
                    />
                    <text
                      x={xOfV(sim.equivalenceVol) + 6}
                      y={padT + 12}
                      className="fill-[#A3E635] text-[10px] font-mono font-semibold"
                    >
                      Veq = {sim.equivalenceVol.toFixed(1).replace('.', ',')} mL
                    </text>
                  </g>
                )}

                {/* Current burette cursor */}
                <line
                  x1={xOfV(params.titrantVolAdded)}
                  x2={xOfV(params.titrantVolAdded)}
                  y1={padT}
                  y2={H - padB}
                  stroke="#F1F7F4"
                  strokeWidth={1}
                  opacity={0.45}
                />
                <circle
                  cx={xOfV(params.titrantVolAdded)}
                  cy={yOfPh(sim.currentPh)}
                  r={5.5}
                  fill="#F1F7F4"
                  stroke="#0A120F"
                  strokeWidth={2}
                />

                {/* Crosshair hover probe */}
                {probedPoint && (
                  <g>
                    <line
                      x1={xOfV(probedPoint.v)}
                      x2={xOfV(probedPoint.v)}
                      y1={padT}
                      y2={H - padB}
                      stroke="#8FA89F"
                      strokeWidth={1}
                      strokeDasharray="2 2"
                    />
                    <line
                      x1={padL}
                      x2={W - padR}
                      y1={yOfPh(probedPoint.pH)}
                      y2={yOfPh(probedPoint.pH)}
                      stroke="#8FA89F"
                      strokeWidth={1}
                      strokeDasharray="2 2"
                    />
                    <circle
                      cx={xOfV(probedPoint.v)}
                      cy={yOfPh(probedPoint.pH)}
                      r={4}
                      fill="#38BDF8"
                    />
                  </g>
                )}

                <text
                  x={padL + plotW / 2}
                  y={H - 6}
                  textAnchor="middle"
                  className="fill-[#8FA89F] text-[11px] font-medium"
                >
                  Volume de titrant versé (mL)
                </text>
                <text
                  x={14}
                  y={padT + plotH / 2}
                  textAnchor="middle"
                  transform={`rotate(-90 14 ${padT + plotH / 2})`}
                  className="fill-[#8FA89F] text-[11px] font-medium"
                >
                  pH
                </text>
              </svg>

              {probedPoint && (
                <div className="mt-1 px-2.5 py-1 bg-[#132A22] border border-[#235C48] text-[#F1F7F4] text-[11px] font-mono tabular-nums rounded-lg inline-flex items-center gap-3">
                  <span>V = {probedPoint.v.toFixed(2)} mL</span>
                  <span>pH = {probedPoint.pH.toFixed(2)}</span>
                  <span>dpH/dV = {probedPoint.dpHdV.toFixed(2)}</span>
                </div>
              )}
            </div>

            {/* Live Lab Bench Schematic (Burette + Beaker + pH Meter) */}
            <div className="xl:col-span-4 border border-[#1D2F28] rounded-xl p-4 bg-[#0A120F] flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#F1F7F4]">Montage paillasse</span>
                <span className="text-[11px] font-mono text-[#8FA89F]">
                  {params.temperatureC} °C
                </span>
              </div>

              <svg
                viewBox="0 0 220 270"
                className="w-full max-w-[230px] mx-auto my-2"
                role="img"
                aria-label="Schéma animé de la burette et du bécher avec couleur d'indicateur"
              >
                {/* Stand rod */}
                <rect x="28" y="16" width="6" height="236" rx="2" fill="#64748B" />
                <rect x="18" y="246" width="184" height="10" rx="2" fill="#1F322B" />
                <rect x="34" y="42" width="66" height="5" rx="1.5" fill="#94A3B8" />

                {/* Burette tube */}
                <rect
                  x="98"
                  y="14"
                  width="24"
                  height="108"
                  rx="2"
                  fill="#0E1815"
                  stroke="#94A3B8"
                  strokeWidth="1.5"
                />
                {/* Titrant column inside burette */}
                <rect
                  x="100"
                  y={16 + (100 - buretteFillPct)}
                  width="20"
                  height={buretteFillPct}
                  fill="#38BDF8"
                  opacity="0.72"
                />
                {/* Graduations */}
                {[28, 46, 64, 82, 100].map((gy) => (
                  <line
                    key={gy}
                    x1="114"
                    x2="121"
                    y1={gy}
                    y2={gy}
                    stroke="#CBD5E1"
                    strokeWidth="1"
                  />
                ))}
                {/* Stopcock */}
                <path d="M106 122 L114 122 L111 136 L109 136 Z" fill="#94A3B8" />
                <rect x="97" y="125" width="26" height="5" rx="2" fill="#2DD4BF" />

                {/* Falling drop when playing */}
                {isPlaying && (
                  <circle cx="110" cy="148" r="3" fill="#38BDF8">
                    <animate
                      attributeName="cy"
                      values="140;185"
                      dur="0.45s"
                      repeatCount="indefinite"
                    />
                  </circle>
                )}

                {/* Magnetic Stirrer Base */}
                <rect x="58" y="226" width="104" height="20" rx="3" fill="#1A2C25" stroke="#36574B" />
                <circle cx="80" cy="236" r="3" fill="#2DD4BF" />

                {/* Beaker solution fill */}
                <rect
                  x="70"
                  y={224 - beakerLiquidHeight}
                  width="80"
                  height={beakerLiquidHeight}
                  rx="2"
                  fill={indicatorAppearance.color}
                  opacity="0.88"
                  style={{ transition: 'fill 200ms ease, height 150ms ease, y 150ms ease' }}
                />

                {/* Beaker Glass Outline */}
                <path
                  d="M66 138 L70 225 L150 225 L154 138"
                  fill="none"
                  stroke="#94A3B8"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* pH Probe dipped in beaker */}
                <rect x="132" y="114" width="6" height="96" rx="2" fill="#CBD5E1" />
                <rect x="130" y="106" width="10" height="12" rx="1.5" fill="#16B384" />

                {/* Magnetic stir bar */}
                <rect x="98" y="216" width="24" height="5" rx="2.5" fill="#F1F7F4" stroke="#475569" />

                {/* Digital pH readout badge inside SVG instrument */}
                <rect x="150" y="24" width="62" height="32" rx="3" fill="#132A22" stroke="#235C48" />
                <text
                  x="181"
                  y="36"
                  textAnchor="middle"
                  className="fill-[#8FA89F] text-[7px] font-mono uppercase"
                >
                  pH-MÈTRE
                </text>
                <text
                  x="181"
                  y="50"
                  textAnchor="middle"
                  className="fill-[#2DD4BF] text-[12px] font-mono font-bold"
                >
                  {sim.currentPh.toFixed(2).replace('.', ',')}
                </text>
              </svg>

              <div className="pt-2 border-t border-[#1D2F28] text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[#8FA89F]">Teinte observée</span>
                  <span className="font-medium text-[#F1F7F4] inline-flex items-center gap-1.5">
                    <span
                      className="w-3 h-3 rounded-sm border border-[#36574B] inline-block"
                      style={{ backgroundColor: indicatorAppearance.color }}
                      aria-hidden="true"
                    />
                    {indicatorAppearance.zoneLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Speciation Distribution Bar */}
          <div className="border-t border-[#1D2F28] pt-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#F1F7F4]">
                Distribution des espèces ioniques à pH {sim.currentPh.toFixed(2).replace('.', ',')}
              </span>
              <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] text-[#9BB3AA] tabular-nums">
                <span>
                  {molecule.type === 'ampholyte'
                    ? `H₂A⁺ : ${(sim.speciation.alpha0 * 100).toFixed(1).replace('.', ',')} %`
                    : molecule.type === 'weak_base'
                      ? `BH⁺ (ionisée) : ${(sim.speciation.alpha0 * 100).toFixed(1).replace('.', ',')} %`
                      : `HA (neutre) : ${(sim.speciation.alpha0 * 100).toFixed(1).replace('.', ',')} %`}
                </span>
                <span>
                  {molecule.type === 'ampholyte'
                    ? `HA± (zwitterion) : ${(sim.speciation.alpha1 * 100).toFixed(1).replace('.', ',')} %`
                    : molecule.type === 'weak_base'
                      ? `B (neutre) : ${(sim.speciation.alpha1 * 100).toFixed(1).replace('.', ',')} %`
                      : `A⁻ (ionisée) : ${(sim.speciation.alpha1 * 100).toFixed(1).replace('.', ',')} %`}
                </span>
                {molecule.type === 'ampholyte' && sim.speciation.alpha2 !== undefined && (
                  <span>A⁻ : {(sim.speciation.alpha2 * 100).toFixed(1).replace('.', ',')} %</span>
                )}
              </div>
            </div>

            <div className="h-3 w-full rounded-full overflow-hidden flex bg-[#0A120F] border border-[#1D2F28]">
              <div
                style={{ width: `${sim.speciation.alpha0 * 100}%` }}
                className="bg-[#2DD4BF] transition-all duration-150"
                title="Espèce protonée"
              />
              <div
                style={{ width: `${sim.speciation.alpha1 * 100}%` }}
                className="bg-[#A3E635] transition-all duration-150"
                title="Espèce intermédiaire / déprotonée"
              />
              {sim.speciation.alpha2 !== undefined && (
                <div
                  style={{ width: `${sim.speciation.alpha2 * 100}%` }}
                  className="bg-[#38BDF8] transition-all duration-150"
                  title="Espèce di-déprotonée"
                />
              )}
            </div>
          </div>
        </div>
      </div>

      <CustomCompoundModal
        open={modalOpen}
        title="Ajouter un composé à titrer (pH)"
        subtitle="Définissez le caractère acido-basique et les pKa de votre analyte."
        error={formError}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitCompound}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[#C5D6CF] font-medium">Nom du composé / Principe actif *</span>
            <input
              type="text"
              data-testid="titration-custom-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ex. Acide benzoïque, Morphine..."
              className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Formule brute</span>
            <input
              type="text"
              value={newFormula}
              onChange={(e) => setNewFormula(e.target.value)}
              placeholder="Ex. C₇H₆O₂"
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Classe / Famille</span>
            <input
              type="text"
              value={newClass}
              onChange={(e) => setNewClass(e.target.value)}
              placeholder="Ex. Antiseptique, Antalgique"
              className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[#C5D6CF] font-medium">Nature acido-basique</span>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as MoleculeAcidBaseType)}
              className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            >
              <option value="weak_acid">Acide faible (titré par NaOH)</option>
              <option value="weak_base">Base faible (titrée par HCl)</option>
              <option value="ampholyte">Ampholyte / Zwitterion (2 pKa)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Masse molaire (g/mol)</span>
            <input
              type="number"
              step="0.01"
              value={newMw}
              onChange={(e) => setNewMw(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">pKa₁</span>
            <input
              type="number"
              step="0.01"
              value={newPka1}
              onChange={(e) => setNewPka1(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          {newType === 'ampholyte' && (
            <label className="space-y-1 sm:col-span-2">
              <span className="text-[#9BB3AA]">pKa₂ (deuxième fonction ionisable)</span>
              <input
                type="number"
                step="0.01"
                value={newPka2}
                onChange={(e) => setNewPka2(e.target.value)}
                className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
              />
            </label>
          )}
        </div>
      </CustomCompoundModal>
    </div>
  );
}
