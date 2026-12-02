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
 * 3D CSS MacBook Air component matching the exact 3D geometry, lid/body angles,
 * keyboard keys, trackpad, and shadow.
 * - `variant="loop"` (default): runs the continuous 3D rotation & lid keyframe showcase.
 * - `variant="intro"`: driven externally by LaptopIntro's 60fps timeline.
 */
const Macbook: React.FC<MacbookProps> = ({
  variant = 'loop',
  screenContent,
  screenRef,
  lidRef,
  bodyRef,
  shadowRef,
  className = '',
}) => {
  const isIntro = variant === 'intro';
  const keyBaseClasses =
    'w-[4.5%] h-[18%] bg-[#363840] float-left m-[0.6%] rounded-[2px] shadow-[0_-1px_0_#191a1e]';

  return (
    <div
      className={`relative w-full aspect-[150/96] [perspective:1200px] select-none ${className}`}
    >
      <div
        className={`relative w-full h-full [transform-style:preserve-3d] ${
          !isIntro ? 'animate-[macbookRotate_10s_ease-in-out_infinite]' : ''
        }`}
        style={{
          transform: isIntro ? undefined : 'rotateX(-20deg) rotateY(0deg) rotateZ(0deg)',
        }}
      >
        {/* Screen / Lid Assembly */}
        <div
          ref={lidRef}
          className={`absolute inset-0 origin-bottom [transform-style:preserve-3d] rounded-[12px] sm:rounded-[16px] bg-[#2a2c32] bg-[linear-gradient(45deg,rgba(0,0,0,0.45)_0%,rgba(0,0,0,0)_100%)] shadow-[inset_0_2px_6px_rgba(255,255,255,0.22)] ${
            !isIntro ? 'animate-[macbookLidScreen_10s_ease-in-out_infinite]' : ''
          }`}
          style={{
            transform: isIntro ? 'rotateX(-90deg)' : 'rotateX(0deg)',
          }}
        >
          {/* Inner Screen Bezel Face */}
          <div
            className="absolute inset-0 rounded-[12px] sm:rounded-[16px] bg-[#16171b] border border-white/15 p-[3.2%] flex flex-col justify-between"
            style={{ transform: 'translateZ(2px)' }}
          >
            {/* Webcam */}
            <div className="w-1.5 h-1.5 rounded-full bg-black border border-white/10 mx-auto mb-[1%]" />

            {/* Display Screen Area */}
            <div
              ref={screenRef}
              className="relative w-full flex-1 bg-[#0a0a0a] rounded-[6px] sm:rounded-[8px] overflow-hidden border border-white/10 shadow-[inset_0_0_4px_rgba(0,0,0,1)]"
            >
              {screenContent ?? (
                <div className="w-full h-full flex items-center justify-center bg-[#0a0a0a]">
                  <span className="font-mono text-[10px] tracking-[0.25em] text-[#FF6A00]">
                    MACBOOK AIR
                  </span>
                </div>
              )}
              {/* Screen Gloss Shade */}
              <div
                className={`pointer-events-none absolute inset-0 bg-[linear-gradient(-135deg,rgba(255,255,255,0)_0%,rgba(255,255,255,0.08)_47%,rgba(255,255,255,0)_48%)] ${
                  !isIntro ? 'opacity-100' : 'opacity-40'
                }`}
              />
            </div>

            <span className="text-[7px] sm:text-[8px] font-mono tracking-widest text-zinc-500 text-center mt-[1%]">
              MacBook Air
            </span>
          </div>
        </div>

        {/* Keyboard Body */}
        <div
          ref={bodyRef}
          className="absolute inset-0 origin-bottom [transform-style:preserve-3d] rounded-[12px] sm:rounded-[16px] bg-[#24262c] border border-white/15"
          style={{
            transform: 'rotateX(-90deg)',
          }}
        >
          <div
            className="absolute inset-0 rounded-[12px] sm:rounded-[16px] bg-[#1c1d22] p-[4%] flex flex-col justify-between"
            style={{ transform: 'translateZ(-2px)' }}
          >
            {/* Trackpad */}
            <div className="w-[30%] h-[32%] mx-auto rounded-[4px] bg-[#16171c] border border-white/[0.06] shadow-[inset_0_0_4px_rgba(0,0,0,0.6)]" />

            {/* Keyboard Deck */}
            <div className="w-full h-[52%] rounded-[4px] bg-[#141519] border border-white/[0.06] p-[2%] overflow-hidden">
              {Array.from({ length: 42 }).map((_, i) => (
                <div key={`key-norm-${i}`} className={keyBaseClasses} />
              ))}
              <div className={`${keyBaseClasses} !w-[30%]`} />
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={`key-f-${i}`} className={`${keyBaseClasses} !h-[12%]`} />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Soft 3D Ground Shadow */}
      <div
        ref={shadowRef}
        className={`absolute left-[10%] right-[10%] -bottom-[18%] h-8 rounded-full pointer-events-none ${
          !isIntro ? 'animate-[macbookShadow_10s_ease-in-out_infinite]' : ''
        }`}
        style={{
          transform: 'rotateX(80deg)',
          background:
            'radial-gradient(ellipse at center, rgba(0,0,0,0.85) 0%, rgba(255,106,0,0.12) 40%, transparent 72%)',
          filter: 'blur(12px)',
        }}
      />
    </div>
  );
};

export { Macbook };
export default Macbook;
