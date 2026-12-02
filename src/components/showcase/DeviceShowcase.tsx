import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Laptop, Smartphone, Compass, ExternalLink } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Macbook } from '@/components/ui/animated-3d-mac-book-air';
import type { ProjectItem } from '@/data/portfolio';
import type { DeviceKind, ModelDebugReport } from './DeviceCanvas3D';
import {
  drawIphoneOledCanvas,
  preloadSlideImage,
  type OledScreenPhase,
  type ShowcaseProjectSlide,
} from './projectScreenTexture';

const LazyDeviceCanvas3D = React.lazy(() => import('./DeviceCanvas3D'));

interface DeviceShowcaseProps {
  projects: ProjectItem[];
  exitPulse?: number;
  onSelectProject: (project: ProjectItem) => void;
}

const SLIDE_SCREEN_MAP: { match: RegExp; screenPath: string }[] = [
  { match: /inventory|erp|pos/i, screenPath: '/screens/inventory.webp' },
  { match: /edtech|learning|education/i, screenPath: '/screens/edtech.webp' },
  { match: /e-?commerce|storefront|commerce|shop/i, screenPath: '/screens/ecommerce.webp' },
];

const REFERENCE_PROBE_FILES = [
  '/reference/front.png',
  '/reference/front.jpg',
  '/reference/back.png',
  '/reference/back.jpg',
  '/reference/side.png',
  '/reference/side.jpg',
  '/reference/camera.png',
  '/reference/camera.jpg',
];

function hasWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

function detectTouchAndDevice(): { isTouch: boolean; device: DeviceKind } {
  if (typeof window === 'undefined') {
    return { isTouch: false, device: 'macbook' };
  }
  const coarse = Boolean(window.matchMedia?.('(pointer: coarse)').matches);
  const narrow = window.innerWidth < 768;
  const device: DeviceKind = coarse || narrow ? 'iphone' : 'macbook';
  return { isTouch: coarse, device };
}

async function probeAssetExists(url: string, expectedType: 'model' | 'image'): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok) return false;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html') || ct.includes('text/plain')) return false;
    if (expectedType === 'image') {
      return ct.startsWith('image/');
    }
    return true;
  } catch {
    return false;
  }
}

const MacProjectScreen: React.FC<{ slide: ShowcaseProjectSlide }> = ({ slide }) => (
  <div className="w-full h-full bg-[#0a0a0a] relative overflow-hidden flex flex-col justify-between p-4 sm:p-5 select-none text-left">
    {slide.coverImage ? (
      <img
        src={slide.coverImage}
        alt={slide.title}
        className="absolute inset-0 w-full h-full object-cover opacity-50"
      />
    ) : null}
    <div
      className="absolute inset-0 pointer-events-none"
      style={{
        background:
          'linear-gradient(180deg, rgba(10,10,10,0.45) 0%, rgba(10,10,10,0.18) 38%, rgba(10,10,10,0.88) 78%, rgba(10,10,10,0.98) 100%)',
      }}
    />

    <div className="relative z-10 flex items-center justify-between gap-2">
      <span className="px-2 py-0.5 rounded bg-black/75 border border-[#FF6A00]/45 font-mono text-[9px] uppercase tracking-[0.2em] text-[#FF7A1A]">
        {slide.category}
      </span>
      <span className="font-mono text-[9px] text-zinc-300/80 uppercase tracking-widest">
        Live Build
      </span>
    </div>

    <div className="relative z-10 mt-auto">
      <h4 className="font-editorial text-sm sm:text-base font-bold text-white leading-tight mb-2">
        {slide.title}
      </h4>
      <div className="flex flex-wrap gap-1 mb-2.5">
        {slide.tech.slice(0, 3).map((t) => (
          <span
            key={t}
            className="px-1.5 py-0.5 rounded bg-white/10 border border-white/15 font-mono text-[8px] text-zinc-200"
          >
            {t}
          </span>
        ))}
      </div>
      <div className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-widest text-[#FF7A1A]">
        <span>Click to explore</span>
        <ExternalLink size={10} />
      </div>
    </div>
  </div>
);

interface IphoneStep7FallbackProps {
  slides: ShowcaseProjectSlide[];
  activeSlideIndex: number;
  bezelUrl: string | null;
  reducedMotion: boolean;
  pointerOffset: { x: number; y: number };
  gyroTilt: { x: number; y: number } | null;
  onNextSlide: () => void;
  onSelectProject: () => void;
  onOledPhaseChange: (phase: OledScreenPhase) => void;
}

/**
 * Step 7 Fallback when no iPhone GLB model is available:
 * 1. If /bezels/iphone-18-pro.png exists -> official transparent Apple bezel over live OLED canvas.
 * 2. Otherwise -> minimal rounded OLED preview card (NO hand-drawn CSS phone buttons/cameras)
 *    while reporting exact missing asset filenames.
 */
const IphoneStep7Fallback: React.FC<IphoneStep7FallbackProps> = ({
  slides,
  activeSlideIndex,
  bezelUrl,
  reducedMotion,
  pointerOffset,
  gyroTilt,
  onNextSlide,
  onSelectProject,
  onOledPhaseChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgCacheRef = useRef<Map<string, HTMLImageElement | null>>(new Map());
  const tapTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef(0);
  const phaseReportedRef = useRef<OledScreenPhase | null>(null);

  const slide = slides[activeSlideIndex % slides.length] || slides[0];

  useEffect(() => {
    let active = true;
    slides.forEach((s) => {
      if (s.coverImage && !imgCacheRef.current.has(s.coverImage)) {
        preloadSlideImage(s.coverImage).then((img) => {
          if (active) imgCacheRef.current.set(s.coverImage!, img);
        });
      }
    });
    return () => {
      active = false;
    };
  }, [slides]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !slide) return;
    canvas.width = 585;
    canvas.height = 1266;

    const alreadyRevealed =
      reducedMotion ||
      (() => {
        try {
          return window.sessionStorage.getItem('ut_iphone_reveal_done_v1') === '1';
        } catch {
          return false;
        }
      })();

    const coverImg = slide.coverImage ? imgCacheRef.current.get(slide.coverImage) ?? null : null;

    if (alreadyRevealed) {
      if (phaseReportedRef.current !== 'slideshow') {
        phaseReportedRef.current = 'slideshow';
        onOledPhaseChange('slideshow');
      }
      drawIphoneOledCanvas(
        canvas,
        slide,
        { phase: 'slideshow', brightness: 1, swipeProgress: 1, slideTransition: 1 },
        coverImg
      );
      return;
    }

    let rafId = 0;
    const startMs = performance.now();
    const tick = () => {
      const elapsed = (performance.now() - startMs) / 1000;
      let phase: OledScreenPhase;
      let brightness: number;
      let swipeProgress: number;

      if (elapsed < 0.35) {
        phase = 'off';
        brightness = 0;
        swipeProgress = 0;
      } else if (elapsed < 0.95) {
        phase = 'wake';
        const x = (elapsed - 0.35) / 0.6;
        brightness = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
        swipeProgress = 0;
      } else if (elapsed < 2.05) {
        phase = 'lock';
        brightness = 1;
        swipeProgress = 0;
      } else if (elapsed < 2.55) {
        phase = 'lock';
        brightness = 1;
        const x = (elapsed - 2.05) / 0.5;
        swipeProgress = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      } else {
        phase = 'slideshow';
        brightness = 1;
        swipeProgress = 1;
        try {
          window.sessionStorage.setItem('ut_iphone_reveal_done_v1', '1');
        } catch {
          // ignore
        }
      }

      if (phaseReportedRef.current !== phase) {
        phaseReportedRef.current = phase;
        onOledPhaseChange(phase);
      }

      const latestImg = slide.coverImage
        ? imgCacheRef.current.get(slide.coverImage) ?? null
        : null;
      drawIphoneOledCanvas(
        canvas,
        slide,
        { phase, brightness, swipeProgress, slideTransition: 1 },
        latestImg
      );

      if (elapsed < 2.65) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [slide, reducedMotion, onOledPhaseChange]);

  useEffect(() => {
    return () => {
      if (tapTimerRef.current !== null) window.clearTimeout(tapTimerRef.current);
    };
  }, []);

  const rotY = reducedMotion
    ? 0
    : gyroTilt
    ? gyroTilt.y * 28
    : 6 + pointerOffset.x * 8;
  const rotX = reducedMotion
    ? 0
    : gyroTilt
    ? gyroTilt.x * 24
    : -pointerOffset.y * 6;

  const handleScreenInteract = () => {
    const now = performance.now();
    if (now - lastTapRef.current < 280) {
      if (tapTimerRef.current !== null) {
        window.clearTimeout(tapTimerRef.current);
        tapTimerRef.current = null;
      }
      lastTapRef.current = 0;
      onSelectProject();
    } else {
      lastTapRef.current = now;
      tapTimerRef.current = window.setTimeout(() => {
        tapTimerRef.current = null;
        onNextSlide();
      }, 260);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center w-full h-full">
      <div
        role="button"
        tabIndex={0}
        onClick={handleScreenInteract}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectProject();
          }
        }}
        aria-label={`iPhone preview showing ${slide.title}. Tap for next slide, double-tap or click Open to view case study.`}
        className="relative h-[300px] sm:h-[330px] aspect-[715/1496] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] rounded-[28px]"
        style={{
          transform: `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`,
          transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Subtle studio radial ambient glow behind phone */}
        <div
          className="absolute -inset-6 rounded-full pointer-events-none opacity-65 blur-xl"
          style={{
            background:
              'radial-gradient(circle, rgba(255,106,0,0.22) 0%, rgba(255,106,0,0.04) 55%, transparent 75%)',
          }}
        />

        {/* Crisp OLED Display Canvas */}
        <div className="relative w-full h-full rounded-[26px] overflow-hidden bg-black shadow-[0_24px_55px_rgba(0,0,0,0.85)] ring-1 ring-white/15">
          <canvas ref={canvasRef} className="w-full h-full block object-cover" />
          {/* Official Apple Bezel Overlay when /bezels/iphone-18-pro.png is placed */}
          {bezelUrl ? (
            <img
              src={bezelUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none z-10"
            />
          ) : null}
        </div>
      </div>

      {/* Action / Missing-Asset Disclosure Row (transparently identifies fallback when no GLB) */}
      <div className="mt-2.5 flex items-center gap-2 flex-wrap justify-center">
        <button
          type="button"
          onClick={onSelectProject}
          className="px-3 py-1 rounded-full bg-white/5 hover:bg-[#FF6A00]/20 border border-white/15 hover:border-[#FF6A00]/50 font-mono text-[10px] uppercase tracking-widest text-zinc-200 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span>Open Case Study</span>
          <ExternalLink size={10} className="text-[#FF7A1A]" />
        </button>
        {!bezelUrl ? (
          <span className="font-mono text-[9px] text-zinc-500">
            Static OLED fallback (add <code className="text-zinc-300">public/models/iphone.glb</code>)
          </span>
        ) : null}
      </div>
    </div>
  );
};

export const DeviceShowcase: React.FC<DeviceShowcaseProps> = ({
  projects,
  exitPulse = 0,
  onSelectProject,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const shouldReduceMotion = Boolean(prefersReducedMotion);

  const [initialEnv] = useState(() => detectTouchAndDevice());
  const [isTouch, setIsTouch] = useState(initialEnv.isTouch);
  const [autoDevice, setAutoDevice] = useState<DeviceKind>(initialEnv.device);
  const [manualDevice, setManualDevice] = useState<DeviceKind | null>(null);
  const activeDevice: DeviceKind = manualDevice ?? autoDevice;

  const [webglOk] = useState(() => hasWebGLSupport());
  const [isInView, setIsInView] = useState(false);
  const [paused, setPaused] = useState(false);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [enteringProject, setEnteringProject] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0.5);
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const [gyroTilt, setGyroTilt] = useState<{ x: number; y: number } | null>(null);
  const [tiltEnabled, setTiltEnabled] = useState(false);

  const [modelUrl, setModelUrl] = useState<string | null>(null);
  const [modelFailed, setModelFailed] = useState(false);
  const [bezelUrl, setBezelUrl] = useState<string | null>(null);
  const [probeSummary, setProbeSummary] = useState<Record<string, 'found' | 'missing'>>({});
  const [refImagesFound, setRefImagesFound] = useState<string[]>([]);
  const [debugReport, setDebugReport] = useState<ModelDebugReport | null>(null);
  const [oledPhase, setOledPhase] = useState<OledScreenPhase>('off');

  const isDebug3d = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('debug3d') === '1';
  }, []);

  const wrapperRef = useRef<HTMLDivElement>(null);

  // Re-evaluate device on resize / orientationchange unless user manually toggled
  useEffect(() => {
    const syncDevice = () => {
      const next = detectTouchAndDevice();
      setIsTouch(next.isTouch);
      setAutoDevice(next.device);
    };
    window.addEventListener('resize', syncDevice, { passive: true });
    window.addEventListener('orientationchange', syncDevice, { passive: true });
    return () => {
      window.removeEventListener('resize', syncDevice);
      window.removeEventListener('orientationchange', syncDevice);
    };
  }, []);

  const slides: ShowcaseProjectSlide[] = useMemo(() => {
    const visible = projects.filter((p) => p.visible !== false && p.featured).slice(0, 3);
    if (visible.length === 0) {
      return [
        {
          id: 'fallback-inv',
          title: 'Inventory Management System',
          category: 'ERP & POS',
          tech: ['React 19', 'TypeScript', 'Node.js', 'Supabase'],
          screenPath: '/screens/inventory.webp',
          coverImage: '/dairy-inventory-mockup.svg',
        },
        {
          id: 'fallback-edtech',
          title: 'EdTech Learning Platform',
          category: 'EdTech SaaS',
          tech: ['React', 'TypeScript', 'Supabase', 'Tailwind'],
          screenPath: '/screens/edtech.webp',
          coverImage: '/EdTech Learning Platform.png',
        },
        {
          id: 'fallback-ecom',
          title: 'E-commerce Storefront',
          category: 'Hyperlocal Commerce',
          tech: ['React', 'Express', 'PostgreSQL', 'Razorpay'],
          screenPath: '/screens/ecommerce.webp',
          coverImage: '/dairy-ecommerce-mockup.svg',
        },
      ];
    }
    return visible.map((p) => {
      const matched = SLIDE_SCREEN_MAP.find((m) => m.match.test(p.title));
      return {
        id: p.id,
        title: p.title,
        category: p.category || 'Full-Stack App',
        tech: p.tech || [],
        screenPath: matched?.screenPath || '/screens/inventory.webp',
        coverImage: p.coverImage || matched?.screenPath,
        project: p,
      };
    });
  }, [projects]);

  const currentSlide = slides[activeSlideIndex % slides.length] || slides[0];

  // IntersectionObserver: defer model loading until within 1 viewport of entering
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

  // Track scroll progress through the showcase section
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

  // Probe ONLY current device GLB (plus iPhone bezel + optional reference images) when in view
  useEffect(() => {
    if (!isInView) return;
    let active = true;

    const iphoneCandidates = isTouch
      ? ['/models/optimized/iphone-mobile.glb', '/models/optimized/iphone.glb', '/models/iphone.glb']
      : ['/models/optimized/iphone.glb', '/models/iphone.glb'];
    const macCandidates = ['/models/optimized/macbook.glb', '/models/macbook.glb'];

    const probe = async () => {
      setModelFailed(false);
      setDebugReport(null);
      const summary: Record<string, 'found' | 'missing'> = {};

      if (activeDevice === 'iphone') {
        let resolvedModel: string | null = null;
        if (webglOk) {
          for (const candidate of iphoneCandidates) {
            const ok = await probeAssetExists(candidate, 'model');
            summary[candidate] = ok ? 'found' : 'missing';
            if (ok && !resolvedModel) {
              resolvedModel = candidate;
            }
          }
        }
        const bezelPath = '/bezels/iphone-18-pro.png';
        const hasBezel = await probeAssetExists(bezelPath, 'image');
        summary[bezelPath] = hasBezel ? 'found' : 'missing';

        if (isDebug3d) {
          const foundRefs: string[] = [];
          await Promise.all(
            REFERENCE_PROBE_FILES.map(async (refPath) => {
              const ok = await probeAssetExists(refPath, 'image');
              if (ok) foundRefs.push(refPath);
            })
          );
          if (active) setRefImagesFound(foundRefs);
        }

        if (active) {
          setModelUrl(resolvedModel);
          setBezelUrl(hasBezel ? bezelPath : null);
          setProbeSummary(summary);
        }
      } else {
        let resolvedModel: string | null = null;
        if (webglOk && !shouldReduceMotion) {
          for (const candidate of macCandidates) {
            const ok = await probeAssetExists(candidate, 'model');
            summary[candidate] = ok ? 'found' : 'missing';
            if (ok && !resolvedModel) {
              resolvedModel = candidate;
            }
          }
        }
        if (active) {
          setModelUrl(resolvedModel);
          setProbeSummary(summary);
        }
      }
    };

    void probe();
    return () => {
      active = false;
    };
  }, [activeDevice, isInView, isTouch, webglOk, shouldReduceMotion, isDebug3d]);

  // Optional DeviceOrientation listener after explicit user tap
  useEffect(() => {
    if (!tiltEnabled || shouldReduceMotion) return;
    const handleOrientation = (e: DeviceOrientationEvent) => {
      const beta = typeof e.beta === 'number' ? e.beta - 45 : 0; // front-to-back
      const gamma = typeof e.gamma === 'number' ? e.gamma : 0; // left-to-right
      const nx = Math.max(-1, Math.min(1, beta / 35));
      const ny = Math.max(-1, Math.min(1, gamma / 35));
      setGyroTilt({ x: nx * 0.17, y: ny * 0.17 });
    };
    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => window.removeEventListener('deviceorientation', handleOrientation, true);
  }, [tiltEnabled, shouldReduceMotion]);

  const handleToggleTilt = useCallback(async () => {
    if (tiltEnabled) {
      setTiltEnabled(false);
      setGyroTilt(null);
      return;
    }
    try {
      const DOE = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (DOE && typeof DOE.requestPermission === 'function') {
        const result = await DOE.requestPermission();
        if (result !== 'granted') return;
      }
      setTiltEnabled(true);
    } catch {
      setTiltEnabled(false);
      setGyroTilt(null);
    }
  }, [tiltEnabled]);

  // Auto-advance project slideshow every 4s (paused on touch/hover)
  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlideIndex((i) => (i + 1) % slides.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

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

  const canRenderGLB =
    activeDevice === 'iphone'
      ? Boolean(webglOk && modelUrl && !modelFailed)
      : Boolean(webglOk && !shouldReduceMotion && modelUrl && !modelFailed);

  const effectiveGyroTilt = tiltEnabled && !shouldReduceMotion ? gyroTilt : null;
  const isIphone = activeDevice === 'iphone';
  const rendererPathLabel = isIphone
    ? canRenderGLB
      ? '(a) 3D GLB Model'
      : bezelUrl
      ? '(b) Official-Bezel Fallback (/bezels/iphone-18-pro.png)'
      : '(b) Static OLED Placeholder (GLB & Bezel Missing)'
    : canRenderGLB
    ? '(a) 3D GLB MacBook'
    : '(b) Static CSS MacBook Fallback';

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
      {/* Top Bar: Device Auto/Manual Toggle ("iPhone | MacBook", 44px tap targets) + optional iOS Tilt */}
      <div className="mb-3 flex flex-wrap items-center justify-center gap-2 z-30">
        <div
          role="group"
          aria-label="Preview device switcher"
          className="inline-flex items-center p-1 rounded-full bg-black/75 border border-white/15 backdrop-blur-md"
        >
          <button
            type="button"
            aria-pressed={isIphone}
            onClick={() => setManualDevice('iphone')}
            className={`min-h-[44px] px-4 rounded-full font-mono text-[11px] uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] ${
              isIphone
                ? 'bg-[#FF6A00] text-black font-semibold'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            <Smartphone size={13} />
            <span>iPhone</span>
          </button>
          <button
            type="button"
            aria-pressed={!isIphone}
            onClick={() => setManualDevice('macbook')}
            className={`min-h-[44px] px-4 rounded-full font-mono text-[11px] uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] ${
              !isIphone
                ? 'bg-[#FF6A00] text-black font-semibold'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            <Laptop size={13} />
            <span>MacBook</span>
          </button>
        </div>

        {isIphone && isTouch && !shouldReduceMotion ? (
          <button
            type="button"
            onClick={handleToggleTilt}
            aria-pressed={tiltEnabled}
            className={`min-h-[44px] px-3.5 rounded-full border font-mono text-[10px] uppercase tracking-widest inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              tiltEnabled
                ? 'border-[#FF6A00] bg-[#FF6A00]/15 text-[#FF7A1A]'
                : 'border-white/15 bg-black/60 text-zinc-300 hover:border-white/30'
            }`}
          >
            <Compass size={12} />
            <span>{tiltEnabled ? 'Tilt On' : 'Enable tilt'}</span>
          </button>
        ) : null}
      </div>

      {/* Fixed-height Showcase Stage (zero layout shift on device switch) */}
      <div
        role="region"
        aria-label={`${isIphone ? 'iPhone' : 'MacBook'} showcase displaying ${currentSlide.title}`}
        className="relative w-full h-[380px] flex items-center justify-center touch-pan-y"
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
                ? { opacity: 0.35, scale: 1.25 }
                : { opacity: 0, scale: 0.92 }
            }
            animate={
              enteringProject
                ? { opacity: 0, scale: 1.45 }
                : { opacity: 1, scale: 1 }
            }
            exit={{ opacity: 0, scale: 0.88, transition: { duration: 0.4, ease: [0.4, 0, 1, 1] } }}
            transition={{
              duration: enteringProject ? 0.34 : 0.6,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="w-full h-full flex items-center justify-center px-12 relative"
          >
            {/* Subtle warm orange radial studio glow behind device */}
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[260px] sm:w-[340px] h-[260px] sm:h-[340px] rounded-full pointer-events-none opacity-60 blur-2xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,106,0,0.18) 0%, rgba(255,106,0,0.03) 55%, transparent 72%)',
              }}
            />

            {canRenderGLB ? (
              <Suspense
                fallback={
                  <div
                    className={`rounded-3xl border border-white/10 bg-white/[0.03] animate-pulse ${
                      isIphone ? 'w-[175px] h-[340px]' : 'w-[340px] h-[220px]'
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
                  gyroTilt={effectiveGyroTilt}
                  onSelectProject={handleOpenCurrentProject}
                  onNextSlide={handleNextSlide}
                  onModelError={() => setModelFailed(true)}
                  onDebugReport={setDebugReport}
                  onOledPhaseChange={setOledPhase}
                />
              </Suspense>
            ) : isIphone ? (
              <IphoneStep7Fallback
                slides={slides}
                activeSlideIndex={activeSlideIndex}
                bezelUrl={bezelUrl}
                reducedMotion={shouldReduceMotion}
                pointerOffset={pointerOffset}
                gyroTilt={effectiveGyroTilt}
                onNextSlide={handleNextSlide}
                onSelectProject={handleOpenCurrentProject}
                onOledPhaseChange={setOledPhase}
              />
            ) : (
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
                <div className="w-[260px] sm:w-[370px] md:w-[410px]">
                  <Macbook
                    variant="static"
                    screenContent={<MacProjectScreen slide={currentSlide} />}
                  />
                </div>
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

      {/* Slideshow Dots */}
      <div className="mt-3 flex items-center gap-2" role="tablist" aria-label="Featured project slides">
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

      {/* ?debug3d=1 Step 0 Diagnostics Panel */}
      {isDebug3d ? (
        <div
          data-testid="debug-3d-panel"
          className="mt-4 w-full max-w-lg rounded-xl border border-[#FF6A00]/40 bg-black/90 p-3.5 text-left font-mono text-[10px] leading-relaxed text-zinc-300 shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-1.5 mb-2">
            <span className="text-[#FF7A1A] font-bold uppercase tracking-wider">
              3D Showcase Diagnostics (?debug3d=1)
            </span>
            <span className="px-2 py-0.5 rounded bg-white/10 text-white uppercase">
              {activeDevice}
            </span>
          </div>
          <div>
            <span className="text-zinc-500">Renderer Path:</span>{' '}
            <span className="text-emerald-400">{rendererPathLabel}</span>
          </div>
          <div>
            <span className="text-zinc-500">WebGL:</span> {webglOk ? 'supported' : 'unavailable'} |{' '}
            <span className="text-zinc-500">Mode:</span>{' '}
            {manualDevice ? `manual (${manualDevice})` : `auto (${autoDevice})`} |{' '}
            <span className="text-zinc-500">OLED:</span> {oledPhase}
          </div>
          <div className="mt-1.5 text-zinc-500">Probed Asset Paths:</div>
          <ul className="pl-3 space-y-0.5">
            {Object.entries(probeSummary).map(([path, status]) => (
              <li key={path}>
                <span className={status === 'found' ? 'text-emerald-400' : 'text-amber-400'}>
                  [{status.toUpperCase()}]
                </span>{' '}
                public{path}
              </li>
            ))}
          </ul>
          <div className="mt-1.5">
            <span className="text-zinc-500">Reference Photos (public/reference/):</span>{' '}
            {refImagesFound.length > 0 ? refImagesFound.join(', ') : 'none found on disk'}
          </div>
          {debugReport ? (
            <div className="mt-2 pt-2 border-t border-white/10 space-y-0.5">
              <div>
                <span className="text-zinc-500">Loaded GLB:</span> {debugReport.modelUrl}
              </div>
              <div>
                <span className="text-zinc-500">Screen Mesh:</span>{' '}
                {debugReport.screenMeshName || 'none matched'}
              </div>
              <div>
                <span className="text-zinc-500">Fitted Units (W×H×D):</span>{' '}
                {debugReport.fittedSize.x.toFixed(3)} × {debugReport.fittedSize.y.toFixed(3)} ×{' '}
                {debugReport.fittedSize.z.toFixed(3)}
              </div>
              <div>
                <span className="text-zinc-500">W/H Ratio:</span> {debugReport.wOverH.toFixed(4)} vs
                0.4779 ({debugReport.wDeviationPct >= 0 ? '+' : ''}
                {debugReport.wDeviationPct.toFixed(2)}%){' '}
                {debugReport.withinTwoPercent ? '[OK <=2%]' : '[WARN >2%]'}
              </div>
              <div>
                <span className="text-zinc-500">D/H Ratio:</span> {debugReport.dOverH.toFixed(4)} vs
                0.0551 ({debugReport.dDeviationPct >= 0 ? '+' : ''}
                {debugReport.dDeviationPct.toFixed(2)}%)
              </div>
              <div className="break-words">
                <span className="text-zinc-500">Meshes ({debugReport.meshNames.length}):</span>{' '}
                {debugReport.meshNames.slice(0, 14).join(', ')}
                {debugReport.meshNames.length > 14 ? ' ...' : ''}
              </div>
              <div className="break-words">
                <span className="text-zinc-500">Materials ({debugReport.materialNames.length}):</span>{' '}
                {debugReport.materialNames.slice(0, 12).join(', ')}
                {debugReport.materialNames.length > 12 ? ' ...' : ''}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
