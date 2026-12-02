import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from 'framer-motion';
import { FileText, MapPin, ArrowDown } from 'lucide-react';
import { SocialLinks } from '@/components/SocialLinks';
import { THEME_CONFIG } from '@/config/theme';
import { useIntro } from '@/context/IntroContext';
import type { PortfolioDataType } from '@/context/PortfolioContext';

interface HeroSectionProps {
  portfolioData: PortfolioDataType;
  resumeSummary: string;
  scrollTo: (target: string | number | HTMLElement, options?: { offset?: number; duration?: number }) => void;
}

const DEFAULT_HERO_CHIPS = ['JavaScript', 'TypeScript', 'SQL', 'Python'];

export const HeroSection: React.FC<HeroSectionProps> = ({
  portfolioData,
  scrollTo,
}) => {
  const { introDone } = useIntro();
  const shouldReduceMotion = useReducedMotion();
  const photoStageRef = useRef<HTMLDivElement>(null);

  // Max 8px mouse parallax on photo
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const px = useSpring(useTransform(mouseX, [-0.5, 0.5], [-8, 8]), { damping: 24, stiffness: 180 });
  const py = useSpring(useTransform(mouseY, [-0.5, 0.5], [-8, 8]), { damping: 24, stiffness: 180 });

  const handlePhotoMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || !photoStageRef.current) return;
    if (e.pointerType === 'touch') return;
    const rect = photoStageRef.current.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePhotoLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  // Deduplicate & split name cleanly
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

  const heroPhoto =
    portfolioData.hero.profilePhoto && portfolioData.hero.profilePhoto !== '/umesh.jpg'
      ? portfolioData.hero.profilePhoto
      : '/umesh-cutout.png';

  const animState = introDone ? 'visible' : 'hidden';

  const fullName = `${firstName} ${lastName}`.trim() || 'Umesh Temburwar';
  const rawRole = (portfolioData.hero.role || 'Full Stack Developer').replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  const roleWords = rawRole.split(/\s+/).filter(Boolean);
  const roleLead = roleWords.length > 1 ? roleWords.slice(0, -1).join(' ') : 'Full Stack';
  const roleAccent = roleWords.length > 0 ? roleWords[roleWords.length - 1] : 'Developer';
  const sublineText = portfolioData.hero.subtitle || 'B.TECH CSE STUDENT (2022-2026)';

  const fullStack =
    portfolioData.hero.heroStack && portfolioData.hero.heroStack.length > 0
      ? portfolioData.hero.heroStack
      : DEFAULT_HERO_CHIPS;
  const visibleChips = fullStack.slice(0, 4);
  const extraChipCount = Math.max(0, fullStack.length - 4);

  return (
    <section
      id="hero"
      className="hero-section relative grid items-center w-full max-w-6xl mx-auto px-5 md:px-10 pt-[88px] lg:pt-[92px] pb-[56px] overflow-x-clip"
    >
      {/* Main 12-Col Vertically Centered Hero */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center z-10">
        {/* LEFT (7 cols): Role section first on both mobile and desktop */}
        <div className="hero-left order-1 lg:order-1 lg:col-span-7 flex flex-col items-start text-left">
          {/* 1. Open-to-work pill */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={animState === 'visible' ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: 0.3, ease: THEME_CONFIG.motion.ease }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#FF6A00]/40 bg-[#FF6A00]/10 font-mono text-[11px] uppercase tracking-wider text-[#FF6A00]"
          >
            <span className="w-2 h-2 rounded-full bg-[#FF6A00] animate-pulse" />
            <span>{portfolioData.hero.openToWorkBadge || 'Open to software engineering roles'}</span>
          </motion.div>

          {/* 2 & 3. Single semantic H1 (sr-only name + Role Headline) + Mobile side photo */}
          <div className="flex items-center justify-between gap-3 w-full lg:block">
            <h1 className="flex flex-col items-start min-w-0 flex-1">
              <span className="sr-only">{fullName} - </span>

              <span className="hero-headline block text-white">
                <span className="block overflow-hidden">
                  <motion.span
                    className="block font-sans font-bold whitespace-nowrap"
                    initial={{ y: '100%', opacity: 0 }}
                    animate={animState === 'visible' ? { y: '0%', opacity: 1 } : { y: '100%', opacity: 0 }}
                    transition={{ duration: 0.4, ease: THEME_CONFIG.motion.ease, delay: 0.15 }}
                  >
                    {roleLead}
                  </motion.span>
                </span>
                <span className="block overflow-hidden">
                  <motion.em
                    className={`block font-editorial italic font-normal whitespace-nowrap ${
                      introDone && !shouldReduceMotion ? 'hero-accent-shimmer' : 'text-[#FF6A00]'
                    }`}
                    initial={{ y: '100%', opacity: 0 }}
                    animate={animState === 'visible' ? { y: '0%', opacity: 1 } : { y: '100%', opacity: 0 }}
                    transition={{ duration: 0.4, ease: THEME_CONFIG.motion.ease, delay: 0.23 }}
                  >
                    {roleAccent}
                  </motion.em>
                </span>
              </span>
            </h1>

            {/* Mobile-only compact portrait beside Role Headline */}
            <div className="lg:hidden relative shrink-0 w-[124px] sm:w-[160px] aspect-[4/4.6] flex items-end justify-center">
              <div
                className="absolute inset-0 rounded-full pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle at 50% 45%, rgba(255,106,0,0.26) 0%, rgba(255,106,0,0.05) 55%, transparent 75%)',
                  filter: 'blur(16px)',
                }}
              />
              <img
                src={heroPhoto}
                alt="Umesh Temburwar, Full Stack Developer"
                className="relative z-10 w-full h-full object-contain object-bottom pointer-events-none select-none"
                style={{
                  maskImage: 'linear-gradient(to bottom, black 0%, black 86%, transparent 100%)',
                  WebkitMaskImage:
                    'linear-gradient(to bottom, black 0%, black 86%, transparent 100%)',
                }}
              />
            </div>
          </div>

          {/* 4. Subline in mono caps */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={animState === 'visible' ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: 0.3, ease: THEME_CONFIG.motion.ease, delay: 0.36 }}
            className="flex items-center gap-2.5 font-mono text-xs sm:text-sm text-zinc-300 uppercase tracking-[0.2em] lg:whitespace-nowrap"
          >
            <span className="w-2 h-2 bg-[#FF6A00] shrink-0" aria-hidden="true" />
            <span>{sublineText}</span>
          </motion.div>

          {/* 5. Concise 2-line value statement */}
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={animState === 'visible' ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: 0.3, ease: THEME_CONFIG.motion.ease, delay: 0.44 }}
            className="hero-statement text-zinc-300 text-[14px] sm:text-[15px] leading-[1.55] font-sans max-w-xl"
          >
            {portfolioData.hero.description ||
              'I build production-style React, TypeScript & Node.js apps: ERP/POS inventory, hyperlocal e-commerce, and EdTech platforms.'}
          </motion.p>

          {/* 6. Tech chips (4 core + "+N more" scrolling to Skills; hidden at <= 700px height) */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={animState === 'visible' ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
            transition={{ duration: 0.3, ease: THEME_CONFIG.motion.ease, delay: 0.52 }}
            className="hero-chips flex items-center gap-2 w-full overflow-x-auto pb-1 sm:overflow-visible sm:flex-wrap no-scrollbar"
          >
            {visibleChips.map((tech) => (
              <span
                key={tech}
                className="shrink-0 font-mono text-xs border border-white/10 bg-black/50 backdrop-blur-sm text-zinc-200 px-3 py-1.5 rounded-full"
              >
                {tech}
              </span>
            ))}
            <button
              type="button"
              onClick={() => scrollTo('#skills', { offset: -96, duration: 1.0 })}
              className="shrink-0 font-mono text-xs border border-[#FF6A00]/40 bg-[#FF6A00]/10 text-[#FF6A00] hover:bg-[#FF6A00] hover:text-black px-3 py-1.5 rounded-full transition-colors cursor-pointer"
            >
              {extraChipCount > 0 ? `+${extraChipCount} more` : '+2 more'}
            </button>
          </motion.div>

          {/* 7. CTA row + Social icon buttons */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={animState === 'visible' ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: 0.3, ease: THEME_CONFIG.motion.ease, delay: 0.6 }}
            className="flex flex-col sm:flex-row sm:items-center gap-3 w-full sm:w-auto"
          >
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
              <Link
                to="/contact"
                className="hero-cta-btn h-12 px-7 rounded-full bg-[#FF6A00] hover:bg-[#ff7f24] text-black font-mono text-xs tracking-wider uppercase font-bold flex items-center justify-center gap-2 transition-all shadow-[0_0_24px_rgba(255,106,0,0.3)] focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>Hire me</span>
                <span>↗</span>
              </Link>

              <Link
                to={portfolioData.hero.cvCtaLink || '/resume'}
                className="hero-cta-btn h-12 px-7 rounded-full border border-white/25 hover:border-[#FF6A00] bg-black/40 text-white font-mono text-xs tracking-wider uppercase font-semibold flex items-center justify-center gap-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
              >
                <FileText size={14} />
                <span>View CV</span>
              </Link>
            </div>

            <div className="flex items-center gap-2 sm:pl-2">
              <SocialLinks />
            </div>
          </motion.div>
        </div>

        {/* RIGHT (5 cols, desktop only — mobile shows photo beside role headline) */}
        <div className="hidden lg:flex order-2 lg:col-span-5 justify-center items-center relative">
          <motion.div
            ref={photoStageRef}
            onPointerMove={handlePhotoMove}
            onPointerLeave={handlePhotoLeave}
            initial={{ opacity: 1, scale: 1 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative w-[70%] max-w-[260px] sm:max-w-[310px] lg:w-full lg:max-w-[380px] flex items-center justify-center"
          >
            {/* Soft radial orange glow behind arch */}
            <div
              className="absolute inset-0 rounded-full pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at 50% 45%, rgba(255,106,0,0.22) 0%, rgba(255,106,0,0.04) 55%, transparent 72%)',
                filter: 'blur(28px)',
              }}
            />

            {/* Arch / Pill Frame without border, height min(68vh, 620px) on desktop */}
            <motion.div
              style={shouldReduceMotion ? undefined : { x: px, y: py }}
              className="hero-photo-frame relative w-full max-h-[320px] sm:max-h-[380px] lg:max-h-none rounded-t-full rounded-b-[32px] overflow-hidden flex items-end justify-center"
            >
              <img
                src={heroPhoto}
                alt="Umesh Temburwar, Full Stack Developer"
                className="w-full h-full object-contain object-bottom pointer-events-none select-none"
                style={{
                  maskImage: 'linear-gradient(to bottom, black 0%, black 88%, transparent 100%)',
                  WebkitMaskImage:
                    'linear-gradient(to bottom, black 0%, black 88%, transparent 100%)',
                }}
              />
            </motion.div>

            {/* Floating Chip 1 (Upper-Left of photo): Location */}
            <motion.div
              animate={shouldReduceMotion ? undefined : { y: [0, -3.5, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:flex items-center gap-1.5 absolute top-8 left-0 lg:-left-4 z-20 px-3 py-1.5 rounded-full bg-black/80 backdrop-blur-md border border-white/10 font-mono text-[11px] text-zinc-200 whitespace-nowrap shadow-xl"
            >
              <MapPin size={11} className="text-[#FF6A00]" />
              <span>{portfolioData.hero.location || 'Ambajogai, Maharashtra'}</span>
            </motion.div>

            {/* Floating Chip 2 (Lower-Left of photo): 10+ Full-Stack Apps */}
            <motion.div
              animate={shouldReduceMotion ? undefined : { y: [0, 4, 0] }}
              transition={{ duration: 5.1, repeat: Infinity, ease: 'easeInOut', delay: 1.1 }}
              className="flex items-center gap-1.5 absolute -bottom-2 left-1/2 -translate-x-1/2 sm:translate-x-0 sm:bottom-10 sm:left-0 lg:-left-4 z-20 px-3 py-1.5 rounded-full bg-black/80 backdrop-blur-md border border-[#FF6A00]/30 font-mono text-[11px] text-[#FF6A00] whitespace-nowrap shadow-xl"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF6A00]" />
              <span>10+ Full-Stack Apps</span>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Bottom Strip: absolute at hero bottom with 20px inset */}
      <div className="absolute bottom-5 left-0 right-0 px-5 md:px-10 flex items-center justify-between font-mono text-[11px] text-zinc-400 uppercase tracking-[0.2em] z-20">
        <button
          type="button"
          onClick={() => scrollTo('#about', { offset: -96, duration: 1.1 })}
          className="flex items-center gap-2 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowDown
            size={13}
            className={`text-[#FF6A00] ${shouldReduceMotion ? '' : 'animate-bounce'}`}
          />
          <span>Scroll to discover</span>
        </button>

        <div className="hidden sm:block text-zinc-500">Building &amp; shipping since 2021</div>
      </div>
    </section>
  );
};
