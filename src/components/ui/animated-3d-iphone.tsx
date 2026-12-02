import React, { useEffect, useState } from 'react';

interface Iphone18ProProps {
  screenContent?: React.ReactNode;
  screenRef?: React.Ref<HTMLDivElement>;
  frameRef?: React.Ref<HTMLDivElement>;
  shadowRef?: React.Ref<HTMLDivElement>;
  bezelUrl?: string | null;
}

function formatIosTime(date: Date): string {
  const rawHours = date.getHours();
  const hours = rawHours % 12 || 12;
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * 3D Apple iPhone Pro Titanium Chassis for mobile intro:
 * - Front: Edge-to-edge OLED display, Dynamic Island, live real-time iOS clock, Home Indicator
 * - Back: Frosted titanium matte glass, polished Apple logo, squircle triple-lens Pro camera plateau
 * - Sides: 3D extruded titanium rails with antenna bands & hardware buttons
 */
export const Iphone18Pro: React.FC<Iphone18ProProps> = ({
  screenContent,
  screenRef,
  frameRef,
  shadowRef,
  bezelUrl,
}) => {
  const [probedBezel, setProbedBezel] = useState<string | null>(null);
  const [liveTime, setLiveTime] = useState(() => formatIosTime(new Date()));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLiveTime(formatIosTime(new Date()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (bezelUrl !== undefined) return;
    let active = true;
    fetch('/bezels/iphone-18-pro.png', { method: 'HEAD' })
      .then((res) => {
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (active && res.ok && ct.startsWith('image/')) {
          setProbedBezel('/bezels/iphone-18-pro.png');
        }
      })
      .catch(() => {
        // Ignore missing optional bezel asset
      });
    return () => {
      active = false;
    };
  }, [bezelUrl]);

  const activeBezel = bezelUrl !== undefined ? bezelUrl : probedBezel;

  return (
    <div className="relative w-full aspect-[9/19.5]" style={{ transformStyle: 'preserve-3d' }}>
      <div
        ref={frameRef}
        className="absolute inset-0"
        style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
      >
        {/* FRONT FACE (Edge-to-Edge OLED Screen + Dynamic Island + Live Clock) */}
        <div
          className="absolute inset-0 rounded-[46px] bg-gradient-to-b from-[#52525b] via-[#27272a] to-[#3f3f46] p-[3px] shadow-[0_30px_70px_rgba(0,0,0,0.85),0_0_24px_rgba(255,106,0,0.14)] ring-1 ring-white/20"
          style={{
            transform: 'translateZ(6px)',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          {/* Titanium Side Hardware Buttons */}
          <div className="absolute -left-[3px] top-[18%] w-[3px] h-4 rounded-l bg-[#63636e]" />
          <div className="absolute -left-[3px] top-[25%] w-[3px] h-10 rounded-l bg-[#63636e]" />
          <div className="absolute -left-[3px] top-[34%] w-[3px] h-10 rounded-l bg-[#63636e]" />
          <div className="absolute -right-[3px] top-[27%] w-[3px] h-14 rounded-r bg-[#63636e]" />
          <div className="absolute -right-[3px] top-[56%] w-[3px] h-9 rounded-r bg-[#63636e]" />

          {/* Ultra-Slim Glossy Black Glass Bezel */}
          <div className="w-full h-full rounded-[43px] bg-[#030304] p-[4px] relative overflow-hidden">
            <div
              ref={screenRef}
              className="w-full h-full rounded-[39px] bg-[#0a0a0a] overflow-hidden relative"
            >
              {/* iOS Status Bar (Real-Time Clock) + Dynamic Island */}
              <div className="absolute top-2.5 left-0 right-0 z-40 px-5 flex items-center justify-between pointer-events-none">
                <span className="font-sans text-[10px] font-semibold text-white/95 tracking-tight tabular-nums">
                  {liveTime}
                </span>

                {/* Dynamic Island */}
                <div className="w-[70px] h-[18px] rounded-full bg-black border border-white/10 flex items-center justify-end px-1.5 shadow-inner">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0d1526] ring-1 ring-white/15 flex items-center justify-center">
                    <span className="w-1 h-1 rounded-full bg-[#3b82f6]/50" />
                  </span>
                </div>

                {/* Signal + 5G + Battery */}
                <div className="flex items-center gap-1">
                  <span className="text-[8px] font-sans font-semibold text-white/85">5G</span>
                  <div className="w-4 h-2 rounded-[2px] border border-white/60 p-[1px] flex items-center">
                    <div className="w-full h-full bg-white/90 rounded-[1px]" />
                  </div>
                </div>
              </div>

              {screenContent}

              {/* Home Indicator */}
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-40 w-24 h-1 rounded-full bg-white/35 pointer-events-none" />

              {activeBezel ? (
                <img
                  src={activeBezel}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none z-50"
                />
              ) : null}
            </div>
          </div>
        </div>

        {/* 3D TITANIUM SIDE RAILS WITH ANTENNA BANDS */}
        <div
          className="absolute top-[30px] bottom-[30px] left-0 w-[12px] bg-gradient-to-r from-[#27272a] via-[#62626d] to-[#27272a]"
          style={{ transform: 'translateX(-6px) rotateY(-90deg)' }}
        >
          <div className="absolute top-8 left-0 right-0 h-[2px] bg-black/50" />
          <div className="absolute bottom-8 left-0 right-0 h-[2px] bg-black/50" />
        </div>
        <div
          className="absolute top-[30px] bottom-[30px] right-0 w-[12px] bg-gradient-to-r from-[#27272a] via-[#62626d] to-[#27272a]"
          style={{ transform: 'translateX(6px) rotateY(90deg)' }}
        >
          <div className="absolute top-8 left-0 right-0 h-[2px] bg-black/50" />
          <div className="absolute bottom-8 left-0 right-0 h-[2px] bg-black/50" />
        </div>

        {/* BACK FACE (Apple Pro Frosted Titanium Glass + Squircle Triple Camera) */}
        <div
          className="absolute inset-0 rounded-[46px] bg-gradient-to-br from-[#3e3e46] via-[#1c1c21] to-[#2e2e35] p-[3px] shadow-[0_30px_70px_rgba(0,0,0,0.85),0_0_24px_rgba(255,106,0,0.12)] ring-1 ring-white/20"
          style={{
            transform: 'rotateY(180deg) translateZ(6px)',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          <div className="w-full h-full rounded-[43px] bg-gradient-to-b from-[#23232a] via-[#18181d] to-[#1e1e24] relative overflow-hidden p-3.5 border border-white/10">
            {/* Frosted Matte Glass Specular Sheen */}
            <div
              className="absolute inset-0 pointer-events-none opacity-60"
              style={{
                background:
                  'linear-gradient(135deg, rgba(255,255,255,0.14) 0%, transparent 40%, rgba(255,255,255,0.05) 100%)',
              }}
            />

            {/* Iconic Apple Pro Squircle Camera Plateau (Top-Left) */}
            <div className="relative z-10 w-[110px] h-[110px] rounded-[28px] bg-[#1a1a20]/95 border border-white/20 p-2 shadow-[0_10px_24px_rgba(0,0,0,0.75),inset_0_1px_1px_rgba(255,255,255,0.15)]">
              {/* Top-Left Lens */}
              <div className="absolute top-2.5 left-2.5 w-10 h-10 rounded-full bg-gradient-to-b from-[#2f2f37] to-[#0b0b0e] p-[2px] shadow-md">
                <div className="w-full h-full rounded-full bg-[#060608] border border-white/15 flex items-center justify-center">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-[#060a14] via-[#1d3566] to-[#0b1324] border border-white/20 flex items-center justify-center relative">
                    <span className="w-2 h-2 rounded-full bg-[#02040a] ring-1 ring-[#60a5fa]/40" />
                    <span className="absolute top-1 left-1.5 w-1 h-1 rounded-full bg-white/45" />
                  </div>
                </div>
              </div>

              {/* Bottom-Left Lens */}
              <div className="absolute bottom-2.5 left-2.5 w-10 h-10 rounded-full bg-gradient-to-b from-[#2f2f37] to-[#0b0b0e] p-[2px] shadow-md">
                <div className="w-full h-full rounded-full bg-[#060608] border border-white/15 flex items-center justify-center">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-[#060a14] via-[#192b52] to-[#0b1324] border border-white/20 flex items-center justify-center relative">
                    <span className="w-2 h-2 rounded-full bg-[#02040a] ring-1 ring-[#60a5fa]/40" />
                    <span className="absolute top-1 left-1.5 w-1 h-1 rounded-full bg-white/45" />
                  </div>
                </div>
              </div>

              {/* Center-Right Lens */}
              <div className="absolute top-1/2 -translate-y-1/2 right-2.5 w-10 h-10 rounded-full bg-gradient-to-b from-[#2f2f37] to-[#0b0b0e] p-[2px] shadow-md">
                <div className="w-full h-full rounded-full bg-[#060608] border border-white/15 flex items-center justify-center">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-[#060a14] via-[#1c305c] to-[#0b1324] border border-white/20 flex items-center justify-center relative">
                    <span className="w-2 h-2 rounded-full bg-[#02040a] ring-1 ring-[#60a5fa]/40" />
                    <span className="absolute top-1 left-1.5 w-1 h-1 rounded-full bg-white/45" />
                  </div>
                </div>
              </div>

              {/* Adaptive True Tone Flash (Top-Right) */}
              <span className="absolute top-3 right-4 w-3.5 h-3.5 rounded-full bg-gradient-to-br from-[#fef9c3] via-[#fde68a] to-[#d97706] border border-white/30 shadow-[0_0_8px_rgba(251,191,36,0.4)]" />

              {/* LiDAR Scanner (Bottom-Right) */}
              <span className="absolute bottom-3 right-4 w-3.5 h-3.5 rounded-full bg-[#050507] border border-white/20 shadow-inner" />

              {/* Rear Microphone */}
              <span className="absolute bottom-2 right-2 w-1 h-1 rounded-full bg-zinc-500" />
            </div>

            {/* Subtle MagSafe Alignment Ring */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border border-white/[0.06] pointer-events-none" />

            {/* Polished Chrome Apple Logo Centered on Back Glass */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 text-white/55">
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-10 h-10 drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]" aria-hidden="true">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.59.68-1.11 1.78-.97 2.84 1.04.08 2.09-.52 2.73-1.3z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Soft Contact Shadow */}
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
