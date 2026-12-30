import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Macbook } from '@/components/ui/animated-3d-mac-book-air';
import { resolveThemeTokens } from '@/config/themes';
import { usePortfolio } from '@/context/PortfolioContext';
import type { ProjectItem } from '@/data/portfolio';
import type { ShowcaseProjectSlide } from './projectScreenTexture';

const LazyAsusTufShowcaseCanvas = React.lazy(() => import('./AsusTufShowcaseCanvas'));

interface DeviceShowcaseProps {
  projects: ProjectItem[];
  exitPulse?: number;
  externalProjectId?: string;
  onSelectProject: (project: ProjectItem) => void;
}

const SLIDE_SCREEN_MAP: { match: RegExp; screenPath: string }[] = [
  { match: /job|apply|bot|automation/i, screenPath: '/universal-job-apply-bot.png' },
  { match: /edtech|learning|education/i, screenPath: '/EdTech Learning Platform.png' },
  { match: /bytefest|event|fest/i, screenPath: '/bytefest2k25.png' },
  { match: /inventory|erp|pos/i, screenPath: '/inventory-mockup.jpg' },
  { match: /e-?commerce|storefront|commerce|shop/i, screenPath: '/dairy-ecommerce-mockup.svg' },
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

async function probeModelExists(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok) return false;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    return !ct.includes('text/html') && !ct.includes('text/plain');
  } catch {
    return false;
  }
}

void probeModelExists;

const MacProjectScreen: React.FC<{ slide: ShowcaseProjectSlide }> = ({ slide }) => (
  <div className="device-screen-dark w-full h-full bg-[#0a0a0a] relative overflow-hidden flex items-center justify-center select-none">
    {slide.coverImage ? (
      <img
        src={slide.coverImage}
        alt={slide.title}
        className="w-full h-full object-cover object-top"
      />
    ) : (
      <div className="p-4 text-center">
        <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#FF7A1A]">
          {slide.category}
        </span>
        <h4 className="mt-1 font-editorial text-base font-bold text-white">{slide.title}</h4>
      </div>
    )}
  </div>
);

export const DeviceShowcase: React.FC<DeviceShowcaseProps> = ({
  projects,
  exitPulse = 0,
  externalProjectId,
  onSelectProject,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const shouldReduceMotion = Boolean(prefersReducedMotion);
  const { themeSettings, availableThemes } = usePortfolio();
  const { tokens } = resolveThemeTokens(themeSettings, null, availableThemes);
  const accentHex = tokens.accent || '#FF7A1A';

  const [webglOk] = useState(() => hasWebGLSupport());
  const [isInView, setIsInView] = useState(false);
  const [paused, setPaused] = useState(false);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [enteringProject, setEnteringProject] = useState(false);
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const [modelFailed, setModelFailed] = useState(false);

  const isDebug3d = useMemo(() => {
    if (!import.meta.env.DEV || typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('debug3d') === '1';
  }, []);

  const wrapperRef = useRef<HTMLDivElement>(null);

  const slides: ShowcaseProjectSlide[] = useMemo(() => {
    const visible = projects.filter((p) => p.visible !== false);
    if (visible.length === 0) {
      return [
        {
          id: 'fallback-bot',
          title: 'Universal Job Apply Bot',
          category: 'Browser Automation',
          tech: ['Python', 'Selenium', 'FastAPI', 'React'],
          screenPath: '/universal-job-apply-bot.png',
          coverImage: '/universal-job-apply-bot.png',
        },
        {
          id: 'fallback-inv',
          title: 'Inventory Management System',
          category: 'ERP & POS',
          tech: ['React 19', 'TypeScript', 'Node.js', 'Supabase'],
          screenPath: '/inventory-mockup.jpg',
          coverImage: '/inventory-mockup.jpg',
        },
        {
          id: 'fallback-edtech',
          title: 'EdTech Learning Platform',
          category: 'EdTech SaaS',
          tech: ['React', 'TypeScript', 'Supabase', 'Tailwind'],
          screenPath: '/EdTech Learning Platform.png',
          coverImage: '/EdTech Learning Platform.png',
        },
        {
          id: 'fallback-bytefest',
          title: 'ByteFest 2K25 Website',
          category: 'Event Platform',
          tech: ['React.js', 'Tailwind CSS'],
          screenPath: '/bytefest2k25.png',
          coverImage: '/bytefest2k25.png',
        },
      ];
    }
    return visible.map((p) => {
      const matched = SLIDE_SCREEN_MAP.find((m) => m.match.test(p.title));
      const exactCover = p.coverImage?.trim() || '';
      const firstScreenshot =
        Array.isArray(p.screenshots) && p.screenshots.length > 0
          ? p.screenshots[0]?.trim() || ''
          : '';
      // Match the exact original image used in the gallery cards right below the laptop
      const primaryImage = exactCover || firstScreenshot || matched?.screenPath || '';
      return {
        id: p.id,
        title: p.title,
        category: p.category || 'Full-Stack App',
        tech: p.tech || [],
        screenPath: exactCover || firstScreenshot || matched?.screenPath || '',
        coverImage: primaryImage,
        project: p,
      };
    });
  }, [projects]);

  const [prevExternalId, setPrevExternalId] = useState<string | undefined>(externalProjectId);
  if (externalProjectId && externalProjectId !== prevExternalId) {
    setPrevExternalId(externalProjectId);
    const matchedIdx = slides.findIndex((s) => s.id === externalProjectId);
    if (matchedIdx >= 0 && matchedIdx !== activeSlideIndex) {
      setActiveSlideIndex(matchedIdx);
    }
  }

  const currentSlide = slides[activeSlideIndex % slides.length] || slides[0];

  // IntersectionObserver: defer MacBook GLB probing until within 1 viewport of entering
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

  const canRender3D = Boolean(webglOk && !shouldReduceMotion && !modelFailed);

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
      {/* Enlarged ASUS TUF 3D Stage with Prev/Next controls */}
      <div
        role="region"
        aria-label={`ASUS TUF showcase displaying ${currentSlide.title}`}
        className="relative w-full h-[300px] sm:h-[390px] lg:h-[430px] flex items-center justify-center touch-pan-y"
      >
        <button
          type="button"
          onClick={handlePrevSlide}
          aria-label="Previous project"
          className="absolute left-0 sm:left-1 z-30 w-11 h-11 rounded-full border border-white/15 bg-black/70 backdrop-blur-md text-zinc-200 hover:border-[#FF6A00] hover:text-[#FF6A00] flex items-center justify-center transition-colors shadow-lg cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
        >
          <ChevronLeft size={18} />
        </button>

        <AnimatePresence mode="wait">
          <motion.div
            key={`macbook-${exitPulse}`}
            initial={
              exitPulse > 0 && !shouldReduceMotion
                ? { opacity: 0.35, scale: 1.25 }
                : { opacity: 0, scale: 0.94 }
            }
            animate={
              enteringProject
                ? { opacity: 0, scale: 1.45 }
                : { opacity: 1, scale: 1 }
            }
            exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.35 } }}
            transition={{
              duration: enteringProject ? 0.34 : 0.45,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="w-full h-full flex items-center justify-center px-10 sm:px-14 relative"
          >
            {/* Subtle warm orange radial studio glow behind MacBook */}
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] sm:w-[420px] h-[260px] sm:h-[340px] rounded-full pointer-events-none opacity-60 blur-2xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,106,0,0.18) 0%, rgba(255,106,0,0.03) 55%, transparent 72%)',
              }}
            />

            {canRender3D ? (
              <Suspense
                fallback={
                  <div className="rounded-3xl border border-white/10 bg-white/[0.03] animate-pulse w-[380px] h-[250px]" />
                }
              >
                <div className="w-full h-full">
                  <LazyAsusTufShowcaseCanvas
                    slide={currentSlide}
                    slides={slides}
                    accentHex={accentHex}
                    isInView={isInView}
                    pointerOffset={pointerOffset}
                    onSelectProject={handleOpenCurrentProject}
                    onError={() => setModelFailed(true)}
                  />
                </div>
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
                <div className="w-[290px] sm:w-[440px] md:w-[500px] lg:w-[530px]">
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
          className="absolute right-0 sm:right-1 z-30 w-11 h-11 rounded-full border border-white/15 bg-black/70 backdrop-blur-md text-zinc-200 hover:border-[#FF6A00] hover:text-[#FF6A00] flex items-center justify-center transition-colors shadow-lg cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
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

      {/* ?debug3d=1 Diagnostics Panel */}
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
              asus-tuf-a15
            </span>
          </div>
          <div>
            <span className="text-zinc-500">Renderer Path:</span>{' '}
            <span className="text-emerald-400">
              {canRender3D ? '(a) 3D ASUS TUF A15/A16 RGB' : '(b) Static CSS Fallback'}
            </span>
          </div>
          <div className="mt-1">
            <span className="text-zinc-500">Active Slide:</span> {currentSlide.title}
          </div>
        </div>
      ) : null}
    </div>
  );
};
