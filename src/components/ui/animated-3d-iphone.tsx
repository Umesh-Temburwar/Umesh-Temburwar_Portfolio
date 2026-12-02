import React from 'react';

interface Iphone18ProProps {
  screenContent?: React.ReactNode;
  screenRef?: React.Ref<HTMLDivElement>;
  frameRef?: React.Ref<HTMLDivElement>;
  shadowRef?: React.Ref<HTMLDivElement>;
}

/**
 * True 3D iPhone 18 Pro titanium chassis with front OLED display,
 * extruded 3D side rails, and rear Pro triple-camera bar.
 * GPU-composited transforms and opacity only.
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
        {/* FRONT FACE (OLED Screen + Dynamic Island) */}
        <div
          className="absolute inset-0 rounded-[44px] bg-gradient-to-b from-[#3f3f46] via-[#1c1c21] to-[#2e2e35] p-[3px] shadow-[0_30px_70px_rgba(0,0,0,0.85),0_0_32px_rgba(255,106,0,0.14)]"
          style={{
            transform: 'translateZ(6px)',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          {/* Side Hardware Buttons */}
          <div className="absolute -left-[3px] top-[22%] w-[3px] h-7 rounded-l bg-[#52525b]" />
          <div className="absolute -left-[3px] top-[32%] w-[3px] h-11 rounded-l bg-[#52525b]" />
          <div className="absolute -left-[3px] top-[42%] w-[3px] h-11 rounded-l bg-[#52525b]" />
          <div className="absolute -right-[3px] top-[30%] w-[3px] h-14 rounded-r bg-[#52525b]" />

          {/* Inner Dark Glass Bezel */}
          <div className="w-full h-full rounded-[41px] bg-[#050506] p-[7px] relative overflow-hidden">
            <div
              ref={screenRef}
              className="w-full h-full rounded-[34px] bg-[#0a0a0a] overflow-hidden relative"
            >
              {/* Dynamic Island */}
              <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-40 w-[76px] h-[20px] rounded-full bg-black border border-white/10 flex items-center justify-end px-2 shadow-inner">
                <span className="w-2 h-2 rounded-full bg-[#151822] ring-1 ring-white/10" />
              </div>

              {screenContent}

              {/* Home Indicator */}
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-40 w-24 h-1 rounded-full bg-white/30" />
            </div>
          </div>
        </div>

        {/* 3D TITANIUM SIDE RAILS (12px depth between front +6px and back -6px) */}
        <div
          className="absolute top-[28px] bottom-[28px] left-0 w-[12px] bg-gradient-to-r from-[#27272a] via-[#52525b] to-[#27272a]"
          style={{ transform: 'translateX(-6px) rotateY(-90deg)' }}
        />
        <div
          className="absolute top-[28px] bottom-[28px] right-0 w-[12px] bg-gradient-to-r from-[#27272a] via-[#52525b] to-[#27272a]"
          style={{ transform: 'translateX(6px) rotateY(90deg)' }}
        />

        {/* BACK FACE (iPhone 18 Pro Titanium Back Glass + Triple-Camera Plateau) */}
        <div
          className="absolute inset-0 rounded-[44px] bg-gradient-to-br from-[#2a2a30] via-[#151519] to-[#232329] p-[3px] shadow-[0_30px_70px_rgba(0,0,0,0.85),0_0_28px_rgba(255,106,0,0.12)]"
          style={{
            transform: 'rotateY(180deg) translateZ(6px)',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          <div className="w-full h-full rounded-[41px] bg-gradient-to-b from-[#1a1a20] via-[#111115] to-[#17171c] relative overflow-hidden p-4 flex flex-col justify-between border border-white/10">
            {/* Subtle Titanium Brushed Sheen */}
            <div
              className="absolute inset-0 pointer-events-none opacity-40"
              style={{
                background:
                  'linear-gradient(135deg, rgba(255,255,255,0.08) 0%, transparent 40%, rgba(255,106,0,0.06) 100%)',
              }}
            />

            {/* iPhone 18 Pro Full-Width Rear Camera Plateau */}
            <div className="relative z-10 w-full rounded-[24px] bg-[#0c0c0f]/95 border border-white/15 p-2.5 shadow-[0_10px_24px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.08)] flex items-center justify-between">
              {/* Triple Pro Camera Lenses */}
              <div className="grid grid-cols-2 gap-1.5">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className={`w-7 h-7 rounded-full bg-[#060608] border border-white/20 flex items-center justify-center shadow-inner ${
                      idx === 2 ? 'col-span-2 mx-auto -mt-1' : ''
                    }`}
                  >
                    <div className="w-4 h-4 rounded-full bg-gradient-to-tr from-[#090d16] via-[#1b2944] to-[#0f172a] border border-white/15 flex items-center justify-center">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#3b82f6]/50" />
                    </div>
                  </div>
                ))}
              </div>

              {/* LiDAR + True Tone Flash */}
              <div className="flex flex-col items-center justify-between h-14 py-0.5 pr-1">
                <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-[#fef3c7] to-[#f59e0b] border border-white/20 shadow-[0_0_8px_rgba(245,158,11,0.35)]" />
                <span className="w-3.5 h-3.5 rounded-full bg-[#050507] border border-white/15" />
              </div>
            </div>

            {/* Center Minimal Metallic Emblem */}
            <div className="relative z-10 flex flex-col items-center justify-center my-auto">
              <div className="w-11 h-11 rounded-full border border-white/10 bg-white/[0.03] flex items-center justify-center shadow-inner">
                <span className="font-editorial italic text-lg text-[#FF6A00]/90">UT</span>
              </div>
            </div>

            {/* Bottom Subtle Pro Titanium Mark */}
            <div className="relative z-10 text-center font-mono text-[8px] uppercase tracking-[0.28em] text-zinc-500">
              iPhone 18 Pro
            </div>
          </div>
        </div>
      </div>

      {/* Soft Floor Shadow (pure radial gradient, no expensive blur filter) */}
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
