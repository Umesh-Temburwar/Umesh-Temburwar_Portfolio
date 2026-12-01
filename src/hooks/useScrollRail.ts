import { useEffect, useRef } from 'react';

/**
 * Shared mutable scroll state for 60fps 3D camera rail, pointer parallax,
 * and scroll velocity effects without triggering React re-renders.
 */
export const scrollRailState = {
  progress: 0,
  scrollY: 0,
  velocity: 0,
  pointerX: 0,
  pointerY: 0,
};

/**
 * Tracks pointer coordinates for background parallax (scroll progress & velocity
 * are updated in lockstep by the single Lenis + GSAP RAF loop in SmoothScrollContext).
 */
export function useScrollRailTracker(enabled = true) {
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const updateScrollFallback = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY || window.pageYOffset || 0;
      scrollRailState.scrollY = y;
      scrollRailState.progress = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
    };

    const onScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = requestAnimationFrame(() => {
        updateScrollFallback();
        rafRef.current = null;
      });
    };

    const onPointerMove = (e: PointerEvent) => {
      scrollRailState.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      scrollRailState.pointerY = -((e.clientY / window.innerHeight) * 2 - 1);
    };

    updateScrollFallback();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [enabled]);
}
