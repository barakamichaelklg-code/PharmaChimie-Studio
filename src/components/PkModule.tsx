import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { getPkPresetById, PK_DRUG_PRESETS, simulatePharmacokinetics } from '../sim/pharmacokinetics';
import type { PkDrugPreset, PkParams, RouteOfAdministration } from '../sim/types';
import { CustomCompoundModal } from './CustomCompoundModal';
import { ParameterSlider } from './ParameterSlider';
import { RadialKpiCard } from './RadialKpiCard';

interface PkModuleProps {
  params: PkParams;
  onChange: (next: PkParams) => void;
  customPresets?: PkDrugPreset[];
  allowCustomCompounds?: boolean;
  onAddCustomPreset?: (preset: PkDrugPreset) => void;
  onDeleteCustomPreset?: (id: string) => void;
}

export function PkModule({
  params,
  onChange,
  customPresets = [],
  allowCustomCompounds = true,
  onAddCustomPreset,
  onDeleteCustomPreset,
}: PkModuleProps) {
  const [cursorH, setCursorH] = useState<number>(4);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newClass, setNewClass] = useState('');
  const [newRoute, setNewRoute] = useState<RouteOfAdministration>('oral');
  const [newDose, setNewDose] = useState('500');
  const [newInterval, setNewInterval] = useState('12');
  const [newF, setNewF] = useState('85');
  const [newKa, setNewKa] = useState('1.4');
  const [newVd, setNewVd] = useState('42');
  const [newCl, setNewCl] = useState('5.5');
  const [newCme, setNewCme] = useState('2.0');
  const [newCmt, setNewCmt] = useState('15.0');
  const [newRenal, setNewRenal] = useState('60');
  const [formError, setFormError] = useState<string | null>(null);

  const preset = useMemo(
    () => getPkPresetById(params.drugId, customPresets),
    [params.drugId, customPresets]
  );
  const sim = useMemo(
    () => simulatePharmacokinetics(params, customPresets),
    [params, customPresets]
  );
  const isCustomSelected = customPresets.some((p) => p.id === params.drugId);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setCursorH((prev) => {
        const next = prev + 0.5;
        if (next >= params.durationH) {
          setIsPlaying(false);
          return params.durationH;
        }
        return next;
      });
    }, 80);
    return () => window.clearInterval(id);
  }, [isPlaying, params.durationH]);

  const handleSelectDrug = (drugId: string) => {
    const p = getPkPresetById(drugId, customPresets);
    setIsPlaying(false);
    setCursorH(Math.min(4, params.durationH));
    onChange({
      ...params,
      drugId: p.id,
      route: p.route,
      doseMg: p.doseMg,
      intervalH: p.intervalH,
      bioavailability: p.bioavailability,
      ka: p.ka,
      vd: p.vd,
      clearance: p.clearance,
      cme: p.cme,
      cmt: p.cmt,
    });
  };

  const handleSubmitCompound = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    const doseMg = Number(newDose);
    const intervalH = Number(newInterval);
    const bio = Number(newF) / 100;
    const ka = Number(newKa);
    const vd = Number(newVd);
    const clearance = Number(newCl);
    const cme = Number(newCme);
    const cmt = Number(newCmt);
    const renalFraction = Number(newRenal) / 100;

    if (!cleanName) {
      setFormError('Veuillez saisir le nom du médicament.');
      return;
    }
    if (!Number.isFinite(doseMg) || doseMg <= 0) {
      setFormError('La dose doit être strictement positive.');
      return;
    }
    if (!Number.isFinite(vd) || vd <= 0 || !Number.isFinite(clearance) || clearance <= 0) {
      setFormError('Vd et Clairance doivent être strictement positifs.');
      return;
    }
    if (!Number.isFinite(cme) || !Number.isFinite(cmt) || cmt <= cme) {
      setFormError('La CMT doit être supérieure à la CME.');
      return;
    }

    const created: PkDrugPreset = {
      id: `custom-pk-${Date.now()}`,
      name: cleanName,
      therapeuticClass: newClass.trim() || 'Molécule ajoutée ADME',
      route: newRoute,
      doseMg,
      intervalH: Math.max(2, intervalH || 12),
      bioavailability: Math.max(0.05, Math.min(1, bio || 0.85)),
      ka: Math.max(0.1, ka || 1.2),
      vd,
      clearance,
      cme,
      cmt,
      renalFraction: Math.max(0, Math.min(1, Number.isFinite(renalFraction) ? renalFraction : 0.5)),
    };

    onAddCustomPreset?.(created);
    setIsPlaying(false);
    setCursorH(Math.min(4, params.durationH));
    onChange({
      ...params,
      drugId: created.id,
      route: created.route,
      doseMg: created.doseMg,
      intervalH: created.intervalH,
      bioavailability: created.bioavailability,
      ka: created.ka,
      vd: created.vd,
      clearance: created.clearance,
      cme: created.cme,
      cmt: created.cmt,
    });
    setNewName('');
    setNewClass('');
    setFormError(null);
    setModalOpen(false);
  };

  const activePoint = useMemo(() => {
    let best = sim.points[0];
    let minD = Infinity;
    for (const pt of sim.points) {
      const d = Math.abs(pt.t - cursorH);
      if (d < minD) {
        minD = d;
        best = pt;
      }
    }
    return best;
  }, [sim.points, cursorH]);

  const probedPoint = useMemo(() => {
    if (hoverTime === null) return null;
    let best = sim.points[0];
    let minD = Infinity;
    for (const pt of sim.points) {
      const d = Math.abs(pt.t - hoverTime);
      if (d < minD) {
        minD = d;
        best = pt;
      }
    }
    return best;
  }, [sim.points, hoverTime]);

  const W = 680;
  const H = 320;
  const padL = 56;
  const padR = 24;
  const padT = 22;
  const padB = 40;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const yMax = Math.max(params.cmt * 1.25, sim.metrics.cMax * 1.15, 0.003);
  const xOfT = (t: number) => padL + (t / params.durationH) * plotW;
  const yOfC = (c: number) => padT + (1 - Math.min(1, c / yMax)) * plotH;

  const concPath = useMemo(() => {
    return sim.points
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${xOfT(pt.t).toFixed(1)} ${yOfC(pt.conc).toFixed(1)}`)
      .join(' ');
  }, [sim.points, yMax, params.durationH]);

  const areaPath = useMemo(() => {
    if (sim.points.length === 0) return '';
    return `${concPath} L ${xOfT(params.durationH).toFixed(1)} ${yOfC(0).toFixed(1)} L ${xOfT(0).toFixed(
      1
    )} ${yOfC(0).toFixed(1)} Z`;
  }, [concPath, params.durationH, yMax]);

  const formatConc = (val: number) => {
    if (val < 0.05 && val > 0) return val.toFixed(4).replace('.', ',');
    return val.toFixed(2).replace('.', ',');
  };

  const statusMeta = {
    nominal: { label: '● Dans la fenêtre thérapeutique', cls: 'text-[#2DD4BF]' },
    subtherapeutic: { label: '▲ Sous-dosage (Cmax < CME)', cls: 'text-amber-400' },
    toxic: { label: '✖ Seuil toxique dépassé (Cmax > CMT)', cls: 'text-rose-400' },
    narrow_margin: { label: '▲ Couverture partielle (< 35 %)', cls: 'text-amber-400' },
  }[sim.metrics.status];

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const clampedX = Math.max(padL, Math.min(W - padR, relX));
    setHoverTime(((clampedX - padL) / plotW) * params.durationH);
  };

  const doseStep = preset.doseMg < 5 ? 0.05 : 50;
  const doseMin = preset.doseMg < 5 ? 0.05 : 100;
  const doseMax = preset.doseMg < 5 ? 1.0 : 2000;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Control Column */}
      <aside className="lg:col-span-4 xl:col-span-3 bg-[#111C18]/92 backdrop-blur-[2px] border border-[#1F322B] rounded-2xl p-5 space-y-5">
        <div>
          <h2 className="text-sm font-display font-bold text-[#F1F7F4]">Paramètres ADME</h2>
          <p className="text-xs text-[#8FA89F] mt-1">
            Modèle ouvert à 1 compartiment (Bateman / IV).
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="pk-drug" className="block text-xs font-medium text-[#C5D6CF]">
                Spécialité pharmaceutique
              </label>
              {allowCustomCompounds && onAddCustomPreset && (
                <button
                  type="button"
                  data-testid="pk-add-compound-btn"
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
                id="pk-drug"
                value={params.drugId}
                onChange={(e) => handleSelectDrug(e.target.value)}
                className="flex-1 min-w-0 px-3 py-2 text-xs font-medium text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
              >
                {customPresets.length > 0 && (
                  <optgroup label="Composés ajoutés">
                    {customPresets.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Spécialités de référence">
                  {PK_DRUG_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </optgroup>
              </select>
              {isCustomSelected && onDeleteCustomPreset && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteCustomPreset(params.drugId);
                    handleSelectDrug(PK_DRUG_PRESETS[0].id);
                  }}
                  aria-label="Supprimer ce composé personnalisé"
                  className="p-2 text-rose-400 bg-[#0A120F] border border-[#1D2F28] hover:border-rose-500/50 rounded-xl cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-[#0A120F] border border-[#1D2F28] rounded-xl">
            {(['oral', 'iv_bolus'] as RouteOfAdministration[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onChange({ ...params, route: r })}
                className={`py-1.5 px-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  params.route === r
                    ? 'bg-[#16B384] text-[#031912] font-semibold shadow-xs'
                    : 'text-[#8FA89F] hover:text-[#F1F7F4]'
                }`}
              >
                {r === 'oral' ? 'Voie orale' : 'Bolus IV'}
              </button>
            ))}
          </div>

          <label className="flex items-center justify-between gap-2 py-1 cursor-pointer select-none">
            <span className="text-xs font-medium text-[#C5D6CF]">Schéma à doses multiples</span>
            <input
              type="checkbox"
              checked={params.multiDose}
              onChange={(e) => onChange({ ...params, multiDose: e.target.checked })}
              className="w-4 h-4 rounded border-[#2B463C] bg-[#0A120F] accent-[#16B384]"
            />
          </label>

          <hr className="border-[#1D2F28]" />

          <ParameterSlider
            label="Dose administrée (D)"
            value={params.doseMg}
            min={doseMin}
            max={doseMax}
            step={doseStep}
            unit="mg"
            decimals={preset.doseMg < 5 ? 2 : 0}
            onChange={(val) => onChange({ ...params, doseMg: val })}
          />

          {params.multiDose && (
            <ParameterSlider
              label="Intervalle posologique (τ)"
              value={params.intervalH}
              min={4}
              max={24}
              step={2}
              unit="h"
              decimals={0}
              onChange={(val) => onChange({ ...params, intervalH: val })}
            />
          )}

          {params.route === 'oral' && (
            <>
              <ParameterSlider
                label="Biodisponibilité (F)"
                value={params.bioavailability * 100}
                min={20}
                max={100}
                step={2}
                unit="%"
                decimals={0}
                onChange={(val) => onChange({ ...params, bioavailability: val / 100 })}
              />
              <ParameterSlider
                label="Constante d’absorption (ka)"
                value={params.ka}
                min={0.3}
                max={3.5}
                step={0.1}
                unit="h⁻¹"
                decimals={1}
                onChange={(val) => onChange({ ...params, ka: val })}
              />
            </>
          )}

          <ParameterSlider
            label="Volume de distribution (Vd)"
            value={params.vd}
            min={10}
            max={preset.vd > 150 ? 600 : 120}
            step={preset.vd > 150 ? 10 : 2}
            unit="L"
            decimals={0}
            onChange={(val) => onChange({ ...params, vd: val })}
          />

          <ParameterSlider
            label="Fonction rénale (ClCr)"
            value={params.renalFunctionPct}
            min={15}
            max={120}
            step={5}
            unit="%"
            decimals={0}
            onChange={(val) => onChange({ ...params, renalFunctionPct: val })}
            helperText={`Clairance effective : ${sim.metrics.effectiveClearance.toFixed(2)} L/h`}
          />
        </div>

        <div className="pt-3 border-t border-[#1D2F28] flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (cursorH >= params.durationH) setCursorH(0);
              setIsPlaying((p) => !p);
            }}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#031912] bg-[#16B384] rounded-xl hover:bg-[#1CC994] transition-colors cursor-pointer"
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
              setCursorH(0);
            }}
            aria-label="Réinitialiser le curseur temporel"
            className="p-2 text-[#9BB3AA] bg-[#0A120F] border border-[#1D2F28] rounded-xl hover:bg-[#162620] hover:text-[#F1F7F4] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </aside>

      {/* Main Stage */}
      <div className="lg:col-span-8 xl:col-span-9 space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <RadialKpiCard
            label="Cmax"
            value={formatConc(sim.metrics.cMax)}
            unit="mg/L"
            subtitle={`Seuil CMT : ${formatConc(params.cmt)}`}
            progressPct={Math.min(100, (sim.metrics.cMax / Math.max(0.01, params.cmt)) * 100)}
            highlight={true}
            ringColor={sim.metrics.status === 'toxic' ? '#FB7185' : '#2DD4BF'}
            testId="pk-cmax"
          />
          <RadialKpiCard
            label="Tmax"
            value={sim.metrics.tMax.toFixed(1).replace('.', ',')}
            unit="h"
            subtitle={`Horizon : ${params.durationH} h`}
            progressPct={(sim.metrics.tMax / Math.max(1, params.durationH)) * 100}
            ringColor="#38BDF8"
          />
          <RadialKpiCard
            label="Demi-vie (t₁/₂)"
            value={sim.metrics.halfLifeH.toFixed(1).replace('.', ',')}
            unit="h"
            subtitle={`ClCr : ${params.renalFunctionPct} %`}
            progressPct={Math.min(100, (sim.metrics.halfLifeH / 24) * 100)}
            ringColor="#A3E635"
          />
          <RadialKpiCard
            label="ASC"
            value={
              sim.metrics.aucTotal < 1
                ? sim.metrics.aucTotal.toFixed(3).replace('.', ',')
                : sim.metrics.aucTotal.toFixed(1).replace('.', ',')
            }
            unit="mg·h/L"
            subtitle={`Cible : ${sim.metrics.timeInWindowPct.toFixed(0)} %`}
            progressPct={Math.max(8, sim.metrics.timeInWindowPct)}
            ringColor="#16B384"
            valueClassName="text-[#2DD4BF]"
          />
        </div>

        <div className="bg-[#111C18]/92 backdrop-blur-[2px] border border-[#1F322B] rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1D2F28] pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#8FA89F]">
                <span>{preset.therapeuticClass}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  Fenêtre [{formatConc(params.cme)} – {formatConc(params.cmt)} mg/L]
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">t₁/₂ = {sim.metrics.halfLifeH.toFixed(1).replace('.', ',')} h</span>
              </div>
              <h1 className="text-xl font-bold text-[#F1F7F4] mt-1">{preset.name}</h1>
            </div>
            <div data-testid="pk-status-label" className={`text-xs font-medium ${statusMeta.cls}`}>
              {statusMeta.label}
            </div>
          </div>

          {/* PK Concentration-Time SVG */}
          <div className="border border-[#1D2F28] rounded-xl p-3.5 bg-[#0A120F]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8FA89F] mb-2 px-1">
              <span className="font-medium text-[#F1F7F4]">
                Cinétique plasmatique C(t) sur {params.durationH} h
              </span>
              <div className="flex items-center gap-4 font-mono text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-[#2DD4BF]">
                  <span className="w-3 h-2 bg-[#16B384]/25 border border-[#2DD4BF] inline-block" />{' '}
                  Zone cible
                </span>
                <span className="inline-flex items-center gap-1.5 text-rose-400">
                  <span className="w-3 h-0.5 bg-rose-400 inline-block" /> CMT
                </span>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="w-full h-auto cursor-crosshair select-none"
              role="img"
              aria-label="Graphique de concentration plasmatique en fonction du temps"
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setHoverTime(null)}
            >
              {/* Therapeutic window shaded band */}
              <rect
                x={padL}
                y={yOfC(params.cmt)}
                width={plotW}
                height={Math.max(2, yOfC(params.cme) - yOfC(params.cmt))}
                fill="#16B384"
                opacity={0.14}
              />

              {/* CMT & CME lines */}
              <line
                x1={padL}
                x2={W - padR}
                y1={yOfC(params.cmt)}
                y2={yOfC(params.cmt)}
                stroke="#FB7185"
                strokeDasharray="4 4"
                strokeWidth={1.2}
              />
              <text
                x={W - padR - 4}
                y={yOfC(params.cmt) - 4}
                textAnchor="end"
                className="fill-rose-400 text-[10px] font-mono font-semibold"
              >
                CMT ({formatConc(params.cmt)})
              </text>

              <line
                x1={padL}
                x2={W - padR}
                y1={yOfC(params.cme)}
                y2={yOfC(params.cme)}
                stroke="#A3E635"
                strokeDasharray="4 4"
                strokeWidth={1.2}
              />
              <text
                x={W - padR - 4}
                y={yOfC(params.cme) - 4}
                textAnchor="end"
                className="fill-[#A3E635] text-[10px] font-mono font-semibold"
              >
                CME ({formatConc(params.cme)})
              </text>

              {/* Time grid */}
              {[0, 8, 16, 24, 32, 40, 48].map((tVal) => (
                <g key={tVal}>
                  <line
                    x1={xOfT(tVal)}
                    x2={xOfT(tVal)}
                    y1={padT}
                    y2={H - padB}
                    stroke="#1B2D26"
                    strokeWidth={1}
                  />
                  <text
                    x={tVal === 0 ? xOfT(tVal) + 4 : xOfT(tVal)}
                    y={H - padB + 16}
                    textAnchor={tVal === 0 ? 'start' : 'middle'}
                    className="fill-[#8FA89F] text-[10px] font-mono"
                  >
                    {tVal} h
                  </text>
                </g>
              ))}

              {/* Y axis ticks */}
              {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                const cVal = frac * yMax;
                return (
                  <g key={frac}>
                    <line
                      x1={padL}
                      x2={W - padR}
                      y1={yOfC(cVal)}
                      y2={yOfC(cVal)}
                      stroke="#16251F"
                      strokeWidth={1}
                    />
                    <text
                      x={padL - 8}
                      y={yOfC(cVal) + 3.5}
                      textAnchor="end"
                      className="fill-[#8FA89F] text-[10px] font-mono"
                    >
                      {formatConc(cVal)}
                    </text>
                  </g>
                );
              })}

              <line x1={padL} x2={padL} y1={padT} y2={H - padB} stroke="#47665B" strokeWidth={1.2} />
              <line
                x1={padL}
                x2={W - padR}
                y1={H - padB}
                y2={H - padB}
                stroke="#47665B"
                strokeWidth={1.2}
              />

              {/* Curve */}
              <path d={areaPath} fill="#2DD4BF" opacity={0.14} />
              <path d={concPath} fill="none" stroke="#2DD4BF" strokeWidth={2.5} />

              {/* Playback cursor */}
              <line
                x1={xOfT(activePoint.t)}
                x2={xOfT(activePoint.t)}
                y1={padT}
                y2={H - padB}
                stroke="#F1F7F4"
                strokeWidth={1.2}
                opacity={0.45}
              />
              <circle
                cx={xOfT(activePoint.t)}
                cy={yOfC(activePoint.conc)}
                r={5.5}
                fill="#F1F7F4"
                stroke="#0A120F"
                strokeWidth={2}
              />

              {/* Hover crosshair */}
              {probedPoint && (
                <g>
                  <line
                    x1={xOfT(probedPoint.t)}
                    x2={xOfT(probedPoint.t)}
                    y1={padT}
                    y2={H - padB}
                    stroke="#8FA89F"
                    strokeDasharray="2 2"
                  />
                  <circle
                    cx={xOfT(probedPoint.t)}
                    cy={yOfC(probedPoint.conc)}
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
                Temps post-administration (heures)
              </text>
            </svg>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[#C5D6CF]">
                <span>
                  Curseur : <strong className="text-[#F1F7F4]">t = {activePoint.t.toFixed(1)} h</strong>
                </span>
                <span>
                  C(t) = <strong className="text-[#2DD4BF]">{formatConc(activePoint.conc)} mg/L</strong>
                </span>
              </div>
              {probedPoint && (
                <div className="px-2.5 py-1 bg-[#132A22] border border-[#235C48] text-[#F1F7F4] text-[11px] font-mono tabular-nums rounded-lg">
                  Sonde : t = {probedPoint.t.toFixed(1)} h · C = {formatConc(probedPoint.conc)} mg/L
                </div>
              )}
            </div>
          </div>

          {/* 3-Compartment Mass Flow Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
            <div className="p-3.5 bg-[#0A120F] border border-[#1D2F28] rounded-xl">
              <div className="text-[11px] uppercase tracking-wider text-[#8FA89F]">
                1. Compartiment digestif (ka)
              </div>
              <div className="mt-1 text-lg font-mono font-semibold tabular-nums text-[#F1F7F4]">
                {activePoint.gutMassMg.toFixed(1).replace('.', ',')} mg
              </div>
              <div className="text-[11px] text-[#6E877E] mt-0.5">
                {params.route === 'iv_bolus' ? 'Court-circuité (voie IV)' : 'Fraction restant à absorber'}
              </div>
            </div>

            <div className="p-3.5 bg-[#132A22] border border-[#235C48] rounded-xl">
              <div className="text-[11px] uppercase tracking-wider text-[#9BB3AA]">
                2. Compartiment plasmatique (Vd)
              </div>
              <div className="mt-1 text-lg font-mono font-semibold tabular-nums text-[#2DD4BF]">
                {activePoint.plasmaMassMg.toFixed(1).replace('.', ',')} mg
              </div>
              <div className="text-[11px] text-[#8FA89F] mt-0.5">
                Masse circulante active à t = {activePoint.t.toFixed(1)} h
              </div>
            </div>

            <div className="p-3.5 bg-[#0A120F] border border-[#1D2F28] rounded-xl">
              <div className="text-[11px] uppercase tracking-wider text-[#8FA89F]">
                3. Élimination cumulée (Cl)
              </div>
              <div className="mt-1 text-lg font-mono font-semibold tabular-nums text-[#F1F7F4]">
                {activePoint.eliminatedMassMg.toFixed(1).replace('.', ',')} mg
              </div>
              <div className="text-[11px] text-[#6E877E] mt-0.5">
                Métabolisme & excrétion rénale ({params.renalFunctionPct} %)
              </div>
            </div>
          </div>
        </div>
      </div>

      <CustomCompoundModal
        open={modalOpen}
        title="Ajouter un composé (Pharmacocinétique ADME)"
        subtitle="Renseignez les constantes PK à 1 compartiment et la fenêtre thérapeutique."
        error={formError}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitCompound}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[#C5D6CF] font-medium">Nom du principe actif *</span>
            <input
              type="text"
              data-testid="pk-custom-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ex. Métronidazole, Gentamicine..."
              className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Classe thérapeutique</span>
            <input
              type="text"
              value={newClass}
              onChange={(e) => setNewClass(e.target.value)}
              placeholder="Ex. Antibiotique, Antiépileptique"
              className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Voie initiale</span>
            <select
              value={newRoute}
              onChange={(e) => setNewRoute(e.target.value as RouteOfAdministration)}
              className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            >
              <option value="oral">Voie orale</option>
              <option value="iv_bolus">Bolus IV</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Dose (mg)</span>
            <input
              type="number"
              step="any"
              value={newDose}
              onChange={(e) => setNewDose(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Intervalle τ (h)</span>
            <input
              type="number"
              step="1"
              value={newInterval}
              onChange={(e) => setNewInterval(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Volume distribution Vd (L)</span>
            <input
              type="number"
              step="any"
              value={newVd}
              onChange={(e) => setNewVd(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Clairance Cl (L/h)</span>
            <input
              type="number"
              step="any"
              value={newCl}
              onChange={(e) => setNewCl(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Biodisponibilité F (%)</span>
            <input
              type="number"
              step="1"
              value={newF}
              onChange={(e) => setNewF(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">Constante ka (h⁻¹)</span>
            <input
              type="number"
              step="0.1"
              value={newKa}
              onChange={(e) => setNewKa(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">CME (mg/L)</span>
            <input
              type="number"
              step="any"
              value={newCme}
              onChange={(e) => setNewCme(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#9BB3AA]">CMT toxique (mg/L)</span>
            <input
              type="number"
              step="any"
              value={newCmt}
              onChange={(e) => setNewCmt(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[#9BB3AA]">Fraction d’excrétion rénale fe (%)</span>
            <input
              type="number"
              min="0"
              max="100"
              value={newRenal}
              onChange={(e) => setNewRenal(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl"
            />
          </label>
        </div>
      </CustomCompoundModal>
    </div>
  );
}
