import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { Download, ExternalLink, FileText, Globe, Mail, Phone, Printer } from 'lucide-react';
import { PdfCanvasViewer } from '../components/PdfCanvasViewer';
import { usePortfolio } from '../context/PortfolioContext';
import type { SyncedResumeProfile } from '../data/portfolio';
import { useResume } from '../hooks/useResume';

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;

function A4SheetViewport({ children }: { children: ReactNode }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [sheetHeight, setSheetHeight] = useState(A4_HEIGHT_PX);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const update = () => {
      const w = outer.clientWidth || A4_WIDTH_PX;
      const nextScale = Math.min(1, Math.max(0.28, w / A4_WIDTH_PX));
      setScale(nextScale);
      const h = inner.scrollHeight || A4_HEIGHT_PX;
      setSheetHeight(Math.max(A4_HEIGHT_PX, h));
    };

    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(outer);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [children]);

  return (
    <div
      ref={outerRef}
      className="a4-scale-viewport w-full overflow-hidden"
      style={{ height: `${Math.ceil(sheetHeight * scale)}px` }}
    >
      <div
        ref={innerRef}
        className="a4-scale-inner origin-top-left"
        style={{
          width: `${A4_WIDTH_PX}px`,
          transform: `scale(${scale})`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

function estimateA4Metrics(profile: SyncedResumeProfile) {
  const hidden = new Set(profile.hiddenSections || []);
  const visibleExperiences = hidden.has('experience') ? [] : profile.experiences || [];
  const visibleProjects = hidden.has('projects') ? [] : profile.projects || [];
  const visibleEducation = hidden.has('education') ? [] : profile.education || [];
  const visibleCerts = hidden.has('certifications') ? [] : profile.certifications || [];
  const visibleCustom = (profile.customSections || []).filter((cs) => cs.visible !== false);

  const approxLines =
    (!hidden.has('summary') && profile.summary ? Math.ceil(profile.summary.length / 80) : 0) +
    (!hidden.has('skills') ? (profile.skillGroups?.length || 0) * 1.2 : 0) +
    visibleExperiences.reduce(
      (acc, ex) => acc + 1.6 + ex.bullets.reduce((bAcc, b) => bAcc + Math.max(1, Math.ceil(b.length / 78)), 0),
      0
    ) +
    visibleProjects.reduce(
      (acc, p) => acc + 2.6 + p.bullets.reduce((bAcc, b) => bAcc + Math.max(1, Math.ceil(b.length / 78)), 0),
      0
    ) +
    visibleEducation.length * 1.5 +
    visibleCerts.length * 1.2 +
    visibleCustom.reduce((acc, cs) => acc + 1.6 + cs.items.length * 1.4, 0);

  const expansion = Math.max(0, Math.min(3.5, (50 - approxLines) / 6.5));
  const e1 = Math.min(expansion, 1);
  const e2 = Math.max(0, expansion - 1);
  const fontScale = Math.min(1.22, 1 + e1 * 0.16 + e2 * 0.025);
  const lineScale = Math.min(1.64, 1 + e1 * 0.24 + e2 * 0.15);
  const ptToPx = 96 / 72;

  return {
    bodyFontPx: Number((8.55 * fontScale * ptToPx).toFixed(2)),
    lineHeight: Number(((11.8 * lineScale) / (8.55 * fontScale)).toFixed(3)),
    nameFontPx: Number((14.5 * Math.min(fontScale, 1.2) * ptToPx).toFixed(2)),
    headlineFontPx: Number((9.4 * fontScale * ptToPx).toFixed(2)),
    headingFontPx: Number((8.8 * fontScale * ptToPx).toFixed(2)),
    sectionGapPx: Number(((5 + e1 * 9 + e2 * 7.5) * ptToPx).toFixed(1)),
    afterHeadingGapPx: Number((Math.max(4, 10.5 + e1 * 3 + e2 * 1.8 - 7) * ptToPx).toFixed(1)),
    itemGapPx: Number(((2.5 + e1 * 6 + e2 * 5.0) * ptToPx).toFixed(1)),
    bulletGapPx: Number(((0.5 + e1 * 2.5 + e2 * 2.5) * ptToPx).toFixed(1)),
    paddingXPx: Math.round(36 * ptToPx),
    paddingYPx: Math.round((36 + e1 * 6 + Math.min(e2, 2.5) * 2.5) * ptToPx),
  };
}

function LinkedInLogoIcon({ className = 'w-3 h-3 shrink-0' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

function GitHubLogoIcon({ className = 'w-3 h-3 shrink-0' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={idx} className="font-bold text-black">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

export default function Resume() {
  const { data } = usePortfolio();
  const { url, downloadUrl, filename, exists, isLoading } = useResume();
  const syncedProfile = data.resume?.syncedProfile;
  // Default to synced full-page A4 view whenever syncedProfile is available
  // (including when loaded asynchronously from Supabase after initial mount);
  // falls back to PDF view automatically if no syncedProfile exists.
  const [viewModeOverride, setViewModeOverride] = useState<'pdf' | 'synced' | null>(null);
  const viewMode: 'pdf' | 'synced' = viewModeOverride ?? (syncedProfile ? 'synced' : 'pdf');
  const setViewMode = (mode: 'pdf' | 'synced') => setViewModeOverride(mode);

  const showingSynced = Boolean(syncedProfile && (viewMode === 'synced' || !exists || !url));
  const hiddenResumeSections = new Set(syncedProfile?.hiddenSections || []);

  const activeExperiences = hiddenResumeSections.has('experience')
    ? []
    : (syncedProfile?.experiences || []).filter(
        (ex) => ex.role.trim() || ex.company.trim() || ex.bullets.some((b) => b.trim())
      );
  const activeCustomSections = (syncedProfile?.customSections || []).filter(
    (cs) => cs.visible !== false && (cs.heading.trim() || cs.items.some((it) => it.trim()))
  );
  const m = syncedProfile ? estimateA4Metrics(syncedProfile) : null;

  return (
    <div
      id="resume-print-wrapper"
      className="pt-24 sm:pt-28 pb-16 px-3 sm:px-6 w-full min-h-screen flex flex-col items-center bg-background text-textMain overflow-x-hidden"
    >
      {isLoading ? (
        <div className="flex flex-col items-center justify-center flex-1 gap-4 py-20">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="font-mono text-sm text-textMuted">Loading resume...</p>
        </div>
      ) : exists && url && !showingSynced ? (
        <div className="w-full max-w-[794px] space-y-3 sm:space-y-4">
          <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-[#111114] p-3 sm:px-4 text-xs">
            <div className="flex items-center gap-2 text-zinc-300 min-w-0">
              <FileText className="w-4 h-4 text-[#FF7A1A] shrink-0" />
              <span className="font-mono truncate">{filename}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {syncedProfile && (
                <button
                  type="button"
                  onClick={() => setViewMode('synced')}
                  className="px-3 py-2 rounded-lg border border-white/15 text-zinc-300 hover:border-[#FF7A1A] hover:text-white transition-colors min-h-[38px]"
                >
                  Text View
                </button>
              )}
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="flex-1 sm:flex-initial justify-center px-3 py-2 rounded-lg border border-white/15 text-white hover:border-[#FF7A1A] inline-flex items-center gap-1.5 min-h-[38px]"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#FF7A1A]" />
                <span>Open Full PDF</span>
              </a>
              <a
                href={downloadUrl || url}
                download={filename || 'resume.pdf'}
                target="_blank"
                rel="noreferrer"
                className="flex-1 sm:flex-initial justify-center px-3.5 py-2 rounded-lg bg-[#FF7A1A] text-black font-semibold hover:bg-[#ff8c38] inline-flex items-center gap-1.5 min-h-[38px]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </a>
            </div>
          </div>

          <PdfCanvasViewer
            url={url}
            onFallbackText={syncedProfile ? () => setViewMode('synced') : undefined}
          />
        </div>
      ) : syncedProfile && m ? (
        <div className="w-full max-w-[794px] space-y-4">
          <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111114] p-3.5 sm:px-4 sm:py-3 text-xs">
            <div className="flex items-center gap-2 text-zinc-300 min-w-0">
              <FileText className="w-4 h-4 text-[#FF7A1A] shrink-0" />
              <span className="truncate">
                Active Resume: <strong className="text-white">{syncedProfile.roleName}</strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {exists && url && (
                <button
                  type="button"
                  onClick={() => setViewMode('pdf')}
                  className="flex-1 sm:flex-initial justify-center px-3 py-2 rounded-lg border border-white/15 bg-white/5 text-white font-medium hover:border-[#FF7A1A] min-h-[38px]"
                >
                  Direct PDF View
                </button>
              )}
              {exists && url && (
                <a
                  href={downloadUrl || url}
                  download={filename || 'resume.pdf'}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 sm:flex-initial justify-center px-3 py-2 rounded-lg border border-white/15 text-zinc-200 hover:border-[#FF7A1A] inline-flex items-center gap-1.5 min-h-[38px]"
                >
                  <Download className="w-3.5 h-3.5 text-[#FF7A1A]" />
                  <span>Download PDF</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 sm:flex-initial justify-center px-3.5 py-2 rounded-lg bg-[#FF7A1A] text-black font-semibold inline-flex items-center gap-1.5 hover:bg-[#ff8c38] min-h-[38px]"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>

          <A4SheetViewport>
            <article
              id="resume-a4-sheet"
              style={{
                fontFamily: 'Helvetica, Arial, sans-serif',
                width: `${A4_WIDTH_PX}px`,
                minHeight: `${A4_HEIGHT_PX}px`,
                padding: `${m.paddingYPx}px ${m.paddingXPx}px`,
                fontSize: `${m.bodyFontPx}px`,
                lineHeight: m.lineHeight,
              }}
              className="bg-white text-black border border-stone-300 shadow-2xl rounded-sm break-words"
            >
              {/* Header (100% ATS-safe centered single-column typography & links) */}
              <header className="border-b-[1.5px] border-black pb-2 mb-2 text-center">
                <h1
                  style={{ fontSize: `${m.nameFontPx}px` }}
                  className="font-bold tracking-tight text-black uppercase leading-tight"
                >
                  {syncedProfile.fullName}
                </h1>
                {syncedProfile.headline && (
                  <div
                    style={{ fontSize: `${m.headlineFontPx}px` }}
                    className="font-bold text-stone-900 mt-0.5 leading-snug"
                  >
                    {syncedProfile.headline}
                  </div>
                )}
                <div
                  style={{ fontSize: `${Math.max(10, m.bodyFontPx - 0.7)}px` }}
                  className="text-stone-900 mt-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 leading-snug"
                >
                  {[
                    syncedProfile.phone?.trim() ? (
                      <span key="phone" className="inline-flex items-center gap-1 whitespace-nowrap">
                        <Phone className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{syncedProfile.phone.trim()}</span>
                      </span>
                    ) : null,
                    syncedProfile.email?.trim() ? (
                      <a
                        key="email"
                        href={`mailto:${syncedProfile.email.trim()}`}
                        className="inline-flex items-center gap-1 text-black underline break-all"
                      >
                        <Mail className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{syncedProfile.email.trim()}</span>
                      </a>
                    ) : null,
                    syncedProfile.linkedinUrl?.trim() ? (
                      <a
                        key="linkedin"
                        href={syncedProfile.linkedinUrl.trim()}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-black underline whitespace-nowrap"
                      >
                        <LinkedInLogoIcon className="w-3 h-3 shrink-0" />
                        <span>LinkedIn</span>
                      </a>
                    ) : null,
                    syncedProfile.githubUrl?.trim() ? (
                      <a
                        key="github"
                        href={syncedProfile.githubUrl.trim()}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-black underline whitespace-nowrap"
                      >
                        <GitHubLogoIcon className="w-3 h-3 shrink-0" />
                        <span>GitHub</span>
                      </a>
                    ) : null,
                    syncedProfile.portfolioUrl?.trim() ? (
                      <a
                        key="portfolio"
                        href={syncedProfile.portfolioUrl.trim()}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-black underline whitespace-nowrap"
                      >
                        <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>Portfolio</span>
                      </a>
                    ) : null,
                  ]
                    .filter(Boolean)
                    .map((node, idx) => (
                      <Fragment key={idx}>
                        {idx > 0 && (
                          <span aria-hidden="true" className="text-stone-600">
                            |
                          </span>
                        )}
                        {node}
                      </Fragment>
                    ))}
                </div>
              </header>

              {/* Summary */}
              {!hiddenResumeSections.has('summary') && syncedProfile.summary?.trim() && (
                <section style={{ marginTop: `${m.sectionGapPx}px` }}>
                  <h2
                    style={{ fontSize: `${m.headingFontPx}px`, marginBottom: `${m.afterHeadingGapPx}px` }}
                    className="font-bold uppercase tracking-wider text-black border-b border-stone-500 pb-0.5"
                  >
                    Summary
                  </h2>
                  <p className="text-stone-900 text-left">{renderInlineBold(syncedProfile.summary)}</p>
                </section>
              )}

              {/* Technical Skills */}
              {!hiddenResumeSections.has('skills') && syncedProfile.skillGroups.length > 0 && (
                <section style={{ marginTop: `${m.sectionGapPx}px` }}>
                  <h2
                    style={{ fontSize: `${m.headingFontPx}px`, marginBottom: `${m.afterHeadingGapPx}px` }}
                    className="font-bold uppercase tracking-wider text-black border-b border-stone-500 pb-0.5"
                  >
                    Technical Skills
                  </h2>
                  <div style={{ gap: `${Math.max(1.5, m.bulletGapPx * 0.45)}px` }} className="flex flex-col">
                    {syncedProfile.skillGroups.map((sg) => (
                      <div key={sg.id} className="text-stone-900 text-left">
                        <span className="font-bold text-black">{sg.category}: </span>
                        <span>{sg.items}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Experience */}
              {activeExperiences.length > 0 && (
                <section style={{ marginTop: `${m.sectionGapPx}px` }}>
                  <h2
                    style={{ fontSize: `${m.headingFontPx}px`, marginBottom: `${m.afterHeadingGapPx}px` }}
                    className="font-bold uppercase tracking-wider text-black border-b border-stone-500 pb-0.5"
                  >
                    Experience
                  </h2>
                  <div style={{ gap: `${m.itemGapPx}px` }} className="flex flex-col">
                    {activeExperiences.map((ex) => (
                      <div key={ex.id} className="ats-block">
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4">
                          <span className="text-left">
                            <span className="font-bold text-black">{ex.role}</span>
                            {ex.company ? ` — ${ex.company}` : ''}
                          </span>
                          {(ex.duration || ex.location) && (
                            <span
                              style={{ fontSize: `${Math.max(10, m.bodyFontPx - 0.5)}px` }}
                              className="font-semibold text-stone-900 whitespace-nowrap text-right"
                            >
                              {[ex.duration, ex.location].filter(Boolean).join(' | ')}
                            </span>
                          )}
                        </div>
                        <ul
                          style={{ gap: `${m.bulletGapPx}px` }}
                          className="list-disc pl-[18px] flex flex-col text-stone-900 mt-0.5 text-left"
                        >
                          {ex.bullets
                            .filter((b) => b.trim())
                            .map((b, bi) => (
                              <li key={bi}>{renderInlineBold(b)}</li>
                            ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Projects */}
              {!hiddenResumeSections.has('projects') && syncedProfile.projects.length > 0 && (
                <section style={{ marginTop: `${m.sectionGapPx}px` }}>
                  <h2
                    style={{ fontSize: `${m.headingFontPx}px`, marginBottom: `${m.afterHeadingGapPx}px` }}
                    className="font-bold uppercase tracking-wider text-black border-b border-stone-500 pb-0.5"
                  >
                    Projects
                  </h2>
                  <div style={{ gap: `${m.itemGapPx}px` }} className="flex flex-col">
                    {syncedProfile.projects.map((p) => (
                      <div key={p.id} className="ats-block">
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4">
                          <span style={{ fontSize: `${m.bodyFontPx + 0.4}px` }} className="font-bold text-black text-left">
                            {p.title}
                          </span>
                          {p.liveUrl?.trim() && (
                            <a
                              href={p.liveUrl.trim()}
                              target="_blank"
                              rel="noreferrer"
                              title={`Live Website: ${p.liveUrl.trim()}`}
                              style={{ fontSize: `${Math.max(10, m.bodyFontPx - 0.6)}px` }}
                              className="text-black underline whitespace-nowrap text-right font-medium hover:text-emerald-700"
                            >
                              Live Demo
                            </a>
                          )}
                        </div>
                        {p.techStack && (
                          <div
                            style={{ fontSize: `${Math.max(10, m.bodyFontPx - 0.4)}px` }}
                            className="italic text-stone-800 mb-0.5 text-left"
                          >
                            Tech: {p.techStack}
                          </div>
                        )}
                        <ul
                          style={{ gap: `${m.bulletGapPx}px` }}
                          className="list-disc pl-[18px] flex flex-col text-stone-900 text-left"
                        >
                          {p.bullets
                            .filter((b) => b.trim())
                            .map((b, bi) => (
                              <li key={bi}>{renderInlineBold(b)}</li>
                            ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Education */}
              {!hiddenResumeSections.has('education') && syncedProfile.education.length > 0 && (
                <section style={{ marginTop: `${m.sectionGapPx}px` }}>
                  <h2
                    style={{ fontSize: `${m.headingFontPx}px`, marginBottom: `${m.afterHeadingGapPx}px` }}
                    className="font-bold uppercase tracking-wider text-black border-b border-stone-500 pb-0.5"
                  >
                    Education
                  </h2>
                  <div style={{ gap: `${Math.max(2, m.bulletGapPx * 0.6)}px` }} className="flex flex-col">
                    {syncedProfile.education.map((ed) => (
                      <div key={ed.id} className="ats-block text-stone-900">
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4">
                          <span className="text-left">
                            <span className="font-bold text-black">{ed.institution}</span> —{' '}
                            {ed.degree} {ed.year ? `(${ed.year})` : ''}
                            {ed.location ? ` • ${ed.location}` : ''}
                          </span>
                          {ed.score?.trim() && (
                            <span className="font-bold text-black whitespace-nowrap text-right">
                              {ed.score.trim()}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Certifications */}
              {!hiddenResumeSections.has('certifications') && syncedProfile.certifications.length > 0 && (
                <section style={{ marginTop: `${m.sectionGapPx}px` }} className="last:mb-0">
                  <h2
                    style={{ fontSize: `${m.headingFontPx}px`, marginBottom: `${m.afterHeadingGapPx}px` }}
                    className="font-bold uppercase tracking-wider text-black border-b border-stone-500 pb-0.5"
                  >
                    Certifications
                  </h2>
                  <ul
                    style={{ gap: `${m.bulletGapPx}px` }}
                    className="list-disc pl-[18px] flex flex-col text-stone-900 text-left"
                  >
                    {syncedProfile.certifications.map((c) => (
                      <li key={c.id}>
                        <span className="font-semibold text-black">{c.title}</span>
                        {c.issuer ? ` — ${c.issuer}` : ''}
                        {c.year ? ` (${c.year})` : ''}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Custom Sections */}
              {activeCustomSections.map((cs) => (
                <section key={cs.id} style={{ marginTop: `${m.sectionGapPx}px` }} className="last:mb-0">
                  <h2
                    style={{ fontSize: `${m.headingFontPx}px`, marginBottom: `${m.afterHeadingGapPx}px` }}
                    className="font-bold uppercase tracking-wider text-black border-b border-stone-500 pb-0.5"
                  >
                    {cs.heading}
                  </h2>
                  <ul
                    style={{ gap: `${m.bulletGapPx}px` }}
                    className="list-disc pl-[18px] flex flex-col text-stone-900 text-left"
                  >
                    {cs.items
                      .filter((it) => it.trim())
                      .map((it, idx) => (
                        <li key={idx}>{renderInlineBold(it)}</li>
                      ))}
                  </ul>
                </section>
              ))}
            </article>
          </A4SheetViewport>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center flex-1 gap-4 py-20">
          <h2 className="text-3xl font-bold tracking-tighter uppercase">Resume</h2>
          <p className="font-mono text-sm text-textMuted text-center max-w-md">
            Resume PDF is currently unavailable. Please check back later.
          </p>
        </div>
      )}
    </div>
  );
}
