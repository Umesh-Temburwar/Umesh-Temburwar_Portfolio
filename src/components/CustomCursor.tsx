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
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    let mouseX = -200;
    let mouseY = -200;
    let ringX = -200;
    let ringY = -200;
    let rafId: number;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      mouseX = e.clientX;
      mouseY = e.clientY;
      setVisible(true);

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

    const onLeave = () => {
      setVisible(false);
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
    document.documentElement.addEventListener('mouseleave', onLeave);
    window.addEventListener('blur', onLeave);
    rafId = requestAnimationFrame(animateRing);

    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('blur', onLeave);
      cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  if (!enabled) return null;

  const ringSize = cursorMode === 'project' ? 54 : cursorMode === 'pointer' ? 40 : 28;

  return (
    <div
      className={`fixed inset-0 pointer-events-none z-[90] hidden md:block transition-opacity duration-200 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
      aria-hidden="true"
    >
      {/* Inner sharp accent dot */}
      <div
        ref={dotRef}
        className="fixed top-0 left-0 -ml-1 -mt-1 w-2 h-2 rounded-full will-change-transform"
        style={{ backgroundColor: 'var(--theme-accent, ' + THEME_CONFIG.colors.accent + ')' }}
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
              ? 'rgba(var(--theme-accent-rgb, 255, 122, 26), 0.45)'
              : 'rgba(var(--theme-accent-rgb, 255, 122, 26), 0.9)',
          backgroundColor:
            cursorMode === 'project'
              ? 'rgba(var(--theme-accent-rgb, 255, 122, 26), 0.08)'
              : 'transparent',
        }}
      />
    </div>
  );
};
