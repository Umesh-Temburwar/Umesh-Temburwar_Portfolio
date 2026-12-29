import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ExternalLink, Hand } from 'lucide-react';
import { CoverflowCarousel, type CoverflowSlide } from '@/components/ui/coverflow-carousel';
import type { ProjectItem } from '@/data/portfolio';
import { createProjectPlaceholderSvgDataUri } from './projectCoverPlaceholder';

const HINT_DISMISSED_KEY = 'ut_coverflow_hint_dismissed_v1';

interface ProjectsCoverflowGalleryProps {
  projects: ProjectItem[];
  effectMode?: 'coverflow' | 'flat';
  reflection?: boolean;
  desktopRotate?: number;
  depth?: number;
  onActiveProjectChange?: (project: ProjectItem) => void;
}

function getSafeCoverSrc(project: ProjectItem): string {
  const candidate = project.coverImage?.trim() || project.screenshots?.[0]?.trim() || '';
  const isExternalDemo = /^https?:\/\//i.test(candidate);
  if (!candidate || isExternalDemo) {
    return createProjectPlaceholderSvgDataUri(
      project.title,
      project.category || 'Project',
      project.tech
    );
  }
  return candidate;
}

export const ProjectsCoverflowGallery: React.FC<ProjectsCoverflowGalleryProps> = ({
  projects,
  effectMode = 'coverflow',
  reflection = true,
  desktopRotate = 44,
  depth = 0.6,
  onActiveProjectChange,
}) => {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const shouldReduceMotion = Boolean(prefersReducedMotion);

  const visibleProjects = useMemo(
    () => projects.filter((p) => p.visible !== false),
    [projects]
  );

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [viewportMode, setViewportMode] = useState<'mobile' | 'tablet' | 'desktop'>(() => {
    if (typeof window === 'undefined') return 'desktop';
    if (window.innerWidth < 640) return 'mobile';
    if (window.innerWidth < 1024) return 'tablet';
    return 'desktop';
  });

  const [showHint, setShowHint] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      return window.sessionStorage.getItem(HINT_DISMISSED_KEY) !== '1';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 640) setViewportMode('mobile');
      else if (window.innerWidth < 1024) setViewportMode('tablet');
      else setViewportMode('desktop');
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const slides: CoverflowSlide[] = useMemo(
    () =>
      visibleProjects.map((p, idx) => ({
        id: p.id,
        title: p.title,
        subtitle: p.category || 'Full-Stack Project',
        image: getSafeCoverSrc(p),
        badge: String(idx + 1).padStart(2, '0'),
      })),
    [visibleProjects]
  );

  const activeProject =
    visibleProjects[selectedIndex % Math.max(1, visibleProjects.length)] || visibleProjects[0];

  const handleSelectedChange = useCallback(
    (idx: number) => {
      setSelectedIndex(idx);
      const proj = visibleProjects[idx];
      if (proj) onActiveProjectChange?.(proj);
    },
    [visibleProjects, onActiveProjectChange]
  );

  const handleFirstInteract = useCallback(() => {
    setShowHint(false);
    try {
      window.sessionStorage.setItem(HINT_DISMISSED_KEY, '1');
    } catch {
      // Ignore storage failures
    }
  }, []);

  const handleSlideOpen = useCallback(
    (idx: number) => {
      const proj = visibleProjects[idx];
      if (!proj) return;
      navigate(`/projects/${proj.id}`);
    },
    [visibleProjects, navigate]
  );

  if (visibleProjects.length === 0) return null;

  const cardWidth =
    viewportMode === 'mobile'
      ? 'clamp(230px, 66vw, 320px)'
      : viewportMode === 'tablet'
      ? 'clamp(260px, 48vw, 420px)'
      : 'clamp(300px, 34vw, 520px)';

  const effectiveRotate =
    effectMode === 'flat' ? 0 : viewportMode === 'mobile' ? 36 : desktopRotate;
  const effectiveDepth = effectMode === 'flat' ? 0.25 : depth;
  const effectiveFade = effectMode === 'flat' ? 0.18 : 0.12;

  const titleWords = activeProject.title.trim().split(/\s+/);
  const titleLead = titleWords.length > 1 ? titleWords.slice(0, -1).join(' ') : activeProject.title;
  const titleAccent = titleWords.length > 1 ? titleWords[titleWords.length - 1] : '';
  const visibleTech = activeProject.tech.slice(0, 5);
  const extraTechCount = Math.max(0, activeProject.tech.length - 5);

  const counterText = `${String(selectedIndex + 1).padStart(2, '0')} / ${String(
    visibleProjects.length
  ).padStart(2, '0')}`;

  return (
    <div className="w-full space-y-6">
      <CoverflowCarousel
        slides={slides}
        loop={true}
        aspectRatio={1.6}
        cardWidth={cardWidth}
        perspective={3}
        rotate={effectiveRotate}
        depth={effectiveDepth}
        falloff={0.56}
        fade={effectiveFade}
        gap={0.05}
        reflection={effectMode === 'coverflow' && reflection}
        showCaption={false}
        showDots={true}
        showArrows={true}
        ariaLabel="Projects carousel"
        onSelectedChange={handleSelectedChange}
        onSlideOpen={handleSlideOpen}
        onFirstInteract={handleFirstInteract}
        renderBadge={(slide) => (
          <span className="preserve-dark absolute top-3 left-3 z-20 px-2.5 py-1 rounded-full bg-black/75 border border-white/15 font-mono text-[11px] font-semibold text-[#FF7A1A] backdrop-blur-md">
            {slide.badge}
          </span>
        )}
      />

      {/* Interaction Hint (disappears after first interaction, persisted in sessionStorage) */}
      {showHint ? (
        <div className="flex items-center justify-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-400">
          <Hand
            size={13}
            className={`text-[#FF6A00] ${shouldReduceMotion ? '' : 'animate-pulse'}`}
          />
          <span>DRAG • SWIPE • ARROW KEYS</span>
        </div>
      ) : null}

      {/* Selected Project Detail Panel */}
      <div className="max-w-3xl mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeProject.id}
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-2xl border border-white/10 bg-[#0b0b0e]/92 backdrop-blur-md p-6 sm:p-7 shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#FF6A00] font-semibold">
                {counterText}
              </span>
              <span className="font-mono text-[11px] uppercase tracking-widest text-zinc-400">
                {activeProject.category || 'Full-Stack Application'}
              </span>
            </div>

            <h3 className="text-2xl sm:text-3xl text-white tracking-tight leading-tight mb-2.5">
              <span className="font-sans font-bold">{titleLead} </span>
              {titleAccent ? (
                <span className="font-editorial italic font-normal text-[#FF6A00]">
                  {titleAccent}
                </span>
              ) : null}
            </h3>

            <p className="text-sm text-zinc-300 font-sans leading-relaxed line-clamp-2 mb-5">
              {activeProject.shortDescription || activeProject.description}
            </p>

            {/* Tech Chips (max 5 + "+N") */}
            <div className="flex flex-wrap gap-2 mb-6">
              {visibleTech.map((tech) => (
                <span
                  key={tech}
                  className="font-mono text-[11px] text-zinc-300 bg-white/[0.04] border border-white/10 px-2.5 py-1 rounded-lg"
                >
                  {tech}
                </span>
              ))}
              {extraTechCount > 0 ? (
                <span className="font-mono text-[11px] text-[#FF7A1A] bg-[#FF6A00]/10 border border-[#FF6A00]/30 px-2.5 py-1 rounded-lg">
                  +{extraTechCount}
                </span>
              ) : null}
            </div>

            {/* Action Buttons (44-48px tap targets) */}
            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-white/10">
              {activeProject.liveUrl ? (
                <a
                  href={activeProject.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-5 rounded-full bg-[#FF6A00] hover:opacity-90 text-black font-mono text-xs uppercase tracking-widest font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <ExternalLink size={14} />
                  <span>Live demo</span>
                </a>
              ) : null}

              {activeProject.githubUrl ? (
                <a
                  href={activeProject.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-5 rounded-full border border-white/15 hover:border-[#FF6A00] text-white hover:text-[#FF7A1A] font-mono text-xs uppercase tracking-widest inline-flex items-center gap-2 transition-colors"
                >
                  <span>Source code</span>
                </a>
              ) : null}

              <Link
                to={`/projects/${activeProject.id}`}
                className="min-h-[44px] px-4 font-mono text-xs uppercase tracking-widest text-zinc-300 hover:text-[#FF6A00] inline-flex items-center gap-1.5 transition-colors ml-auto"
              >
                <span>Case study</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};
