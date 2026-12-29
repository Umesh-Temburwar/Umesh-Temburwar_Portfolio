import { Check, Lock, Moon, RotateCcw, Sparkles, Sun } from 'lucide-react';
import {
  DEFAULT_THEME_SETTINGS,
  LAYOUT_PRESETS,
  PORTFOLIO_THEMES,
  mergeThemeSettings,
  resolveThemeTokens,
  type BorderRadiusId,
  type CardStyleId,
  type FontScaleId,
  type PortfolioThemeSettings,
  type SceneModeId,
} from '@/config/themes';
import { inputCls, type PortfolioData } from '@/lib/adminApi';
import { AdminCard, Field } from './AdminPrimitives';

interface Props {
  draft: PortfolioData;
  onChange: (next: PortfolioData) => void;
}

const CARD_STYLE_OPTIONS: Array<{ id: CardStyleId; label: string; desc: string }> = [
  { id: 'glass', label: 'Glassmorphism', desc: 'Frosted blur over 3D scene' },
  { id: 'solid', label: 'Solid Matte', desc: 'Opaque high-contrast cards' },
  { id: 'bordered', label: 'Hairline Outline', desc: 'Minimalist accent-tinted borders' },
  { id: 'elevated', label: 'Elevated Depth', desc: 'Soft drop shadows & lifted surface' },
];

const RADIUS_OPTIONS: Array<{ id: BorderRadiusId; label: string; preview: string }> = [
  { id: 'sharp', label: 'Sharp Editorial', preview: 'rounded-md' },
  { id: 'rounded', label: 'Balanced Rounded', preview: 'rounded-xl' },
  { id: 'pill', label: 'Soft Modern', preview: 'rounded-3xl' },
];

const SCENE_MODE_OPTIONS: Array<{ id: SceneModeId; label: string; desc: string }> = [
  { id: 'full', label: 'Full 3D WebGL', desc: 'Interactive grid + drifting particles' },
  { id: 'subtle', label: 'Subtle CSS Grid', desc: 'Zero-GPU crisp perspective grid' },
  { id: 'minimal', label: 'Clean Solid', desc: 'Pure solid canvas background' },
];

const FONT_SCALE_OPTIONS: Array<{ id: FontScaleId; label: string; size: string }> = [
  { id: 'compact', label: 'Compact', size: '15px' },
  { id: 'standard', label: 'Standard', size: '16px' },
  { id: 'large', label: 'Large', size: '17px' },
];

export function AdminThemeLayoutTab({ draft, onChange }: Props) {
  const settings = mergeThemeSettings(draft.themeSettings);
  const { theme: resolvedTheme, tokens: resolvedTokens } = resolveThemeTokens(settings);

  const updateThemeSettings = (patch: Partial<PortfolioThemeSettings>) => {
    onChange({
      ...draft,
      themeSettings: {
        ...settings,
        ...patch,
        allowVisitorThemeSwitch: false,
      },
    });
  };

  const radiusClass =
    settings.borderRadius === 'sharp'
      ? 'rounded-md'
      : settings.borderRadius === 'pill'
        ? 'rounded-3xl'
        : 'rounded-xl';

  return (
    <div className="space-y-6">
      <AdminCard
        title="Live Theme & Layout Preview"
        description="Real-time visual preview of your active color palette, surface style, and UI layout."
        actions={
          <button
            type="button"
            onClick={() => updateThemeSettings({ ...DEFAULT_THEME_SETTINGS })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Defaults
          </button>
        }
      >
        <div
          className={`relative overflow-hidden border p-5 sm:p-6 transition-all ${radiusClass}`}
          style={{
            backgroundColor: resolvedTokens.base,
            borderColor: resolvedTokens.border,
            color: resolvedTokens.textMain,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b" style={{ borderColor: resolvedTokens.border }}>
            <div className="flex items-center gap-2.5">
              <span
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold"
                style={{
                  backgroundColor: resolvedTokens.accent,
                  color: resolvedTokens.accentContrast,
                }}
              >
                UT
              </span>
              <div>
                <div className="text-xs font-bold leading-tight">{draft.navbar.brandName}</div>
                <div className="text-[10px] font-mono" style={{ color: resolvedTokens.accent }}>
                  {resolvedTheme.name} · {LAYOUT_PRESETS.find((l) => l.id === settings.activeLayout)?.name}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span
                className="rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider"
                style={{ borderColor: resolvedTokens.border, color: resolvedTokens.textMuted }}
              >
                {resolvedTheme.mode} mode
              </span>
              <span
                className="rounded-full px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider"
                style={{
                  backgroundColor: resolvedTokens.accent,
                  color: resolvedTokens.accentContrast,
                }}
              >
                Hire Me ↗
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            <div className="md:col-span-2 space-y-2.5">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider"
                style={{
                  borderColor: resolvedTokens.borderHover,
                  color: resolvedTokens.accent,
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: resolvedTokens.accent }}
                />
                {draft.hero.openToWorkBadge || 'Open to work'}
              </span>
              <h4
                className={`text-2xl sm:text-3xl leading-tight ${
                  settings.activeLayout === 'executive-bento'
                    ? 'font-sans font-bold tracking-tight'
                    : 'font-editorial italic'
                }`}
                style={
                  settings.activeLayout === 'studio-showcase'
                    ? { borderLeft: `3px solid ${resolvedTokens.accent}`, paddingLeft: '0.75rem' }
                    : undefined
                }
              >
                Full Stack{' '}
                <span style={{ color: resolvedTokens.accent }}>Developer</span>
              </h4>
              <p className="text-xs leading-relaxed" style={{ color: resolvedTokens.textMuted }}>
                {draft.hero.description}
              </p>
            </div>

            <div
              className={`border p-4 flex flex-col justify-between ${radiusClass}`}
              style={{
                backgroundColor:
                  settings.cardStyle === 'solid'
                    ? resolvedTokens.surface
                    : settings.cardStyle === 'elevated'
                      ? resolvedTokens.elevated
                      : resolvedTokens.cardBg,
                borderColor:
                  settings.cardStyle === 'bordered'
                    ? resolvedTokens.borderHover
                    : resolvedTokens.border,
              }}
            >
              <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: resolvedTokens.secondary }}>
                Featured Metric
              </div>
              <div className="text-2xl font-bold my-1">4+ Builds</div>
              <div className="text-[11px]" style={{ color: resolvedTokens.textMuted }}>
                Radius: {settings.borderRadius} · Card: {settings.cardStyle}
              </div>
            </div>
          </div>
        </div>
      </AdminCard>

      <AdminCard
        title="Portfolio Color Themes"
        description="Choose from 9 curated OLED black, dark & light professional palettes. Click Save & Publish to apply live for all visitors."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {PORTFOLIO_THEMES.map((theme) => {
            const active = settings.activeThemeId === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => updateThemeSettings({ activeThemeId: theme.id })}
                className={`group rounded-xl border p-4 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[#FF7A1A] bg-[#FF7A1A]/10 ring-1 ring-[#FF7A1A]/40'
                    : 'border-white/10 bg-[#0A0A0B] hover:border-white/25'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white">{theme.name}</span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-mono uppercase ${
                          theme.mode === 'light'
                            ? 'bg-amber-200/15 text-amber-200 border border-amber-200/30'
                            : 'bg-white/5 text-zinc-400 border border-white/10'
                        }`}
                      >
                        {theme.mode === 'light' ? <Sun className="h-2.5 w-2.5" /> : <Moon className="h-2.5 w-2.5" />}
                        {theme.mode}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-400 leading-relaxed">
                      {theme.tagline}
                    </p>
                  </div>
                  {active && (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FF7A1A] text-black">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>

                {/* Swatch Strip */}
                <div className="flex items-center gap-1.5 pt-2 border-t border-white/10">
                  {[
                    { color: theme.tokens.base, title: 'Base' },
                    { color: theme.tokens.surface, title: 'Surface' },
                    { color: theme.tokens.accent, title: 'Accent' },
                    { color: theme.tokens.secondary, title: 'Secondary' },
                    { color: theme.tokens.textMain, title: 'Text' },
                  ].map((sw, idx) => (
                    <span
                      key={idx}
                      title={`${sw.title}: ${sw.color}`}
                      className="h-5 flex-1 rounded-md border border-white/15"
                      style={{ backgroundColor: sw.color }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </AdminCard>

      <AdminCard
        title="UI Layout Presets"
        description="Control typography structure, section spacing, and editorial framing across the portfolio."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {LAYOUT_PRESETS.map((layout) => {
            const active = settings.activeLayout === layout.id;
            return (
              <button
                key={layout.id}
                type="button"
                onClick={() => updateThemeSettings({ activeLayout: layout.id })}
                className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[#FF7A1A] bg-[#FF7A1A]/10'
                    : 'border-white/10 bg-[#0A0A0B] hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <Sparkles className={`h-4 w-4 ${active ? 'text-[#FF7A1A]' : 'text-zinc-500'}`} />
                    <span className="text-sm font-semibold text-white">{layout.name}</span>
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] uppercase text-zinc-300">
                    {layout.badge}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">{layout.description}</p>
              </button>
            );
          })}
        </div>
      </AdminCard>

      <AdminCard
        title="Fine-Tune Surface, Accent & 3D Scene"
        description="Override the preset accent color, card material, corner geometry, and WebGL background intensity."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Field
            label="Custom Primary Accent Override"
            hint={settings.customAccent ? `Overriding (${settings.customAccent})` : 'Using theme preset'}
          >
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={
                  /^#[0-9a-fA-F]{6}$/.test(settings.customAccent)
                    ? settings.customAccent
                    : resolvedTokens.accent
                }
                onChange={(e) => updateThemeSettings({ customAccent: e.target.value })}
                className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-white/10 bg-[#0A0A0B] p-1"
              />
              <input
                type="text"
                value={settings.customAccent}
                onChange={(e) => updateThemeSettings({ customAccent: e.target.value })}
                placeholder={`Default (${resolvedTheme.tokens.accent})`}
                className={inputCls}
              />
              {settings.customAccent && (
                <button
                  type="button"
                  onClick={() => updateThemeSettings({ customAccent: '' })}
                  className="shrink-0 rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-300 hover:bg-white/5"
                >
                  Clear
                </button>
              )}
            </div>
          </Field>

          <Field label="Typography Scale">
            <div className="grid grid-cols-3 gap-2">
              {FONT_SCALE_OPTIONS.map((opt) => {
                const active = settings.fontScale === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateThemeSettings({ fontScale: opt.id })}
                    className={`rounded-lg border px-3 py-2 text-xs transition-colors cursor-pointer ${
                      active
                        ? 'border-[#FF7A1A] bg-[#FF7A1A] text-black font-semibold'
                        : 'border-white/10 bg-[#0A0A0B] text-zinc-300 hover:border-white/25'
                    }`}
                  >
                    <div>{opt.label}</div>
                    <div className={`text-[10px] ${active ? 'text-black/75' : 'text-zinc-500'}`}>
                      {opt.size}
                    </div>
                  </button>
                );
              })}
            </div>
          </Field>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
          <div className="space-y-2">
            <span className="text-xs font-medium text-zinc-300 block">Card Surface Style</span>
            <div className="space-y-1.5">
              {CARD_STYLE_OPTIONS.map((opt) => {
                const active = settings.cardStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateThemeSettings({ cardStyle: opt.id })}
                    className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                      active
                        ? 'border-[#FF7A1A] bg-[#FF7A1A]/15 text-white'
                        : 'border-white/10 bg-[#0A0A0B] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <div className="font-semibold">{opt.label}</div>
                    <div className="text-[11px] text-zinc-500">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-zinc-300 block">Corner Radius</span>
            <div className="space-y-1.5">
              {RADIUS_OPTIONS.map((opt) => {
                const active = settings.borderRadius === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateThemeSettings({ borderRadius: opt.id })}
                    className={`w-full flex items-center justify-between rounded-lg border px-3 py-2.5 text-xs transition-colors cursor-pointer ${
                      active
                        ? 'border-[#FF7A1A] bg-[#FF7A1A]/15 text-white font-semibold'
                        : 'border-white/10 bg-[#0A0A0B] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span className={`h-4 w-7 border border-current ${opt.preview}`} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-zinc-300 block">3D Background Scene</span>
            <div className="space-y-1.5">
              {SCENE_MODE_OPTIONS.map((opt) => {
                const active = settings.sceneMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateThemeSettings({ sceneMode: opt.id })}
                    className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                      active
                        ? 'border-[#FF7A1A] bg-[#FF7A1A]/15 text-white'
                        : 'border-white/10 bg-[#0A0A0B] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <div className="font-semibold">{opt.label}</div>
                    <div className="text-[11px] text-zinc-500">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </AdminCard>

      <AdminCard
        title="Admin-Only Live Sync"
        description="Theme and layout selection is locked to the Admin CMS — visitors do not see a theme switcher on the live portfolio."
      >
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-white">
                Global Admin Control Active
              </div>
              <p className="text-[11px] text-zinc-400">
                Click <strong className="text-zinc-200">Save &amp; Publish to Cloud</strong> in the header to update the live portfolio immediately via Supabase Realtime.
              </p>
            </div>
          </div>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-emerald-300">
            Admin Only
          </span>
        </div>
      </AdminCard>
    </div>
  );
}
