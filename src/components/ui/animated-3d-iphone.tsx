import React from 'react';

interface Iphone18ProProps {
  screenContent?: React.ReactNode;
  screenRef?: React.Ref<HTMLDivElement>;
  frameRef?: React.Ref<HTMLDivElement>;
  shadowRef?: React.Ref<HTMLDivElement>;
}

/**
 * Sleek 3D-styled iPhone 18 Pro titanium chassis for mobile intro dolly-in.
 * GPU-composited transforms and opacity only.
 */
export const Iphone18Pro: React.FC<Iphone18ProProps> = ({
  screenContent,
  screenRef,
  frameRef,
  shadowRef,
}) => {
  return (
    <div className="relative w-full aspect-[9/19.5] [transform-style:preserve-3d]">
      {/* Titanium Chassis & Bezel */}
      <div
        ref={frameRef}
        className="absolute inset-0 rounded-[44px] bg-gradient-to-b from-[#3a3a40] via-[#1c1c21] to-[#2c2c32] p-[3px] shadow-[0_30px_70px_rgba(0,0,0,0.85),0_0_32px_rgba(255,106,0,0.14)]"
      >
        {/* Side Hardware Buttons */}
        <div className="absolute -left-[3px] top-[22%] w-[3px] h-7 rounded-l bg-[#4b4b52]" />
        <div className="absolute -left-[3px] top-[32%] w-[3px] h-11 rounded-l bg-[#4b4b52]" />
        <div className="absolute -left-[3px] top-[42%] w-[3px] h-11 rounded-l bg-[#4b4b52]" />
        <div className="absolute -right-[3px] top-[30%] w-[3px] h-14 rounded-r bg-[#4b4b52]" />

        {/* Inner Dark Glass Bezel */}
        <div className="w-full h-full rounded-[41px] bg-[#050506] p-[7px] relative overflow-hidden">
          {/* Active OLED Screen */}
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

      {/* Soft Floor Shadow */}
      <div
        ref={shadowRef}
        className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-[76%] h-6 rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.85) 0%, transparent 72%)',
          filter: 'blur(10px)',
        }}
      />
    </div>
  );
};

export default Iphone18Pro;
