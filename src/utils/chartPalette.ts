export type ChartPalettePresetId =
  | 'emerald_lab'
  | 'okabe_ito'
  | 'deuteranopia'
  | 'tritanopia'
  | 'high_contrast'
  | 'custom';

export type ChartCurveRole =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'marker'
  | 'alert';

export interface ChartCurveColors {
  primary: string;
  secondary: string;
  tertiary: string;
  marker: string;
  alert: string;
}

export interface ChartPaletteSettings {
  presetId: ChartPalettePresetId;
  colors: ChartCurveColors;
  highContrastAxes: boolean;
  strokeBoostPx: 0 | 0.5 | 1;
}

export interface ChartPalettePresetMeta {
  id: Exclude<ChartPalettePresetId, 'custom'>;
  name: string;
  audience: string;
  description: string;
  colors: ChartCurveColors;
  highContrastAxes: boolean;
  strokeBoostPx: 0 | 0.5 | 1;
}

export const CHART_PALETTE_PRESETS: readonly ChartPalettePresetMeta[] = [
  {
    id: 'emerald_lab',
    name: 'Standard Laboratoire',
    audience: 'Équilibre par défaut',
    description: 'Turquoise, bleu ciel et citron calibrés pour le mode sombre.',
    colors: {
      primary: '#2DD4BF',
      secondary: '#38BDF8',
      tertiary: '#A3E635',
      marker: '#FBBF24',
      alert: '#F43F5E',
    },
    highContrastAxes: false,
    strokeBoostPx: 0,
  },
  {
    id: 'okabe_ito',
    name: 'Okabe-Ito (Universel)',
    audience: 'Protanopie · Deutéranopie · Tritanopie',
    description: 'Palette scientifique de référence distinguable quel que soit le type de daltonisme.',
    colors: {
      primary: '#56B4E9',
      secondary: '#E69F00',
      tertiary: '#CC79A7',
      marker: '#F0E442',
      alert: '#FF6B4A',
    },
    highContrastAxes: true,
    strokeBoostPx: 0.5,
  },
  {
    id: 'deuteranopia',
    name: 'Daltonisme Rouge-Vert',
    audience: 'Deutéranopie & Protanopie',
    description: 'Séparation maximale bleu azur / or ambré / lavande sans confusion rouge-vert.',
    colors: {
      primary: '#38BDF8',
      secondary: '#FBBF24',
      tertiary: '#C084FC',
      marker: '#F8FAFC',
      alert: '#FB923C',
    },
    highContrastAxes: true,
    strokeBoostPx: 0.5,
  },
  {
    id: 'tritanopia',
    name: 'Daltonisme Bleu-Jaune',
    audience: 'Tritanopie & Tritanomalie',
    description: 'Contraste net corail / turquoise / blanc pur sans confusion entre bleu et jaune.',
    colors: {
      primary: '#FB7185',
      secondary: '#2DD4BF',
      tertiary: '#F8FAFC',
      marker: '#F472B6',
      alert: '#F59E0B',
    },
    highContrastAxes: true,
    strokeBoostPx: 0.5,
  },
  {
    id: 'high_contrast',
    name: 'Contraste Élevé (WCAG AAA)',
    audience: 'Basse vision & fatigue visuelle',
    description: 'Tracés épaissis, axes éclaircis et teintes à très forte luminance sur fond sombre.',
    colors: {
      primary: '#FFFFFF',
      secondary: '#FACC15',
      tertiary: '#38BDF8',
      marker: '#F472B6',
      alert: '#FF6B6B',
    },
    highContrastAxes: true,
    strokeBoostPx: 1,
  },
] as const;

export const DEFAULT_CHART_PALETTE_SETTINGS: ChartPaletteSettings = {
  presetId: 'emerald_lab',
  colors: { ...CHART_PALETTE_PRESETS[0].colors },
  highContrastAxes: false,
  strokeBoostPx: 0,
};

export const CHART_CURVE_ROLE_LABELS: Record<
  ChartCurveRole,
  { label: string; hint: string }
> = {
  primary: {
    label: 'Courbe principale',
    hint: 'Essai simulé, spectre principal, signal détecteur',
  },
  secondary: {
    label: 'Courbe de référence',
    hint: 'Témoin basal, modèle théorique, 2e série',
  },
  tertiary: {
    label: '3e série / activité',
    hint: 'Myoglobine, courbe enzymatique ou densité',
  },
  marker: {
    label: 'Repères & curseurs',
    hint: 'Lignes verticales, points étalons, λ curseur',
  },
  alert: {
    label: 'Seuils critiques',
    hint: 'Limites de conformité et bornes hautes',
  },
};

export const CHART_ACCESSIBLE_SWATCHES: readonly string[] = [
  '#2DD4BF',
  '#38BDF8',
  '#56B4E9',
  '#A3E635',
  '#FACC15',
  '#FBBF24',
  '#E69F00',
  '#FB923C',
  '#FB7185',
  '#F472B6',
  '#C084FC',
  '#FFFFFF',
];

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;
const STORAGE_KEY_PREFIX = 'pharmachimie_chart_palette_v1_';
const VALID_PRESET_IDS: ReadonlySet<ChartPalettePresetId> = new Set([
  'emerald_lab',
  'okabe_ito',
  'deuteranopia',
  'tritanopia',
  'high_contrast',
  'custom',
]);

export function normalizeHexColor(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().toUpperCase();
  return HEX_COLOR_REGEX.test(trimmed) ? trimmed : fallback;
}

export function sanitizeChartPaletteSettings(raw: unknown): ChartPaletteSettings {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ...DEFAULT_CHART_PALETTE_SETTINGS,
      colors: { ...DEFAULT_CHART_PALETTE_SETTINGS.colors },
    };
  }
  const obj = raw as Record<string, unknown>;
  const presetId: ChartPalettePresetId =
    typeof obj.presetId === 'string' && VALID_PRESET_IDS.has(obj.presetId as ChartPalettePresetId)
      ? (obj.presetId as ChartPalettePresetId)
      : 'emerald_lab';

  const rawColors =
    obj.colors && typeof obj.colors === 'object' && !Array.isArray(obj.colors)
      ? (obj.colors as Record<string, unknown>)
      : {};

  const defaults = DEFAULT_CHART_PALETTE_SETTINGS.colors;
  const colors: ChartCurveColors = {
    primary: normalizeHexColor(rawColors.primary, defaults.primary),
    secondary: normalizeHexColor(rawColors.secondary, defaults.secondary),
    tertiary: normalizeHexColor(rawColors.tertiary, defaults.tertiary),
    marker: normalizeHexColor(rawColors.marker, defaults.marker),
    alert: normalizeHexColor(rawColors.alert, defaults.alert),
  };

  const highContrastAxes =
    typeof obj.highContrastAxes === 'boolean' ? obj.highContrastAxes : false;

  const strokeBoostPx: 0 | 0.5 | 1 =
    obj.strokeBoostPx === 1 ? 1 : obj.strokeBoostPx === 0.5 ? 0.5 : 0;

  return {
    presetId,
    colors,
    highContrastAxes,
    strokeBoostPx,
  };
}

export function getChartAxisTokens(highContrastAxes: boolean) {
  return highContrastAxes
    ? {
        gridStroke: '#2E4B3F',
        axisStroke: '#89A79C',
        tickFill: '#D4E6DF',
      }
    : {
        gridStroke: '#1B2D26',
        axisStroke: '#6E877E',
        tickFill: '#8FA89F',
      };
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * WCAG 2.1 contrast ratio against the dark chart canvas (#0A120F by default).
 */
export function getChartContrastRatio(
  foregroundHex: string,
  backgroundHex = '#0A120F'
): number {
  if (!HEX_COLOR_REGEX.test(foregroundHex) || !HEX_COLOR_REGEX.test(backgroundHex)) {
    return 1;
  }
  const l1 = relativeLuminance(foregroundHex);
  const l2 = relativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(1));
}

function getScopedPaletteStorageKey(userScope?: string): string {
  const safeScope =
    (userScope ?? 'guest').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'guest';
  return `${STORAGE_KEY_PREFIX}${safeScope}`;
}

export function loadChartPaletteSettings(userScope?: string): ChartPaletteSettings {
  if (typeof window === 'undefined') {
    return {
      ...DEFAULT_CHART_PALETTE_SETTINGS,
      colors: { ...DEFAULT_CHART_PALETTE_SETTINGS.colors },
    };
  }
  try {
    const raw = window.localStorage.getItem(getScopedPaletteStorageKey(userScope));
    if (!raw) {
      return {
        ...DEFAULT_CHART_PALETTE_SETTINGS,
        colors: { ...DEFAULT_CHART_PALETTE_SETTINGS.colors },
      };
    }
    return sanitizeChartPaletteSettings(JSON.parse(raw));
  } catch {
    return {
      ...DEFAULT_CHART_PALETTE_SETTINGS,
      colors: { ...DEFAULT_CHART_PALETTE_SETTINGS.colors },
    };
  }
}

export function saveChartPaletteSettings(
  settings: ChartPaletteSettings,
  userScope?: string
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      getScopedPaletteStorageKey(userScope),
      JSON.stringify(sanitizeChartPaletteSettings(settings))
    );
  } catch {
    // Ignore storage quota errors
  }
}
