import React, { useEffect, useRef, useState } from 'react';
import { usePortfolio } from '@/context/PortfolioContext';

interface IntroScreenProps {
  bootPhase: 'off' | 'booting' | 'hero';
}

/**
 * Content rendered inside the 3D MacBook Air screen during the intro.
 * Uses a centered 56% safe zone so key content (photo, name, role) remains
 * well-framed even after cropping on portrait phones.
 * Does NOT use `will-change: transform` so text stays crisp during dolly-in zoom.
 */
export const IntroScreen: React.FC<IntroScreenProps> = ({ bootPhase }) => {
  const { data: portfolioData } = usePortfolio();
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);

  useEffect(() => {
    const updateScale = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      if (w > 0) {
        setScale(w / 1300);
      }
    };
    updateScale();
    window.addEventListener('resize', updateScale, { passive: true });
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  const rawName = (portfolioData.hero.name || 'Umesh Temburwar').trim().split('\n')[0];
  const words = rawName.split(/\s+/).filter(Boolean);
  const firstName = words[0] || 'Umesh';
  const lastName = words.slice(1).join(' ') || 'Temburwar';

  return (
    <div ref={containerRef} className="relative w-full h-full bg-[#0a0a0a] overflow-hidden">
      {/* Phase 1: Boot Logo ("UT" + thin orange loading bar) */}
      <div
        className={`absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0a0a0a] transition-opacity duration-500 ${
          bootPhase === 'booting' ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="font-editorial italic text-4xl sm:text-5xl text-[#FF6A00] tracking-tight mb-4">
          UT
        </div>
        <div className="w-28 sm:w-36 h-[2px] bg-white/10 rounded-full overflow-hidden">
          <div
            className={`h-full bg-[#FF6A00] transition-all duration-700 ease-out ${
              bootPhase === 'booting' ? 'w-full' : 'w-0'
            }`}
          />
        </div>
      </div>

      {/* Phase 2: Mini Live Hero (1300x740 scaled down, NO will-change: transform) */}
      <div
        className={`absolute inset-0 z-10 transition-opacity duration-500 ${
          bootPhase === 'hero' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="origin-top-left bg-[#0a0a0a] text-[#EDEDED] flex items-center justify-center"
          style={{
            width: 1300,
            height: 740,
            transform: `scale(${scale})`,
          }}
        >
          {/* Key content centered in middle 56% safe zone */}
          <div className="w-[56%] flex items-center justify-between gap-10 px-10 py-8 rounded-3xl border border-white/10 bg-black/60 shadow-2xl">
            <div className="flex-1 text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#FF6A00]/40 bg-[#FF6A00]/10 font-mono text-xs text-[#FF6A00] mb-4">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF6A00]" />
                <span>OPEN TO SOFTWARE ENGINEERING ROLES</span>
              </div>

              <div className="text-5xl leading-[1.05] text-white mb-3">
                <span className="font-sans font-bold">{firstName} </span>
                <span className="font-editorial italic text-[#FF6A00]">{lastName}</span>
              </div>

              <div className="font-mono text-sm text-zinc-300 uppercase tracking-widest">
                {portfolioData.hero.role || 'Full Stack Developer'}
              </div>
            </div>

            <div className="w-44 h-44 shrink-0 flex items-center justify-center relative">
              <div
                className="absolute inset-0 rounded-full"
                style={{
                  background: 'radial-gradient(circle, rgba(255,106,0,0.28) 0%, transparent 70%)',
                }}
              />
              <img
                src={
                  portfolioData.hero.profilePhoto && portfolioData.hero.profilePhoto !== '/umesh.jpg'
                    ? portfolioData.hero.profilePhoto
                    : '/umesh-cutout.png'
                }
                alt="Umesh Temburwar"
                className="w-full h-full object-contain relative z-10"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
