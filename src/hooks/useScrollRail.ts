import { useEffect } from 'react';

/**
 * Shared mutable scroll state for 60fps 3D camera rail, pointer parallax,
 * and scroll velocity effects without triggering React re-renders.
 * Scroll values are written by SmoothScrollContext's single Lenis+GSAP RAF loop.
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
  useEffect(() => {
    if (!enabled) return;

    const onPointerMove = (e: PointerEvent) => {
      scrollRailState.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      scrollRailState.pointerY = -((e.clientY / window.innerHeight) * 2 - 1);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [enabled]);
}
