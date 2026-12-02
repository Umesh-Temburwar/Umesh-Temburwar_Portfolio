import React from 'react';
import { Link } from 'react-router-dom';
import { motion, type MotionValue } from 'framer-motion';
import { FileText } from 'lucide-react';
import { ParticlePortrait } from '@/components/ParticlePortrait';
import { SocialLinks } from '@/components/SocialLinks';
import { THEME_CONFIG } from '@/config/theme';
import type { PortfolioDataType } from '@/context/PortfolioContext';

interface HeroSectionProps {
  portfolioData: PortfolioDataType;
  resumeSummary: string;
  heroParallaxY: MotionValue<number>;
  heroOpacity: MotionValue<number>;
  scrollTo: (target: string | number | HTMLElement, options?: { offset?: number; duration?: number }) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  portfolioData,
  resumeSummary,
  heroParallaxY,
  heroOpacity,
  scrollTo,
}) => {
  const fullName = portfolioData.hero.name || 'Umesh Temburwar';
  const nameLines = fullName.includes(' ') ? fullName.split(' ') : [fullName];

  return (
    <section
      id="hero"
      className="relative min-h-[100dvh] w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-10 lg:px-12 pt-24 sm:pt-28 pb-8 sm:pb-10 flex flex-col justify-between overflow-x-clip"
    >
      {/* Row 1: Top Tagline */}
      <div className="w-full flex items-center justify-between border-b border-white/[0.08] pb-4 z-10">
        <div className="font-mono text-[10px] sm:text-xs text-zinc-400 tracking-[0.2em] uppercase flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#FF7A1A] animate-pulse" />
          {portfolioData.hero.taglineTop || 'ENGINEER. BUILDER. FULL STACK.'}
        </div>
        <div className="hidden sm:block font-mono text-[10px] sm:text-[11px] text-zinc-500 tracking-[0.25em] uppercase">
          {portfolioData.hero.locationStatus || 'BASED IN MAHARASHTRA, INDIA • OPEN FOR ROLES'}
        </div>
      </div>

      {/* Row 2: Main Grid Row */}
      <div className="w-full flex-1 flex items-center py-6 md:py-8 z-10">
        <motion.div
          style={{
            y: heroParallaxY,
            opacity: heroOpacity,
          }}
          className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center"
        >
          {/* Left Column: Role, Line-by-Line Mask Name, Summary, Tech Pills, & CTAs */}
          <div className="order-2 lg:order-1 lg:col-span-7 flex flex-col items-start text-left p-2 sm:p-4 content-scrim">
            {/* Open to Work Badge */}
            {(portfolioData.hero.openToWorkBadge ?? 'OPEN TO SOFTWARE ENGINEERING ROLES') && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: THEME_CONFIG.motion.ease }}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#FF7A1A]/30 bg-[#FF7A1A]/10 font-mono text-xs text-[#FF7A1A] mb-5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF7A1A] animate-ping" />
                <span>{portfolioData.hero.openToWorkBadge || 'OPEN TO SOFTWARE ENGINEERING ROLES'}</span>
              </motion.div>
            )}

            {/* Large Editorial Italic Serif Name with Line-by-Line Mask Reveal */}
            <h1 className="font-editorial italic font-normal text-4xl sm:text-5xl md:text-6xl xl:text-7xl leading-[1.03] text-white tracking-tight mb-4 select-none drop-shadow-[0_8px_30px_rgba(0,0,0,0.8)]">
              {nameLines.map((line, idx) => (
                <span key={line + idx} className="inline-block overflow-hidden align-bottom mr-[0.22em]">
                  <motion.span
                    className="inline-block"
                    initial={{ y: '105%', opacity: 0 }}
                    animate={{ y: '0%', opacity: 1 }}
                    transition={{
                      duration: 0.9,
                      ease: THEME_CONFIG.motion.ease,
                      delay: 0.15 + idx * 0.12,
                    }}
                  >
                    {line}
                  </motion.span>
                </span>
              ))}
            </h1>

            {/* Role Line */}
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: THEME_CONFIG.motion.ease, delay: 0.35 }}
              className="flex items-center gap-2 font-mono text-xs sm:text-sm text-zinc-300 uppercase tracking-widest mb-5"
            >
              <span className="w-2 h-2 bg-[#FF7A1A] shrink-0" />
              <span className="text-[#FF7A1A] font-semibold">
                {portfolioData.hero.role || 'Full Stack Developer (React.js, Node.js)'}
              </span>
              <span className="hidden sm:inline text-zinc-500">
                • {portfolioData.hero.subtitle || 'B.Tech Computer Science'}
              </span>
            </motion.div>

            {/* Summary Paragraph */}
            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: THEME_CONFIG.motion.ease, delay: 0.45 }}
              className="text-white/75 text-sm sm:text-base leading-relaxed font-sans max-w-xl mb-6 font-light"
            >
              {(portfolioData.hero.description || resumeSummary)
                .split(/(\*\*[^*]+\*\*)/g)
                .map((part, i) =>
                  part.startsWith('**') && part.endsWith('**') ? (
                    <strong key={i} className="font-semibold text-white">
                      {part.slice(2, -2)}
                    </strong>
                  ) : (
                    <span key={i}>{part}</span>
                  )
                )}
            </motion.p>

            {/* Tech Stack Pills */}
            <div className="flex flex-wrap gap-2 mb-8">
              {portfolioData.hero.heroStack?.map((tech, idx) => (
                <motion.span
                  key={tech}
                  initial={{ opacity: 0, scale: 0.92, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.6, ease: THEME_CONFIG.motion.ease, delay: 0.52 + idx * 0.04 }}
                  className="font-mono text-xs border border-white/[0.08] bg-[#111114]/85 backdrop-blur-sm text-zinc-200 px-3 py-1.5 rounded hover:border-[#FF7A1A]/50 hover:text-white transition-colors"
                >
                  {tech}
                </motion.span>
              ))}
            </div>

            {/* Action CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.7, ease: THEME_CONFIG.motion.ease, delay: 0.68 }}
              className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 w-full sm:w-auto"
            >
              <a
                href={portfolioData.hero.primaryCtaLink || '#projects'}
                onClick={(e) => {
                  const target = portfolioData.hero.primaryCtaLink || '#projects';
                  if (target.startsWith('#')) {
                    e.preventDefault();
                    scrollTo(target, { offset: -70, duration: 1.1 });
                  }
                }}
                className="h-11 md:h-12 px-6 rounded-full bg-white text-black font-mono text-xs tracking-wider uppercase font-semibold hover:bg-[#FF7A1A] hover:text-white transition-all flex items-center justify-center gap-2 shadow-lg group w-full sm:w-auto"
              >
                <span>{portfolioData.hero.primaryCtaText || 'Explore My Work'}</span>
                <span className="group-hover:translate-y-0.5 transition-transform">↓</span>
              </a>

              <Link
                to={portfolioData.hero.secondaryCtaLink || '/contact'}
                className="h-11 md:h-12 px-6 rounded-full border border-white/20 bg-[#111114]/70 backdrop-blur-sm text-white font-mono text-xs tracking-wider uppercase hover:border-[#FF7A1A] hover:text-[#FF7A1A] transition-all flex items-center justify-center gap-2 w-full sm:w-auto"
              >
                <span>{portfolioData.hero.secondaryCtaText || "Let's Connect"}</span>
                <span>↗</span>
              </Link>

              {portfolioData.resume.exists && (
                <Link
                  to={portfolioData.hero.cvCtaLink || '/resume'}
                  className="px-4 py-2 font-mono text-sm text-zinc-400 hover:text-white transition-colors flex items-center justify-center gap-2 w-full sm:w-auto"
                >
                  <FileText size={16} className="text-[#FF7A1A] shrink-0" />
                  <span>{portfolioData.hero.cvCtaText || 'View CV'}</span>
                </Link>
              )}
            </motion.div>

            {/* Location & Social Links */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, ease: THEME_CONFIG.motion.ease, delay: 0.78 }}
              className="mt-8 pt-6 border-t border-white/[0.08] flex flex-wrap items-center justify-between sm:justify-start gap-4 sm:gap-6 w-full"
            >
              <div className="flex items-center gap-2 text-xs text-white/60 font-mono">
                <span className="text-[#FF7A1A]">📍</span>
                <span>{portfolioData.hero.location || portfolioData.experience[0]?.location || 'Ambajogai, Maharashtra'}</span>
              </div>
              <SocialLinks />
            </motion.div>
          </div>

          {/* Right Column: Studio Cutout Portrait framed over the 3D WebGL stage */}
          <div className="order-1 lg:order-2 lg:col-span-5 flex justify-center lg:justify-end relative">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 1.05, ease: THEME_CONFIG.motion.ease, delay: 0.25 }}
              className="relative w-full max-w-[260px] sm:max-w-[380px] md:max-w-[460px]"
            >
              <ParticlePortrait
                imageSrc={
                  portfolioData.hero.profilePhoto && portfolioData.hero.profilePhoto !== '/umesh.jpg'
                    ? portfolioData.hero.profilePhoto
                    : '/umesh-cutout.png'
                }
                className="w-full h-auto"
              />

              {/* Floating Corner ID Card Badge */}
              <motion.div
                initial={{ opacity: 0, x: -20, y: 20 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                transition={{ duration: 0.8, ease: THEME_CONFIG.motion.ease, delay: 0.65 }}
                className="hidden sm:block absolute -bottom-3 -left-3 bg-[#111114]/95 border border-white/[0.08] p-3.5 rounded-lg shadow-2xl font-mono text-xs backdrop-blur-md z-30"
              >
                <div className="text-white font-semibold flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF7A1A]" />
                  {portfolioData.hero.idCard?.line1 || 'B.Tech CSE, 2022-2026'}
                </div>
                <div className="text-zinc-500 text-[11px] mt-0.5">
                  {portfolioData.hero.idCard?.line2 || 'Ambajogai, Maharashtra'}
                </div>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>
      </div>

      {/* Row 3: Pulsing Bottom Scroll Indicator */}
      <div className="w-full flex items-center justify-between mt-8 pt-6 border-t border-white/[0.08] font-mono text-[10px] sm:text-[11px] text-zinc-400 uppercase tracking-[0.2em] z-20">
        <a
          href="#about"
          onClick={(e) => {
            e.preventDefault();
            scrollTo('#about', { offset: -70, duration: 1.1 });
          }}
          className="flex items-center gap-2 hover:text-white transition-colors"
        >
          <span className="w-2 h-2 rounded-full bg-[#FF7A1A] animate-pulse mr-1" />
          SCROLL TO DISCOVER ↓
        </a>

        <div className="hidden md:block text-zinc-500">BUILDING & SHIPPING SINCE 2021</div>

        <div className="flex items-center gap-4">
          <span className="hidden sm:inline text-zinc-500">AN ONGOING EXPLORATION ↗</span>
        </div>
      </div>
    </section>
  );
};
