import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react';
import { Macbook } from '@/components/ui/animated-3d-mac-book-air';
import type { ProjectItem } from '@/data/portfolio';
import type { ShowcaseProjectSlide } from './projectScreenTexture';

const LazyDeviceCanvas3D = React.lazy(() => import('./DeviceCanvas3D'));

interface DeviceShowcaseProps {
  projects: ProjectItem[];
  onSelectProject: (project: ProjectItem) => void;
  exitPulse?: number;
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
 * Renders the project's original coverImage inside the MacBook screen
 * with a clean dark gradient overlay and the project name on top.
 */
const MacProjectScreen: React.FC<{
  slide: ShowcaseProjectSlide;
}> = ({ slide }) => (
  <div className="w-full h-full bg-[#0a0a0a] relative overflow-hidden flex flex-col justify-between text-left">
    {slide.coverImage ? (
      <img
        src={slide.coverImage}
        alt={slide.title}
        className="absolute inset-0 w-full h-full object-cover object-top"
        onError={(e) => {
          (e.target as HTMLImageElement).style.display = 'none';
        }}
      />
    ) : (
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 25%, rgba(255,106,0,0.24) 0%, transparent 65%)',
        }}
      />
    )}

    {/* Dark gradient scrim so project name is always crisp over the image */}
    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/30 pointer-events-none" />

    {/* Top Category Pill */}
    <div className="relative z-10 p-3 sm:p-4 flex items-center justify-between">
      <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#FF6A00] bg-black/75 border border-[#FF6A00]/35 px-2.5 py-1 rounded-full">
        {slide.category || 'Featured Project'}
      </span>
    </div>

    {/* Project Name & Case Study CTA Overlaid on Image */}
    <div className="relative z-10 p-3 sm:p-4 mt-auto">
      <h4 className="font-sans font-bold text-white text-sm sm:text-lg leading-tight drop-shadow-md mb-1.5">
        {slide.title}
      </h4>
      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/15">
        <div className="flex flex-wrap gap-1 overflow-hidden max-h-[20px]">
          {slide.tech.slice(0, 3).map((t) => (
            <span
              key={t}
              className="font-mono text-[8px] text-zinc-200 bg-white/10 px-1.5 py-0.5 rounded"
            >
              {t}
            </span>
          ))}
        </div>
        <span className="font-mono text-[9px] uppercase tracking-wider text-[#FF6A00] inline-flex items-center gap-1 shrink-0">
          <span>Open</span>
          <ExternalLink size={10} />
        </span>
      </div>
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

  const [isInView, setIsInView] = useState(false);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [enteringProject, setEnteringProject] = useState(false);
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const [scrollProgress, setScrollProgress] = useState(0);

  const [webglOk] = useState(hasWebGLSupport);
  const [modelUrl, setModelUrl] = useState<string | null>(null);
  const [modelFailed, setModelFailed] = useState(false);

  // Build slideshow from all visible projects using their original coverImage
  const slides = useMemo<ShowcaseProjectSlide[]>(() => {
    const visible = projects.filter((p) => p.visible !== false);
    if (visible.length === 0) {
      return [
        {
          id: 'inventory',
          title: 'Inventory Management System',
          category: 'ERP & POS',
          tech: ['React 19', 'TypeScript', 'Node.js', 'Supabase'],
          screenPath: '/screens/inventory.webp',
          coverImage: '/dairy-inventory-mockup.svg',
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

  // Probe local MacBook GLB model only after IntersectionObserver fires
  useEffect(() => {
    if (!isInView || !webglOk || shouldReduceMotion) return;
    let active = true;
    const candidates = ['/models/optimized/macbook.glb', '/models/macbook.glb'];

    const probe = async () => {
      setModelFailed(false);
      for (const candidate of candidates) {
        try {
          const res = await fetch(candidate, { method: 'HEAD' });
          const ct = res.headers.get('content-type') || '';
          if (res.ok && !ct.includes('text/html')) {
            if (active) setModelUrl(candidate);
            return;
          }
        } catch {
          // try next candidate
        }
      }
      if (active) setModelUrl(null);
    };
    void probe();
    return () => {
      active = false;
    };
  }, [isInView, webglOk, shouldReduceMotion]);

  // Auto-advance project slideshow every 4s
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

  const canRenderGLB = Boolean(webglOk && !shouldReduceMotion && modelUrl && !modelFailed);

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
      {/* MacBook-only Stage with Prev/Next controls flanking the MacBook */}
      <div
        role="img"
        aria-label={`MacBook preview showing ${currentSlide.title}`}
        className="relative w-full h-[300px] sm:h-[360px] flex items-center justify-center touch-pan-y"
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
            key={`macbook-${exitPulse}`}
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
                  <div className="rounded-3xl border border-white/10 bg-white/[0.03] animate-pulse w-[340px] h-[220px]" />
                }
              >
                <LazyDeviceCanvas3D
                  device="macbook"
                  modelUrl={modelUrl!}
                  slides={slides}
                  activeSlideIndex={activeSlideIndex}
                  isTouch={false}
                  isInView={isInView}
                  reducedMotion={true}
                  scrollProgress={scrollProgress}
                  pointerOffset={pointerOffset}
                  gyroTilt={null}
                  onSelectProject={handleOpenCurrentProject}
                  onModelError={() => setModelFailed(true)}
                />
              </Suspense>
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
    </div>
  );
};
