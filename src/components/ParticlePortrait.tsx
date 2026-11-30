import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

interface ParticlePortraitProps {
  imageSrc?: string;
  className?: string;
}

export const ParticlePortrait: React.FC<ParticlePortraitProps> = ({
  imageSrc = '/umesh-cutout.png',
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Subtle interactive mouse tilt (desktop only, zero lag)
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 25, stiffness: 180 };
  const tiltX = useSpring(useTransform(mouseY, [-0.5, 0.5], [8, -8]), springConfig);
  const tiltY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-8, 8]), springConfig);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <motion.div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateX: tiltX,
        rotateY: tiltY,
        transformStyle: 'preserve-3d',
      }}
      className={`relative flex items-center justify-center select-none ${className}`}
    >
      {/* Ambient Radiant Glow Behind Portrait */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[110%] h-[110%] pointer-events-none rounded-full"
        style={{
          background: 'radial-gradient(circle at 50% 50%, rgba(245, 165, 36, 0.16) 0%, rgba(245, 165, 36, 0.03) 50%, transparent 70%)',
          filter: 'blur(30px)',
        }}
      />

      {/* Cyber Orbit Decorative Ring */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[92%] h-[92%] rounded-full border border-orange-500/25 pointer-events-none"
        style={{
          borderStyle: 'dashed',
          boxShadow: '0 0 35px rgba(245, 165, 36, 0.1), inset 0 0 20px rgba(245, 165, 36, 0.05)',
        }}
      />

      {/* Ground Ambient Shadow */}
      <div
        className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-[75%] h-10 rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.85) 0%, rgba(245, 165, 36, 0.12) 30%, transparent 70%)',
          filter: 'blur(8px)',
        }}
      />

      {/* Crystal-Clear Cutout Portrait Image (NO DOTS OVERLAY) */}
      <div className="relative z-10 w-full flex items-center justify-center">
        <img
          src={imageSrc}
          alt="Umesh Temburwar"
          decoding="async"
          className="w-full max-w-[500px] h-auto object-contain pointer-events-none drop-shadow-[0_20px_40px_rgba(0,0,0,0.95)] drop-shadow-[0_0_30px_rgba(245,165,36,0.18)] filter contrast-[1.06] brightness-[1.02]"
          style={{
            maskImage: 'linear-gradient(to bottom, black 0%, black 82%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 82%, transparent 100%)',
          }}
        />
      </div>

      {/* Floating Badge 1 (Top-Right): Full-Stack Architect */}
      <div className="absolute -top-3 -right-2 sm:-right-4 z-30 pointer-events-none">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0c0e12]/92 border border-orange-500/40 backdrop-blur-xl shadow-[0_12px_28px_rgba(0,0,0,0.9),0_0_20px_rgba(245,165,36,0.2)] font-mono text-[11px] text-white">
          <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
          <span className="tracking-wide font-medium">Full-Stack Architect</span>
          <span className="text-[9px] uppercase tracking-wider text-orange-400 bg-orange-500/15 border border-orange-500/30 px-1.5 py-0.5 rounded font-bold">
            PRO
          </span>
        </div>
      </div>

      {/* Floating Badge 2 (Mid-Left): Tech Stack */}
      <div className="hidden sm:flex items-center gap-2.5 absolute top-[42%] -left-4 sm:-left-6 -translate-y-1/2 z-30 pointer-events-none px-3.5 py-2 rounded-xl bg-[#0c0e12]/92 border border-white/15 backdrop-blur-xl shadow-[0_14px_32px_rgba(0,0,0,0.9),0_0_22px_rgba(245,165,36,0.18)] font-mono text-[11px]">
        <span className="text-orange-400 text-sm animate-pulse">⚛</span>
        <div className="flex flex-col text-left">
          <span className="text-white font-medium leading-tight">React · Node · Supabase</span>
          <span className="text-[10px] text-zinc-400 font-mono">Real-time Architecture</span>
        </div>
      </div>
    </motion.div>
  );
};
