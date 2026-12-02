import React, { useCallback, useEffect, useRef, useState } from 'react';
import { animate } from 'framer-motion';
import { Macbook } from '@/components/ui/animated-3d-mac-book-air';
import { Iphone18Pro } from '@/components/ui/animated-3d-iphone';
import { IntroScreen } from './IntroScreen';
import { useIntro } from '@/context/IntroContext';
import { useSmoothScroll } from '@/context/SmoothScrollContext';

export const LaptopIntro: React.FC = () => {
  const { shouldPlayIntro, introDone, markSceneReady, completeIntro } = useIntro();
  const { stop, start } = useSmoothScroll();

  const overlayRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const screenSpillRef = useRef<HTMLDivElement>(null);
  const laptopWrapperRef = useRef<HTMLDivElement>(null);
  const lidRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);

  const [bootPhase, setBootPhase] = useState<'off' | 'booting' | 'hero'>('off');
  const [showSkip, setShowSkip] = useState(false);
  const [isMobileDevice] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const skippingRef = useRef(false);
  const cancelledRef = useRef(false);

  const computeDollyTarget = useCallback(() => {
    const screenEl = screenRef.current;
    const wrapperEl = laptopWrapperRef.current;
    if (!screenEl || !wrapperEl) return { x: 0, y: 0, scale: 3 };

    const rect = screenEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0, scale: 3 };

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const scale = Math.max(vw / rect.width, vh / rect.height) * 1.04;
    const screenCx = rect.left + rect.width / 2;
    const screenCy = rect.top + rect.height / 2;
    const dx = vw / 2 - screenCx;
    const dy = vh / 2 - screenCy;

    return { x: dx, y: dy, scale };
  }, []);

  const handleSkip = useCallback(() => {
    if (skippingRef.current || cancelledRef.current) return;
    skippingRef.current = true;
    markSceneReady();

    const overlay = overlayRef.current;
    if (!overlay) {
      completeIntro();
      return;
    }

    animate(overlay, { opacity: 0 }, { duration: 0.4, ease: [0.16, 1, 0.3, 1] }).finished.then(
      () => {
        if (!cancelledRef.current) {
          completeIntro();
        }
      }
    );
  }, [completeIntro, markSceneReady]);

  useEffect(() => {
    if (!shouldPlayIntro || introDone) return;

    cancelledRef.current = false;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    stop();

    const timers: number[] = [];
    const controlsList: Array<{ stop: () => void }> = [];

    const runTimeline = async () => {
      const overlay = overlayRef.current;
      const glow = glowRef.current;
      const spill = screenSpillRef.current;
      const wrapper = laptopWrapperRef.current;
      const lid = lidRef.current;
      const body = bodyRef.current;
      const shadow = shadowRef.current;

      if (!overlay || !wrapper || (!isMobileDevice && !lid)) {
        completeIntro();
        return;
      }

      if (isMobileDevice) {
        // Mobile iPhone 18 Pro true 3D intro: start showing rear camera back (165deg),
        // then smoothly flip 180deg to front OLED screen, boot, and dolly in (~3.8s).
        wrapper.style.transform =
          'perspective(1200px) translate3d(0px, 48px, 0px) rotateX(10deg) rotateY(165deg) scale(1)';
        wrapper.style.opacity = '0';

        if (glow) {
          controlsList.push(animate(glow, { opacity: [0, 0.85] }, { duration: 0.45, ease: 'easeOut' }));
        }
        controlsList.push(
          animate(
            wrapper,
            { opacity: [0, 1], y: [48, 0], rotateX: [10, 10], rotateY: [165, 155] },
            { duration: 0.65, ease: [0.22, 1, 0.36, 1] }
          )
        );

        timers.push(
          window.setTimeout(() => {
            if (!cancelledRef.current) setShowSkip(true);
          }, 500)
        );

        // 0.7s: Smooth 3D 180° flip from rear camera back to front OLED display + boot
        timers.push(
          window.setTimeout(() => {
            if (cancelledRef.current || skippingRef.current) return;
            setBootPhase('booting');
            if (spill) {
              controlsList.push(animate(spill, { opacity: [0, 0.55] }, { duration: 0.75, ease: 'easeOut' }));
            }
            controlsList.push(
              animate(
                wrapper,
                { rotateX: 0, rotateY: 0 },
                { duration: 1.05, ease: [0.22, 1, 0.36, 1] }
              )
            );
          }, 700)
        );

        // 1.65s: Reveal Mobile Hero inside iPhone 18 Pro screen
        timers.push(
          window.setTimeout(() => {
            if (cancelledRef.current || skippingRef.current) return;
            setBootPhase('hero');
          }, 1650)
        );

        // 2.3s: Smooth GPU dolly into OLED screen + fade shadow/spill
        timers.push(
          window.setTimeout(() => {
            if (cancelledRef.current || skippingRef.current) return;
            const { x, y, scale } = computeDollyTarget();
            controlsList.push(
              animate(
                wrapper,
                { x, y, scale },
                { duration: 1.05, ease: [0.65, 0, 0.35, 1] }
              )
            );
            if (shadow) {
              controlsList.push(animate(shadow, { opacity: 0 }, { duration: 0.35, ease: 'easeOut' }));
            }
            if (spill) {
              controlsList.push(animate(spill, { opacity: 0 }, { duration: 0.35, ease: 'easeOut' }));
            }
          }, 2300)
        );

        timers.push(
          window.setTimeout(() => {
            if (cancelledRef.current || skippingRef.current) return;
            markSceneReady();
          }, 2900)
        );

        // 3.1 - 3.7s: Crossfade cleanly to real mobile Hero
        timers.push(
          window.setTimeout(() => {
            if (cancelledRef.current || skippingRef.current) return;
            const fadeCtrl = animate(
              overlay,
              { opacity: 0 },
              { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
            );
            controlsList.push(fadeCtrl);
            fadeCtrl.finished.then(() => {
              if (!cancelledRef.current && !skippingRef.current) {
                completeIntro();
              }
            });
          }, 3100)
        );
        return;
      }

      // Desktop MacBook Air 3D angle: rotateX(-20deg) rotateY(-20deg)
      wrapper.style.transform =
        'perspective(1200px) translate3d(0px, 40px, 0px) rotateX(-20deg) rotateY(-20deg) scale(1)';
      wrapper.style.opacity = '0';
      if (lid) lid.style.transform = 'rotateX(-90deg)';

      // 0.0 - 0.5s: Glow fades in, laptop rises in smoothly at 3/4 angle
      if (glow) {
        controlsList.push(animate(glow, { opacity: [0, 0.85] }, { duration: 0.5, ease: 'easeOut' }));
      }
      controlsList.push(
        animate(
          wrapper,
          {
            opacity: [0, 1],
            y: [40, 0],
            rotateX: [-20, -20],
            rotateY: [-20, -20],
          },
          { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
        )
      );

      // Show skip button at 0.6s
      timers.push(
        window.setTimeout(() => {
          if (!cancelledRef.current) setShowSkip(true);
        }, 600)
      );

      // 0.45 - 1.45s: Lid opens with authentic MacBook bounce (-90 -> 12 -> -4 -> 0deg)
      timers.push(
        window.setTimeout(() => {
          if (cancelledRef.current || skippingRef.current) return;
          controlsList.push(
            animate(
              lid,
              { rotateX: [-90, 12, -4, 0] },
              { duration: 1.0, ease: [0.22, 1, 0.36, 1], times: [0, 0.55, 0.82, 1] }
            )
          );
          if (spill) {
            controlsList.push(animate(spill, { opacity: [0, 0.6] }, { duration: 0.75, ease: 'easeOut' }));
          }
        }, 450)
      );

      // 1.15 - 2.1s: Screen boots (dynamic role + loading bar) & laptop rotates to face camera (0, 0)
      timers.push(
        window.setTimeout(() => {
          if (cancelledRef.current || skippingRef.current) return;
          setBootPhase('booting');
          controlsList.push(
            animate(
              wrapper,
              { rotateX: 0, rotateY: 0 },
              { duration: 0.9, ease: [0.22, 1, 0.36, 1] }
            )
          );
        }, 1150)
      );

      // 1.75s: Transition screen to Full Hero + Photo layout
      timers.push(
        window.setTimeout(() => {
          if (cancelledRef.current || skippingRef.current) return;
          setBootPhase('hero');
        }, 1750)
      );

      // 2.45 - 3.85s: Smooth GPU dolly into screen + fade body/shadow
      timers.push(
        window.setTimeout(() => {
          if (cancelledRef.current || skippingRef.current) return;
          const { x, y, scale } = computeDollyTarget();
          controlsList.push(
            animate(
              wrapper,
              { x, y, scale },
              { duration: 1.35, ease: [0.65, 0, 0.35, 1] }
            )
          );
          if (body) {
            controlsList.push(animate(body, { opacity: 0 }, { duration: 0.5, ease: 'easeOut' }));
          }
          if (shadow) {
            controlsList.push(animate(shadow, { opacity: 0 }, { duration: 0.5, ease: 'easeOut' }));
          }
          if (spill) {
            controlsList.push(animate(spill, { opacity: 0 }, { duration: 0.5, ease: 'easeOut' }));
          }
        }, 2450)
      );

      // ~60% of zoom (~3.2s): wake R3F background canvas
      timers.push(
        window.setTimeout(() => {
          if (cancelledRef.current || skippingRef.current) return;
          markSceneReady();
        }, 3200)
      );

      // 3.35 - 4.15s: Seamless crossfade overlay 1 -> 0, then unmount
      timers.push(
        window.setTimeout(() => {
          if (cancelledRef.current || skippingRef.current) return;
          const fadeCtrl = animate(
            overlay,
            { opacity: 0 },
            { duration: 0.75, ease: [0.22, 1, 0.36, 1] }
          );
          controlsList.push(fadeCtrl);
          fadeCtrl.finished.then(() => {
            if (!cancelledRef.current && !skippingRef.current) {
              completeIntro();
            }
          });
        }, 3350)
      );
    };

    void runTimeline();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleSkip();
    };
    const onScrollAttempt = () => handleSkip();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('wheel', onScrollAttempt, { passive: true, once: true });
    window.addEventListener('touchmove', onScrollAttempt, { passive: true, once: true });

    return () => {
      cancelledRef.current = true;
      timers.forEach((id) => window.clearTimeout(id));
      controlsList.forEach((c) => c.stop());
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('wheel', onScrollAttempt);
      window.removeEventListener('touchmove', onScrollAttempt);
      document.body.style.overflow = prevOverflow;
      start();
    };
  }, [shouldPlayIntro, introDone, isMobileDevice, computeDollyTarget, completeIntro, handleSkip, markSceneReady, stop, start]);

  if (!shouldPlayIntro || introDone) return null;

  return (
    <div
      ref={overlayRef}
      onClick={handleSkip}
      className="fixed inset-0 z-[100] bg-[#0a0a0a] flex items-center justify-center overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Soft Orange Ambient Glow */}
      <div
        ref={glowRef}
        className="absolute w-[65vw] max-w-[680px] aspect-square rounded-full pointer-events-none opacity-0"
        style={{
          background:
            'radial-gradient(circle, rgba(255,106,0,0.22) 0%, rgba(255,106,0,0.05) 45%, transparent 72%)',
          filter: 'blur(48px)',
        }}
      />

      {/* Screen Spill Light when lid opens */}
      <div
        ref={screenSpillRef}
        className="absolute w-[50vw] max-w-[540px] aspect-square rounded-full pointer-events-none opacity-0"
        style={{
          background:
            'radial-gradient(circle, rgba(255,106,0,0.28) 0%, transparent 65%)',
          filter: 'blur(36px)',
        }}
      />

      {/* 3D Device Wrapper (iPhone 18 Pro on mobile, MacBook Air on desktop) */}
      <div
        ref={laptopWrapperRef}
        className={
          isMobileDevice
            ? 'relative w-[240px] max-w-[68vw] [transform-style:preserve-3d]'
            : 'relative w-[85vw] md:w-[36vw] md:min-w-[420px] md:max-w-[640px] [transform-style:preserve-3d]'
        }
      >
        {isMobileDevice ? (
          <Iphone18Pro
            frameRef={bodyRef}
            screenRef={screenRef}
            shadowRef={shadowRef}
            screenContent={<IntroScreen bootPhase={bootPhase} variant="mobile" />}
          />
        ) : (
          <Macbook
            variant="intro"
            lidRef={lidRef}
            screenRef={screenRef}
            bodyRef={bodyRef}
            shadowRef={shadowRef}
            screenContent={<IntroScreen bootPhase={bootPhase} variant="desktop" />}
          />
        )}
      </div>

      {/* Skip Button (appears at 0.6s, 48px tap target, keyboard focusable) */}
      {showSkip && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleSkip();
          }}
          className="fixed bottom-6 right-6 z-[110] min-h-[48px] px-5 rounded-full border border-white/20 bg-black/70 backdrop-blur-md text-zinc-300 hover:text-white hover:border-[#FF6A00] font-mono text-xs uppercase tracking-widest transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
          aria-label="Skip intro"
        >
          Skip →
        </button>
      )}
    </div>
  );
};
