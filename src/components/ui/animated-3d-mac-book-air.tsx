import React from 'react';

export interface MacbookProps {
  variant?: 'loop' | 'intro';
  screenContent?: React.ReactNode;
  screenRef?: React.Ref<HTMLDivElement>;
  lidRef?: React.Ref<HTMLDivElement>;
  bodyRef?: React.Ref<HTMLDivElement>;
  shadowRef?: React.Ref<HTMLDivElement>;
  className?: string;
}

/**
 * 3D CSS MacBook Air component.
 * - `variant="loop"` (default): standalone looping float/lid animation.
 * - `variant="intro"`: static transforms driven externally by LaptopIntro timeline.
 */
export const Macbook: React.FC<MacbookProps> = ({
  variant = 'loop',
  screenContent,
  screenRef,
  lidRef,
  bodyRef,
  shadowRef,
  className = '',
}) => {
  const isIntro = variant === 'intro';

  return (
    <div
      className={`relative select-none [perspective:1600px] ${className}`}
      style={{ transformStyle: 'preserve-3d' }}
    >
      <div
        className={`relative w-full aspect-[16/10] [transform-style:preserve-3d] ${
          !isIntro ? 'animate-[macbookFloat_6s_ease-in-out_infinite]' : ''
        }`}
      >
        {/* Screen / Lid Assembly (hinged at bottom edge) */}
        <div
          ref={lidRef}
          className="absolute inset-0 origin-bottom [transform-style:preserve-3d]"
          style={{
            transform: isIntro ? 'rotateX(-94deg)' : 'rotateX(-8deg)',
          }}
        >
          {/* Outer Aluminum Lid Shell */}
          <div className="relative w-full h-full rounded-[14px] sm:rounded-[18px] bg-[#16171b] border border-white/15 p-[3%] shadow-[0_20px_50px_rgba(0,0,0,0.8)] overflow-hidden">
            {/* Webcam notch dot */}
            <div className="absolute top-[1.6%] left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-zinc-700 z-20" />

            {/* Display Screen Area */}
            <div
              ref={screenRef}
              className="relative w-full h-full rounded-[8px] sm:rounded-[10px] bg-[#0a0a0a] overflow-hidden border border-white/5"
            >
              {screenContent ?? (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0d0d10] to-[#0a0a0a]">
                  <span className="font-mono text-xs tracking-[0.25em] text-[#FF6A00]/80 uppercase">
                    UT • PORTFOLIO
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Keyboard Base / Chassis */}
        <div
          ref={bodyRef}
          className="absolute left-[-4%] right-[-4%] top-[98%] h-[58%] origin-top [transform-style:preserve-3d]"
          style={{
            transform: 'rotateX(76deg)',
          }}
        >
          <div className="w-full h-full rounded-b-[16px] rounded-t-[4px] bg-gradient-to-b from-[#23252b] via-[#18191e] to-[#111216] border border-white/15 p-[5%] flex flex-col justify-between shadow-[0_25px_45px_rgba(0,0,0,0.9)]">
            {/* Keyboard well */}
            <div className="w-full h-[58%] rounded bg-[#0c0d10] border border-white/5 p-[2.5%] grid grid-rows-4 gap-[4%]">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="grid grid-cols-12 gap-[2%]">
                  {Array.from({ length: 12 }).map((_, col) => (
                    <div
                      key={col}
                      className="rounded-[2px] bg-[#1a1c22] border border-white/[0.04]"
                    />
                  ))}
                </div>
              ))}
            </div>

            {/* Trackpad */}
            <div className="w-[34%] h-[28%] mx-auto rounded-md bg-[#16181d] border border-white/[0.06]" />
          </div>
        </div>

        {/* Soft Ground Shadow */}
        <div
          ref={shadowRef}
          className="absolute -bottom-[22%] left-[6%] right-[6%] h-10 rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(0,0,0,0.85) 0%, rgba(255,106,0,0.12) 45%, transparent 75%)',
            filter: 'blur(14px)',
          }}
        />
      </div>
    </div>
  );
};

export default Macbook;
