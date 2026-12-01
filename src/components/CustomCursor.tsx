import React, { useEffect, useRef, useState } from 'react';
import { THEME_CONFIG } from '@/config/theme';

export const CustomCursor: React.FC = () => {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const [enabled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  });
  const [cursorMode, setCursorMode] = useState<'default' | 'pointer' | 'project'>('default');

  useEffect(() => {
    if (!enabled) return;

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let rafId: number;

    const onMove = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      }

      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-cursor="project"]')) {
        setCursorMode('project');
      } else if (target?.closest('a, button, [role="button"], input, textarea, select')) {
        setCursorMode('pointer');
      } else {
        setCursorMode('default');
      }
    };

    const animateRing = () => {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      }
      rafId = requestAnimationFrame(animateRing);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    rafId = requestAnimationFrame(animateRing);

    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  if (!enabled) return null;

  const ringSize = cursorMode === 'project' ? 54 : cursorMode === 'pointer' ? 40 : 28;

  return (
    <div className="fixed inset-0 pointer-events-none z-[90] hidden md:block" aria-hidden="true">
      {/* Inner sharp orange dot */}
      <div
        ref={dotRef}
        className="fixed top-0 left-0 -ml-1 -mt-1 w-2 h-2 rounded-full will-change-transform"
        style={{ backgroundColor: THEME_CONFIG.colors.accent }}
      />
      {/* Trailing ring */}
      <div
        ref={ringRef}
        className="fixed top-0 left-0 rounded-full border will-change-transform transition-[width,height,margin,border-color,background-color] duration-200"
        style={{
          width: ringSize,
          height: ringSize,
          marginLeft: -ringSize / 2,
          marginTop: -ringSize / 2,
          borderColor:
            cursorMode === 'default'
              ? 'rgba(255, 122, 26, 0.45)'
              : 'rgba(255, 122, 26, 0.9)',
          backgroundColor:
            cursorMode === 'project' ? 'rgba(255, 122, 26, 0.08)' : 'transparent',
        }}
      />
    </div>
  );
};
