-- ==============================================================================
-- PHASE 1: MULTI-THEME ENGINE, UI LAYOUT PRESETS & ADMIN CONTROL TABLES
-- File: supabase/1_phase.sql
-- Safe & idempotent: Run inside Supabase Dashboard -> SQL Editor -> New Query
-- ==============================================================================

-- 1. Shared updated_at trigger helper (SECURITY INVOKER + fixed search_path)
CREATE OR REPLACE FUNCTION public.set_phase1_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

-- ==============================================================================
-- 2. public.portfolio_themes — Catalog of Built-in & Custom Portfolio Themes
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.portfolio_themes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  mode TEXT NOT NULL DEFAULT 'dark' CHECK (mode IN ('dark', 'light')),
  is_builtin BOOLEAN NOT NULL DEFAULT FALSE,
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  tokens JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_portfolio_themes_enabled_sort
  ON public.portfolio_themes (is_enabled, sort_order ASC);

DROP TRIGGER IF EXISTS trg_portfolio_themes_updated_at ON public.portfolio_themes;
CREATE TRIGGER trg_portfolio_themes_updated_at
  BEFORE UPDATE ON public.portfolio_themes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_phase1_updated_at();

ALTER TABLE public.portfolio_themes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read portfolio_themes" ON public.portfolio_themes;
CREATE POLICY "Public read portfolio_themes"
  ON public.portfolio_themes
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin insert portfolio_themes" ON public.portfolio_themes;
CREATE POLICY "Admin insert portfolio_themes"
  ON public.portfolio_themes
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admin update portfolio_themes" ON public.portfolio_themes;
CREATE POLICY "Admin update portfolio_themes"
  ON public.portfolio_themes
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admin delete custom portfolio_themes" ON public.portfolio_themes;
CREATE POLICY "Admin delete custom portfolio_themes"
  ON public.portfolio_themes
  FOR DELETE
  TO anon, authenticated
  USING (is_builtin = false);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.portfolio_themes TO anon, authenticated, service_role;

-- ==============================================================================
-- 3. public.site_theme_settings — Global Active Theme & Layout Controlled by Admin
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.site_theme_settings (
  id TEXT PRIMARY KEY DEFAULT 'main',
  active_theme_id TEXT NOT NULL DEFAULT 'obsidian-ember'
    REFERENCES public.portfolio_themes(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  active_layout TEXT NOT NULL DEFAULT 'editorial-cinematic'
    CHECK (active_layout IN ('editorial-cinematic', 'executive-bento', 'minimal-monograph', 'studio-showcase')),
  custom_accent TEXT,
  card_style TEXT NOT NULL DEFAULT 'glass'
    CHECK (card_style IN ('glass', 'solid', 'bordered', 'elevated')),
  border_radius TEXT NOT NULL DEFAULT 'rounded'
    CHECK (border_radius IN ('sharp', 'rounded', 'pill')),
  scene_mode TEXT NOT NULL DEFAULT 'full'
    CHECK (scene_mode IN ('full', 'subtle', 'minimal')),
  font_scale TEXT NOT NULL DEFAULT 'standard'
    CHECK (font_scale IN ('compact', 'standard', 'large')),
  allow_visitor_switch BOOLEAN NOT NULL DEFAULT TRUE,
  visitor_theme_ids JSONB NOT NULL DEFAULT '["obsidian-ember","midnight-sapphire","emerald-cyber","royal-amethyst","minimal-ivory","nordic-slate"]'::jsonb,
  updated_by TEXT NOT NULL DEFAULT 'admin',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_site_theme_settings_active_theme
  ON public.site_theme_settings (active_theme_id);

DROP TRIGGER IF EXISTS trg_site_theme_settings_updated_at ON public.site_theme_settings;
CREATE TRIGGER trg_site_theme_settings_updated_at
  BEFORE UPDATE ON public.site_theme_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_phase1_updated_at();

ALTER TABLE public.site_theme_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read site_theme_settings" ON public.site_theme_settings;
CREATE POLICY "Public read site_theme_settings"
  ON public.site_theme_settings
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin insert site_theme_settings" ON public.site_theme_settings;
CREATE POLICY "Admin insert site_theme_settings"
  ON public.site_theme_settings
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admin update site_theme_settings" ON public.site_theme_settings;
CREATE POLICY "Admin update site_theme_settings"
  ON public.site_theme_settings
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE ON TABLE public.site_theme_settings TO anon, authenticated, service_role;

-- ==============================================================================
-- 4. Enable Supabase Realtime for Instant Theme & Layout Sync
-- ==============================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'portfolio_themes'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.portfolio_themes;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'site_theme_settings'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.site_theme_settings;
  END IF;
END $$;

-- ==============================================================================
-- 5. Seed the 6 Professional Portfolio Themes
-- ==============================================================================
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
      "surface": "#111114",
      "elevated": "#17171C",
      "border": "rgba(255, 255, 255, 0.10)",
      "borderHover": "rgba(255, 122, 26, 0.50)",
      "textMain": "#EDEDED",
      "textMuted": "#9499A3",
      "accent": "#FF7A1A",
      "accentContrast": "#0A0A0B",
      "accentGlow": "rgba(255, 122, 26, 0.35)",
      "secondary": "#2DD4BF",
      "gridHex": "#FF7A1A",
      "particleHex": "#2DD4BF",
      "warmFloorHex": "#140A04",
      "navBg": "rgba(10, 10, 12, 0.72)",
      "cardBg": "rgba(14, 14, 18, 0.78)"
    }'::jsonb
  ),
  (
    'midnight-sapphire',
    'Midnight Sapphire',
    'Deep executive navy-slate with electric sky & indigo highlights',
    'dark',
    true,
    true,
    2,
    '{
      "base": "#050914",
      "surface": "#0B1224",
      "elevated": "#111C36",
      "border": "rgba(148, 163, 184, 0.16)",
      "borderHover": "rgba(56, 189, 248, 0.50)",
      "textMain": "#F1F5F9",
      "textMuted": "#94A3B8",
      "accent": "#38BDF8",
      "accentContrast": "#04111D",
      "accentGlow": "rgba(56, 189, 248, 0.32)",
      "secondary": "#818CF8",
      "gridHex": "#38BDF8",
      "particleHex": "#818CF8",
      "warmFloorHex": "#08132B",
      "navBg": "rgba(7, 12, 26, 0.78)",
      "cardBg": "rgba(11, 18, 36, 0.80)"
    }'::jsonb
  ),
  (
    'emerald-cyber',
    'Emerald Terminal',
    'High-precision systems engineering dark green & crisp cyan',
    'dark',
    true,
    true,
    3,
    '{
      "base": "#040B09",
      "surface": "#091612",
      "elevated": "#10241E",
      "border": "rgba(16, 185, 129, 0.18)",
      "borderHover": "rgba(16, 185, 129, 0.55)",
      "textMain": "#ECFDF5",
      "textMuted": "#89ADA0",
      "accent": "#10B981",
      "accentContrast": "#03120D",
      "accentGlow": "rgba(16, 185, 129, 0.34)",
      "secondary": "#22D3EE",
      "gridHex": "#10B981",
      "particleHex": "#22D3EE",
      "warmFloorHex": "#061A14",
      "navBg": "rgba(4, 13, 10, 0.80)",
      "cardBg": "rgba(9, 22, 18, 0.82)"
    }'::jsonb
  ),
  (
    'royal-amethyst',
    'Royal Amethyst',
    'Creative tech studio deep plum with electric violet & rose glow',
    'dark',
    true,
    true,
    4,
    '{
      "base": "#090612",
      "surface": "#120D21",
      "elevated": "#1B1433",
      "border": "rgba(168, 85, 247, 0.18)",
      "borderHover": "rgba(168, 85, 247, 0.55)",
      "textMain": "#F5F3FF",
      "textMuted": "#A79BBF",
      "accent": "#A855F7",
      "accentContrast": "#FFFFFF",
      "accentGlow": "rgba(168, 85, 247, 0.35)",
      "secondary": "#F472B6",
      "gridHex": "#A855F7",
      "particleHex": "#F472B6",
      "warmFloorHex": "#160B29",
      "navBg": "rgba(12, 8, 24, 0.78)",
      "cardBg": "rgba(18, 13, 33, 0.82)"
    }'::jsonb
  ),
  (
    'minimal-ivory',
    'Minimalist Ivory',
    'Warm editorial paper canvas with terracotta ink & crisp contrast',
    'light',
    true,
    true,
    5,
    '{
      "base": "#F7F5F0",
      "surface": "#FFFFFF",
      "elevated": "#EFECE4",
      "border": "rgba(20, 20, 22, 0.11)",
      "borderHover": "rgba(217, 83, 30, 0.45)",
      "textMain": "#141416",
      "textMuted": "#575B66",
      "accent": "#D9531E",
      "accentContrast": "#FFFFFF",
      "accentGlow": "rgba(217, 83, 30, 0.22)",
      "secondary": "#0F766E",
      "gridHex": "#D9531E",
      "particleHex": "#0F766E",
      "warmFloorHex": "#ECE6DA",
      "navBg": "rgba(255, 255, 255, 0.84)",
      "cardBg": "rgba(255, 255, 255, 0.90)"
    }'::jsonb
  ),
  (
    'nordic-slate',
    'Nordic Slate',
    'Swiss architectural alabaster with cobalt blue precision',
    'light',
    true,
    true,
    6,
    '{
      "base": "#F1F5F9",
      "surface": "#FFFFFF",
      "elevated": "#E2E8F0",
      "border": "rgba(15, 23, 42, 0.11)",
      "borderHover": "rgba(37, 99, 235, 0.45)",
      "textMain": "#0F172A",
      "textMuted": "#475569",
      "accent": "#2563EB",
      "accentContrast": "#FFFFFF",
      "accentGlow": "rgba(37, 99, 235, 0.22)",
      "secondary": "#0891B2",
      "gridHex": "#2563EB",
      "particleHex": "#0891B2",
      "warmFloorHex": "#E2E8F0",
      "navBg": "rgba(255, 255, 255, 0.86)",
      "cardBg": "rgba(255, 255, 255, 0.92)"
    }'::jsonb
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  mode = EXCLUDED.mode,
  is_builtin = EXCLUDED.is_builtin,
  sort_order = EXCLUDED.sort_order,
  tokens = EXCLUDED.tokens,
  updated_at = timezone('utc'::text, now());

-- ==============================================================================
-- 6. Seed Default Active Site Theme & Layout Row ('main')
-- ==============================================================================
INSERT INTO public.site_theme_settings (
  id,
  active_theme_id,
  active_layout,
  custom_accent,
  card_style,
  border_radius,
  scene_mode,
  font_scale,
  allow_visitor_switch,
  visitor_theme_ids,
  updated_by
)
VALUES (
  'main',
  'obsidian-ember',
  'editorial-cinematic',
  NULL,
  'glass',
  'rounded',
  'full',
  'standard',
  true,
  '["obsidian-ember","midnight-sapphire","emerald-cyber","royal-amethyst","minimal-ivory","nordic-slate"]'::jsonb,
  'admin'
)
ON CONFLICT (id) DO NOTHING;

-- ==============================================================================
-- 7. Safely Add Default themeSettings Key to portfolio_content ('main') If Missing
-- ==============================================================================
UPDATE public.portfolio_content
SET data = jsonb_set(
  data,
  '{themeSettings}',
  '{
    "activeThemeId": "obsidian-ember",
    "activeLayout": "editorial-cinematic",
    "customAccent": "",
    "cardStyle": "glass",
    "borderRadius": "rounded",
    "sceneMode": "full",
    "fontScale": "standard",
    "allowVisitorThemeSwitch": true,
    "visitorThemeIds": [
      "obsidian-ember",
      "midnight-sapphire",
      "emerald-cyber",
      "royal-amethyst",
      "minimal-ivory",
      "nordic-slate"
    ]
  }'::jsonb,
  true
),
updated_at = timezone('utc'::text, now())
WHERE id = 'main'
  AND (data->'themeSettings') IS NULL;
