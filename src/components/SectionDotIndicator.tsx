import React from 'react';
import { MOTION_CONFIG } from '@/config/motion.config';
import { useSmoothScroll } from '@/context/SmoothScrollContext';

interface SectionDotIndicatorProps {
  activeSection: string;
  hiddenSectionIds?: string[];
}

/**
 * Simple right-side section dot navigation (<SideDots />).
 * Active dot is larger and orange (#FF6A00); label shows on hover/active.
 * Hidden on mobile (< 1024px) where the navbar menu is used.
 */
export const SectionDotIndicator: React.FC<SectionDotIndicatorProps> = ({
  activeSection,
  hiddenSectionIds = [],
}) => {
  const { scrollTo } = useSmoothScroll();
  const visibleSections = MOTION_CONFIG.cameraRail.filter(
    (s) => !hiddenSectionIds.includes(s.id)
  );

  return (
    <nav
      aria-label="Section progress indicator"
      className="fixed right-4 top-1/2 -translate-y-1/2 z-40 hidden lg:flex flex-col items-end gap-3.5 pointer-events-auto"
    >
      {visibleSections.map((section) => {
        const isActive = activeSection === section.id;
        return (
          <button
            key={section.id}
            type="button"
            onClick={() =>
              section.id === 'hero'
                ? scrollTo(0, { duration: 1.1 })
                : scrollTo(`#${section.id}`, { offset: -96, duration: 1.1 })
            }
            aria-label={`Jump to ${section.label}`}
            aria-current={isActive ? 'true' : undefined}
            className="group flex items-center gap-2.5 py-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] rounded-full px-1"
          >
            <span
              className={`font-mono text-[10px] uppercase tracking-widest transition-all duration-300 ${
                isActive
                  ? 'opacity-100 text-[#FF6A00] translate-x-0'
                  : 'opacity-0 group-hover:opacity-100 text-zinc-400 translate-x-1 group-hover:translate-x-0'
              }`}
            >
              {section.label}
            </span>
            <span
              className={`block rounded-full transition-all duration-300 ${
                isActive
                  ? 'w-3 h-3 bg-[#FF6A00]'
                  : 'w-1.5 h-1.5 bg-white/20'
              }`}
              style={
                isActive
                  ? { boxShadow: '0 0 10px var(--theme-accent-glow)' }
                  : undefined
              }
            />
          </button>
        );
      })}
    </nav>
  );
};
