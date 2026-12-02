import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Laptop, Smartphone, Compass, ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react';
import { Macbook } from '@/components/ui/animated-3d-mac-book-air';
import { Iphone18Pro } from '@/components/ui/animated-3d-iphone';
import type { ProjectItem } from '@/data/portfolio';
import type { DeviceKind } from './DeviceCanvas3D';
import type { ShowcaseProjectSlide } from './projectScreenTexture';

const LazyDeviceCanvas3D = React.lazy(() => import('./DeviceCanvas3D'));

interface DeviceShowcaseProps {
  projects: ProjectItem[];
  onSelectProject: (project: ProjectItem) => void;
  exitPulse?: number;
}

function detectAutoDevice(): DeviceKind {
  if (typeof window === 'undefined') return 'macbook';
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  return coarse || window.innerWidth < 768 ? 'iphone' : 'macbook';
}

function hasWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

const SLIDE_SCREEN_MAP: Array<{ match: RegExp; screenPath: string }> = [
  { match: /inventory|erp|pos/i, screenPath: '/screens/inventory.webp' },
  { match: /edtech|learning|lms/i, screenPath: '/screens/edtech.webp' },
  { match: /ecommerce|e-commerce|storefront/i, screenPath: '/screens/ecommerce.webp' },
];

/**
 * Fallback live HTML/CSS screen rendered inside CSS Iphone18Pro / Macbook
 * when GLB files are missing, WebGL is unavailable, or reduced-motion is set.
 */
const FallbackDeviceScreen: React.FC<{
  slide: ShowcaseProjectSlide;
  compact: boolean;
}> = ({ slide, compact }) => (
  <div className="w-full h-full bg-[#0a0a0a] flex flex-col justify-between p-4 sm:p-5 text-left relative overflow-hidden">
    <div
      className="absolute inset-0 pointer-events-none"
      style={{
        background:
          'radial-gradient(circle at 50% 20%, rgba(255,106,0,0.22) 0%, transparent 65%)',
      }}
    />
    <div className={`relative z-10 ${compact ? 'pt-6' : 'pt-1'}`}>
      <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#FF6A00] block mb-1.5">
        {slide.category || 'Featured Project'}
      </span>
      <h4
        className={`font-sans font-bold text-white leading-tight ${
          compact ? 'text-base' : 'text-lg sm:text-xl'
        }`}
      >
        {slide.title}
      </h4>
    </div>

    <div className="relative z-10 flex flex-wrap gap-1.5 my-auto py-2">
      {slide.tech.slice(0, compact ? 4 : 6).map((t) => (
        <span
          key={t}
          className="font-mono text-[9px] text-zinc-200 bg-white/[0.06] border border-[#FF6A00]/30 px-2 py-0.5 rounded-full"
        >
          {t}
        </span>
      ))}
    </div>

    <div className="relative z-10 flex items-center justify-between font-mono text-[9px] uppercase tracking-wider text-[#FF6A00] pt-2 border-t border-white/10">
      <span>Open Case Study</span>
      <ExternalLink size={11} />
    </div>
  </div>
);

export const DeviceShowcase: React.FC<DeviceShowcaseProps> = ({
  projects,
  onSelectProject,
  exitPulse = 0,
}) => {
  const shouldReduceMotion = Boolean(useReducedMotion());
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [autoDevice, setAutoDevice] = useState<DeviceKind>(detectAutoDevice);
  // Default Projects showcase to MacBook (on & stationary) while respecting manual toggle
  const [manualOverride, setManualOverride] = useState<DeviceKind | null>('macbook');
  const activeDevice: DeviceKind = manualOverride ?? autoDevice;

  const [isInView, setIsInView] = useState(false);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [enteringProject, setEnteringProject] = useState(false);
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const [scrollProgress, setScrollProgress] = useState(0);
  const [gyroTilt, setGyroTilt] = useState<{ x: number; y: number } | null>(null);
  const [gyroEnabled, setGyroEnabled] = useState(false);

  const [webglOk] = useState(hasWebGLSupport);
  const [modelUrl, setModelUrl] = useState<string | null>(null);
  const [missingNotice, setMissingNotice] = useState<string | null>(null);
  const [modelFailed, setModelFailed] = useState(false);

  // Build project slideshow (Inventory Management System, EdTech, E-Commerce)
  const slides = useMemo<ShowcaseProjectSlide[]>(() => {
    const visible = projects.filter((p) => p.visible !== false);
    const chosen = visible.slice(0, 3);
    if (chosen.length === 0) {
      return [
        {
          id: 'inventory',
          title: 'Inventory Management System',
          category: 'ERP & POS',
          tech: ['React 19', 'TypeScript', 'Node.js', 'Supabase'],
          screenPath: '/screens/inventory.webp',
        },
        {
          id: 'edtech',
          title: 'EdTech Learning Platform',
          category: 'LMS',
          tech: ['React 18', 'Redux Toolkit', 'Express', 'Razorpay'],
          screenPath: '/screens/edtech.webp',
        },
        {
          id: 'ecommerce',
          title: 'E-Commerce Storefront',
          category: 'Hyperlocal Store',
          tech: ['React 18', 'TypeScript', 'Zustand', 'PostgreSQL'],
          screenPath: '/screens/ecommerce.webp',
        },
      ];
    }
    return chosen.map((p) => {
      const matched = SLIDE_SCREEN_MAP.find((m) => m.match.test(p.title));
      return {
        id: p.id,
        title: p.title,
        category: p.category || 'Full-Stack App',
        tech: p.tech || [],
        screenPath: matched?.screenPath || '/screens/inventory.webp',
        project: p,
      };
    });
  }, [projects]);

  const currentSlide = slides[activeSlideIndex % slides.length] || slides[0];

  // Auto-detect device on resize / orientation change
  useEffect(() => {
    const update = () => setAutoDevice(detectAutoDevice());
    window.addEventListener('resize', update, { passive: true });
    window.addEventListener('orientationchange', update, { passive: true });
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  // IntersectionObserver: start loading only when within 1 viewport of entering
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInView(entry.isIntersecting);
        }
      },
      { rootMargin: '100% 0px 100% 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Track scroll progress through the showcase section for scroll-driven rotation
  useEffect(() => {
    if (shouldReduceMotion) return;
    const onScroll = () => {
      const el = wrapperRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const progress = Math.min(1, Math.max(0, (vh - rect.top) / (vh * 0.85)));
      setScrollProgress(progress);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [shouldReduceMotion]);

  // Probe local GLB models only after IntersectionObserver fires
  useEffect(() => {
    if (!isInView || !webglOk || shouldReduceMotion) return;
    let active = true;
    const isMobile = activeDevice === 'iphone';
    const candidates = isMobile
      ? ['/models/optimized/iphone-mobile.glb', '/models/optimized/iphone.glb', '/models/iphone.glb']
      : ['/models/optimized/macbook.glb', '/models/macbook.glb'];

    const probe = async () => {
      setModelFailed(false);
      for (const candidate of candidates) {
        try {
          const res = await fetch(candidate, { method: 'HEAD' });
          const ct = res.headers.get('content-type') || '';
          if (res.ok && !ct.includes('text/html')) {
            if (active) {
              setModelUrl(candidate);
              setMissingNotice(null);
            }
            return;
          }
        } catch {
          // try next candidate
        }
      }
      if (active) {
        setModelUrl(null);
        setMissingNotice(
          isMobile ? 'public/models/iphone.glb' : 'public/models/macbook.glb'
        );
      }
    };
    void probe();
    return () => {
      active = false;
    };
  }, [isInView, activeDevice, webglOk, shouldReduceMotion]);

  // Auto-advance project slideshow every 4s
  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlideIndex((i) => (i + 1) % slides.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const handleEnableTilt = useCallback(async () => {
    try {
      const DevOrient = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (DevOrient?.requestPermission) {
        const perm = await DevOrient.requestPermission();
        if (perm !== 'granted') return;
      }
      setGyroEnabled(true);
    } catch {
      // ignore unsupported orientation permission
    }
  }, []);

  useEffect(() => {
    if (!gyroEnabled) return;
    const onOrient = (e: DeviceOrientationEvent) => {
      const beta = Math.max(-25, Math.min(25, (e.beta ?? 0) - 35));
      const gamma = Math.max(-25, Math.min(25, e.gamma ?? 0));
      setGyroTilt({ x: (beta / 25) * 0.14, y: (gamma / 25) * 0.14 });
    };
    window.addEventListener('deviceorientation', onOrient, { passive: true });
    return () => window.removeEventListener('deviceorientation', onOrient);
  }, [gyroEnabled]);

  const handleOpenCurrentProject = useCallback(() => {
    if (!currentSlide?.project || enteringProject) return;
    if (shouldReduceMotion) {
      onSelectProject(currentSlide.project);
      return;
    }
    setEnteringProject(true);
    window.setTimeout(() => {
      onSelectProject(currentSlide.project!);
      window.setTimeout(() => setEnteringProject(false), 180);
    }, 340);
  }, [currentSlide, enteringProject, onSelectProject, shouldReduceMotion]);

  const handlePrevSlide = useCallback(() => {
    setActiveSlideIndex((i) => (i - 1 + slides.length) % slides.length);
  }, [slides.length]);

  const handleNextSlide = useCallback(() => {
    setActiveSlideIndex((i) => (i + 1) % slides.length);
  }, [slides.length]);

  const canRenderGLB = Boolean(webglOk && !shouldReduceMotion && modelUrl && !modelFailed);
  const isTouch = autoDevice === 'iphone';

  return (
    <div
      ref={wrapperRef}
      className="w-full flex flex-col items-center"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false);
        setPointerOffset({ x: 0, y: 0 });
      }}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
      onPointerMove={(e) => {
        if (e.pointerType === 'touch' || shouldReduceMotion) return;
        const rect = e.currentTarget.getBoundingClientRect();
        setPointerOffset({
          x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
          y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
        });
      }}
    >
      {/* Device Toggle Pill ("iPhone | MacBook", 44px tap targets) */}
      <div className="flex items-center gap-2 mb-4">
        <div
          role="group"
          aria-label="Choose preview device"
          className="inline-flex items-center p-1 rounded-full border border-white/15 bg-black/60 backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => setManualOverride('iphone')}
            aria-pressed={activeDevice === 'iphone'}
            className={`min-h-[44px] px-4 rounded-full font-mono text-xs uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] ${
              activeDevice === 'iphone'
                ? 'bg-[#FF6A00] text-black font-bold'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            <Smartphone size={14} />
            <span>iPhone</span>
          </button>
          <button
            type="button"
            onClick={() => setManualOverride('macbook')}
            aria-pressed={activeDevice === 'macbook'}
            className={`min-h-[44px] px-4 rounded-full font-mono text-xs uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] ${
              activeDevice === 'macbook'
                ? 'bg-[#FF6A00] text-black font-bold'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            <Laptop size={14} />
            <span>MacBook</span>
          </button>
        </div>

        {isTouch && !gyroEnabled && canRenderGLB && (
          <button
            type="button"
            onClick={handleEnableTilt}
            className="min-h-[44px] px-3 rounded-full border border-white/15 bg-black/60 font-mono text-[11px] text-zinc-300 hover:border-[#FF6A00] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Compass size={13} className="text-[#FF6A00]" />
            <span>Enable tilt</span>
          </button>
        )}
      </div>

      {/* Fixed-height Showcase Stage with Prev/Next controls flanking the device */}
      <div
        role="img"
        aria-label={`Interactive ${activeDevice} preview showing ${currentSlide.title}`}
        className="relative w-full h-[380px] sm:h-[400px] flex items-center justify-center touch-pan-y"
      >
        <button
          type="button"
          onClick={handlePrevSlide}
          aria-label="Previous project"
          className="absolute left-0 sm:left-2 z-30 w-11 h-11 rounded-full border border-white/15 bg-black/70 backdrop-blur-md text-zinc-200 hover:border-[#FF6A00] hover:text-[#FF6A00] flex items-center justify-center transition-colors shadow-lg cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
        >
          <ChevronLeft size={18} />
        </button>

        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeDevice}-${exitPulse}`}
            initial={
              exitPulse > 0 && !shouldReduceMotion
                ? { opacity: 0.35, scale: 1.32 }
                : { opacity: 0, scale: 0.94 }
            }
            animate={
              enteringProject
                ? { opacity: 0, scale: 1.75 }
                : { opacity: 1, scale: 1 }
            }
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{
              duration: enteringProject ? 0.34 : 0.45,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="w-full h-full flex items-center justify-center px-12"
          >
            {canRenderGLB ? (
              <Suspense
                fallback={
                  <div
                    className={`rounded-3xl border border-white/10 bg-white/[0.03] animate-pulse ${
                      activeDevice === 'iphone' ? 'w-[175px] h-[350px]' : 'w-[340px] h-[220px]'
                    }`}
                  />
                }
              >
                <LazyDeviceCanvas3D
                  device={activeDevice}
                  modelUrl={modelUrl!}
                  slides={slides}
                  activeSlideIndex={activeSlideIndex}
                  isTouch={isTouch}
                  isInView={isInView}
                  reducedMotion={activeDevice === 'macbook' ? true : shouldReduceMotion}
                  scrollProgress={scrollProgress}
                  pointerOffset={pointerOffset}
                  gyroTilt={gyroTilt}
                  onSelectProject={handleOpenCurrentProject}
                  onModelError={() => setModelFailed(true)}
                />
              </Suspense>
            ) : (
              /* Step 8 Fallback: Static stationary MacBook (on) / iPhone Pro with live project slideshow */
              <div
                role="button"
                tabIndex={0}
                onClick={handleOpenCurrentProject}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenCurrentProject();
                  }
                }}
                className="cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] rounded-3xl flex items-center justify-center"
              >
                {activeDevice === 'iphone' ? (
                  <div className="w-[172px] sm:w-[184px]">
                    <Iphone18Pro
                      screenContent={<FallbackDeviceScreen slide={currentSlide} compact />}
                    />
                  </div>
                ) : (
                  <div className="w-[270px] sm:w-[370px] md:w-[410px]">
                    <Macbook
                      variant="static"
                      screenContent={<FallbackDeviceScreen slide={currentSlide} compact={false} />}
                    />
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <button
          type="button"
          onClick={handleNextSlide}
          aria-label="Next project"
          className="absolute right-0 sm:right-2 z-30 w-11 h-11 rounded-full border border-white/15 bg-black/70 backdrop-blur-md text-zinc-200 hover:border-[#FF6A00] hover:text-[#FF6A00] flex items-center justify-center transition-colors shadow-lg cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Slideshow Dots + Missing Asset Hint (dev/setup notice) */}
      <div className="mt-3 flex flex-col items-center gap-2">
        <div className="flex items-center gap-2" role="tablist" aria-label="Featured project slides">
          {slides.map((slide, idx) => {
            const isSelected = idx === activeSlideIndex % slides.length;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={`Show ${slide.title}`}
                onClick={() => setActiveSlideIndex(idx)}
                className={`h-2.5 rounded-full transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] ${
                  isSelected ? 'w-7 bg-[#FF6A00]' : 'w-2.5 bg-white/25 hover:bg-white/60'
                }`}
              />
            );
          })}
        </div>

        {missingNotice && import.meta.env.DEV && (
          <p className="font-mono text-[10px] text-zinc-500 text-center">
            GLB fallback active — place <span className="text-zinc-300">{missingNotice}</span> to enable GLB mesh
          </p>
        )}
      </div>
    </div>
  );
};
