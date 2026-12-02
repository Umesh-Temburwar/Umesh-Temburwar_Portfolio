import React, { useEffect, useRef, useState } from 'react';
import { usePortfolio } from '@/context/PortfolioContext';

interface IntroScreenProps {
  bootPhase: 'off' | 'booting' | 'hero';
}

/**
 * Full 16:10 Hero + Photo section rendered inside the 3D MacBook Air lid.
 * Boot phase displays the dynamic role (instead of "UT"), then reveals
 * the full Hero + Photo layout so the dolly-in crossfades seamlessly.
 */
export const IntroScreen: React.FC<IntroScreenProps> = ({ bootPhase }) => {
  const { data: portfolioData } = usePortfolio();
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);

  useEffect(() => {
    const updateScale = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      if (w > 0 && h > 0) {
        setScale(Math.min(w / 1300, h / 812));
      }
    };
    updateScale();
    window.addEventListener('resize', updateScale, { passive: true });
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  const rawName = (portfolioData.hero.name || 'Umesh Temburwar').trim().split('\n')[0];
  const words = rawName.split(/\s+/).filter(Boolean);
  const half = Math.floor(words.length / 2);
  const dedupedWords =
    words.length >= 4 &&
    words.length % 2 === 0 &&
    words.slice(0, half).join(' ').toLowerCase() === words.slice(half).join(' ').toLowerCase()
      ? words.slice(0, half)
      : words;

  const firstName = dedupedWords[0] || 'Umesh';
  const lastName = dedupedWords.slice(1).join(' ') || 'Temburwar';
  const activeRole = portfolioData.hero.role || 'Full Stack Developer';
  const heroPhoto =
    portfolioData.hero.profilePhoto && portfolioData.hero.profilePhoto !== '/umesh.jpg'
      ? portfolioData.hero.profilePhoto
      : '/umesh-cutout.png';

  return (
    <div ref={containerRef} className="relative w-full h-full bg-[#0a0a0a] overflow-hidden">
      {/* Phase 1: Dynamic Role Boot Screen */}
      <div
        className={`absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center bg-[#0a0a0a] transition-opacity duration-500 ease-out ${
          bootPhase === 'booting' ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="font-mono text-[10px] sm:text-xs uppercase tracking-[0.28em] text-zinc-400 mb-2">
          {firstName} {lastName}
        </div>
        <div className="font-editorial italic text-xl sm:text-3xl text-[#FF6A00] tracking-tight mb-4 max-w-[88%] leading-tight">
          {activeRole}
        </div>
        <div className="w-32 sm:w-44 h-[2px] bg-white/10 rounded-full overflow-hidden">
          <div
            className={`h-full bg-[#FF6A00] transition-all duration-700 ease-out ${
              bootPhase === 'booting' ? 'w-full' : 'w-0'
            }`}
          />
        </div>
      </div>

      {/* Phase 2: Full Hero + Photo Section Page (1300x812 16:10, crisp text without will-change) */}
      <div
        className={`absolute inset-0 z-10 flex items-center justify-center transition-opacity duration-500 ease-out ${
          bootPhase === 'hero' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="origin-center bg-[#0a0a0a] text-[#EDEDED] flex flex-col justify-between px-14 py-10 shrink-0"
          style={{
            width: 1300,
            height: 812,
            transform: `scale(${scale})`,
          }}
        >
          {/* Top Tagline */}
          <div className="w-full flex items-center justify-between border-b border-white/10 pb-4 font-mono text-xs text-zinc-400 tracking-[0.2em] uppercase">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#FF6A00]" />
              <span>ENGINEER. BUILDER. FULL STACK.</span>
            </div>
            <span className="text-zinc-500">MAHARASHTRA, INDIA • OPEN FOR ROLES</span>
          </div>

          {/* Main 12-Col Hero + Photo Layout */}
          <div className="w-full grid grid-cols-12 gap-12 items-center my-auto">
            {/* Left Info Card */}
            <div className="col-span-7 p-8 rounded-2xl bg-black/60 border border-white/10 text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#FF6A00]/40 bg-[#FF6A00]/10 font-mono text-xs text-[#FF6A00] mb-5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF6A00]" />
                <span>OPEN TO SOFTWARE ENGINEERING ROLES</span>
              </div>

              <div className="text-6xl leading-[1.04] text-white tracking-tight mb-4">
                <span className="font-sans font-bold">{firstName} </span>
                <span className="font-editorial italic font-normal text-[#FF6A00]">{lastName}</span>
              </div>

              <div className="flex items-center gap-2 font-mono text-sm text-zinc-300 uppercase tracking-widest mb-4">
                <span className="w-2 h-2 bg-[#FF6A00]" />
                <span className="text-white font-semibold">{activeRole}</span>
                <span className="text-zinc-400">• B.Tech Computer Science</span>
              </div>

              <p className="text-zinc-300 text-base leading-relaxed font-sans mb-6 line-clamp-3">
                {portfolioData.hero.description}
              </p>

              <div className="flex flex-wrap gap-2 mb-6">
                {(portfolioData.hero.heroStack || []).slice(0, 6).map((tech) => (
                  <span
                    key={tech}
                    className="font-mono text-xs border border-white/15 bg-white/[0.05] text-zinc-200 px-3 py-1.5 rounded"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <div className="h-11 px-7 rounded-full bg-[#FF6A00] text-black font-mono text-xs tracking-wider uppercase font-bold flex items-center gap-2">
                  <span>Hire me</span>
                  <span>↗</span>
                </div>
                <div className="h-11 px-7 rounded-full border border-white/30 bg-black/50 text-white font-mono text-xs tracking-wider uppercase font-semibold flex items-center gap-2">
                  <span>View CV</span>
                </div>
              </div>
            </div>

            {/* Right Studio Photo Column */}
            <div className="col-span-5 flex justify-center relative">
              <div className="relative w-full max-w-[410px] flex items-center justify-center">
                <div
                  className="absolute inset-0 rounded-full pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(255,106,0,0.22) 0%, rgba(255,106,0,0.04) 55%, transparent 72%)',
                    filter: 'blur(24px)',
                  }}
                />
                <div
                  className="absolute w-[90%] aspect-square rounded-full border border-[#FF6A00]/30 pointer-events-none"
                  style={{ borderStyle: 'dashed' }}
                />
                <img
                  src={heroPhoto}
                  alt={`${firstName} ${lastName}`}
                  className="w-full h-auto object-contain relative z-10"
                  style={{
                    maskImage: 'linear-gradient(to bottom, black 0%, black 84%, transparent 100%)',
                    WebkitMaskImage:
                      'linear-gradient(to bottom, black 0%, black 84%, transparent 100%)',
                  }}
                />
                <div className="absolute -bottom-2 -left-2 bg-[#111114]/95 border border-white/10 p-3 rounded-lg shadow-2xl font-mono text-xs z-20">
                  <div className="text-white font-semibold flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#FF6A00]" />
                    <span>{portfolioData.hero.idCard?.line1 || 'B.Tech CSE, 2022-2026'}</span>
                  </div>
                  <div className="text-zinc-400 text-[11px] mt-0.5">
                    {portfolioData.hero.idCard?.line2 || 'Ambajogai, Maharashtra'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="w-full flex items-center justify-between pt-4 border-t border-white/10 font-mono text-[11px] text-zinc-400 uppercase tracking-[0.2em]">
            <span>SCROLL TO DISCOVER ↓</span>
            <span className="text-zinc-500">BUILDING & SHIPPING SINCE 2021</span>
          </div>
        </div>
      </div>
    </div>
  );
};
