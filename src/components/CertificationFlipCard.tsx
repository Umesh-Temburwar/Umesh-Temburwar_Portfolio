import React, { useState } from 'react';
import { ExternalLink, RotateCw } from 'lucide-react';

interface CertificationItem {
  title: string;
  issuer: string;
  date: string;
  credentialType?: string;
  topics?: string[];
  link?: string;
}

export const CertificationFlipCard: React.FC<{ cert: CertificationItem }> = ({ cert }) => {
  const [isFlipped, setIsFlipped] = useState(false);

  return (
    <div
      data-table-row
      className="group relative min-h-[260px] h-[270px] [perspective:1200px] cursor-pointer"
      onMouseEnter={() => setIsFlipped(true)}
      onMouseLeave={() => setIsFlipped(false)}
      onClick={() => setIsFlipped((prev) => !prev)}
    >
      <div
        className={`relative w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] [transform-style:preserve-3d] ${
          isFlipped ? '[transform:rotateY(180deg)]' : ''
        }`}
      >
        {/* Front Face: Credential Type, Title, Topics */}
        <div className="absolute inset-0 [backface-visibility:hidden] border border-white/10 bg-[#111114]/90 rounded-xl p-7 flex flex-col justify-between group-hover:border-[#FF7A1A]/40 transition-colors">
          <div>
            {cert.credentialType && (
              <span className="font-mono text-[10px] text-[#FF7A1A] uppercase tracking-widest block mb-2">
                {cert.credentialType}
              </span>
            )}
            <h4 className="font-editorial text-2xl text-white mb-3 leading-snug">
              {cert.title}
            </h4>
            {cert.topics && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {cert.topics.slice(0, 4).map((t) => (
                  <span
                    key={t}
                    data-table-chip
                    className="font-mono text-[10px] text-zinc-400 bg-white/[0.04] border border-white/10 px-2 py-0.5 rounded"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-white/10 font-mono text-[11px] text-zinc-500">
            <span>{cert.date}</span>
            <button
              type="button"
              onClick={() => setIsFlipped(true)}
              className="inline-flex items-center gap-1 text-[#FF7A1A] hover:underline focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF7A1A] rounded px-1"
              aria-label={`Flip ${cert.title} card for issuer and verification`}
            >
              <span>Details</span>
              <RotateCw size={11} />
            </button>
          </div>
        </div>

        {/* Back Face: Issuer, Date, Verify Link */}
        <div
          className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)] border border-[#FF7A1A]/40 bg-[#141418] rounded-xl p-7 flex flex-col justify-between"
          style={{ boxShadow: '0 0 25px var(--theme-accent-glow)' }}
        >
          <div>
            <span className="font-mono text-[10px] text-[#FF7A1A] uppercase tracking-widest block mb-2">
              VERIFIED CREDENTIAL
            </span>
            <h4 className="font-editorial text-xl text-white mb-3">{cert.title}</h4>
            <div className="space-y-1.5 font-mono text-xs text-zinc-300">
              <div>
                <span className="text-zinc-500">Issuer: </span>
                <span>{cert.issuer}</span>
              </div>
              <div>
                <span className="text-zinc-500">Issued: </span>
                <span>{cert.date}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-white/10">
            {cert.link ? (
              <a
                href={cert.link}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs text-[#FF7A1A] hover:text-white flex items-center gap-1.5 transition-colors"
              >
                <span>Verify Certificate</span>
                <ExternalLink size={13} />
              </a>
            ) : (
              <span className="font-mono text-xs text-zinc-500">Verified Record</span>
            )}
            <button
              type="button"
              onClick={() => setIsFlipped(false)}
              className="font-mono text-[11px] text-zinc-400 hover:text-white"
            >
              Flip Back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
