import { useEffect, useRef } from 'react';

/**
 * Shared mutable scroll state for 60fps 3D camera rail & pointer parallax
 * without triggering React re-renders on every scroll/mouse frame.
 */
export const scrollRailState = {
  progress: 0,
  scrollY: 0,
  pointerX: 0,
  pointerY: 0,
};

/**
 * Subscribes to window scroll + pointer coordinates and writes
 * normalized [0..1] scroll progress & [-1..1] pointer coordinates into `scrollRailState`.
 */
export function useScrollRailTracker(enabled = true) {
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const updateScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY || window.pageYOffset || 0;
      scrollRailState.scrollY = y;
      scrollRailState.progress = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
    };

    const onScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = requestAnimationFrame(() => {
        updateScroll();
        rafRef.current = null;
      });
    };

    const onPointerMove = (e: PointerEvent) => {
      scrollRailState.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      scrollRailState.pointerY = -((e.clientY / window.innerHeight) * 2 - 1);
    };

    updateScroll();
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
