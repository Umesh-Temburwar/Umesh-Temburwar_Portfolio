import { useState } from 'react';
import { FileText, Printer } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { useResume } from '../hooks/useResume';

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={idx} className="font-semibold text-zinc-900">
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
    <div className="pt-28 pb-20 px-4 md:px-6 w-full min-h-screen flex flex-col items-center bg-background text-textMain">
      {isLoading ? (
        <div className="flex flex-col items-center justify-center flex-1 gap-4">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="font-mono text-sm text-textMuted">Loading resume...</p>
        </div>
      ) : syncedProfile && showingSynced ? (
        <div className="w-full max-w-[850px] space-y-4">
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111114] px-4 py-3 text-xs">
            <div className="flex items-center gap-2 text-zinc-300">
              <FileText className="w-4 h-4 text-[#FF7A1A]" />
              <span>
                Active Role Resume: <strong className="text-white">{syncedProfile.roleName}</strong>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {exists && url && (
                <button
                  type="button"
                  onClick={() => setViewMode('pdf')}
                  className="px-3 py-1.5 rounded-lg border border-white/15 text-zinc-300 hover:text-white hover:border-[#FF7A1A]"
                >
                  View PDF File
                </button>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-lg bg-[#FF7A1A] text-black font-semibold inline-flex items-center gap-1.5 hover:bg-[#ff8c38]"
              >
                <Printer className="w-3.5 h-3.5" />
                Save / Print PDF
              </button>
            </div>
          </div>

          <article className="bg-white text-zinc-900 rounded-md shadow-2xl p-8 sm:p-10 space-y-5 font-sans text-[13px] leading-relaxed">
            <header className="border-b-2 border-zinc-900 pb-3 text-center space-y-1">
              <h1 className="text-2xl font-bold tracking-wide uppercase text-zinc-950">
                {syncedProfile.fullName}
              </h1>
              <p className="text-sm font-medium text-zinc-700">{syncedProfile.headline}</p>
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-zinc-700 pt-1">
                {syncedProfile.phone && <span>{syncedProfile.phone}</span>}
                {syncedProfile.email && (
                  <a href={`mailto:${syncedProfile.email}`} className="underline">
                    {syncedProfile.email}
                  </a>
                )}
                {syncedProfile.linkedinUrl && (
                  <a href={syncedProfile.linkedinUrl} target="_blank" rel="noreferrer" className="underline">
                    LinkedIn
                  </a>
                )}
                {syncedProfile.githubUrl && (
                  <a href={syncedProfile.githubUrl} target="_blank" rel="noreferrer" className="underline">
                    GitHub
                  </a>
                )}
                {syncedProfile.portfolioUrl && (
                  <a href={syncedProfile.portfolioUrl} target="_blank" rel="noreferrer" className="underline">
                    Portfolio
                  </a>
                )}
              </div>
            </header>

            {syncedProfile.summary && (
              <section>
                <h2 className="text-xs font-bold uppercase tracking-wider border-b border-zinc-300 pb-0.5 mb-1.5">
                  Professional Summary
                </h2>
                <p className="text-zinc-800">{renderInlineBold(syncedProfile.summary)}</p>
              </section>
            )}

            {syncedProfile.skillGroups.length > 0 && (
              <section>
                <h2 className="text-xs font-bold uppercase tracking-wider border-b border-zinc-300 pb-0.5 mb-1.5">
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

            {syncedProfile.projects.length > 0 && (
              <section>
                <h2 className="text-xs font-bold uppercase tracking-wider border-b border-zinc-300 pb-0.5 mb-1.5">
                  Projects
                </h2>
                <div className="space-y-3">
                  {syncedProfile.projects.map((p) => (
                    <div key={p.id}>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="font-semibold text-zinc-950">
                          {p.title}
                          {p.liveUrl && (
                            <a
                              href={p.liveUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="ml-2 text-xs font-normal underline text-blue-700"
                            >
                              Live
                            </a>
                          )}
                          {p.repoUrl && (
                            <a
                              href={p.repoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="ml-2 text-xs font-normal underline text-zinc-700"
                            >
                              Code
                            </a>
                          )}
                        </div>
                        <span className="text-xs italic text-zinc-600">{p.techStack}</span>
                      </div>
                      <ul className="list-disc pl-5 mt-1 space-y-0.5 text-zinc-800">
                        {p.bullets.map((b, i) => (
                          <li key={i}>{renderInlineBold(b)}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {syncedProfile.experiences && syncedProfile.experiences.length > 0 && (
              <section>
                <h2 className="text-xs font-bold uppercase tracking-wider border-b border-zinc-300 pb-0.5 mb-1.5">
                  Experience
                </h2>
                <div className="space-y-2.5">
                  {syncedProfile.experiences.map((exp) => (
                    <div key={exp.id}>
                      <div className="flex flex-wrap justify-between font-semibold text-zinc-950">
                        <span>
                          {exp.role} — {exp.company}
                        </span>
                        <span className="text-xs font-normal text-zinc-600">{exp.duration}</span>
                      </div>
                      <ul className="list-disc pl-5 mt-1 space-y-0.5 text-zinc-800">
                        {exp.bullets.map((b, i) => (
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
                <h2 className="text-xs font-bold uppercase tracking-wider border-b border-zinc-300 pb-0.5 mb-1.5">
                  Education
                </h2>
                <div className="space-y-1.5">
                  {syncedProfile.education.map((edu) => (
                    <div key={edu.id} className="flex flex-wrap justify-between">
                      <div>
                        <span className="font-semibold text-zinc-950">{edu.degree}</span> —{' '}
                        <span>{edu.institution}</span>
                        {edu.score && <span className="ml-2 text-zinc-700">({edu.score})</span>}
                      </div>
                      <span className="text-xs text-zinc-600">{edu.year}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {syncedProfile.certifications.length > 0 && (
              <section>
                <h2 className="text-xs font-bold uppercase tracking-wider border-b border-zinc-300 pb-0.5 mb-1.5">
                  Certifications
                </h2>
                <ul className="list-disc pl-5 space-y-0.5">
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
        <div className="flex flex-col items-center justify-center flex-1 gap-4">
          <h2 className="text-3xl font-bold tracking-tighter uppercase">Resume</h2>
          <p className="font-mono text-sm text-textMuted text-center max-w-md">
            Resume PDF is currently unavailable. Please check back later.
          </p>
        </div>
      ) : (
        <div className="w-full max-w-[850px] space-y-4">
          {syncedProfile && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setViewMode('synced')}
                className="px-3 py-1.5 rounded-lg bg-[#FF7A1A] text-black text-xs font-semibold"
              >
                Switch to Synced "{syncedProfile.roleName}" View
              </button>
            </div>
          )}
          <div className="w-full h-[78vh] shadow-2xl relative flex flex-col">
            <iframe
              src={`${url.split('#')[0]}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
              className="w-full h-full border-none bg-white rounded-sm flex-grow"
              title="Resume"
            />
            <div className="mt-4 w-full flex justify-center">
              <a
                href={downloadUrl || url}
                download={filename || 'resume.pdf'}
                className="px-6 py-3 border border-border text-textMain hover:border-primary hover:text-primary transition-colors font-mono text-sm uppercase tracking-widest flex items-center gap-2 bg-background"
              >
                Download PDF
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
