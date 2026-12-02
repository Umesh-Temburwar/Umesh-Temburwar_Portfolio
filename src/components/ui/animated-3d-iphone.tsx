import React, { useEffect, useState } from 'react';

interface Iphone18ProProps {
  screenContent?: React.ReactNode;
  screenRef?: React.Ref<HTMLDivElement>;
  frameRef?: React.Ref<HTMLDivElement>;
  shadowRef?: React.Ref<HTMLDivElement>;
  bezelUrl?: string | null;
}

/**
 * @deprecated Hand-drawn CSS chassis has been removed.
 * Renders the live OLED display framed by the official transparent bezel PNG
 * (`/bezels/iphone-18-pro.png`) when present, or a clean minimal OLED glass surface
 * without hand-drawn hardware buttons, side rails, or camera bumps.
 */
export const Iphone18Pro: React.FC<Iphone18ProProps> = ({
  screenContent,
  screenRef,
  frameRef,
  shadowRef,
  bezelUrl,
}) => {
  const [probedBezel, setProbedBezel] = useState<string | null>(null);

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
        // Ignore missing bezel asset
      });
    return () => {
      active = false;
    };
  }, [bezelUrl]);

  const activeBezel = bezelUrl !== undefined ? bezelUrl : probedBezel;

  return (
    <div className="relative w-full aspect-[715/1496]">
      <div
        ref={frameRef}
        className="absolute inset-0"
        style={{ willChange: 'transform' }}
      >
        {/* Crisp Edge-to-Edge OLED Viewport */}
        <div
          ref={screenRef}
          className="w-full h-full rounded-[38px] bg-[#0a0a0a] overflow-hidden relative shadow-[0_28px_68px_rgba(0,0,0,0.85),0_0_28px_rgba(255,106,0,0.14)] ring-1 ring-white/15"
        >
          {/* Minimal OLED Status Row + Dynamic Island */}
          <div className="absolute top-2.5 left-0 right-0 z-40 px-5 flex items-center justify-between pointer-events-none">
            <span className="font-sans text-[9px] font-semibold text-white/90 tracking-tight">
              9:41
            </span>
            <div className="w-[68px] h-[17px] rounded-full bg-black border border-white/10" />
            <div className="flex items-center gap-1">
              <span className="text-[8px] font-sans font-semibold text-white/85">5G</span>
              <div className="w-4 h-2 rounded-[2px] border border-white/60 p-[1px] flex items-center">
                <div className="w-full h-full bg-white/90 rounded-[1px]" />
              </div>
            </div>
          </div>

          {screenContent}

          {/* OLED Home Indicator */}
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-40 w-24 h-1 rounded-full bg-white/35 pointer-events-none" />

          {/* Official Apple Bezel Overlay if /bezels/iphone-18-pro.png exists */}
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
