import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CoverflowSlide {
  id: string;
  title: string;
  subtitle?: string;
  image: string;
  badge?: string;
}

export interface CoverflowCarouselProps {
  slides: CoverflowSlide[];
  initialIndex?: number;
  loop?: boolean;
  aspectRatio?: number;
  cardWidth?: string;
  perspective?: number;
  rotate?: number;
  depth?: number;
  falloff?: number;
  fade?: number;
  gap?: number;
  reflection?: boolean;
  showCaption?: boolean;
  showDots?: boolean;
  showArrows?: boolean;
  className?: string;
  ariaLabel?: string;
  onSelectedChange?: (index: number) => void;
  onSlideOpen?: (index: number) => void;
  onFirstInteract?: () => void;
  renderBadge?: (slide: CoverflowSlide, index: number) => React.ReactNode;
}

function wrapIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return ((index % length) + length) % length;
}

function shortestDelta(from: number, to: number, length: number, loop: boolean): number {
  if (!loop || length <= 1) return to - from;
  let diff = (to - from) % length;
  if (diff > length / 2) diff -= length;
  if (diff < -length / 2) diff += length;
  return diff;
}

export const CoverflowCarousel: React.FC<CoverflowCarouselProps> = ({
  slides,
  initialIndex = 0,
  loop = true,
  aspectRatio = 1,
  cardWidth = 'clamp(260px, 34vw, 520px)',
  perspective = 3,
  rotate = 44,
  depth = 0.6,
  falloff = 0.56,
  fade = 0.12,
  gap = 0.05,
  reflection = false,
  showCaption = false,
  showDots = true,
  showArrows = true,
  className,
  ariaLabel = 'Projects carousel',
  onSelectedChange,
  onSlideOpen,
  onFirstInteract,
  renderBadge,
}) => {
  const total = slides.length;
  const frameRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const dimRefs = useRef<Array<HTMLDivElement | null>>([]);

  // Continuous position & physics refs (zero React re-renders during drag/settle)
  const posRef = useRef<number>(initialIndex);
  const targetRef = useRef<number>(initialIndex);
  const velRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);
  const spreadRef = useRef<number>(0); // 0 -> 1 on entrance fan-out
  const tiltRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const interactedRef = useRef<boolean>(false);
  const activeIndexRef = useRef<number>(wrapIndex(initialIndex, total));

  const [activeIndex, setActiveIndex] = useState<number>(() => wrapIndex(initialIndex, total));
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [supportsReflection, setSupportsReflection] = useState<boolean>(false);

  // Detect prefers-reduced-motion & Chromium/Safari non-touch reflection support
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReducedMotion(Boolean(mq?.matches));
    syncMotion();
    mq?.addEventListener?.('change', syncMotion);

    const isTouch = Boolean(window.matchMedia?.('(pointer: coarse)').matches);
    const isFirefox = navigator.userAgent.toLowerCase().includes('firefox');
    const cssOk =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('-webkit-box-reflect', 'below 8px linear-gradient(transparent, black)');
    setSupportsReflection(!isTouch && !isFirefox && cssOk);

    return () => mq?.removeEventListener?.('change', syncMotion);
  }, []);

  const markInteracted = useCallback(() => {
    if (!interactedRef.current) {
      interactedRef.current = true;
      onFirstInteract?.();
    }
  }, [onFirstInteract]);

  const paint = useCallback(() => {
    const frameEl = frameRef.current;
    if (!frameEl || total === 0) return;

    const firstCard = cardRefs.current[0];
    const cardW = firstCard?.offsetWidth || 340;
    const spread = spreadRef.current;
    const pos = posRef.current;

    let closestIdx = 0;
    let minAbsDist = Infinity;

    for (let i = 0; i < total; i++) {
      const card = cardRefs.current[i];
      if (!card) continue;

      let d = i - pos;
      if (loop && total > 1) {
        d = ((d % total) + total) % total;
        if (d > total / 2) d -= total;
      }

      const absD = Math.abs(d);
      if (absD < minAbsDist) {
        minAbsDist = absD;
        closestIdx = i;
      }

      // Apply entrance fan-out spread factor
      const effD = d * spread;
      const effAbs = Math.abs(effD);
      const sign = effD >= 0 ? 1 : -1;

      const xOffset = effD * cardW * (falloff + gap);
      const zOffset = -Math.min(effAbs, 3.5) * cardW * depth * 0.55;
      const rotY = -sign * Math.min(effAbs, 1.35) * rotate;
      const scale = Math.max(0.68, 1 - Math.min(effAbs, 2.5) * 0.12);
      const opacity = Math.max(0, 1 - effAbs * fade * 2.2);
      const zIdx = Math.round((total - effAbs) * 10);

      const isActive = absD < 0.5;
      card.dataset.active = isActive ? 'true' : 'false';

      // Subtle desktop hover tilt on centered card only
      const hoverX = isActive ? tiltRef.current.x * 4 : 0;
      const hoverY = isActive ? tiltRef.current.y * 4 : 0;

      card.style.transform = `translate3d(calc(-50% + ${xOffset.toFixed(
        2
      )}px), -50%, ${zOffset.toFixed(2)}px) rotateY(${(rotY + hoverY).toFixed(
        2
      )}deg) rotateX(${hoverX.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      card.style.opacity = opacity.toFixed(3);
      card.style.zIndex = String(zIdx);
      card.style.pointerEvents = effAbs > 2.6 ? 'none' : 'auto';

      // Optional reflection on centered card only (desktop WebKit/Blink)
      if (reflection && supportsReflection && isActive && !reducedMotion) {
        card.style.setProperty(
          '-webkit-box-reflect',
          'below 10px linear-gradient(transparent 74%, rgba(0,0,0,0.22))'
        );
      } else {
        card.style.removeProperty('-webkit-box-reflect');
      }

      const dimEl = dimRefs.current[i];
      if (dimEl) {
        const dimOpacity = isActive ? 0 : Math.min(0.62, effAbs * 0.28);
        dimEl.style.opacity = dimOpacity.toFixed(3);
      }
    }

    if (closestIdx !== activeIndexRef.current) {
      activeIndexRef.current = closestIdx;
      setActiveIndex(closestIdx);
      onSelectedChange?.(closestIdx);
    }
  }, [
    total,
    loop,
    falloff,
    gap,
    depth,
    rotate,
    fade,
    reflection,
    supportsReflection,
    reducedMotion,
    onSelectedChange,
  ]);

  const stopAnim = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const settle = useCallback(() => {
    if (total === 0) return;

    if (reducedMotion) {
      stopAnim();
      spreadRef.current = 1;
      posRef.current = targetRef.current;
      velRef.current = 0;
      paint();
      return;
    }

    if (rafRef.current !== null) return;
    lastFrameTimeRef.current = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTimeRef.current) / 1000));
      lastFrameTimeRef.current = now;

      // Smoothly advance entrance fan-out
      if (spreadRef.current < 0.999) {
        spreadRef.current += (1 - spreadRef.current) * Math.min(1, dt * 8.5);
      } else {
        spreadRef.current = 1;
      }

      const diff = targetRef.current - posRef.current;
      const spring = 1 - Math.exp(-12 * dt);
      posRef.current += diff * spring;
      velRef.current *= Math.exp(-10 * dt);

      paint();

      if (Math.abs(diff) > 0.0015 || spreadRef.current < 0.999) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        posRef.current = targetRef.current;
        velRef.current = 0;
        spreadRef.current = 1;
        rafRef.current = null;
        paint();
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [total, reducedMotion, stopAnim, paint]);

  // Entrance fan-out when scrolled into view
  useEffect(() => {
    const el = frameRef.current;
    if (!el || total === 0) return;

    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      spreadRef.current = 1;
      paint();
      return;
    }

    let triggered = false;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !triggered) {
          triggered = true;
          spreadRef.current = 0.08;
          settle();
          obs.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [total, reducedMotion, paint, settle]);

  // Repaint on window resize
  useEffect(() => {
    const onResize = () => paint();
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      stopAnim();
    };
  }, [paint, stopAnim]);

  const goTo = useCallback(
    (index: number) => {
      if (total === 0) return;
      markInteracted();
      const wrapped = wrapIndex(index, total);
      if (loop) {
        const currentLogical = wrapIndex(Math.round(posRef.current), total);
        const delta = shortestDelta(currentLogical, wrapped, total, true);
        targetRef.current = Math.round(posRef.current) + delta;
      } else {
        targetRef.current = Math.max(0, Math.min(total - 1, wrapped));
      }
      settle();
    },
    [total, loop, markInteracted, settle]
  );

  // Pointer drag + inertia + hit-tested click vs drag
  const dragRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    lastX: 0,
    downTime: 0,
    movedDist: 0,
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || total === 0) return;
    const frame = frameRef.current;
    if (!frame) return;

    stopAnim();
    spreadRef.current = 1;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      lastX: e.clientX,
      downTime: performance.now(),
      movedDist: 0,
    };

    try {
      frame.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointerId
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragRef.current;
    const frame = frameRef.current;
    if (!frame || total === 0) return;

    if (ds.active && e.pointerId === ds.pointerId) {
      const dx = e.clientX - ds.lastX;
      ds.lastX = e.clientX;
      ds.movedDist += Math.abs(dx);
      if (ds.movedDist >= 6) {
        markInteracted();
      }
      const cardW = cardRefs.current[0]?.offsetWidth || 340;
      const deltaPos = -dx / (cardW * 0.72);
      posRef.current += deltaPos;
      if (!loop) {
        posRef.current = Math.max(-0.35, Math.min(total - 0.65, posRef.current));
      }
      velRef.current = deltaPos;
      paint();
      return;
    }

    // Desktop hover tilt on centered card without fighting drag
    if (e.pointerType !== 'touch' && !reducedMotion) {
      const rect = frame.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      tiltRef.current = { x: -ny, y: nx };
      paint();
    }
  };

  const handlePointerLeave = () => {
    if (!dragRef.current.active && (tiltRef.current.x !== 0 || tiltRef.current.y !== 0)) {
      tiltRef.current = { x: 0, y: 0 };
      paint();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragRef.current;
    if (!ds.active || e.pointerId !== ds.pointerId) return;
    ds.active = false;

    const frame = frameRef.current;
    if (frame && frame.hasPointerCapture?.(e.pointerId)) {
      try {
        frame.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }

    const elapsed = performance.now() - ds.downTime;
    const isClick = ds.movedDist < 6 && elapsed < 250;

    if (isClick) {
      // Hit-test cards by bounding rect & z-index order
      const candidates: Array<{ idx: number; z: number }> = [];
      for (let i = 0; i < total; i++) {
        const card = cardRefs.current[i];
        if (!card) continue;
        const rect = card.getBoundingClientRect();
        if (
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom
        ) {
          candidates.push({ idx: i, z: Number(card.style.zIndex || 0) });
        }
      }
      candidates.sort((a, b) => b.z - a.z);
      const hitIdx = candidates[0]?.idx;
      if (hitIdx !== undefined) {
        markInteracted();
        if (hitIdx === activeIndexRef.current) {
          onSlideOpen?.(hitIdx);
        } else {
          goTo(hitIdx);
        }
        return;
      }
    }

    // Settle with inertia (unless reducedMotion)
    const inertia = reducedMotion ? 0 : Math.max(-1.5, Math.min(1.5, velRef.current * 4.5));
    let nextTarget = Math.round(posRef.current + inertia);
    if (!loop) {
      nextTarget = Math.max(0, Math.min(total - 1, nextTarget));
    }
    targetRef.current = nextTarget;
    settle();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (total === 0) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goTo(activeIndexRef.current + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goTo(activeIndexRef.current - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      goTo(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      goTo(total - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      markInteracted();
      onSlideOpen?.(activeIndexRef.current);
    }
  };

  const currentSlide = useMemo(() => slides[activeIndex], [slides, activeIndex]);

  if (total === 0) return null;

  return (
    <div className={cn('relative w-full select-none', className)}>
      {/* Live region announcing active slide for screen readers */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {currentSlide ? `Project ${activeIndex + 1} of ${total}: ${currentSlide.title}` : ''}
      </div>

      {/* 3D Coverflow Stage Frame (clips 3D overflow so page never scrolls horizontally) */}
      <div
        ref={frameRef}
        role="region"
        aria-roledescription="carousel"
        aria-label={ariaLabel}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        style={
          {
            '--cf-card': cardWidth,
            '--cf-aspect': String(aspectRatio),
            touchAction: 'pan-y',
            contain: 'paint',
          } as React.CSSProperties
        }
        className="relative w-full overflow-hidden py-8 sm:py-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded-2xl cursor-grab active:cursor-grabbing"
      >
        {/* Perspective Track */}
        <div
          className="relative w-full mx-auto"
          style={{
            height: `calc(var(--cf-card) / var(--cf-aspect))`,
            minHeight: '190px',
            perspective: `calc(var(--cf-card) * ${perspective})`,
            transformStyle: 'preserve-3d',
          }}
        >
          {slides.map((slide, idx) => (
            <div
              key={slide.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              data-active={idx === activeIndex ? 'true' : 'false'}
              style={{
                width: 'var(--cf-card)',
                aspectRatio: String(aspectRatio),
                left: '50%',
                top: '50%',
                transform: 'translate3d(-50%, -50%, 0px)',
                willChange: 'transform, opacity',
                boxShadow:
                  idx === activeIndex ? '0 0 32px var(--theme-accent-glow)' : undefined,
              }}
              className={cn(
                'group absolute rounded-2xl border border-white/10 bg-[#0d0d11] shadow-2xl shadow-black/60 overflow-hidden transition-[box-shadow,border-color] duration-300',
                'data-[active=true]:border-[#FF6A00] data-[active=true]:ring-1 data-[active=true]:ring-[var(--theme-accent)]'
              )}
            >
              <img
                src={slide.image}
                alt={slide.title}
                width={1280}
                height={800}
                loading={idx < 3 ? 'eager' : 'lazy'}
                decoding={idx < 3 ? 'sync' : 'async'}
                fetchPriority={idx === 0 ? 'high' : undefined}
                draggable={false}
                className="w-full h-full object-cover object-top pointer-events-none select-none"
              />

              {/* Subtle distance dimming overlay for side cards */}
              <div
                ref={(el) => {
                  dimRefs.current[idx] = el;
                }}
                aria-hidden="true"
                className="absolute inset-0 bg-black pointer-events-none transition-opacity duration-200"
                style={{ opacity: idx === activeIndex ? 0 : 0.35 }}
              />

              {/* Top-left badge visible on centered card only */}
              {renderBadge ? (
                <div className="opacity-0 group-data-[active=true]:opacity-100 transition-opacity duration-200">
                  {renderBadge(slide, idx)}
                </div>
              ) : null}
            </div>
          ))}
        </div>

        {/* Desktop Prev / Next Glass Controls (hidden on mobile; swipe instead) */}
        {showArrows && total > 1 ? (
          <>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                goTo(activeIndexRef.current - 1);
              }}
              aria-label="Previous project"
              className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 z-40 w-11 h-11 rounded-full bg-black/50 backdrop-blur-md border border-white/10 text-white hover:border-[#FF6A00] hover:text-[#FF6A00] items-center justify-center transition-colors shadow-lg cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                goTo(activeIndexRef.current + 1);
              }}
              aria-label="Next project"
              className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 z-40 w-11 h-11 rounded-full bg-black/50 backdrop-blur-md border border-white/10 text-white hover:border-[#FF6A00] hover:text-[#FF6A00] items-center justify-center transition-colors shadow-lg cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              <ChevronRight size={18} />
            </button>
          </>
        ) : null}
      </div>

      {/* Optional built-in caption */}
      {showCaption && currentSlide ? (
        <div className="mt-3 text-center">
          <p className="font-editorial text-xl text-white">{currentSlide.title}</p>
          {currentSlide.subtitle ? (
            <p className="font-mono text-xs text-white/60 mt-1">{currentSlide.subtitle}</p>
          ) : null}
        </div>
      ) : null}

      {/* Optional pagination dots */}
      {showDots && total > 1 ? (
        <div className="mt-3 flex items-center justify-center gap-2" role="tablist" aria-label="Carousel pagination">
          {slides.map((s, idx) => {
            const isSel = idx === activeIndex;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={isSel}
                aria-label={`Go to ${s.title}`}
                onClick={() => goTo(idx)}
                className={cn(
                  'h-2.5 rounded-full transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500',
                  isSel ? 'w-7 bg-[#FF6A00]' : 'w-2.5 bg-white/20 hover:bg-white/45'
                )}
              />
            );
          })}
        </div>
      ) : null}
    </div>
  );
};
