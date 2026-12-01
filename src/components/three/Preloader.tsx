import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { THEME_CONFIG } from '@/config/theme';

interface PreloaderProps {
  onComplete?: () => void;
}

export const Preloader: React.FC<PreloaderProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let rafId: number;
    const start = performance.now();
    const duration = 650; // Crisp, non-blocking branded intro

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);

      if (pct < 100) {
        rafId = requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          setVisible(false);
          onComplete?.();
        }, 180);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.55, ease: THEME_CONFIG.motion.ease } }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0A0A0B] text-[#EDEDED] select-none pointer-events-none"
          aria-hidden="true"
        >
          <div className="flex flex-col items-center gap-5 px-6">
            <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.28em] text-[#8A8F98]">
              <span className="w-2 h-2 rounded-full bg-[#FF7A1A] animate-pulse" />
              <span>UMESH TEMBURWAR</span>
            </div>

            <div className="font-serif italic text-5xl sm:text-6xl tracking-tight text-white tabular-nums">
              {progress}
              <span className="text-[#FF7A1A]">%</span>
            </div>

            <div className="w-48 h-[1px] bg-white/10 overflow-hidden rounded-full">
              <div
                className="h-full bg-[#FF7A1A] transition-all duration-75"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
