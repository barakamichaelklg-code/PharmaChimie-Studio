import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  CHART_PALETTE_PRESETS,
  type ChartCurveColors,
  type ChartCurveRole,
  type ChartPalettePresetId,
  type ChartPaletteSettings,
  DEFAULT_CHART_PALETTE_SETTINGS,
  getChartAxisTokens,
  loadChartPaletteSettings,
  normalizeHexColor,
  saveChartPaletteSettings,
} from '../utils/chartPalette';

interface ChartPaletteContextValue {
  settings: ChartPaletteSettings;
  colors: ChartCurveColors;
  axis: ReturnType<typeof getChartAxisTokens>;
  strokeWidth: (base?: number) => number;
  selectPreset: (presetId: Exclude<ChartPalettePresetId, 'custom'>) => void;
  setCurveColor: (role: ChartCurveRole, hex: string) => void;
  setHighContrastAxes: (enabled: boolean) => void;
  setStrokeBoostPx: (boost: 0 | 0.5 | 1) => void;
  resetPalette: () => void;
  isModalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
}

const DEFAULT_CONTEXT_VALUE: ChartPaletteContextValue = {
  settings: DEFAULT_CHART_PALETTE_SETTINGS,
  colors: DEFAULT_CHART_PALETTE_SETTINGS.colors,
  axis: getChartAxisTokens(DEFAULT_CHART_PALETTE_SETTINGS.highContrastAxes),
  strokeWidth: (base = 2) => base,
  selectPreset: () => undefined,
  setCurveColor: () => undefined,
  setHighContrastAxes: () => undefined,
  setStrokeBoostPx: () => undefined,
  resetPalette: () => undefined,
  isModalOpen: false,
  openModal: () => undefined,
  closeModal: () => undefined,
};

const ChartPaletteContext =
  createContext<ChartPaletteContextValue>(DEFAULT_CONTEXT_VALUE);

export function ChartPaletteProvider({
  userScope,
  children,
}: {
  userScope?: string;
  children: ReactNode;
}) {
  const [settings, setSettings] = useState<ChartPaletteSettings>(() =>
    loadChartPaletteSettings(userScope)
  );
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    setSettings(loadChartPaletteSettings(userScope));
  }, [userScope]);

  useEffect(() => {
    if (!userScope) return;
    saveChartPaletteSettings(settings, userScope);
  }, [settings, userScope]);

  const selectPreset = useCallback(
    (presetId: Exclude<ChartPalettePresetId, 'custom'>) => {
      const preset = CHART_PALETTE_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      setSettings({
        presetId: preset.id,
        colors: { ...preset.colors },
        highContrastAxes: preset.highContrastAxes,
        strokeBoostPx: preset.strokeBoostPx,
      });
    },
    []
  );

  const setCurveColor = useCallback((role: ChartCurveRole, hex: string) => {
    setSettings((prev) => ({
      ...prev,
      presetId: 'custom',
      colors: {
        ...prev.colors,
        [role]: normalizeHexColor(hex, prev.colors[role]),
      },
    }));
  }, []);

  const setHighContrastAxes = useCallback((enabled: boolean) => {
    setSettings((prev) => ({
      ...prev,
      highContrastAxes: enabled,
    }));
  }, []);

  const setStrokeBoostPx = useCallback((boost: 0 | 0.5 | 1) => {
    setSettings((prev) => ({
      ...prev,
      strokeBoostPx: boost,
    }));
  }, []);

  const resetPalette = useCallback(() => {
    setSettings({
      ...DEFAULT_CHART_PALETTE_SETTINGS,
      colors: { ...DEFAULT_CHART_PALETTE_SETTINGS.colors },
    });
  }, []);

  const openModal = useCallback(() => setIsModalOpen(true), []);
  const closeModal = useCallback(() => setIsModalOpen(false), []);

  const value = useMemo<ChartPaletteContextValue>(() => {
    const axis = getChartAxisTokens(settings.highContrastAxes);
    return {
      settings,
      colors: settings.colors,
      axis,
      strokeWidth: (base = 2) => Number((base + settings.strokeBoostPx).toFixed(2)),
      selectPreset,
      setCurveColor,
      setHighContrastAxes,
      setStrokeBoostPx,
      resetPalette,
      isModalOpen,
      openModal,
      closeModal,
    };
  }, [
    settings,
    selectPreset,
    setCurveColor,
    setHighContrastAxes,
    setStrokeBoostPx,
    resetPalette,
    isModalOpen,
    openModal,
    closeModal,
  ]);

  return (
    <ChartPaletteContext.Provider value={value}>
      {children}
    </ChartPaletteContext.Provider>
  );
}

export function useChartPalette(): ChartPaletteContextValue {
  return useContext(ChartPaletteContext);
}
