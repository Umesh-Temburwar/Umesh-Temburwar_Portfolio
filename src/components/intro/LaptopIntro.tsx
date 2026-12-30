import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { animate } from 'framer-motion';
import { resolveThemeTokens } from '@/config/themes';
import { useIntro } from '@/context/IntroContext';
import { usePortfolio } from '@/context/PortfolioContext';
import { useSmoothScroll } from '@/context/SmoothScrollContext';

const LazyLaptopIntroScene = React.lazy(() => import('./LaptopIntroScene'));

class IntroBoundary extends React.Component<
  { onFail: () => void; children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onFail();
  }

  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

export const LaptopIntro: React.FC = () => {
  const { shouldPlayIntro, introDone, markSceneReady, completeIntro } = useIntro();
  const { data: portfolioData, themeSettings, availableThemes } = usePortfolio();
  const { stop, start } = useSmoothScroll();

  const { theme, tokens, accentRgb, baseRgb } = useMemo(
    () => resolveThemeTokens(themeSettings, null, availableThemes),
    [themeSettings, availableThemes]
  );
  const introBaseBg = theme.mode === 'dark' ? tokens.base : '#0a0a0a';
  const rimAccentHex = tokens.accent;

  const { ownerName, heroPreview } = useMemo(() => {
    const rawName = (portfolioData.hero?.name || 'Umesh Temburwar').trim().split('\n')[0];
    const nameWords = rawName.split(/\s+/).filter(Boolean);
    const half = Math.floor(nameWords.length / 2);
    const dedupedWords =
      nameWords.length >= 4 &&
      nameWords.length % 2 === 0 &&
      nameWords.slice(0, half).join(' ').toLowerCase() === nameWords.slice(half).join(' ').toLowerCase()
        ? nameWords.slice(0, half)
        : nameWords;
    const resolvedName = dedupedWords.join(' ') || 'Umesh Temburwar';

    const rawRole = (portfolioData.hero?.role || 'Full Stack Developer').replace(/\s*\([^)]*\)\s*/g, ' ').trim();
    const roleWords = rawRole.split(/\s+/).filter(Boolean);
    const roleLead = roleWords.length > 1 ? roleWords.slice(0, -1).join(' ') : 'Full Stack';
    const roleAccent = roleWords.length > 0 ? roleWords[roleWords.length - 1] : 'Developer';
    const fullStack =
      portfolioData.hero?.heroStack && portfolioData.hero.heroStack.length > 0
        ? portfolioData.hero.heroStack
        : ['JavaScript', 'TypeScript', 'SQL', 'Python'];

    return {
      ownerName: resolvedName,
      heroPreview: {
        fullName: resolvedName,
        brandName: portfolioData.navbar?.brandName || resolvedName,
        roleLead,
        roleAccent,
        subtitle: portfolioData.hero?.subtitle || 'B.TECH CSE STUDENT (2022-2026)',
        description:
          portfolioData.hero?.description ||
          'I build production-style React, TypeScript & Node.js apps: ERP/POS inventory, hyperlocal e-commerce, and EdTech platforms.',
        openToWorkBadge: portfolioData.hero?.openToWorkBadge || 'Open to software engineering roles',
        chips: fullStack.slice(0, 4),
        extraChipCount: Math.max(0, fullStack.length - 4),
        photoUrl:
          portfolioData.hero?.profilePhoto && portfolioData.hero.profilePhoto !== '/umesh.jpg'
            ? portfolioData.hero.profilePhoto
            : '/umesh-cutout.png',
      },
    };
  }, [portfolioData.hero, portfolioData.navbar?.brandName]);

  const hostName =
    typeof window !== 'undefined' &&
    window.location.hostname &&
    window.location.hostname !== 'localhost' &&
    !/^\d+\.\d+\.\d+\.\d+$/.test(window.location.hostname)
      ? window.location.hostname
      : 'umeshtemburwar.dev';

  const overlayRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const [isMobileDevice, setIsMobileDevice] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const skippingRef = useRef(false);
  const finishingRef = useRef(false);
  const cancelledRef = useRef(false);
  const readyRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = () => setIsMobileDevice(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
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

    animate(overlay, { opacity: 0 }, { duration: 0.35, ease: [0.22, 1, 0.36, 1] }).finished.then(
      () => {
        if (!cancelledRef.current) {
          completeIntro();
        }
      }
    );
  }, [completeIntro, markSceneReady]);

  const handleSceneReady = useCallback(() => {
    if (readyRef.current || cancelledRef.current || skippingRef.current) return;
    readyRef.current = true;
    const stage = stageRef.current;
    if (stage) {
      animate(stage, { opacity: [0, 1] }, { duration: 0.5, ease: [0.42, 0, 0.58, 1] });
    }
  }, []);

  const handleFinish = useCallback(() => {
    if (finishingRef.current || skippingRef.current || cancelledRef.current) return;
    finishingRef.current = true;
    markSceneReady();

    const overlay = overlayRef.current;
    if (!overlay) {
      completeIntro();
      return;
    }

    animate(overlay, { opacity: 0 }, { duration: 0.3, ease: [0.42, 0, 0.58, 1] }).finished.then(
      () => {
        if (!cancelledRef.current && !skippingRef.current) {
          completeIntro();
        }
      }
    );
  }, [completeIntro, markSceneReady]);

  const stopRef = useRef(stop);
  const startRef = useRef(start);
  useEffect(() => {
    stopRef.current = stop;
    startRef.current = start;
  }, [stop, start]);

  useEffect(() => {
    if (!shouldPlayIntro || introDone) return;

    cancelledRef.current = false;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    stopRef.current();

    // Safety fallback: never leave the site blocked if model/WebGL fails to report ready
    const safetyTimer = window.setTimeout(() => {
      if (!readyRef.current && !cancelledRef.current && !skippingRef.current) {
        handleSkip();
      }
    }, 8000);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleSkip();
    };
    const onScrollAttempt = () => handleSkip();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('wheel', onScrollAttempt, { passive: true, once: true });
    window.addEventListener('touchmove', onScrollAttempt, { passive: true, once: true });

    return () => {
      cancelledRef.current = true;
      window.clearTimeout(safetyTimer);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('wheel', onScrollAttempt);
      window.removeEventListener('touchmove', onScrollAttempt);
      document.body.style.overflow = prevOverflow;
      startRef.current();
    };
  }, [shouldPlayIntro, introDone, handleSkip]);

  if (!shouldPlayIntro || introDone) return null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden select-none"
      style={{ backgroundColor: introBaseBg }}
      aria-label="3D Laptop Intro"
    >
      {/* Subtle Ambient Glow */}
      <div
        className="absolute w-[75vw] max-w-[680px] aspect-square rounded-full pointer-events-none opacity-65"
        style={{
          background: `radial-gradient(circle, rgba(${accentRgb}, 0.16) 0%, transparent 70%)`,
        }}
        aria-hidden="true"
      />

      {/* Lazy-Loaded 3D R3F Canvas Stage */}
      <div
        ref={stageRef}
        className="relative w-full h-full opacity-0"
        style={{ willChange: 'opacity' }}
      >
        <IntroBoundary onFail={handleSkip}>
          <Suspense fallback={null}>
            <LazyLaptopIntroScene
              accentHex={rimAccentHex}
              accentRgb={accentRgb}
              baseHex={introBaseBg}
              baseRgb={baseRgb}
              themeMode={theme.mode}
              themeTokens={tokens}
              heroPreview={heroPreview}
              ownerName={ownerName}
              domainLabel={hostName}
              isMobile={isMobileDevice}
              onReady={handleSceneReady}
              onWakeScene={markSceneReady}
              onFinish={handleFinish}
              onError={handleSkip}
            />
          </Suspense>
        </IntroBoundary>
      </div>

      {/* Skip Intro Button — visible from frame 1, high-contrast on both dark and light themes */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleSkip();
        }}
        style={{
          backgroundColor: 'rgba(10, 10, 12, 0.84)',
          color: '#F4F4F5',
          borderColor: 'rgba(255, 255, 255, 0.24)',
        }}
        className="fixed bottom-6 right-6 z-[110] min-h-[48px] px-5 rounded-full border backdrop-blur-md font-mono text-xs uppercase tracking-widest transition-colors cursor-pointer hover:border-[var(--theme-accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent)]"
        aria-label="Skip intro"
      >
        Skip intro →
      </button>
    </div>
  );
};
