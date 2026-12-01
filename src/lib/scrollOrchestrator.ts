import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MOTION_CONFIG } from '@/config/motion.config';
import { scrollRailState } from '@/hooks/useScrollRail';

gsap.registerPlugin(ScrollTrigger);

const SECTION_IDS = [
  'about',
  'skills',
  'projects',
  'experience',
  'education',
  'certifications',
  'contact',
] as const;

/**
 * Registers a single coordinated GSAP ScrollTrigger sequence across all
 * portfolio sections, ensuring clean enter/exit order, fast-scroll completion,
 * reduced-motion compliance, and full cleanup on unmount.
 */
export function initSectionScrollOrchestrator(rootEl: HTMLElement | null): () => void {
  if (!rootEl) return () => {};

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.matchMedia('(max-width: 768px)').matches;
  const { fast, medium } = MOTION_CONFIG.durations;
  const ease = MOTION_CONFIG.easings.gsapTrigger;

  const ctx = gsap.context(() => {
    SECTION_IDS.forEach((id, idx) => {
      const section = rootEl.querySelector<HTMLElement>(`#${id}`);
      if (!section) return;

      if (prefersReducedMotion) {
        gsap.fromTo(
          section,
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.2,
            ease: 'none',
            scrollTrigger: {
              id: `section-${id}-reduced`,
              trigger: section,
              start: 'top 85%',
              once: true,
            },
          }
        );
        return;
      }

      const headerNum = section.querySelector<HTMLElement>('[data-section-num]');
      const heading = section.querySelector<HTMLElement>('h2');
      const subtitle = section.querySelector<HTMLElement>('[data-section-sub]');

      const tl = gsap.timeline({
        paused: true,
        defaults: { ease },
      });

      if (headerNum) {
        tl.fromTo(headerNum, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.25 }, 0);
      }
      if (heading) {
        tl.fromTo(
          heading,
          { opacity: 0, y: 22, clipPath: 'inset(0 0 100% 0)' },
          { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)', duration: fast },
          0.08
        );
      }
      if (subtitle) {
        tl.fromTo(subtitle, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: medium * 0.65 }, 0.22);
      }

      ScrollTrigger.create({
        id: `section-seq-${idx}-${id}`,
        trigger: section,
        start: 'top 82%',
        toggleActions: 'play none none reverse',
        animation: tl,
        onEnter: () => {
          // Fast-scroll skip to end state so user never waits for slow catch-up
          if (Math.abs(scrollRailState.velocity) > 35 || isMobile) {
            tl.progress(1);
          }
        },
      });
    });

    ScrollTrigger.sort();
  }, rootEl);

  const refresh = () => ScrollTrigger.refresh();
  window.addEventListener('load', refresh, { once: true });
  if (document.fonts?.ready) {
    void document.fonts.ready.then(refresh);
  }

  return () => {
    window.removeEventListener('load', refresh);
    ctx.revert();
  };
}
