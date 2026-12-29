-- ==============================================================================
-- PHASE 3: OLED PITCH-BLACK THEME COMBINATIONS
-- File: supabase/3_phase.sql
-- Safe & idempotent: Run AFTER supabase/1_phase.sql & supabase/2_phase.sql
-- ==============================================================================

-- 1. Seed the 3 new Pure OLED Black Theme Combinations + align sort_order
INSERT INTO public.portfolio_themes (id, name, description, mode, is_builtin, is_enabled, sort_order, tokens)
VALUES
  (
    'obsidian-ember',
    'Obsidian Ember',
    'Signature luxury obsidian with warm ember orange & teal particles',
    'dark',
    true,
    true,
    1,
    '{
      "base": "#0A0A0B",
      "surface": "#121216",
      "elevated": "#18181E",
      "border": "rgba(255, 255, 255, 0.11)",
      "borderHover": "rgba(255, 122, 26, 0.55)",
      "textMain": "#F4F4F5",
      "textMuted": "#A1A1AA",
      "accent": "#FF7A1A",
      "accentContrast": "#0A0A0B",
      "accentGlow": "rgba(255, 122, 26, 0.34)",
      "secondary": "#2DD4BF",
      "gridHex": "#FF7A1A",
      "particleHex": "#2DD4BF",
      "warmFloorHex": "#140A04",
      "navBg": "rgba(10, 10, 12, 0.78)",
      "cardBg": "rgba(16, 16, 20, 0.84)",
      "pillBg": "rgba(255, 255, 255, 0.05)"
    }'::jsonb
  ),
  (
    'pure-black-gold',
    'Pitch Black Gold',
    'True OLED pitch black paired with executive champagne gold',
    'dark',
    true,
    true,
    2,
    '{
      "base": "#000000",
      "surface": "#0A0A0C",
      "elevated": "#141418",
      "border": "rgba(245, 158, 11, 0.22)",
      "borderHover": "rgba(245, 158, 11, 0.62)",
      "textMain": "#FAFAFA",
      "textMuted": "#A1A1AA",
      "accent": "#F59E0B",
      "accentContrast": "#000000",
      "accentGlow": "rgba(245, 158, 11, 0.32)",
      "secondary": "#FDE68A",
      "gridHex": "#F59E0B",
      "particleHex": "#FCD34D",
      "warmFloorHex": "#120C02",
      "navBg": "rgba(0, 0, 0, 0.86)",
      "cardBg": "rgba(10, 10, 12, 0.90)",
      "pillBg": "rgba(245, 158, 11, 0.08)"
    }'::jsonb
  ),
  (
    'pure-black-mono',
    'OLED Noir Mono',
    'Ultra-minimal pure black & crisp white architectural contrast',
    'dark',
    true,
    true,
    3,
    '{
      "base": "#000000",
      "surface": "#09090B",
      "elevated": "#16161A",
      "border": "rgba(255, 255, 255, 0.14)",
      "borderHover": "rgba(255, 255, 255, 0.55)",
      "textMain": "#FFFFFF",
      "textMuted": "#A1A1AA",
      "accent": "#FFFFFF",
      "accentContrast": "#000000",
      "accentGlow": "rgba(255, 255, 255, 0.22)",
      "secondary": "#94A3B8",
      "gridHex": "#E4E4E7",
      "particleHex": "#A1A1AA",
      "warmFloorHex": "#0D0D10",
      "navBg": "rgba(0, 0, 0, 0.88)",
      "cardBg": "rgba(9, 9, 11, 0.90)",
      "pillBg": "rgba(255, 255, 255, 0.06)"
    }'::jsonb
  ),
  (
    'pure-black-crimson',
    'Pitch Black Crimson',
    'High-impact OLED black with electric crimson & warm coral',
    'dark',
    true,
    true,
    4,
    '{
      "base": "#000000",
      "surface": "#0B0708",
      "elevated": "#160D10",
      "border": "rgba(244, 63, 94, 0.22)",
      "borderHover": "rgba(244, 63, 94, 0.62)",
      "textMain": "#FFF1F2",
      "textMuted": "#FDA4AF",
      "accent": "#F43F5E",
      "accentContrast": "#FFFFFF",
      "accentGlow": "rgba(244, 63, 94, 0.34)",
      "secondary": "#FB923C",
      "gridHex": "#F43F5E",
      "particleHex": "#FB923C",
      "warmFloorHex": "#17060A",
      "navBg": "rgba(0, 0, 0, 0.86)",
      "cardBg": "rgba(11, 7, 8, 0.90)",
      "pillBg": "rgba(244, 63, 94, 0.09)"
    }'::jsonb
  ),
  (
    'midnight-sapphire',
    'Midnight Sapphire',
    'Deep executive navy-slate with electric sky & indigo highlights',
    'dark',
    true,
    true,
    5,
    '{
      "base": "#070B14",
      "surface": "#0E1526",
      "elevated": "#152038",
      "border": "rgba(148, 163, 184, 0.18)",
      "borderHover": "rgba(56, 189, 248, 0.55)",
      "textMain": "#F1F5F9",
      "textMuted": "#94A3B8",
      "accent": "#38BDF8",
      "accentContrast": "#04111D",
      "accentGlow": "rgba(56, 189, 248, 0.32)",
      "secondary": "#818CF8",
      "gridHex": "#38BDF8",
      "particleHex": "#818CF8",
      "warmFloorHex": "#0A152E",
      "navBg": "rgba(7, 11, 20, 0.82)",
      "cardBg": "rgba(14, 21, 38, 0.86)",
      "pillBg": "rgba(148, 163, 184, 0.08)"
    }'::jsonb
  ),
  (
    'emerald-cyber',
    'Emerald Terminal',
    'High-precision systems engineering dark green & crisp cyan',
    'dark',
    true,
    true,
    6,
    '{
      "base": "#050C0A",
      "surface": "#0B1714",
      "elevated": "#11241F",
      "border": "rgba(52, 211, 153, 0.20)",
      "borderHover": "rgba(16, 185, 129, 0.58)",
      "textMain": "#ECFDF5",
      "textMuted": "#8AA89E",
      "accent": "#10B981",
      "accentContrast": "#03120D",
      "accentGlow": "rgba(16, 185, 129, 0.32)",
      "secondary": "#22D3EE",
      "gridHex": "#10B981",
      "particleHex": "#22D3EE",
      "warmFloorHex": "#071B15",
      "navBg": "rgba(5, 12, 10, 0.82)",
      "cardBg": "rgba(11, 23, 20, 0.86)",
      "pillBg": "rgba(16, 185, 129, 0.08)"
    }'::jsonb
  ),
  (
    'royal-amethyst',
    'Royal Amethyst',
    'Creative tech studio deep plum with electric violet & rose glow',
    'dark',
    true,
    true,
    7,
    '{
      "base": "#0A0714",
      "surface": "#130E24",
      "elevated": "#1C1533",
      "border": "rgba(192, 132, 252, 0.20)",
      "borderHover": "rgba(168, 85, 247, 0.58)",
      "textMain": "#F5F3FF",
      "textMuted": "#A89EC2",
      "accent": "#A855F7",
      "accentContrast": "#FFFFFF",
      "accentGlow": "rgba(168, 85, 247, 0.34)",
      "secondary": "#F472B6",
      "gridHex": "#A855F7",
      "particleHex": "#F472B6",
      "warmFloorHex": "#160C29",
      "navBg": "rgba(10, 7, 20, 0.82)",
      "cardBg": "rgba(19, 14, 36, 0.86)",
      "pillBg": "rgba(168, 85, 247, 0.09)"
    }'::jsonb
  ),
  (
    'minimal-ivory',
    'Minimalist Ivory',
    'Warm editorial alabaster paper with rich terracotta ink & crisp contrast',
    'light',
    true,
    true,
    8,
    '{
      "base": "#F8F6F1",
      "surface": "#FFFFFF",
      "elevated": "#EFECE4",
      "border": "rgba(24, 24, 27, 0.13)",
      "borderHover": "rgba(194, 65, 12, 0.50)",
      "textMain": "#18181B",
      "textMuted": "#52525B",
      "accent": "#C2410C",
      "accentContrast": "#FFFFFF",
      "accentGlow": "rgba(194, 65, 12, 0.20)",
      "secondary": "#0F766E",
      "gridHex": "#C2410C",
      "particleHex": "#0F766E",
      "warmFloorHex": "#EDE8DC",
      "navBg": "rgba(255, 255, 255, 0.88)",
      "cardBg": "rgba(255, 255, 255, 0.94)",
      "pillBg": "rgba(24, 24, 27, 0.05)"
    }'::jsonb
  ),
  (
    'nordic-slate',
    'Nordic Slate',
    'Swiss architectural alabaster with royal cobalt precision',
    'light',
    true,
    true,
    9,
    '{
      "base": "#F1F5F9",
      "surface": "#FFFFFF",
      "elevated": "#E2E8F0",
      "border": "rgba(15, 23, 42, 0.13)",
      "borderHover": "rgba(29, 78, 216, 0.50)",
      "textMain": "#0F172A",
      "textMuted": "#475569",
      "accent": "#1D4ED8",
      "accentContrast": "#FFFFFF",
      "accentGlow": "rgba(29, 78, 216, 0.20)",
      "secondary": "#0284C7",
      "gridHex": "#1D4ED8",
      "particleHex": "#0284C7",
      "warmFloorHex": "#E2E8F0",
      "navBg": "rgba(255, 255, 255, 0.90)",
      "cardBg": "rgba(255, 255, 255, 0.95)",
      "pillBg": "rgba(15, 23, 42, 0.05)"
    }'::jsonb
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  mode = EXCLUDED.mode,
  is_builtin = EXCLUDED.is_builtin,
  is_enabled = EXCLUDED.is_enabled,
  sort_order = EXCLUDED.sort_order,
  tokens = EXCLUDED.tokens,
  updated_at = timezone('utc'::text, now());

-- 2. Update default theme list on site_theme_settings while keeping Admin-only control
ALTER TABLE public.site_theme_settings
  ALTER COLUMN visitor_theme_ids
  SET DEFAULT '["obsidian-ember","pure-black-gold","pure-black-mono","pure-black-crimson","midnight-sapphire","emerald-cyber","royal-amethyst","minimal-ivory","nordic-slate"]'::jsonb;

UPDATE public.site_theme_settings
SET
  visitor_theme_ids = '["obsidian-ember","pure-black-gold","pure-black-mono","pure-black-crimson","midnight-sapphire","emerald-cyber","royal-amethyst","minimal-ivory","nordic-slate"]'::jsonb,
  allow_visitor_switch = false,
  admin_only_lock = true,
  updated_at = timezone('utc'::text, now())
WHERE id = 'main';
