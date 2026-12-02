import React, { useEffect, useRef, useState } from 'react';
import { usePortfolio } from '@/context/PortfolioContext';

interface IntroScreenProps {
  bootPhase: 'off' | 'booting' | 'hero';
  variant?: 'desktop' | 'mobile';
}

/**
 * Full Hero + Photo section rendered inside the 3D MacBook Air lid (desktop)
 * or 3D iPhone 18 Pro OLED screen (mobile).
 */
export const IntroScreen: React.FC<IntroScreenProps> = ({ bootPhase, variant = 'desktop' }) => {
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
  const cleanRole = activeRole.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  const roleWords = cleanRole.split(/\s+/).filter(Boolean);
  const roleLead = roleWords.length > 1 ? roleWords.slice(0, -1).join(' ') : 'Full Stack';
  const roleAccent = roleWords.length > 0 ? roleWords[roleWords.length - 1] : 'Developer';

  const [typedCount, setTypedCount] = useState(0);

  useEffect(() => {
    if (bootPhase !== 'booting') {
      return;
    }
    setTypedCount(0);
    const stepMs = Math.max(28, Math.min(48, Math.floor(820 / Math.max(1, cleanRole.length))));
    const interval = window.setInterval(() => {
      setTypedCount((prev) => {
        if (prev >= cleanRole.length) {
          window.clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, stepMs);
    return () => window.clearInterval(interval);
  }, [bootPhase, cleanRole]);
  const sublineText = portfolioData.hero.subtitle || 'B.TECH CSE STUDENT (2022-2026)';
  const heroStack =
    portfolioData.hero.heroStack && portfolioData.hero.heroStack.length > 0
      ? portfolioData.hero.heroStack
      : ['JavaScript', 'TypeScript', 'SQL', 'Python'];
  const visibleChips = heroStack.slice(0, 4);
  const extraChips = Math.max(0, heroStack.length - 4);
  const heroPhoto =
    portfolioData.hero.profilePhoto && portfolioData.hero.profilePhoto !== '/umesh.jpg'
      ? portfolioData.hero.profilePhoto
      : '/umesh-cutout.png';

  return (
    <div ref={containerRef} className="relative w-full h-full bg-[#0a0a0a] overflow-hidden">
      {/* Phase 1: Dynamic Role Typewriter Boot Screen */}
      <div
        className={`absolute inset-0 z-20 flex flex-col items-center justify-center px-5 text-center bg-[#0a0a0a] transition-opacity duration-400 ease-out ${
          bootPhase === 'booting' ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div
          className={`font-mono uppercase tracking-[0.26em] text-zinc-400 mb-2 ${
            variant === 'mobile' ? 'text-[9px]' : 'text-[10px] sm:text-xs'
          }`}
        >
          {firstName} {lastName}
        </div>
        <div
          className={`font-editorial italic text-[#FF6A00] tracking-tight mb-4 max-w-[92%] leading-tight min-h-[1.4em] ${
            variant === 'mobile' ? 'text-xl' : 'text-2xl sm:text-4xl'
          }`}
        >
          <span>{cleanRole.slice(0, typedCount)}</span>
          <span className="inline-block w-[2px] h-[0.9em] bg-[#FF6A00] ml-1 align-middle animate-pulse" />
        </div>
        <div
          className={`h-[2px] bg-white/10 rounded-full overflow-hidden ${
            variant === 'mobile' ? 'w-28' : 'w-36 sm:w-48'
          }`}
        >
          <div
            className={`h-full bg-[#FF6A00] transition-all duration-1000 ease-out ${
              bootPhase === 'booting' ? 'w-full' : 'w-0'
            }`}
          />
        </div>
      </div>

      {/* Phase 2: Full Hero + Photo Section Page */}
      <div
        className={`absolute inset-0 z-10 flex items-center justify-center transition-opacity duration-500 ease-out ${
          bootPhase === 'hero' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {variant === 'mobile' ? (
          <div className="w-full h-full bg-[#0a0a0a] text-[#EDEDED] flex flex-col justify-between px-4 pt-9 pb-5 overflow-hidden">
            <div className="flex flex-col items-start text-left gap-2.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[#FF6A00]/40 bg-[#FF6A00]/10 font-mono text-[8px] uppercase tracking-wider text-[#FF6A00]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF6A00]" />
                <span className="truncate max-w-[170px]">
                  {portfolioData.hero.openToWorkBadge || 'Open to software engineering roles'}
                </span>
              </div>

              <div className="text-[30px] leading-[0.95] tracking-[-0.02em] text-white">
                <span className="block font-sans font-bold">{roleLead}</span>
                <span className="block font-editorial italic font-normal text-[#FF6A00]">{roleAccent}</span>
              </div>

              <div className="flex items-center gap-1.5 font-mono text-[8px] text-zinc-300 uppercase tracking-[0.16em]">
                <span className="w-1.5 h-1.5 bg-[#FF6A00] shrink-0" />
                <span className="truncate">{sublineText}</span>
              </div>

              <p className="text-zinc-300 text-[10px] leading-[1.45] font-sans line-clamp-3">
                {portfolioData.hero.description ||
                  'I build production-style React, TypeScript & Node.js apps: ERP/POS inventory, hyperlocal e-commerce, and EdTech platforms.'}
              </p>

              <div className="flex flex-col gap-1.5 w-full pt-1">
                <div className="h-8 rounded-full bg-[#FF6A00] text-black font-mono text-[9px] tracking-wider uppercase font-bold flex items-center justify-center">
                  Hire me ↗
                </div>
                <div className="h-8 rounded-full border border-white/25 bg-black/40 text-white font-mono text-[9px] tracking-wider uppercase font-semibold flex items-center justify-center">
                  View CV
                </div>
              </div>
            </div>

            <div className="relative w-[128px] mx-auto aspect-[4/4.2] flex items-end justify-center mt-1">
              <div
                className="absolute inset-0 rounded-full pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle at 50% 45%, rgba(255,106,0,0.26) 0%, transparent 72%)',
                }}
              />
              <img
                src={heroPhoto}
                alt="Umesh Temburwar, Full Stack Developer"
                className="relative z-10 w-full h-full object-contain object-bottom"
              />
            </div>
          </div>
        ) : (
        <div
          className="origin-center bg-[#0a0a0a] text-[#EDEDED] flex flex-col justify-between px-14 pt-20 pb-8 shrink-0"
          style={{
            width: 1300,
            height: 812,
            transform: `scale(${scale})`,
          }}
        >
          {/* Main 12-Col Hero + Photo Layout (matches HeroSection exactly) */}
          <div className="w-full grid grid-cols-12 gap-12 items-center my-auto">
            {/* Left (7 cols) */}
            <div className="col-span-7 flex flex-col items-start text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#FF6A00]/40 bg-[#FF6A00]/10 font-mono text-xs uppercase tracking-wider text-[#FF6A00] mb-5">
                <span className="w-2 h-2 rounded-full bg-[#FF6A00]" />
                <span>{portfolioData.hero.openToWorkBadge || 'Open to software engineering roles'}</span>
              </div>

              <div className="text-[84px] leading-[0.95] tracking-[-0.02em] text-white mb-5">
                <span className="block font-sans font-bold">{roleLead}</span>
                <span className="block font-editorial italic font-normal text-[#FF6A00]">{roleAccent}</span>
              </div>

              <div className="flex items-center gap-2.5 font-mono text-sm text-zinc-300 uppercase tracking-[0.2em] mb-6 whitespace-nowrap">
                <span className="w-2 h-2 bg-[#FF6A00] shrink-0" />
                <span>{sublineText}</span>
              </div>

              <p className="text-zinc-300 text-base leading-[1.6] font-sans max-w-xl mb-6 line-clamp-3">
                {portfolioData.hero.description ||
                  'I build production-style React, TypeScript & Node.js apps: ERP/POS inventory, hyperlocal e-commerce, and EdTech platforms.'}
              </p>

              <div className="flex items-center gap-2 mb-6">
                {visibleChips.map((tech) => (
                  <span
                    key={tech}
                    className="font-mono text-xs border border-white/10 bg-black/50 text-zinc-200 px-3 py-1.5 rounded-full"
                  >
                    {tech}
                  </span>
                ))}
                {extraChips > 0 && (
                  <span className="font-mono text-xs border border-[#FF6A00]/40 bg-[#FF6A00]/10 text-[#FF6A00] px-3 py-1.5 rounded-full">
                    +{extraChips} more
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="h-12 px-7 rounded-full bg-[#FF6A00] text-black font-mono text-xs tracking-wider uppercase font-bold flex items-center gap-2">
                  <span>Hire me</span>
                  <span>↗</span>
                </div>
                <div className="h-12 px-7 rounded-full border border-white/30 bg-black/40 text-white font-mono text-xs tracking-wider uppercase font-semibold flex items-center gap-2">
                  <span>View CV</span>
                </div>
              </div>
            </div>

            {/* Right (5 cols): Arch/Pill Photo Frame + 3 Floating Chips */}
            <div className="col-span-5 flex justify-center relative">
              <div className="relative w-full max-w-[360px] flex items-center justify-center">
                <div
                  className="relative w-full aspect-[4/4.6] overflow-hidden"
                  style={{ borderRadius: '180px 180px 32px 32px' }}
                >
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 35%, rgba(255,106,0,0.28) 0%, rgba(255,106,0,0.06) 55%, transparent 75%)',
                    }}
                  />
                  <img
                    src={heroPhoto}
                    alt={`${firstName} ${lastName}`}
                    className="w-full h-full object-cover object-top relative z-10"
                  />
                </div>

                <div className="absolute top-10 -left-4 z-20 px-3.5 py-2 rounded-full bg-black/80 border border-white/15 font-mono text-[11px] text-zinc-200">
                  {portfolioData.hero.location || 'Ambajogai, Maharashtra'}
                </div>

                <div className="absolute bottom-10 -left-4 z-20 px-3.5 py-2 rounded-full bg-black/80 border border-[#FF6A00]/30 font-mono text-[11px] text-[#FF6A00]">
                  10+ Full-Stack Apps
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
        )}
      </div>
    </div>
  );
};
