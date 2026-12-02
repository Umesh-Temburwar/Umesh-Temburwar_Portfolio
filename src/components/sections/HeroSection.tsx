import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileText } from 'lucide-react';
import { ParticlePortrait } from '@/components/ParticlePortrait';
import { SocialLinks } from '@/components/SocialLinks';
import { THEME_CONFIG } from '@/config/theme';
import { useIntro } from '@/context/IntroContext';
import type { PortfolioDataType } from '@/context/PortfolioContext';

interface HeroSectionProps {
  portfolioData: PortfolioDataType;
  resumeSummary: string;
  scrollTo: (target: string | number | HTMLElement, options?: { offset?: number; duration?: number }) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  portfolioData,
  resumeSummary,
  scrollTo,
}) => {
  const { introDone } = useIntro();
  // Sanitize & render name once: first name in sans, last name in italic serif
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

  return (
    <section
      id="hero"
      className="relative min-h-[100dvh] w-full max-w-6xl mx-auto px-5 md:px-10 pt-24 sm:pt-28 pb-10 flex flex-col justify-between overflow-x-clip"
    >
      {/* Row 1: Top Tagline */}
      <div className="w-full flex items-center justify-between border-b border-white/10 pb-4 z-10">
        <div className="font-mono text-[11px] text-zinc-400 tracking-[0.2em] uppercase flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#FF7A1A]" />
          ENGINEER. BUILDER. FULL STACK.
        </div>
        <div className="hidden sm:block font-mono text-[11px] text-zinc-500 tracking-[0.25em] uppercase">
          MAHARASHTRA, INDIA • OPEN FOR ROLES
        </div>
      </div>

      {/* Row 2: Main Grid Row */}
      <div className="w-full flex-1 flex items-center py-8 md:py-12 z-10">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
          {/* Left Column: Role, Single Name (Sans + Italic Serif), Summary, Tech Pills, & High-Contrast CTAs */}
          <div className="order-2 lg:order-1 lg:col-span-7 flex flex-col items-start text-left p-5 sm:p-7 rounded-2xl bg-black/50 backdrop-blur-md border border-white/10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#FF7A1A]/40 bg-[#FF7A1A]/10 font-mono text-[11px] text-[#FF7A1A] mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF7A1A]" />
              <span>OPEN TO SOFTWARE ENGINEERING ROLES</span>
            </div>

            {/* Name rendered ONCE: First name in Sans, Last name in Italic Serif */}
            <h1
              className="text-white tracking-tight mb-4 leading-[1.05]"
              style={{ fontSize: 'clamp(2.5rem, 6vw, 4.75rem)' }}
            >
              <span className="font-sans font-bold">{firstName} </span>
              <span className="font-editorial italic font-normal text-[#FF7A1A]">{lastName}</span>
            </h1>

            {/* Role Line */}
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs sm:text-sm text-zinc-300 uppercase tracking-widest mb-4">
              <span className="w-2 h-2 bg-[#FF7A1A] shrink-0" />
              <span className="text-white font-semibold">
                {portfolioData.hero.role || 'Full Stack Developer'}
              </span>
              <span className="text-zinc-400">• B.Tech Computer Science</span>
            </div>

            {/* Summary Paragraph */}
            <p className="text-zinc-300 text-[15px] sm:text-base leading-[1.6] font-sans max-w-xl mb-6">
              {portfolioData.hero.description || resumeSummary}
            </p>

            {/* Tech Stack Pills */}
            <div className="flex flex-wrap gap-2 mb-7">
              {portfolioData.hero.heroStack?.map((tech) => (
                <span
                  key={tech}
                  className="font-mono text-xs border border-white/15 bg-white/[0.05] text-zinc-200 px-3 py-1.5 rounded"
                >
                  {tech}
                </span>
              ))}
            </div>

            {/* High-Contrast Action CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
              <Link
                to="/contact"
                className="min-h-[46px] px-7 rounded-full bg-[#FF7A1A] text-black font-mono text-xs tracking-wider uppercase font-bold hover:bg-[#ff8f3d] transition-colors flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(255,122,26,0.35)] w-full sm:w-auto"
              >
                <span>Hire me</span>
                <span>↗</span>
              </Link>

              {portfolioData.resume.exists && (
                <Link
                  to="/resume"
                  className="min-h-[46px] px-7 rounded-full border border-white/30 bg-black/50 text-white font-mono text-xs tracking-wider uppercase font-semibold hover:border-[#FF7A1A] hover:text-[#FF7A1A] transition-colors flex items-center justify-center gap-2 w-full sm:w-auto"
                >
                  <FileText size={15} className="shrink-0" />
                  <span>View CV</span>
                </Link>
              )}
            </div>

            {/* Location & Social Links */}
            <div className="mt-7 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between sm:justify-start gap-4 sm:gap-6 w-full">
              <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono">
                <span className="text-[#FF7A1A]">📍</span>
                <span>{portfolioData.experience[0]?.location || 'Ambajogai, Maharashtra'}</span>
              </div>
              <SocialLinks />
            </div>
          </div>

          {/* Right Column: Studio Cutout Portrait with Floating Corner ID Card Badge */}
          <div className="order-1 lg:order-2 lg:col-span-5 flex justify-center lg:justify-end relative">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 24 }}
              animate={introDone ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.92, y: 24 }}
              transition={{ duration: 0.9, ease: THEME_CONFIG.motion.ease, delay: 0.15 }}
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
                transition={{ duration: 0.8, ease: THEME_CONFIG.motion.ease, delay: 0.55 }}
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
        </div>
      </div>

      {/* Row 3: Bottom Scroll Indicator */}
      <div className="w-full flex items-center justify-between mt-6 pt-5 border-t border-white/10 font-mono text-[11px] text-zinc-400 uppercase tracking-[0.2em] z-20">
        <a
          href="#about"
          onClick={(e) => {
            e.preventDefault();
            scrollTo('#about', { offset: -96, duration: 1.1 });
          }}
          className="flex items-center gap-2 hover:text-white transition-colors"
        >
          <span className="w-2 h-2 rounded-full bg-[#FF7A1A] animate-pulse mr-1" />
          SCROLL TO DISCOVER ↓
        </a>

        <div className="hidden md:block text-zinc-500">BUILDING & SHIPPING SINCE 2021</div>
      </div>
    </section>
  );
};
