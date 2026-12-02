import { useState } from 'react';
import { Download, ExternalLink, FileText, Printer } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { useResume } from '../hooks/useResume';

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={idx} className="font-semibold text-zinc-950">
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
  const [viewMode, setViewMode] = useState<'synced' | 'pdf'>('synced');

  const showingSynced = Boolean(syncedProfile && viewMode === 'synced');

  return (
    <div className="pt-24 sm:pt-28 pb-20 px-3 sm:px-6 w-full min-h-screen flex flex-col items-center bg-background text-textMain overflow-x-hidden">
      {isLoading ? (
        <div className="flex flex-col items-center justify-center flex-1 gap-4 py-20">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="font-mono text-sm text-textMuted">Loading resume...</p>
        </div>
      ) : syncedProfile && showingSynced ? (
        <div className="w-full max-w-[860px] space-y-4">
          {/* Responsive Top Toolbar */}
          <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111114] p-3.5 sm:px-4 sm:py-3 text-xs">
            <div className="flex items-center gap-2 text-zinc-300 min-w-0">
              <FileText className="w-4 h-4 text-[#FF7A1A] shrink-0" />
              <span className="truncate">
                Active Resume: <strong className="text-white">{syncedProfile.roleName}</strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {exists && url && (
                <>
                  <a
                    href={downloadUrl || url}
                    download={filename}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 sm:flex-initial justify-center px-3 py-2 rounded-lg border border-white/15 bg-white/5 text-white font-medium inline-flex items-center gap-1.5 hover:border-[#FF7A1A] transition-colors min-h-[38px]"
                  >
                    <Download className="w-3.5 h-3.5 text-[#FF7A1A]" />
                    <span>Download PDF</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setViewMode('pdf')}
                    className="hidden md:inline-flex justify-center px-3 py-2 rounded-lg border border-white/15 text-zinc-300 hover:text-white hover:border-[#FF7A1A] min-h-[38px] items-center"
                  >
                    PDF Viewer
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 sm:flex-initial justify-center px-3.5 py-2 rounded-lg bg-[#FF7A1A] text-black font-semibold inline-flex items-center gap-1.5 hover:bg-[#ff8c38] transition-colors min-h-[38px]"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>

          {/* Mobile & Desktop Responsive ATS A4 Document */}
          <article className="bg-white text-zinc-900 rounded-lg sm:rounded-md shadow-2xl p-4 sm:p-8 md:p-10 space-y-4 sm:space-y-5 font-sans text-[12.5px] sm:text-[13px] leading-relaxed break-words">
            <header className="border-b-2 border-zinc-900 pb-3 text-center space-y-1">
              <h1 className="text-xl sm:text-2xl font-bold tracking-wide uppercase text-zinc-950">
                {syncedProfile.fullName}
              </h1>
              <p className="text-xs sm:text-sm font-medium text-zinc-700">
                {syncedProfile.headline}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11px] sm:text-xs text-zinc-700 pt-1">
                {syncedProfile.phone && <span>{syncedProfile.phone}</span>}
                {syncedProfile.email && (
                  <a href={`mailto:${syncedProfile.email}`} className="underline break-all">
                    {syncedProfile.email}
                  </a>
                )}
                {syncedProfile.linkedinUrl && (
                  <a
                    href={syncedProfile.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline"
                  >
                    LinkedIn
                  </a>
                )}
                {syncedProfile.githubUrl && (
                  <a
                    href={syncedProfile.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline"
                  >
                    GitHub
                  </a>
                )}
                {syncedProfile.portfolioUrl && (
                  <a
                    href={syncedProfile.portfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline"
                  >
                    Portfolio
                  </a>
                )}
              </div>
            </header>

            {syncedProfile.summary && (
              <section>
                <h2 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider border-b border-zinc-300 pb-0.5 mb-1.5">
                  Professional Summary
                </h2>
                <p className="text-zinc-800">{renderInlineBold(syncedProfile.summary)}</p>
              </section>
            )}

            {syncedProfile.skillGroups.length > 0 && (
              <section>
                <h2 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider border-b border-zinc-300 pb-0.5 mb-1.5">
                  Technical Skills
                </h2>
                <div className="space-y-1">
                  {syncedProfile.skillGroups.map((g) => (
                    <div key={g.id}>
                      <strong className="font-semibold text-zinc-900">{g.category}: </strong>
                      <span>{g.items}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {syncedProfile.experiences && syncedProfile.experiences.length > 0 && (
              <section>
                <h2 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider border-b border-zinc-300 pb-0.5 mb-1.5">
                  Experience
                </h2>
                <div className="space-y-2.5">
                  {syncedProfile.experiences.map((exp) => (
                    <div key={exp.id}>
                      <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 font-semibold text-zinc-950">
                        <span>
                          {exp.role} — {exp.company}
                        </span>
                        <span className="text-[11px] sm:text-xs font-normal text-zinc-600">
                          {exp.duration}
                        </span>
                      </div>
                      <ul className="list-disc pl-4 sm:pl-5 mt-1 space-y-0.5 text-zinc-800">
                        {exp.bullets.map((b, i) => (
                          <li key={i}>{renderInlineBold(b)}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {syncedProfile.projects.length > 0 && (
              <section>
                <h2 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider border-b border-zinc-300 pb-0.5 mb-1.5">
                  Projects
                </h2>
                <div className="space-y-3">
                  {syncedProfile.projects.map((p) => (
                    <div key={p.id}>
                      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 sm:gap-2">
                        <div className="font-semibold text-zinc-950 flex flex-wrap items-baseline gap-x-2">
                          <span>{p.title}</span>
                          {p.liveUrl && (
                            <a
                              href={p.liveUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs font-normal underline text-blue-700"
                            >
                              Live
                            </a>
                          )}
                          {p.repoUrl && (
                            <a
                              href={p.repoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs font-normal underline text-zinc-700"
                            >
                              Code
                            </a>
                          )}
                        </div>
                        <span className="text-[11px] sm:text-xs italic text-zinc-600">
                          {p.techStack}
                        </span>
                      </div>
                      <ul className="list-disc pl-4 sm:pl-5 mt-1 space-y-0.5 text-zinc-800">
                        {p.bullets.map((b, i) => (
                          <li key={i}>{renderInlineBold(b)}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {syncedProfile.education.length > 0 && (
              <section>
                <h2 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider border-b border-zinc-300 pb-0.5 mb-1.5">
                  Education
                </h2>
                <div className="space-y-1.5">
                  {syncedProfile.education.map((edu) => (
                    <div
                      key={edu.id}
                      className="flex flex-col sm:flex-row sm:justify-between gap-0.5"
                    >
                      <div>
                        <span className="font-semibold text-zinc-950">{edu.degree}</span> —{' '}
                        <span>{edu.institution}</span>
                        {edu.score && <span className="ml-2 text-zinc-700">({edu.score})</span>}
                      </div>
                      <span className="text-[11px] sm:text-xs text-zinc-600">{edu.year}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {syncedProfile.certifications.length > 0 && (
              <section>
                <h2 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider border-b border-zinc-300 pb-0.5 mb-1.5">
                  Certifications
                </h2>
                <ul className="list-disc pl-4 sm:pl-5 space-y-0.5">
                  {syncedProfile.certifications.map((c) => (
                    <li key={c.id}>
                      <span className="font-medium">{c.title}</span> — {c.issuer}{' '}
                      <span className="text-zinc-600">({c.year})</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </article>
        </div>
      ) : !exists || !url ? (
        <div className="flex flex-col items-center justify-center flex-1 gap-4 py-20">
          <h2 className="text-3xl font-bold tracking-tighter uppercase">Resume</h2>
          <p className="font-mono text-sm text-textMuted text-center max-w-md">
            Resume PDF is currently unavailable. Please check back later.
          </p>
        </div>
      ) : (
        <div className="w-full max-w-[860px] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#111114] p-3 text-xs">
            {syncedProfile ? (
              <button
                type="button"
                onClick={() => setViewMode('synced')}
                className="px-3 py-1.5 rounded-lg bg-[#FF7A1A] text-black font-semibold"
              >
                Interactive View ({syncedProfile.roleName})
              </button>
            ) : (
              <span className="font-mono text-zinc-300 truncate">{filename}</span>
            )}
            <div className="flex flex-wrap items-center gap-2 ml-auto">
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-lg border border-white/15 text-zinc-200 hover:border-[#FF7A1A] inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Fullscreen
              </a>
              <a
                href={downloadUrl || url}
                download={filename || 'resume.pdf'}
                className="px-3.5 py-1.5 rounded-lg bg-white text-black font-semibold hover:bg-[#FF7A1A] inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Download PDF
              </a>
            </div>
          </div>

          {/* Mobile browsers block inline PDF iframes reliably; show clean mobile CTA + desktop iframe */}
          <div className="md:hidden rounded-xl border border-white/10 bg-[#111114] p-6 text-center space-y-4">
            <FileText className="w-10 h-10 text-[#FF7A1A] mx-auto" />
            <div>
              <h3 className="text-base font-semibold text-white">{filename}</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Tap below to open or download the full PDF on mobile devices cleanly.
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 px-4 rounded-lg bg-[#FF7A1A] text-black text-xs font-semibold inline-flex items-center justify-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                Open PDF in Mobile Viewer
              </a>
              <a
                href={downloadUrl || url}
                download={filename}
                className="w-full py-2.5 px-4 rounded-lg border border-white/15 text-white text-xs font-medium inline-flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download PDF
              </a>
            </div>
          </div>

          <div className="hidden md:flex w-full h-[78vh] shadow-2xl relative flex-col">
            <iframe
              src={`${url.split('#')[0]}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
              className="w-full h-full border-none bg-white rounded-md flex-grow"
              title="Resume"
            />
          </div>
        </div>
      )}
    </div>
  );
}
