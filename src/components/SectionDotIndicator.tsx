import React from 'react';
import { MOTION_CONFIG } from '@/config/motion.config';
import { useSmoothScroll } from '@/context/SmoothScrollContext';

interface SectionDotIndicatorProps {
  activeSection: string;
  hiddenSectionIds?: string[];
}

export const SectionDotIndicator: React.FC<SectionDotIndicatorProps> = ({
  activeSection,
  hiddenSectionIds = [],
}) => {
  const { scrollTo } = useSmoothScroll();
  const hiddenSet = new Set(hiddenSectionIds);
  const visibleRail = MOTION_CONFIG.cameraRail.filter((section) => !hiddenSet.has(section.id));

  return (
    <nav
      aria-label="Section progress indicator"
      className="fixed right-4 xl:right-6 top-1/2 -translate-y-1/2 z-40 hidden lg:flex flex-col items-end gap-3 pointer-events-auto"
    >
      {visibleRail.map((section) => {
        const isActive = activeSection === section.id;
        return (
          <button
            key={section.id}
            type="button"
            onClick={() =>
              section.id === 'hero'
                ? scrollTo(0, { duration: 1.1 })
                : scrollTo(`#${section.id}`, { offset: -70, duration: 1.1 })
            }
            aria-label={`Jump to ${section.label}`}
            aria-current={isActive ? 'true' : undefined}
            className="group flex items-center gap-2.5 py-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A1A] rounded-full px-1"
          >
            <span
              className={`font-mono text-[10px] uppercase tracking-widest transition-all duration-300 ${
                isActive
                  ? 'opacity-100 text-[#FF7A1A] translate-x-0'
                  : 'opacity-0 group-hover:opacity-100 text-zinc-400 translate-x-1 group-hover:translate-x-0'
              }`}
            >
              {section.label}
            </span>
            <span
              className={`block rounded-full transition-all duration-300 ${
                isActive
                  ? 'w-2.5 h-2.5 bg-[#FF7A1A] shadow-[0_0_10px_rgba(255,122,26,0.6)] scale-110'
                  : 'w-1.5 h-1.5 bg-white/25 group-hover:bg-white/70'
              }`}
            />
          </button>
        );
      })}
    </nav>
  );
};
