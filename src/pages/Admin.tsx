import React, { useEffect, useState } from 'react';
import {
  Award,
  Briefcase,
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
  RotateCcw,
  Save,
  Sparkles,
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

  const activeTab: AdminTab = location.pathname.startsWith('/admin/resume')
    ? 'resume'
    : location.pathname.startsWith('/admin/inbox')
      ? 'contact'
      : selectedTab;

  const draft = editedDraft ?? data;
  const isDirty = editedDraft !== null && JSON.stringify(editedDraft) !== JSON.stringify(data);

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

  const handlePublish = async () => {
    setPublishing(true);
    setToast(null);

    try {
      const serverRes = await publishPortfolioServer(draft, csrfToken, 'Admin CMS Publish');
      if (serverRes.success) {
        await savePortfolioData(draft);
        setEditedDraft(null);
        setToast({ kind: 'ok', text: 'Published live to cloud & snapshot saved.' });
        setPublishing(false);
        return;
      }

      if (serverRes.fallbackToClient) {
        const res = await savePortfolioData(draft);
        if (res.success) {
          await createPortfolioRevision(draft, 'Admin Publish');
          setEditedDraft(null);
          setToast({
            kind: 'ok',
            text: 'Published live via Supabase client & snapshot saved.',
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
                Signed in as {adminUser || 'admin'} · {cloudStatusText}
                {lastSaved ? ` · Last saved ${lastSaved}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
