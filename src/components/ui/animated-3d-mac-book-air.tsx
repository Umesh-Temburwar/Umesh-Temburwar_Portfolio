import React from 'react';

export interface MacbookProps {
  variant?: 'loop' | 'intro' | 'static';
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
  const isStatic = variant === 'static';
  const isLoop = variant === 'loop';
  const keyBaseClasses =
    'w-[4.5%] h-[18%] bg-[#363840] float-left m-[0.6%] rounded-[2px] shadow-[0_-1px_0_#191a1e]';

  return (
    <div
      className={`relative w-full aspect-[150/96] select-none ${
        isIntro ? '' : '[perspective:1200px]'
      } ${className}`}
      style={isIntro ? { transformStyle: 'preserve-3d' } : undefined}
    >
      <div
        className={`relative w-full h-full [transform-style:preserve-3d] ${
          isLoop ? 'animate-[macbookRotate_10s_ease-in-out_infinite]' : ''
        }`}
        style={{
          transform: isIntro
            ? undefined
            : isStatic
            ? 'rotateX(-12deg) rotateY(0deg) rotateZ(0deg)'
            : 'rotateX(-20deg) rotateY(0deg) rotateZ(0deg)',
        }}
      >
        {/* Screen / Lid Assembly */}
        <div
          ref={lidRef}
          className={`absolute inset-0 origin-bottom [transform-style:preserve-3d] rounded-[12px] sm:rounded-[16px] bg-[#2a2c32] bg-[linear-gradient(45deg,rgba(0,0,0,0.45)_0%,rgba(0,0,0,0)_100%)] shadow-[inset_0_2px_6px_rgba(255,255,255,0.22)] ${
            isLoop ? 'animate-[macbookLidScreen_10s_ease-in-out_infinite]' : ''
          }`}
          style={{
            transform: isIntro ? 'rotateX(-90deg)' : 'rotateX(0deg)',
          }}
        >
          {/* Inner Screen Bezel Face */}
          <div
            className="absolute inset-0 rounded-[12px] sm:rounded-[16px] bg-[#16171b] border border-white/15 p-[3.2%] flex flex-col justify-between"
            style={{
              transform: 'translateZ(2px)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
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

          {/* Outer Aluminum Back Lid with Apple Logo */}
          <div
            className="absolute inset-0 rounded-[12px] sm:rounded-[16px] bg-gradient-to-br from-[#34363e] via-[#22242a] to-[#17181d] border border-white/20 flex items-center justify-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)] overflow-hidden"
            style={{
              transform: 'rotateY(180deg) translateZ(2px)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          >
            <div
              className="absolute inset-0 pointer-events-none opacity-40"
              style={{
                background:
                  'linear-gradient(125deg, rgba(255,255,255,0.14) 0%, transparent 45%, rgba(255,106,0,0.06) 100%)',
              }}
            />
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="relative z-10 w-[13%] h-auto text-white/55 drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]"
              aria-hidden="true"
            >
              <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.59.68-1.11 1.78-.97 2.84 1.04.08 2.09-.52 2.73-1.3z" />
            </svg>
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
          isLoop ? 'animate-[macbookShadow_10s_ease-in-out_infinite]' : ''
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
