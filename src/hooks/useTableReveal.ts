import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MOTION_CONFIG } from '@/config/motion.config';

gsap.registerPlugin(ScrollTrigger);

export type TableRevealVariant =
  | 'default'
  | 'skills'
  | 'experience'
  | 'certifications'
  | 'stats'
  | 'projects';

export interface UseTableRevealOptions {
  variant?: TableRevealVariant;
  disabled?: boolean;
}

/**
 * Reusable GSAP + ScrollTrigger hook that animates semantic <table> elements
 * as well as non-<table> grids/lists marked with [data-animate="table"].
 */
export function useTableReveal(
  containerRef: RefObject<HTMLElement | null>,
  options: UseTableRevealOptions = {}
) {
  const { variant = 'default', disabled = false } = options;

  useEffect(() => {
    const root = containerRef.current;
    if (!root || disabled) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    const { duration, stagger, ease, triggerStart } = MOTION_CONFIG.tableReveal;

    const ctx = gsap.context(() => {
      if (prefersReducedMotion || isMobile) {
        const rows = Array.from(
          root.querySelectorAll<HTMLElement>('tbody tr, [data-table-row]')
        );
        const chips = Array.from(root.querySelectorAll<HTMLElement>('[data-table-chip]'));
        if (prefersReducedMotion) {
          gsap.fromTo(
            root,
            { opacity: 0 },
            {
              opacity: 1,
              duration: 0.2,
              ease: 'none',
              scrollTrigger: { trigger: root, start: triggerStart, once: true },
            }
          );
          return;
        }
        // Mobile: smooth vertical fade-up with zero horizontal shift or 3D rotation
        if (rows.length > 0) {
          gsap.fromTo(
            rows,
            { opacity: 0, y: 18 },
            {
              opacity: 1,
              y: 0,
              duration: 0.55,
              stagger: 0.05,
              ease,
              scrollTrigger: { trigger: root, start: 'top 90%', once: true },
            }
          );
        }
        if (chips.length > 0) {
          gsap.set(chips, { opacity: 1, scale: 1 });
        }
        return;
      }

      const borderEl = root.querySelector<HTMLElement>('[data-table-border]');
      const headerEl =
        root.querySelector<HTMLElement>('thead') ||
        root.querySelector<HTMLElement>('[data-table-header]');
      const rows = Array.from(
        root.querySelectorAll<HTMLElement>('tbody tr, [data-table-row]')
      );
      const chips = Array.from(root.querySelectorAll<HTMLElement>('[data-table-chip]'));
      const bars = Array.from(root.querySelectorAll<HTMLElement>('[data-table-bar]'));
      const counters = Array.from(root.querySelectorAll<HTMLElement>('[data-table-counter]'));

      // 1. Container entrance (fade + y:40 + rotateX:12 -> 0)
      gsap.fromTo(
        root,
        {
          opacity: 0,
          y: 40,
          rotateX: 12,
          transformPerspective: 1200,
          transformOrigin: 'center top',
        },
        {
          opacity: 1,
          y: 0,
          rotateX: 0,
          duration,
          ease,
          scrollTrigger: {
            trigger: root,
            start: triggerStart,
            once: false,
          },
        }
      );

      // Animated 1px orange edge border draw
      if (borderEl) {
        gsap.fromTo(
          borderEl,
          { scaleX: 0, opacity: 0.4 },
          {
            scaleX: 1,
            opacity: 1,
            duration: duration * 1.1,
            ease,
            transformOrigin: 'left center',
            scrollTrigger: {
              trigger: root,
              start: triggerStart,
              once: false,
            },
          }
        );
      }

      // 2. Header row mask reveal + letter-spacing
      if (headerEl) {
        gsap.fromTo(
          headerEl,
          { opacity: 0, y: -14, clipPath: 'inset(0 0 100% 0)' },
          {
            opacity: 1,
            y: 0,
            clipPath: 'inset(0 0 0% 0)',
            duration: duration * 0.8,
            ease,
            scrollTrigger: {
              trigger: root,
              start: triggerStart,
              once: false,
            },
          }
        );

        // Subtle header vs body scrub parallax (0.9x)
        gsap.to(headerEl, {
          yPercent: -6,
          ease: 'none',
          scrollTrigger: {
            trigger: root,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        });
      }

      // 3. Body rows: batch for > 8 rows, otherwise staggered entrance
      const getRowFromVars = (index: number): gsap.TweenVars => {
        if (variant === 'certifications') {
          return {
            opacity: 0,
            rotateX: -90,
            y: 20,
            transformPerspective: 1000,
            transformOrigin: 'top center',
          };
        }
        const dir = index % 2 === 0 ? -1 : 1;
        return {
          opacity: 0,
          x: dir * 30,
          rotateY: dir * -8,
          transformPerspective: 1000,
        };
      };

      const animateRowIn = (targets: HTMLElement[], useStagger = true) => {
        gsap.to(targets, {
          opacity: 1,
          x: 0,
          y: 0,
          rotateX: 0,
          rotateY: 0,
          duration,
          stagger: useStagger ? stagger : 0,
          ease,
          onComplete: () => {
            targets.forEach((row) => {
              if (!row.dataset.swept) {
                row.dataset.swept = 'true';
                row.classList.add('table-row-swept');
              }
            });
          },
        });
      };

      if (rows.length > 0) {
        rows.forEach((row, idx) => {
          gsap.set(row, getRowFromVars(idx));
        });

        if (rows.length > 8) {
          ScrollTrigger.batch(rows, {
            start: triggerStart,
            onEnter: (batch) => animateRowIn(batch as HTMLElement[], true),
            onEnterBack: (batch) => animateRowIn(batch as HTMLElement[], true),
          });
        } else {
          ScrollTrigger.create({
            trigger: root,
            start: triggerStart,
            once: false,
            onEnter: () => animateRowIn(rows, true),
            onEnterBack: () => animateRowIn(rows, true),
          });
        }
      }

      // 4. Chips / tags pop in (scale 0.85 -> 1, always visible once triggered)
      if (chips.length > 0) {
        gsap.fromTo(
          chips,
          { opacity: 0, scale: 0.85 },
          {
            opacity: 1,
            scale: 1,
            duration: 0.4,
            stagger: 0.015,
            ease,
            scrollTrigger: {
              trigger: root,
              start: 'top 92%',
              once: true,
            },
          }
        );
      }

      // 5. Skill-level bars fill from 0 to target width
      if (bars.length > 0) {
        bars.forEach((bar) => {
          const targetWidth = bar.dataset.tableBar || '100%';
          gsap.fromTo(
            bar,
            { scaleX: 0, transformOrigin: 'left center' },
            {
              scaleX: 1,
              width: targetWidth,
              duration: 0.9,
              ease,
              scrollTrigger: {
                trigger: bar,
                start: triggerStart,
                once: false,
              },
            }
          );
        });
      }

      // 6. Numbers / percentages count up
      if (counters.length > 0) {
        const counterTriggerStart = variant === 'stats' ? 'top 60%' : triggerStart;
        counters.forEach((el) => {
          const raw = el.dataset.tableCounter || el.textContent || '0';
          const match = raw.match(/^([^0-9]*)([0-9,.]+)(.*)$/);
          if (!match) return;
          const prefix = match[1];
          const numStr = match[2].replace(/,/g, '');
          const suffix = match[3];
          const targetVal = parseFloat(numStr);
          if (Number.isNaN(targetVal)) return;

          const hasComma = match[2].includes(',');
          const obj = { val: 0 };

          gsap.to(obj, {
            val: targetVal,
            duration: 1.1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: root,
              start: counterTriggerStart,
              once: true,
            },
            onUpdate: () => {
              const current = Math.round(obj.val);
              el.textContent = `${prefix}${hasComma ? current.toLocaleString() : current}${suffix}`;
            },
          });
        });
      }
    }, root);

    const onLoadRefresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', onLoadRefresh, { once: true });
    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => ScrollTrigger.refresh());
    }

    return () => {
      window.removeEventListener('load', onLoadRefresh);
      ctx.revert();
    };
  }, [containerRef, variant, disabled]);
}
