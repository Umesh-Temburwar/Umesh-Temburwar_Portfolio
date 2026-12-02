import React from 'react';

interface Iphone18ProProps {
  screenContent?: React.ReactNode;
  screenRef?: React.Ref<HTMLDivElement>;
  frameRef?: React.Ref<HTMLDivElement>;
  shadowRef?: React.Ref<HTMLDivElement>;
}

/**
 * Authentic Apple iPhone Pro 3D titanium chassis:
 * - Front: Edge-to-edge OLED display with Dynamic Island & Home Indicator
 * - Back: Matte frosted titanium glass, Apple logo, and iconic squircle triple-lens camera module
 * - Sides: 3D extruded titanium rails
 */
export const Iphone18Pro: React.FC<Iphone18ProProps> = ({
  screenContent,
  screenRef,
  frameRef,
  shadowRef,
}) => {
  return (
    <div className="relative w-full aspect-[9/19.5]" style={{ transformStyle: 'preserve-3d' }}>
      <div
        ref={frameRef}
        className="absolute inset-0"
        style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
      >
        {/* FRONT FACE (Edge-to-Edge OLED Screen + Dynamic Island) */}
        <div
          className="absolute inset-0 rounded-[44px] bg-gradient-to-b from-[#45454c] via-[#1c1c21] to-[#323238] p-[3px] shadow-[0_30px_70px_rgba(0,0,0,0.85),0_0_28px_rgba(255,106,0,0.12)]"
          style={{
            transform: 'translateZ(6px)',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          {/* Titanium Side Hardware Buttons (Action, Vol+, Vol-, Power/Camera Control) */}
          <div className="absolute -left-[3px] top-[18%] w-[3px] h-5 rounded-l bg-[#5a5a63]" />
          <div className="absolute -left-[3px] top-[26%] w-[3px] h-10 rounded-l bg-[#5a5a63]" />
          <div className="absolute -left-[3px] top-[35%] w-[3px] h-10 rounded-l bg-[#5a5a63]" />
          <div className="absolute -right-[3px] top-[28%] w-[3px] h-14 rounded-r bg-[#5a5a63]" />
          <div className="absolute -right-[3px] top-[56%] w-[3px] h-9 rounded-r bg-[#5a5a63]" />

          {/* Ultra-Slim Glossy Black Bezel */}
          <div className="w-full h-full rounded-[41px] bg-[#040405] p-[5px] relative overflow-hidden">
            <div
              ref={screenRef}
              className="w-full h-full rounded-[36px] bg-[#0a0a0a] overflow-hidden relative"
            >
              {/* Dynamic Island */}
              <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-40 w-[72px] h-[19px] rounded-full bg-black border border-white/10 flex items-center justify-end px-2 shadow-inner">
                <span className="w-2 h-2 rounded-full bg-[#131826] ring-1 ring-white/15" />
              </div>

              {screenContent}

              {/* Home Indicator */}
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-40 w-24 h-1 rounded-full bg-white/30" />
            </div>
          </div>
        </div>

        {/* 3D TITANIUM SIDE RAILS */}
        <div
          className="absolute top-[28px] bottom-[28px] left-0 w-[12px] bg-gradient-to-r from-[#27272a] via-[#5a5a63] to-[#27272a]"
          style={{ transform: 'translateX(-6px) rotateY(-90deg)' }}
        />
        <div
          className="absolute top-[28px] bottom-[28px] right-0 w-[12px] bg-gradient-to-r from-[#27272a] via-[#5a5a63] to-[#27272a]"
          style={{ transform: 'translateX(6px) rotateY(90deg)' }}
        />

        {/* BACK FACE (Original Apple Pro Frosted Titanium Glass + Squircle Triple Camera) */}
        <div
          className="absolute inset-0 rounded-[44px] bg-gradient-to-br from-[#34343b] via-[#17171b] to-[#28282e] p-[3px] shadow-[0_30px_70px_rgba(0,0,0,0.85),0_0_24px_rgba(255,106,0,0.1)]"
          style={{
            transform: 'rotateY(180deg) translateZ(6px)',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          <div className="w-full h-full rounded-[41px] bg-gradient-to-b from-[#1e1e24] via-[#141418] to-[#1a1a20] relative overflow-hidden p-3.5 border border-white/10">
            {/* Subtle Frosted Glass Sheen */}
            <div
              className="absolute inset-0 pointer-events-none opacity-45"
              style={{
                background:
                  'linear-gradient(135deg, rgba(255,255,255,0.09) 0%, transparent 42%, rgba(255,255,255,0.03) 100%)',
              }}
            />

            {/* Iconic Apple Pro Squircle Camera Bump (Top-Left) */}
            <div className="relative z-10 w-[108px] h-[108px] rounded-[26px] bg-[#16161b]/95 border border-white/15 p-2 shadow-[0_8px_20px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.1)]">
              {/* Top-Left Lens (Main 48MP) */}
              <div className="absolute top-2.5 left-2.5 w-10 h-10 rounded-full bg-[#070709] border-[2px] border-[#3a3a42] flex items-center justify-center shadow-inner">
                <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-[#070b14] via-[#1e2f52] to-[#0c1324] border border-white/15 flex items-center justify-center">
                  <span className="w-2 h-2 rounded-full bg-[#3b82f6]/45" />
                </div>
              </div>

              {/* Bottom-Left Lens (Ultra Wide) */}
              <div className="absolute bottom-2.5 left-2.5 w-10 h-10 rounded-full bg-[#070709] border-[2px] border-[#3a3a42] flex items-center justify-center shadow-inner">
                <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-[#070b14] via-[#1a2744] to-[#0c1324] border border-white/15 flex items-center justify-center">
                  <span className="w-2 h-2 rounded-full bg-[#60a5fa]/40" />
                </div>
              </div>

              {/* Center-Right Lens (Telephoto) */}
              <div className="absolute top-1/2 -translate-y-1/2 right-2.5 w-10 h-10 rounded-full bg-[#070709] border-[2px] border-[#3a3a42] flex items-center justify-center shadow-inner">
                <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-[#070b14] via-[#1b294a] to-[#0c1324] border border-white/15 flex items-center justify-center">
                  <span className="w-2 h-2 rounded-full bg-[#3b82f6]/45" />
                </div>
              </div>

              {/* True Tone Flash (Top-Right) */}
              <span className="absolute top-3 right-4 w-3.5 h-3.5 rounded-full bg-gradient-to-br from-[#fef3c7] to-[#f59e0b] border border-white/25 shadow-[0_0_6px_rgba(245,158,11,0.35)]" />

              {/* LiDAR Scanner (Bottom-Right) */}
              <span className="absolute bottom-3 right-4 w-3.5 h-3.5 rounded-full bg-[#040406] border border-white/15" />

              {/* Mic Pinhole */}
              <span className="absolute bottom-2 right-2 w-1 h-1 rounded-full bg-zinc-600" />
            </div>

            {/* Subtle MagSafe Alignment Ring */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border border-white/[0.04] pointer-events-none" />

            {/* Original Apple Logo Centered on Back Glass */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 text-white/35">
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-9 h-9 drop-shadow-sm" aria-hidden="true">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.59.68-1.11 1.78-.97 2.84 1.04.08 2.09-.52 2.73-1.3z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Soft Floor Shadow */}
      <div
        ref={shadowRef}
        className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-[80%] h-8 rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.35) 45%, transparent 75%)',
        }}
      />
    </div>
  );
};

export default Iphone18Pro;
