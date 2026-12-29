export type ThemeId =
  | 'obsidian-ember'
  | 'pure-black-gold'
  | 'pure-black-mono'
  | 'pure-black-crimson'
  | 'midnight-sapphire'
  | 'emerald-cyber'
  | 'royal-amethyst'
  | 'minimal-ivory'
  | 'nordic-slate';

export type LayoutPresetId =
  | 'editorial-cinematic'
  | 'executive-bento'
  | 'minimal-monograph'
  | 'studio-showcase';

export type CardStyleId = 'glass' | 'solid' | 'bordered' | 'elevated';
export type BorderRadiusId = 'sharp' | 'rounded' | 'pill';
export type SceneModeId = 'full' | 'subtle' | 'minimal';
export type FontScaleId = 'compact' | 'standard' | 'large';

export interface ThemeTokens {
  base: string;
  surface: string;
  elevated: string;
  border: string;
  borderHover: string;
  textMain: string;
  textMuted: string;
  accent: string;
  accentContrast: string;
  accentGlow: string;
  secondary: string;
  gridHex: string;
  particleHex: string;
  warmFloorHex: string;
  navBg: string;
  cardBg: string;
  pillBg: string;
}

export interface PortfolioThemeDefinition {
  id: ThemeId;
  name: string;
  tagline: string;
  mode: 'dark' | 'light';
  tokens: ThemeTokens;
}

export interface LayoutPresetDefinition {
  id: LayoutPresetId;
  name: string;
  badge: string;
  description: string;
}

export interface PortfolioThemeSettings {
  activeThemeId: ThemeId;
  activeLayout: LayoutPresetId;
  customAccent: string;
  cardStyle: CardStyleId;
  borderRadius: BorderRadiusId;
  sceneMode: SceneModeId;
  fontScale: FontScaleId;
  allowVisitorThemeSwitch: boolean;
  visitorThemeIds: ThemeId[];
}

export const PORTFOLIO_THEMES: PortfolioThemeDefinition[] = [
  {
    id: 'obsidian-ember',
    name: 'Obsidian Ember',
    tagline: 'Signature luxury obsidian with warm ember orange & teal particles',
    mode: 'dark',
    tokens: {
      base: '#0A0A0B',
      surface: '#121216',
      elevated: '#18181E',
      border: 'rgba(255, 255, 255, 0.11)',
      borderHover: 'rgba(255, 122, 26, 0.55)',
      textMain: '#F4F4F5',
      textMuted: '#A1A1AA',
      accent: '#FF7A1A',
      accentContrast: '#0A0A0B',
      accentGlow: 'rgba(255, 122, 26, 0.34)',
      secondary: '#2DD4BF',
      gridHex: '#FF7A1A',
      particleHex: '#2DD4BF',
      warmFloorHex: '#140A04',
      navBg: 'rgba(10, 10, 12, 0.78)',
      cardBg: 'rgba(16, 16, 20, 0.84)',
      pillBg: 'rgba(255, 255, 255, 0.05)',
    },
  },
  {
    id: 'pure-black-gold',
    name: 'Pitch Black Gold',
    tagline: 'True OLED pitch black paired with executive champagne gold',
    mode: 'dark',
    tokens: {
      base: '#000000',
      surface: '#0A0A0C',
      elevated: '#141418',
      border: 'rgba(245, 158, 11, 0.22)',
      borderHover: 'rgba(245, 158, 11, 0.62)',
      textMain: '#FAFAFA',
      textMuted: '#A1A1AA',
      accent: '#F59E0B',
      accentContrast: '#000000',
      accentGlow: 'rgba(245, 158, 11, 0.32)',
      secondary: '#FDE68A',
      gridHex: '#F59E0B',
      particleHex: '#FCD34D',
      warmFloorHex: '#120C02',
      navBg: 'rgba(0, 0, 0, 0.86)',
      cardBg: 'rgba(10, 10, 12, 0.90)',
      pillBg: 'rgba(245, 158, 11, 0.08)',
    },
  },
  {
    id: 'pure-black-mono',
    name: 'OLED Noir Mono',
    tagline: 'Ultra-minimal pure black & crisp white architectural contrast',
    mode: 'dark',
    tokens: {
      base: '#000000',
      surface: '#09090B',
      elevated: '#16161A',
      border: 'rgba(255, 255, 255, 0.14)',
      borderHover: 'rgba(255, 255, 255, 0.55)',
      textMain: '#FFFFFF',
      textMuted: '#A1A1AA',
      accent: '#FFFFFF',
      accentContrast: '#000000',
      accentGlow: 'rgba(255, 255, 255, 0.22)',
      secondary: '#94A3B8',
      gridHex: '#E4E4E7',
      particleHex: '#A1A1AA',
      warmFloorHex: '#0D0D10',
      navBg: 'rgba(0, 0, 0, 0.88)',
      cardBg: 'rgba(9, 9, 11, 0.90)',
      pillBg: 'rgba(255, 255, 255, 0.06)',
    },
  },
  {
    id: 'pure-black-crimson',
    name: 'Pitch Black Crimson',
    tagline: 'High-impact OLED black with electric crimson & warm coral',
    mode: 'dark',
    tokens: {
      base: '#000000',
      surface: '#0B0708',
      elevated: '#160D10',
      border: 'rgba(244, 63, 94, 0.22)',
      borderHover: 'rgba(244, 63, 94, 0.62)',
      textMain: '#FFF1F2',
      textMuted: '#FDA4AF',
      accent: '#F43F5E',
      accentContrast: '#FFFFFF',
      accentGlow: 'rgba(244, 63, 94, 0.34)',
      secondary: '#FB923C',
      gridHex: '#F43F5E',
      particleHex: '#FB923C',
      warmFloorHex: '#17060A',
      navBg: 'rgba(0, 0, 0, 0.86)',
      cardBg: 'rgba(11, 7, 8, 0.90)',
      pillBg: 'rgba(244, 63, 94, 0.09)',
    },
  },
  {
    id: 'midnight-sapphire',
    name: 'Midnight Sapphire',
    tagline: 'Deep executive navy-slate with electric sky & indigo highlights',
    mode: 'dark',
    tokens: {
      base: '#070B14',
      surface: '#0E1526',
      elevated: '#152038',
      border: 'rgba(148, 163, 184, 0.18)',
      borderHover: 'rgba(56, 189, 248, 0.55)',
      textMain: '#F1F5F9',
      textMuted: '#94A3B8',
      accent: '#38BDF8',
      accentContrast: '#04111D',
      accentGlow: 'rgba(56, 189, 248, 0.32)',
      secondary: '#818CF8',
      gridHex: '#38BDF8',
      particleHex: '#818CF8',
      warmFloorHex: '#0A152E',
      navBg: 'rgba(7, 11, 20, 0.82)',
      cardBg: 'rgba(14, 21, 38, 0.86)',
      pillBg: 'rgba(148, 163, 184, 0.08)',
    },
  },
  {
    id: 'emerald-cyber',
    name: 'Emerald Terminal',
    tagline: 'High-precision systems engineering dark green & crisp cyan',
    mode: 'dark',
    tokens: {
      base: '#050C0A',
      surface: '#0B1714',
      elevated: '#11241F',
      border: 'rgba(52, 211, 153, 0.20)',
      borderHover: 'rgba(16, 185, 129, 0.58)',
      textMain: '#ECFDF5',
      textMuted: '#8AA89E',
      accent: '#10B981',
      accentContrast: '#03120D',
      accentGlow: 'rgba(16, 185, 129, 0.32)',
      secondary: '#22D3EE',
      gridHex: '#10B981',
      particleHex: '#22D3EE',
      warmFloorHex: '#071B15',
      navBg: 'rgba(5, 12, 10, 0.82)',
      cardBg: 'rgba(11, 23, 20, 0.86)',
      pillBg: 'rgba(16, 185, 129, 0.08)',
    },
  },
  {
    id: 'royal-amethyst',
    name: 'Royal Amethyst',
    tagline: 'Creative tech studio deep plum with electric violet & rose glow',
    mode: 'dark',
    tokens: {
      base: '#0A0714',
      surface: '#130E24',
      elevated: '#1C1533',
      border: 'rgba(192, 132, 252, 0.20)',
      borderHover: 'rgba(168, 85, 247, 0.58)',
      textMain: '#F5F3FF',
      textMuted: '#A89EC2',
      accent: '#A855F7',
      accentContrast: '#FFFFFF',
      accentGlow: 'rgba(168, 85, 247, 0.34)',
      secondary: '#F472B6',
      gridHex: '#A855F7',
      particleHex: '#F472B6',
      warmFloorHex: '#160C29',
      navBg: 'rgba(10, 7, 20, 0.82)',
      cardBg: 'rgba(19, 14, 36, 0.86)',
      pillBg: 'rgba(168, 85, 247, 0.09)',
    },
  },
  {
    id: 'minimal-ivory',
    name: 'Minimalist Ivory',
    tagline: 'Warm editorial alabaster paper with rich terracotta ink & crisp contrast',
    mode: 'light',
    tokens: {
      base: '#F8F6F1',
      surface: '#FFFFFF',
      elevated: '#EFECE4',
      border: 'rgba(24, 24, 27, 0.13)',
      borderHover: 'rgba(194, 65, 12, 0.50)',
      textMain: '#18181B',
      textMuted: '#52525B',
      accent: '#C2410C',
      accentContrast: '#FFFFFF',
      accentGlow: 'rgba(194, 65, 12, 0.20)',
      secondary: '#0F766E',
      gridHex: '#C2410C',
      particleHex: '#0F766E',
      warmFloorHex: '#EDE8DC',
      navBg: 'rgba(255, 255, 255, 0.88)',
      cardBg: 'rgba(255, 255, 255, 0.94)',
      pillBg: 'rgba(24, 24, 27, 0.05)',
    },
  },
  {
    id: 'nordic-slate',
    name: 'Nordic Slate',
    tagline: 'Swiss architectural alabaster with royal cobalt precision',
    mode: 'light',
    tokens: {
      base: '#F1F5F9',
      surface: '#FFFFFF',
      elevated: '#E2E8F0',
      border: 'rgba(15, 23, 42, 0.13)',
      borderHover: 'rgba(29, 78, 216, 0.50)',
      textMain: '#0F172A',
      textMuted: '#475569',
      accent: '#1D4ED8',
      accentContrast: '#FFFFFF',
      accentGlow: 'rgba(29, 78, 216, 0.20)',
      secondary: '#0284C7',
      gridHex: '#1D4ED8',
      particleHex: '#0284C7',
      warmFloorHex: '#E2E8F0',
      navBg: 'rgba(255, 255, 255, 0.90)',
      cardBg: 'rgba(255, 255, 255, 0.95)',
      pillBg: 'rgba(15, 23, 42, 0.05)',
    },
  },
];

export const LAYOUT_PRESETS: LayoutPresetDefinition[] = [
  {
    id: 'editorial-cinematic',
    name: 'Editorial Cinematic',
    badge: 'Default',
    description:
      'Signature split hero with floating pill navbar, italic serif headings, 3D MacBook showcase & coverflow gallery.',
  },
  {
    id: 'executive-bento',
    name: 'Executive Bento',
    badge: 'Structured',
    description:
      'Tighter vertical rhythm, structured elevated bento cards, crisp metric highlights & clean hairline framing.',
  },
  {
    id: 'minimal-monograph',
    name: 'Minimal Monograph',
    badge: 'Editorial',
    description:
      'Ultra-clean reading flow with generous breathing room, subdued surfaces & refined architectural dividers.',
  },
  {
    id: 'studio-showcase',
    name: 'Studio Showcase',
    badge: 'Bold',
    description:
      'High-impact agency aesthetic with accented section bars, vibrant hover glows & spotlight card depth.',
  },
];

export const DEFAULT_THEME_SETTINGS: PortfolioThemeSettings = {
  activeThemeId: 'obsidian-ember',
  activeLayout: 'editorial-cinematic',
  customAccent: '',
  cardStyle: 'glass',
  borderRadius: 'rounded',
  sceneMode: 'full',
  fontScale: 'standard',
  allowVisitorThemeSwitch: false,
  visitorThemeIds: [
    'obsidian-ember',
    'pure-black-gold',
    'pure-black-mono',
    'pure-black-crimson',
    'midnight-sapphire',
    'emerald-cyber',
    'royal-amethyst',
    'minimal-ivory',
    'nordic-slate',
  ],
};

const HEX_REGEX = /^#([0-9a-fA-F]{6})$/;

export function hexToRgbTuple(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '255, 122, 26';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return '255, 122, 26';
  }
  return `${r}, ${g}, ${b}`;
}

function getContrastForHex(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#0A0A0B';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#0A0A0B' : '#FFFFFF';
}

export function getThemeDefinition(
  themeId?: string,
  customThemes?: PortfolioThemeDefinition[]
): PortfolioThemeDefinition {
  const pool =
    customThemes && customThemes.length > 0 ? customThemes : PORTFOLIO_THEMES;
  return pool.find((t) => t.id === themeId) ?? PORTFOLIO_THEMES[0];
}

export function resolveThemeTokens(
  settings: PortfolioThemeSettings,
  overrideThemeId?: ThemeId | null,
  customThemes?: PortfolioThemeDefinition[]
): {
  theme: PortfolioThemeDefinition;
  tokens: ThemeTokens;
  accentRgb: string;
  baseRgb: string;
  surfaceRgb: string;
  textRgb: string;
  secondaryRgb: string;
} {
  const effectiveId = overrideThemeId || settings.activeThemeId;
  const theme = getThemeDefinition(effectiveId, customThemes);
  const hasCustomAccent =
    !overrideThemeId &&
    typeof settings.customAccent === 'string' &&
    HEX_REGEX.test(settings.customAccent.trim());

  const accent = hasCustomAccent ? settings.customAccent.trim() : theme.tokens.accent;
  const accentRgb = hexToRgbTuple(accent);
  const tokens: ThemeTokens = hasCustomAccent
    ? {
        ...theme.tokens,
        accent,
        accentContrast: getContrastForHex(accent),
        accentGlow: `rgba(${accentRgb}, 0.32)`,
        borderHover: `rgba(${accentRgb}, 0.50)`,
        gridHex: accent,
      }
    : theme.tokens;

  return {
    theme,
    tokens,
    accentRgb,
    baseRgb: hexToRgbTuple(tokens.base),
    surfaceRgb: hexToRgbTuple(tokens.surface),
    textRgb: hexToRgbTuple(tokens.textMain),
    secondaryRgb: hexToRgbTuple(tokens.secondary),
  };
}

export function mergeThemeSettings(
  raw?: Partial<PortfolioThemeSettings> | null
): PortfolioThemeSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_THEME_SETTINGS;
  const validTheme = PORTFOLIO_THEMES.some((t) => t.id === raw.activeThemeId)
    ? (raw.activeThemeId as ThemeId)
    : DEFAULT_THEME_SETTINGS.activeThemeId;
  const validLayout = LAYOUT_PRESETS.some((l) => l.id === raw.activeLayout)
    ? (raw.activeLayout as LayoutPresetId)
    : DEFAULT_THEME_SETTINGS.activeLayout;

  const validVisitorIds = Array.isArray(raw.visitorThemeIds)
    ? raw.visitorThemeIds.filter((id): id is ThemeId =>
        PORTFOLIO_THEMES.some((t) => t.id === id)
      )
    : DEFAULT_THEME_SETTINGS.visitorThemeIds;

  return {
    activeThemeId: validTheme,
    activeLayout: validLayout,
    customAccent: typeof raw.customAccent === 'string' ? raw.customAccent : '',
    cardStyle:
      raw.cardStyle && ['glass', 'solid', 'bordered', 'elevated'].includes(raw.cardStyle)
        ? raw.cardStyle
        : DEFAULT_THEME_SETTINGS.cardStyle,
    borderRadius:
      raw.borderRadius && ['sharp', 'rounded', 'pill'].includes(raw.borderRadius)
        ? raw.borderRadius
        : DEFAULT_THEME_SETTINGS.borderRadius,
    sceneMode:
      raw.sceneMode && ['full', 'subtle', 'minimal'].includes(raw.sceneMode)
        ? raw.sceneMode
        : DEFAULT_THEME_SETTINGS.sceneMode,
    fontScale:
      raw.fontScale && ['compact', 'standard', 'large'].includes(raw.fontScale)
        ? raw.fontScale
        : DEFAULT_THEME_SETTINGS.fontScale,
    // Admin-only theme control: portfolio visitors do not switch themes
    allowVisitorThemeSwitch: false,
    visitorThemeIds:
      validVisitorIds.length > 0 ? validVisitorIds : DEFAULT_THEME_SETTINGS.visitorThemeIds,
  };
}

export function applyThemeToDocument(
  settings: PortfolioThemeSettings,
  overrideThemeId?: ThemeId | null,
  customThemes?: PortfolioThemeDefinition[]
) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const { theme, tokens, accentRgb, baseRgb, surfaceRgb, textRgb, secondaryRgb } =
    resolveThemeTokens(settings, overrideThemeId, customThemes);

  const radiusMap: Record<BorderRadiusId, string> = {
    sharp: '0.375rem',
    rounded: '0.875rem',
    pill: '1.5rem',
  };

  root.setAttribute('data-theme', theme.id);
  root.setAttribute('data-theme-mode', theme.mode);
  root.setAttribute('data-layout', settings.activeLayout);
  root.setAttribute('data-card-style', settings.cardStyle);
  root.setAttribute('data-radius', settings.borderRadius);
  root.setAttribute('data-scene-mode', settings.sceneMode);
  root.setAttribute('data-font-scale', settings.fontScale);

  root.style.setProperty('--theme-base', tokens.base);
  root.style.setProperty('--theme-base-rgb', baseRgb);
  root.style.setProperty('--theme-surface', tokens.surface);
  root.style.setProperty('--theme-surface-rgb', surfaceRgb);
  root.style.setProperty('--theme-elevated', tokens.elevated);
  root.style.setProperty('--theme-border', tokens.border);
  root.style.setProperty('--theme-border-hover', tokens.borderHover);
  root.style.setProperty('--theme-text', tokens.textMain);
  root.style.setProperty('--theme-text-rgb', textRgb);
  root.style.setProperty('--theme-text-muted', tokens.textMuted);
  root.style.setProperty('--theme-accent', tokens.accent);
  root.style.setProperty('--theme-accent-rgb', accentRgb);
  root.style.setProperty('--theme-accent-contrast', tokens.accentContrast);
  root.style.setProperty('--theme-accent-glow', tokens.accentGlow);
  root.style.setProperty('--theme-secondary', tokens.secondary);
  root.style.setProperty('--theme-secondary-rgb', secondaryRgb);
  root.style.setProperty('--theme-nav-bg', tokens.navBg);
  root.style.setProperty('--theme-card-bg', tokens.cardBg);
  root.style.setProperty('--theme-pill-bg', tokens.pillBg);
  root.style.setProperty('--theme-radius', radiusMap[settings.borderRadius]);
  root.style.colorScheme = theme.mode;
}
