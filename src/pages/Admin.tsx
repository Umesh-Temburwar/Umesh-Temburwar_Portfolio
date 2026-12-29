import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Briefcase,
  Check,
  ChevronDown,
  Cloud,
  Cpu,
  ExternalLink,
  FileText,
  FolderGit2,
  GraduationCap,
  Inbox,
  Layout,
  Loader2,
  LogOut,
  Moon,
  Palette,
  RotateCcw,
  Save,
  Sparkles,
  Sun,
  UserCheck,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AdminAboutSkillsTab } from '@/components/admin/AdminAboutSkillsTab';
import { AdminContactInboxTab } from '@/components/admin/AdminContactInboxTab';
import { AdminExpEduCertTab } from '@/components/admin/AdminExpEduCertTab';
import { AdminHeroNavbarTab } from '@/components/admin/AdminHeroNavbarTab';
import { AdminLoginCard } from '@/components/admin/AdminLoginCard';
import { AdminProjectsTab } from '@/components/admin/AdminProjectsTab';
import { AdminResumeHistoryTab } from '@/components/admin/AdminResumeHistoryTab';
import { AdminThemeLayoutTab } from '@/components/admin/AdminThemeLayoutTab';
import {
  PORTFOLIO_THEMES,
  getThemeDefinition,
  mergeThemeSettings,
  type ThemeId,
} from '@/config/themes';
import { usePortfolio } from '@/context/PortfolioContext';
import {
  getAuthStatus,
  logoutAdmin,
  publishPortfolioServer,
  type PortfolioData,
} from '@/lib/adminApi';
import { createPortfolioRevision } from '@/lib/supabase';

type AdminTab =
  | 'hero'
  | 'themes'
  | 'navbar'
  | 'about'
  | 'skills'
  | 'projects'
  | 'experience'
  | 'education'
  | 'certifications'
  | 'contact'
  | 'resume';

const TABS: Array<{
  id: AdminTab;
  label: string;
  route: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'hero', label: 'Hero & Identity', route: '/admin', icon: Sparkles },
  { id: 'themes', label: 'Themes & Layout', route: '/admin', icon: Palette },
  { id: 'navbar', label: 'Navbar & Footer', route: '/admin', icon: Layout },
  { id: 'about', label: 'About & Metrics', route: '/admin', icon: UserCheck },
  { id: 'skills', label: 'Skills', route: '/admin', icon: Cpu },
  { id: 'projects', label: 'Projects', route: '/admin', icon: FolderGit2 },
  { id: 'experience', label: 'Experience', route: '/admin', icon: Briefcase },
  { id: 'education', label: 'Education', route: '/admin', icon: GraduationCap },
  { id: 'certifications', label: 'Certifications', route: '/admin', icon: Award },
  { id: 'contact', label: 'Contact & Inbox', route: '/admin/inbox', icon: Inbox },
  { id: 'resume', label: 'Resume & History', route: '/admin/resume', icon: FileText },
];

export default function Admin() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    data,
    isCloudSynced,
    cloudStatusText,
    lastSaved,
    savePortfolioData,
    uploadAsset,
    uploadResume,
    resetToDefaultData,
  } = usePortfolio();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<string | null>(null);

  const [selectedTab, setSelectedTab] = useState<AdminTab>('hero');
  const [editedDraft, setEditedDraft] = useState<PortfolioData | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement>(null);

  const activeTab: AdminTab = location.pathname.startsWith('/admin/resume')
    ? 'resume'
    : location.pathname.startsWith('/admin/inbox')
      ? 'contact'
      : selectedTab;

  const draft = editedDraft ?? data;
  const isDirty = editedDraft !== null && JSON.stringify(editedDraft) !== JSON.stringify(data);
  const currentThemeSettings = mergeThemeSettings(draft.themeSettings);
  const currentThemeDef = getThemeDefinition(currentThemeSettings.activeThemeId);

  useEffect(() => {
    if (!themeMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setThemeMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [themeMenuOpen]);

  useEffect(() => {
    let active = true;
    getAuthStatus().then((status) => {
      if (!active) return;
      setAuthenticated(status.authenticated);
      setCsrfToken(status.csrfToken);
      setAdminUser(status.user);
      setCheckingAuth(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectTab = (tab: (typeof TABS)[number]) => {
    setSelectedTab(tab.id);
    if (location.pathname !== tab.route) {
      navigate(tab.route);
    }
  };

  const handleUploadAssetUrl = async (
    file: File,
    folder: string,
    bucket = 'assets'
  ): Promise<string | null> => {
    const res = await uploadAsset(file, folder, bucket);
    if (!res.success && res.error) {
      setToast({ kind: 'err', text: res.error });
    }
    return res.success ? res.url ?? null : null;
  };

  const handleUploadResumeUrl = async (file: File): Promise<string | null> => {
    const res = await uploadResume(file);
    return res.success ? res.url ?? null : null;
  };

  const handlePublish = async (payloadToPublish: PortfolioData = draft, customSuccessMsg?: string) => {
    setPublishing(true);
    setToast(null);

    try {
      const serverRes = await publishPortfolioServer(
        payloadToPublish,
        csrfToken,
        'Admin CMS Publish'
      );
      if (serverRes.success) {
        await savePortfolioData(payloadToPublish);
        setEditedDraft(null);
        setToast({
          kind: 'ok',
          text: customSuccessMsg || 'Published live to cloud & snapshot saved.',
        });
        setPublishing(false);
        return;
      }

      if (serverRes.fallbackToClient) {
        const res = await savePortfolioData(payloadToPublish);
        if (res.success) {
          await createPortfolioRevision(payloadToPublish, 'Admin Publish');
          setEditedDraft(null);
          setToast({
            kind: 'ok',
            text: customSuccessMsg || 'Published live via Supabase client & snapshot saved.',
          });
        } else {
          setToast({
            kind: 'err',
            text: res.error || 'Failed to save portfolio changes to cloud.',
          });
        }
      } else {
        setToast({
          kind: 'err',
          text: serverRes.error || 'Server publish rejected.',
        });
      }
    } catch (err) {
      setToast({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unexpected publish error.',
      });
    } finally {
      setPublishing(false);
    }
  };

  const handleQuickThemeSelect = async (themeId: ThemeId) => {
    setThemeMenuOpen(false);
    const chosen = getThemeDefinition(themeId);
    const nextDraft: PortfolioData = {
      ...draft,
      themeSettings: {
        ...currentThemeSettings,
        activeThemeId: themeId,
        allowVisitorThemeSwitch: false,
      },
    };
    setEditedDraft(nextDraft);
    await handlePublish(nextDraft, `Theme switched to "${chosen.name}" & published live.`);
  };

  const handleDiscard = () => {
    setEditedDraft(null);
    setToast({ kind: 'ok', text: 'Unsaved local changes discarded.' });
  };

  const handleLogout = async () => {
    await logoutAdmin(csrfToken);
    setAuthenticated(false);
    setAdminUser(null);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] text-white flex items-center justify-center gap-2 text-xs text-zinc-400">
        <Loader2 className="h-4 w-4 animate-spin text-[#FF7A1A]" />
        Checking administrator session...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <AdminLoginCard
        csrfToken={csrfToken}
        onAuthenticated={(user, nextCsrf) => {
          setAuthenticated(true);
          setAdminUser(user);
          setCsrfToken(nextCsrf);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-zinc-100">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0A0A0B]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF7A1A] text-xs font-bold text-black">
              UT
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-semibold text-white">Portfolio Admin CMS</h1>
                {isDirty ? (
                  <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                    Unsaved changes
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                    <Cloud className="h-3 w-3" />
                    {isCloudSynced ? 'Synced' : 'Local'}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-zinc-500">
                Signed in as {typeof adminUser === 'string' && adminUser ? adminUser : 'admin'} ·{' '}
                {cloudStatusText}
                {lastSaved ? ` · Last saved ${lastSaved}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Quick Theme Switcher in Admin CMS Navbar */}
            <div ref={themeMenuRef} className="relative">
              <button
                type="button"
                disabled={publishing}
                onClick={() => setThemeMenuOpen((prev) => !prev)}
                aria-expanded={themeMenuOpen}
                aria-label="Change portfolio theme"
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-[#FF7A1A]/50 hover:text-white transition-colors cursor-pointer disabled:opacity-60"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: currentThemeDef.tokens.accent }}
                />
                <Palette className="h-3.5 w-3.5 text-[#FF7A1A]" />
                <span className="hidden sm:inline">{currentThemeDef.name}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-zinc-400 transition-transform ${
                    themeMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {themeMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-white/15 bg-[#111114] p-2 shadow-2xl z-50">
                  <div className="px-2.5 py-1.5 border-b border-white/10 mb-1.5 flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                      Live Portfolio Theme
                    </span>
                    <span className="text-[10px] font-mono text-[#FF7A1A]">Auto-Publish</span>
                  </div>
                  <div className="space-y-1 max-h-72 overflow-y-auto custom-scrollbar">
                    {PORTFOLIO_THEMES.map((theme) => {
                      const active = currentThemeSettings.activeThemeId === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => void handleQuickThemeSelect(theme.id)}
                          className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#FF7A1A]/15 text-white border border-[#FF7A1A]/40'
                              : 'text-zinc-300 hover:bg-white/5 border border-transparent'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="h-4 w-4 rounded-full border border-white/20 shrink-0"
                              style={{
                                background: `linear-gradient(135deg, ${theme.tokens.base} 50%, ${theme.tokens.accent} 50%)`,
                              }}
                            />
                            <div className="min-w-0">
                              <div className="font-medium truncate flex items-center gap-1.5">
                                <span>{theme.name}</span>
                                {theme.mode === 'light' ? (
                                  <Sun className="h-3 w-3 text-amber-300 shrink-0" />
                                ) : (
                                  <Moon className="h-3 w-3 text-zinc-400 shrink-0" />
                                )}
                              </div>
                            </div>
                          </div>
                          {active && <Check className="h-3.5 w-3.5 text-[#FF7A1A] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setThemeMenuOpen(false);
                      setSelectedTab('themes');
                      if (location.pathname !== '/admin') {
                        navigate('/admin');
                      }
                    }}
                    className="mt-1.5 w-full rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:border-[#FF7A1A]/40 hover:text-white transition-colors cursor-pointer"
                  >
                    Customize Layout, Accent &amp; 3D Scene →
                  </button>
                </div>
              )}
            </div>

            {isDirty && (
              <button
                type="button"
                onClick={handleDiscard}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Discard
              </button>
            )}
            <button
              type="button"
              disabled={publishing}
              onClick={() => void handlePublish()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF7A1A] px-3.5 py-1.5 text-xs font-semibold text-black hover:bg-[#ff8c38] disabled:opacity-60 transition-colors"
            >
              {publishing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {publishing ? 'Publishing...' : 'Save & Publish to Cloud'}
            </button>
            <Link
              to="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/5"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View Site
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-zinc-400 hover:text-white"
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {toast && (
          <div
            className={`mb-5 rounded-xl border px-4 py-2.5 text-xs flex items-center justify-between ${
              toast.kind === 'ok'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                : 'border-red-500/30 bg-red-500/10 text-red-200'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-current/70 hover:text-current ml-4"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[235px_1fr] gap-6 items-start">
          <aside className="rounded-xl border border-white/10 bg-[#111114] p-2 lg:sticky lg:top-20">
            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSelectTab(tab)}
                    className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors text-left ${
                      active
                        ? 'bg-[#FF7A1A] text-black font-semibold'
                        : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="hidden lg:block mt-4 pt-3 border-t border-white/10 px-2">
              <button
                type="button"
                onClick={async () => {
                  await resetToDefaultData();
                  setEditedDraft(null);
                  setToast({ kind: 'ok', text: 'Reset cloud & draft to defaults.' });
                }}
                className="w-full rounded-lg border border-white/10 px-3 py-2 text-[11px] text-zinc-400 hover:border-red-500/30 hover:text-red-300 transition-colors"
              >
                Reset to Default Seed
              </button>
            </div>
          </aside>

          <main className="min-w-0">
            {activeTab === 'hero' && (
              <AdminHeroNavbarTab
                draft={draft}
                onChange={setEditedDraft}
                onUploadAsset={handleUploadAssetUrl}
                section="hero"
              />
            )}
            {activeTab === 'themes' && (
              <AdminThemeLayoutTab draft={draft} onChange={setEditedDraft} />
            )}
            {activeTab === 'navbar' && (
              <AdminHeroNavbarTab
                draft={draft}
                onChange={setEditedDraft}
                onUploadAsset={handleUploadAssetUrl}
                section="navbar"
              />
            )}
            {activeTab === 'about' && (
              <AdminAboutSkillsTab
                draft={draft}
                onChange={setEditedDraft}
                section="about"
              />
            )}
            {activeTab === 'skills' && (
              <AdminAboutSkillsTab
                draft={draft}
                onChange={setEditedDraft}
                section="skills"
              />
            )}
            {activeTab === 'projects' && (
              <AdminProjectsTab
                draft={draft}
                onChange={setEditedDraft}
                onUploadAsset={(file, folder) =>
                  handleUploadAssetUrl(file, folder, 'portfolio-assets')
                }
              />
            )}
            {activeTab === 'experience' && (
              <AdminExpEduCertTab
                draft={draft}
                onChange={setEditedDraft}
                onUploadAsset={handleUploadAssetUrl}
                section="experience"
              />
            )}
            {activeTab === 'education' && (
              <AdminExpEduCertTab
                draft={draft}
                onChange={setEditedDraft}
                onUploadAsset={handleUploadAssetUrl}
                section="education"
              />
            )}
            {activeTab === 'certifications' && (
              <AdminExpEduCertTab
                draft={draft}
                onChange={setEditedDraft}
                onUploadAsset={handleUploadAssetUrl}
                section="certifications"
              />
            )}
            {activeTab === 'contact' && (
              <AdminContactInboxTab
                draft={draft}
                onChange={setEditedDraft}
                mode="contact-and-inbox"
              />
            )}
            {activeTab === 'resume' && (
              <AdminResumeHistoryTab
                draft={draft}
                csrfToken={csrfToken}
                onReplaceDraft={setEditedDraft}
                onUploadResumeFallback={handleUploadResumeUrl}
              />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
