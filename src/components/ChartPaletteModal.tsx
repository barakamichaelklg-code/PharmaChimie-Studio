import { useEffect } from 'react';
import { Check, Eye, Palette, RotateCcw, X } from 'lucide-react';
import { useChartPalette } from '../context/ChartPaletteContext';
import {
  CHART_ACCESSIBLE_SWATCHES,
  CHART_CURVE_ROLE_LABELS,
  CHART_PALETTE_PRESETS,
  type ChartCurveRole,
  getChartContrastRatio,
} from '../utils/chartPalette';

const ROLE_ORDER: ChartCurveRole[] = [
  'primary',
  'secondary',
  'tertiary',
  'marker',
  'alert',
];

export function ChartPaletteModal() {
  const {
    settings,
    colors,
    axis,
    strokeWidth,
    selectPreset,
    setCurveColor,
    setHighContrastAxes,
    setStrokeBoostPx,
    resetPalette,
    isModalOpen,
    closeModal,
  } = useChartPalette();

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen, closeModal]);

  if (!isModalOpen) return null;

  const activePresetLabel =
    settings.presetId === 'custom'
      ? 'Personnalisé'
      : CHART_PALETTE_PRESETS.find((p) => p.id === settings.presetId)?.name ?? 'Standard';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chart-palette-modal-title"
      data-testid="chart-palette-modal"
    >
      <div className="w-full max-w-2xl bg-[#111C18] border border-[#235C48] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#1D2F28] flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#132A22] border border-[#235C48] text-[#2DD4BF] flex items-center justify-center shrink-0">
              <Palette className="w-4 h-4" aria-hidden={true} />
            </span>
            <div>
              <h2
                id="chart-palette-modal-title"
                className="text-sm sm:text-base font-display font-bold text-[#F1F7F4]"
              >
                Accessibilité visuelle des graphiques
              </h2>
              <p className="text-xs text-[#8FA89F] mt-0.5">
                Personnalisez les couleurs, le contraste des axes et l’épaisseur de toutes les courbes Recharts · Profil actif :{' '}
                <span className="text-[#2DD4BF] font-medium">{activePresetLabel}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeModal}
            aria-label="Fermer la fenêtre de personnalisation des couleurs"
            className="p-2 text-[#8FA89F] hover:text-[#F1F7F4] hover:bg-[#172822] rounded-xl cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden={true} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Live SVG Preview */}
          <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#F1F7F4] inline-flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-[#2DD4BF]" aria-hidden={true} />
                Aperçu en direct sur fond d’instrument
              </span>
              <span className="text-[11px] font-mono text-[#8FA89F] tabular-nums">
                Épaisseur : {strokeWidth(2)} px · Axes :{' '}
                {settings.highContrastAxes ? 'Contraste élevé' : 'Standard'}
              </span>
            </div>

            <svg
              viewBox="0 0 460 118"
              className="w-full h-28"
              role="img"
              aria-label="Aperçu visuel des courbes et seuils de la palette sélectionnée"
            >
              {/* Grid lines */}
              {[24, 52, 80].map((y) => (
                <line
                  key={y}
                  x1="32"
                  x2="444"
                  y1={y}
                  y2={y}
                  stroke={axis.gridStroke}
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
              ))}
              {/* Axes */}
              <line x1="32" x2="32" y1="12" y2="96" stroke={axis.axisStroke} strokeWidth="1.2" />
              <line x1="32" x2="444" y1="96" y2="96" stroke={axis.axisStroke} strokeWidth="1.2" />
              {/* Alert threshold */}
              <line
                x1="32"
                x2="444"
                y1="26"
                y2="26"
                stroke={colors.alert}
                strokeDasharray="4 4"
                strokeWidth="1.5"
              />
              {/* Vertical marker */}
              <line
                x1="210"
                x2="210"
                y1="12"
                y2="96"
                stroke={colors.marker}
                strokeDasharray="3 3"
                strokeWidth="1.8"
              />
              {/* Tertiary curve */}
              <path
                d="M 32 88 Q 115 80 180 56 T 315 36 T 444 30"
                fill="none"
                stroke={colors.tertiary}
                strokeWidth={strokeWidth(1.8)}
              />
              {/* Secondary dashed reference curve */}
              <path
                d="M 32 24 C 120 34, 240 58, 444 76"
                fill="none"
                stroke={colors.secondary}
                strokeDasharray="5 4"
                strokeWidth={strokeWidth(2)}
              />
              {/* Primary main curve */}
              <path
                d="M 32 20 C 110 22, 165 44, 210 56 C 275 72, 355 82, 444 86"
                fill="none"
                stroke={colors.primary}
                strokeWidth={strokeWidth(2.5)}
              />
              <circle
                cx="210"
                cy="56"
                r="4.5"
                fill={colors.marker}
                stroke="#0A120F"
                strokeWidth="1.5"
              />
              <text x="36" y="109" fill={axis.tickFill} fontSize="10" fontFamily="monospace">
                0
              </text>
              <text x="202" y="109" fill={axis.tickFill} fontSize="10" fontFamily="monospace">
                x₀
              </text>
              <text x="424" y="109" fill={axis.tickFill} fontSize="10" fontFamily="monospace">
                max
              </text>
            </svg>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[#C5D6CF]">
              {ROLE_ORDER.map((role) => (
                <span key={role} className="inline-flex items-center gap-1.5">
                  <svg width="14" height="8" aria-hidden="true">
                    <line
                      x1="0"
                      y1="4"
                      x2="14"
                      y2="4"
                      stroke={colors[role]}
                      strokeWidth="2.5"
                      strokeDasharray={role === 'secondary' ? '4 2' : undefined}
                    />
                  </svg>
                  <span>{CHART_CURVE_ROLE_LABELS[role].label}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Preset Palettes */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9BB3AA]">
              Palettes adaptées aux déficiences visuelles
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {CHART_PALETTE_PRESETS.map((preset) => {
                const isSelected = settings.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`palette-preset-${preset.id}`}
                    onClick={() => selectPreset(preset.id)}
                    aria-pressed={isSelected}
                    className={`text-left p-3 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'bg-[#132A22] border-[#2DD4BF] text-[#F1F7F4]'
                        : 'bg-[#0A120F] border-[#1D2F28] text-[#C5D6CF] hover:border-[#2E4B3F]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#F1F7F4] flex items-center gap-1.5">
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0" aria-hidden={true} />
                        )}
                        {preset.name}
                      </span>
                      <svg
                        width="74"
                        height="14"
                        viewBox="0 0 74 14"
                        className="shrink-0"
                        aria-hidden="true"
                      >
                        {[
                          preset.colors.primary,
                          preset.colors.secondary,
                          preset.colors.tertiary,
                          preset.colors.marker,
                          preset.colors.alert,
                        ].map((hex, idx) => (
                          <rect
                            key={hex + idx}
                            x={idx * 15}
                            y="1"
                            width="12"
                            height="12"
                            rx="3"
                            fill={hex}
                          />
                        ))}
                      </svg>
                    </div>
                    <div className="text-[11px] font-medium text-[#2DD4BF]">
                      {preset.audience}
                    </div>
                    <p className="text-[11px] text-[#8FA89F] leading-snug">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Readability Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3 flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-[#F1F7F4]">
                  Axes et grille haute lisibilité
                </div>
                <div className="text-[11px] text-[#8FA89F]">
                  Éclaircit les graduations et lignes de repère
                </div>
              </div>
              <input
                type="checkbox"
                data-testid="palette-high-contrast-axes"
                checked={settings.highContrastAxes}
                onChange={(e) => setHighContrastAxes(e.target.checked)}
                className="w-4 h-4 accent-[#16B384] shrink-0 cursor-pointer"
              />
            </label>

            <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3 space-y-1.5">
              <div className="text-xs font-semibold text-[#F1F7F4]">
                Épaisseur des courbes
              </div>
              <div className="grid grid-cols-3 gap-1 bg-[#111C18] p-1 rounded-lg border border-[#1D2F28]">
                {(
                  [
                    { value: 0, label: 'Standard' },
                    { value: 0.5, label: '+0,5 px' },
                    { value: 1, label: '+1 px' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    data-testid={`palette-stroke-${opt.value}`}
                    onClick={() => setStrokeBoostPx(opt.value)}
                    className={`py-1 px-2 text-[11px] font-mono rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      settings.strokeBoostPx === opt.value
                        ? 'bg-[#16B384] text-[#031912] font-semibold'
                        : 'text-[#8FA89F] hover:text-[#F1F7F4]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Individual Curve Color Pickers */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9BB3AA]">
              Couleur individuelle par rôle de courbe
            </h3>
            <div className="space-y-2">
              {ROLE_ORDER.map((role) => {
                const meta = CHART_CURVE_ROLE_LABELS[role];
                const hex = colors[role];
                const ratio = getChartContrastRatio(hex);
                const contrastGrade =
                  ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA Large' : 'Faible';

                return (
                  <div
                    key={role}
                    className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#F1F7F4]">
                          {meta.label}
                        </span>
                        <span
                          className={`text-[10px] font-mono tabular-nums ${
                            ratio >= 4.5 ? 'text-[#2DD4BF]' : 'text-amber-300'
                          }`}
                        >
                          Contraste {ratio.toFixed(1).replace('.', ',')}:1 · {contrastGrade}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#8FA89F] truncate">{meta.hint}</div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
                      <div className="flex items-center gap-1">
                        {CHART_ACCESSIBLE_SWATCHES.slice(0, 6).map((swatch) => {
                          const active = swatch.toUpperCase() === hex.toUpperCase();
                          return (
                            <button
                              key={swatch}
                              type="button"
                              onClick={() => setCurveColor(role, swatch)}
                              aria-label={`Choisir ${swatch} pour ${meta.label}`}
                              title={swatch}
                              className={`w-6 h-6 rounded-md border flex items-center justify-center cursor-pointer ${
                                active ? 'border-white ring-1 ring-white' : 'border-[#235C48]'
                              }`}
                            >
                              <svg width="16" height="16" aria-hidden="true">
                                <rect width="16" height="16" rx="3" fill={swatch} />
                              </svg>
                            </button>
                          );
                        })}
                      </div>

                      <label className="inline-flex items-center gap-1.5 px-2 py-1 bg-[#111C18] border border-[#235C48] rounded-lg cursor-pointer">
                        <input
                          type="color"
                          data-testid={`palette-color-input-${role}`}
                          value={hex}
                          onChange={(e) => setCurveColor(role, e.target.value)}
                          aria-label={`Couleur personnalisée pour ${meta.label}`}
                          className="w-5 h-5 bg-transparent border-0 cursor-pointer p-0"
                        />
                        <span className="text-[11px] font-mono text-[#F1F7F4] tabular-nums">
                          {hex}
                        </span>
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#1D2F28] flex flex-wrap items-center justify-between gap-2 shrink-0 bg-[#0C1512]">
          <button
            type="button"
            data-testid="palette-reset-btn"
            onClick={resetPalette}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#C5D6CF] bg-[#0A120F] border border-[#1D2F28] hover:border-[#2E4B3F] rounded-xl cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden={true} />
            <span>Réinitialiser</span>
          </button>
          <button
            type="button"
            data-testid="palette-done-btn"
            onClick={closeModal}
            className="px-4 py-2 text-xs font-semibold text-[#031912] bg-[#16B384] hover:bg-[#1CC994] rounded-xl cursor-pointer"
          >
            Appliquer et fermer
          </button>
        </div>
      </div>
    </div>
  );
}
