import { Plus, Trash2 } from 'lucide-react';
import type { NavItem } from '@/data/portfolio';
import { inputCls, moveArrayItem, textareaCls, type PortfolioData } from '@/lib/adminApi';
import {
  AdminCard,
  AssetUploadField,
  ChipListEditor,
  Field,
  ItemControls,
} from './AdminPrimitives';

interface Props {
  draft: PortfolioData;
  onChange: (next: PortfolioData) => void;
  onUploadAsset: (file: File, folder: string) => Promise<string | null>;
  section?: 'hero' | 'navbar';
}

const SECTION_LABELS: Array<{
  key: Extract<keyof NonNullable<PortfolioData['sectionVisibility']>, string>;
  label: string;
}> = [
  { key: 'about', label: '01 / About Me' },
  { key: 'skills', label: '02 / Skills & Stack' },
  { key: 'projects', label: '03 / Selected Projects' },
  { key: 'experience', label: '04 / Work Experience' },
  { key: 'education', label: '05 / Education' },
  { key: 'certifications', label: '06 / Certifications' },
  { key: 'contact', label: '07 / Contact Section' },
];

export function AdminHeroNavbarTab({
  draft,
  onChange,
  onUploadAsset,
  section = 'hero',
}: Props) {
  const { hero, navbar } = draft;
  const footer = draft.footer || {
    copyrightText: '© 2026 Umesh Temburwar • ALL RIGHTS RESERVED',
  };
  const visibility = draft.sectionVisibility || {
    about: true,
    skills: true,
    projects: true,
    experience: true,
    education: true,
    certifications: true,
    contact: true,
  };

  const updateHero = (patch: Partial<PortfolioData['hero']>) =>
    onChange({ ...draft, hero: { ...hero, ...patch } });

  const updateNavbar = (patch: Partial<PortfolioData['navbar']>) =>
    onChange({ ...draft, navbar: { ...navbar, ...patch } });

  const updateNavItems = (items: NavItem[]) => updateNavbar({ items });

  if (section === 'navbar') {
    return (
      <div className="space-y-6">
        <AdminCard
          title="Navbar & Navigation Links"
          description="Customize brand identity, top navigation items, visibility, and header CTA."
          actions={
            <button
              type="button"
              onClick={() =>
                updateNavItems([
                  ...navbar.items,
                  { name: 'New Link', href: '/#about', visible: true },
                ])
              }
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Link
            </button>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <Field label="Brand Name">
              <input
                type="text"
                value={navbar.brandName}
                onChange={(e) => updateNavbar({ brandName: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Brand Role">
              <input
                type="text"
                value={navbar.brandRole}
                onChange={(e) => updateNavbar({ brandRole: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="CTA Button Text">
              <input
                type="text"
                value={navbar.ctaText}
                onChange={(e) => updateNavbar({ ctaText: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="CTA Button Link">
              <input
                type="text"
                value={navbar.ctaLink}
                onChange={(e) => updateNavbar({ ctaLink: e.target.value })}
                className={inputCls}
              />
            </Field>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0A0A0B] p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-zinc-200">
                Navbar Tab Limit (Kitne Tabs Show Karne Hain)
              </div>
              <p className="text-[11px] text-zinc-400">
                Showing{' '}
                <span className="text-[#FF7A1A] font-semibold">
                  {navbar.maxVisibleItems && navbar.maxVisibleItems > 0
                    ? Math.min(
                        navbar.maxVisibleItems,
                        navbar.items.filter((i) => i.visible !== false).length
                      )
                    : navbar.items.filter((i) => i.visible !== false).length}
                </span>{' '}
                of {navbar.items.filter((i) => i.visible !== false).length} active links (0 = All).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[0, 3, 4, 5, 6, 7].map((count) => {
                const current = navbar.maxVisibleItems || 0;
                const active = current === count;
                return (
                  <button
                    key={count}
                    type="button"
                    onClick={() => updateNavbar({ maxVisibleItems: count })}
                    className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
                      active
                        ? 'bg-[#FF7A1A] text-black font-semibold'
                        : 'border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    {count === 0 ? 'All' : count}
                  </button>
                );
              })}
              <input
                type="number"
                min={0}
                max={20}
                value={navbar.maxVisibleItems ?? 0}
                onChange={(e) =>
                  updateNavbar({ maxVisibleItems: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-16 rounded-md border border-white/10 bg-[#111114] px-2 py-1 text-center text-xs text-white focus:border-[#FF7A1A] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2">
            {navbar.items.map((item, idx) => (
              <div
                key={idx}
                className="flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-lg border border-white/10 bg-[#0A0A0B] p-2.5"
              >
                <input
                  type="text"
                  value={item.name}
                  placeholder="Label"
                  onChange={(e) => {
                    const next = [...navbar.items];
                    next[idx] = { ...item, name: e.target.value };
                    updateNavItems(next);
                  }}
                  className={inputCls}
                />
                <input
                  type="text"
                  value={item.href}
                  placeholder="/route or /#anchor"
                  onChange={(e) => {
                    const next = [...navbar.items];
                    next[idx] = { ...item, href: e.target.value };
                    updateNavItems(next);
                  }}
                  className={inputCls}
                />
                <ItemControls
                  visible={item.visible !== false}
                  onToggleVisible={() => {
                    const next = [...navbar.items];
                    next[idx] = { ...item, visible: item.visible === false };
                    updateNavItems(next);
                  }}
                  onMoveUp={() => updateNavItems(moveArrayItem(navbar.items, idx, -1))}
                  onMoveDown={() => updateNavItems(moveArrayItem(navbar.items, idx, 1))}
                  disableUp={idx === 0}
                  disableDown={idx === navbar.items.length - 1}
                />
                <button
                  type="button"
                  onClick={() => updateNavItems(navbar.items.filter((_, i) => i !== idx))}
                  title="Remove nav link"
                  className="rounded-md border border-white/10 p-1.5 text-zinc-400 hover:border-red-500/40 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </AdminCard>

        <AdminCard
          title="Social Links & Footer Copyright"
          description="Manage footer copyright notice and social profile URLs across the site."
        >
          <Field label="Footer Copyright Text">
            <input
              type="text"
              value={footer.copyrightText}
              onChange={(e) =>
                onChange({ ...draft, footer: { ...footer, copyrightText: e.target.value } })
              }
              className={inputCls}
            />
          </Field>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Field label="GitHub URL">
              <input
                type="url"
                value={hero.githubUrl}
                onChange={(e) => updateHero({ githubUrl: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="LinkedIn URL">
              <input
                type="url"
                value={hero.linkedinUrl}
                onChange={(e) => updateHero({ linkedinUrl: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Instagram URL">
              <input
                type="url"
                value={hero.instagramUrl || ''}
                onChange={(e) => updateHero({ instagramUrl: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Public Email">
              <input
                type="email"
                value={draft.contact.email}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    contact: { ...draft.contact, email: e.target.value },
                  })
                }
                className={inputCls}
              />
            </Field>
          </div>
        </AdminCard>

        <AdminCard
          title="Home Page Section Visibility"
          description="Toggle entire homepage sections on or off live without deleting their data."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {SECTION_LABELS.map(({ key, label }) => {
              const active = visibility[key] !== false;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...draft,
                      sectionVisibility: { ...visibility, [key]: !active },
                    })
                  }
                  className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                    active
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                      : 'border-white/10 bg-[#0A0A0B] text-zinc-400'
                  }`}
                >
                  <span>{label}</span>
                  <span className="text-[11px] uppercase tracking-wider">
                    {active ? 'Shown' : 'Hidden'}
                  </span>
                </button>
              );
            })}
          </div>
        </AdminCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminCard
        title="Hero Identity & Copy"
        description="Edit the above-the-fold headline, location badge, CTAs, and 3D ID card."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Display Name">
            <input
              type="text"
              value={hero.name}
              onChange={(e) => updateHero({ name: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="Role Subtitle">
            <input
              type="text"
              value={hero.role || ''}
              onChange={(e) => updateHero({ role: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="Top Eyebrow Tagline">
            <input
              type="text"
              value={hero.taglineTop || ''}
              onChange={(e) => updateHero({ taglineTop: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="Open-To-Work Badge Text">
            <input
              type="text"
              value={hero.openToWorkBadge || ''}
              onChange={(e) => updateHero({ openToWorkBadge: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="Location">
            <input
              type="text"
              value={hero.location || ''}
              onChange={(e) => updateHero({ location: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="Location Availability Status">
            <input
              type="text"
              value={hero.locationStatus || ''}
              onChange={(e) => updateHero({ locationStatus: e.target.value })}
              className={inputCls}
            />
          </Field>
        </div>

        <Field label="Hero Headline / Title">
          <input
            type="text"
            value={hero.title}
            onChange={(e) => updateHero({ title: e.target.value })}
            className={inputCls}
          />
        </Field>

        <Field label="Hero Subtitle">
          <input
            type="text"
            value={hero.subtitle}
            onChange={(e) => updateHero({ subtitle: e.target.value })}
            className={inputCls}
          />
        </Field>

        <Field label="Hero Bio Summary">
          <textarea
            value={hero.description}
            onChange={(e) => updateHero({ description: e.target.value })}
            className={textareaCls}
          />
        </Field>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="3D ID Card Line 1">
            <input
              type="text"
              value={hero.idCard?.line1 || ''}
              onChange={(e) =>
                updateHero({ idCard: { ...hero.idCard, line1: e.target.value } })
              }
              className={inputCls}
            />
          </Field>
          <Field label="3D ID Card Line 2">
            <input
              type="text"
              value={hero.idCard?.line2 || ''}
              onChange={(e) =>
                updateHero({ idCard: { ...hero.idCard, line2: e.target.value } })
              }
              className={inputCls}
            />
          </Field>
          <Field label="Primary CTA Label">
            <input
              type="text"
              value={hero.primaryCtaText || ''}
              onChange={(e) => updateHero({ primaryCtaText: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="Primary CTA Link">
            <input
              type="text"
              value={hero.primaryCtaLink || ''}
              onChange={(e) => updateHero({ primaryCtaLink: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="Secondary CTA Label">
            <input
              type="text"
              value={hero.secondaryCtaText || ''}
              onChange={(e) => updateHero({ secondaryCtaText: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="Secondary CTA Link">
            <input
              type="text"
              value={hero.secondaryCtaLink || ''}
              onChange={(e) => updateHero({ secondaryCtaLink: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="View CV CTA Label">
            <input
              type="text"
              value={hero.cvCtaText || 'View CV'}
              onChange={(e) => updateHero({ cvCtaText: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="View CV CTA Link">
            <input
              type="text"
              value={hero.cvCtaLink || '/resume'}
              onChange={(e) => updateHero({ cvCtaLink: e.target.value })}
              className={inputCls}
            />
          </Field>
        </div>

        <ChipListEditor
          label="Hero Tech Stack Chips"
          items={hero.heroStack || []}
          placeholder="Add tech (e.g. TypeScript)..."
          onChange={(heroStack) => updateHero({ heroStack })}
        />
      </AdminCard>

      <AdminCard
        title="Profile Photo & Navbar Avatar Uploader"
        description="Upload images to Supabase assets bucket or paste a direct URL."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <AssetUploadField
            label="Hero Profile Photo"
            value={hero.profilePhoto}
            buttonLabel="Upload Photo"
            onChange={(profilePhoto) => updateHero({ profilePhoto })}
            onUpload={(file) => onUploadAsset(file, 'profile')}
          />
          <AssetUploadField
            label="Navbar Avatar"
            value={navbar.avatarUrl}
            buttonLabel="Upload Avatar"
            onChange={(avatarUrl) => updateNavbar({ avatarUrl })}
            onUpload={(file) => onUploadAsset(file, 'avatar')}
          />
        </div>
      </AdminCard>
    </div>
  );
}
