import React, { useState, useEffect, useRef, Suspense } from 'react';
import { motion, AnimatePresence, useReducedMotion, useScroll, useTransform, useMotionValue, useAnimationFrame, LayoutGroup } from 'framer-motion';
import { ArrowRight, ExternalLink, X, Menu, Mail, Phone, Copy, Check, Lock, ShieldCheck } from 'lucide-react';
import { IconLinkedin } from './components/icons/BrandIcons';
import { useLocation, Link, Routes, Route, useNavigate } from 'react-router-dom';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import Resume from './pages/Resume';
import Contact from './pages/Contact';
import NotFound from './pages/NotFound';

import { type ProjectItem } from './data/portfolio';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';
import { SmoothScrollProvider, useSmoothScroll } from './context/SmoothScrollContext';
import { TiltCard3D } from '@/components/TiltCard3D';
import { CustomCursor } from '@/components/CustomCursor';
import { IntroProvider, useIntro } from '@/context/IntroContext';
import { LaptopIntro } from '@/components/intro/LaptopIntro';
import { HeroSection } from '@/components/sections/HeroSection';
import { SkillsSection } from '@/components/sections/SkillsSection';
import { SectionDotIndicator } from '@/components/SectionDotIndicator';
import { AnimatedTable } from '@/components/AnimatedTable';
import { MagneticButton } from '@/components/MagneticButton';
import { CertificationFlipCard } from '@/components/CertificationFlipCard';
import { DeviceShowcase } from '@/components/showcase/DeviceShowcase';
import { ProjectsCoverflowGallery } from '@/components/showcase/ProjectsCoverflowGallery';
import { CreditsModal } from '@/components/showcase/CreditsModal';
import { initSectionScrollOrchestrator } from '@/lib/scrollOrchestrator';

const Scene = React.lazy(() => import('@/components/three/Scene'));
const Admin = React.lazy(() => import('./pages/Admin'));

// --- GITHUB ICON ---
const Github = ({ size = 20, className = '', ...props }: React.SVGProps<SVGSVGElement> & { size?: number | string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} {...props} aria-hidden="true">
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.2c3-.3 6-1.5 6-6.5a5.5 5.5 0 0 0-1.5-3.8 5.5 5.5 0 0 0-.1-3.8s-1.2-.4-3.9 1.4a13.4 13.4 0 0 0-7 0C6.2 2.7 5 3.1 5 3.1a5.5 5.5 0 0 0-.1 3.8A5.5 5.5 0 0 0 3 10.7c0 5 3 6.2 6 6.5a4.8 4.8 0 0 0-1 3.2v4"></path>
  </svg>
);

// --- MARQUEE TECH TICKER ---
const Marquee = ({ items }: { items: string[] }) => {
  const shouldReduceMotion = useReducedMotion();
  const baseX = useMotionValue(0);
  const x = useTransform(baseX, (v: number) => `${v}%`);

  useAnimationFrame((_t, delta) => {
    if (shouldReduceMotion) return;
    const moveBy = 0.003 * delta;
    let newX = baseX.get() - moveBy;
    if (newX <= -50) newX += 50;
    baseX.set(newX);
  });

  return (
    <div className="w-full max-w-full py-5 px-5 sm:px-8 border-y border-white/10 overflow-hidden bg-black/50 backdrop-blur-md flex whitespace-nowrap select-none">
      <motion.div className="flex gap-10 sm:gap-12 items-center" style={{ x }}>
        {[...items, ...items, ...items, ...items].map((item, i) => (
          <span key={i} className="text-xs md:text-sm font-mono text-zinc-400 uppercase tracking-[0.22em] flex items-center gap-4 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF7A1A]/70" />
            {item}
          </span>
        ))}
      </motion.div>
    </div>
  );
};

// --- SECTION HEADER (CINEMATIC EDITORIAL) ---
const SectionHeader = ({ num, title, subtitle }: { num: string; title: string; subtitle?: string }) => (
  <div className="relative z-10 col-span-12 mb-10 md:mb-14 border-b border-white/10 pb-5">
    <div data-section-num className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.25em] text-[#FF7A1A] mb-3">
      <span className="inline-block w-2 h-2 bg-[#FF7A1A]" />
      <span>{num}</span>
    </div>
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
      <h2
        className="font-editorial italic tracking-tight text-white leading-[1.06]"
        style={{ fontSize: 'clamp(2.2rem, 5vw, 4.2rem)' }}
      >
        {title}
      </h2>
      {subtitle && <span data-section-sub className="font-mono text-xs text-zinc-400 uppercase tracking-widest">{subtitle}</span>}
    </div>
  </div>
);

// --- FLOATING NAVBAR (ALIGNED WITH SECTION SEQUENCE) ---
const defaultNavItems = [
  { name: 'About', href: '#about' },
  { name: 'Skills', href: '#skills' },
  { name: 'Projects', href: '#projects' },
  { name: 'Experience', href: '#experience' },
  { name: 'Education', href: '#education' },
  { name: 'Certifications', href: '#certifications' },
  { name: 'Contact', href: '#contact' },
];

const FloatingNavBar = ({
  activeSection,
  setActiveSection,
}: {
  activeSection: string;
  setActiveSection: React.Dispatch<React.SetStateAction<string>>;
}) => {
  const { data: portfolioData } = usePortfolio();
  const { lenis, scrollTo } = useSmoothScroll();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const lastScrollY = useRef(0);
  const lastDir = useRef<'up' | 'down'>('up');
  const isNavClickLocked = useRef(false);
  const unlockTimerRef = useRef<number | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const rawNavItems = portfolioData.navbar?.items?.length ? portfolioData.navbar.items : defaultNavItems;
  const sectionVisMap = portfolioData.sectionVisibility as Record<string, boolean> | undefined;
  const emptyListSections: Record<string, boolean> = {
    projects: portfolioData.projects.every((p) => p.visible === false),
    experience: portfolioData.experience.every((e) => e.visible === false),
    education: portfolioData.education.every((e) => e.visible === false),
    certifications: portfolioData.certifications.every((c) => c.visible === false),
  };
  const visibleNavItems = rawNavItems.filter((item) => {
    if ((item as { visible?: boolean }).visible === false) return false;
    const hashId = item.href.startsWith('#') ? item.href.slice(1) : '';
    if (hashId && ((sectionVisMap && sectionVisMap[hashId] === false) || emptyListSections[hashId])) {
      return false;
    }
    return true;
  });
  const maxNavTabs = (portfolioData.navbar as { maxVisibleItems?: number })?.maxVisibleItems;
  const navItems = maxNavTabs && maxNavTabs > 0 ? visibleNavItems.slice(0, maxNavTabs) : visibleNavItems;

  // Single Lenis scroll source with ref + transform-only class toggle (zero React re-renders on scroll)
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const applyNavState = (y: number) => {
      const el = headerRef.current;
      if (!el || isNavClickLocked.current) return;

      if (y < 40) {
        el.classList.remove('navbar-compact');
        lastDir.current = 'up';
        lastScrollY.current = y;
        return;
      }

      const delta = y - lastScrollY.current;
      if (Math.abs(delta) < 10) return;

      if (delta > 0 && y > 120 && lastDir.current !== 'down') {
        lastDir.current = 'down';
        el.classList.add('navbar-compact');
      } else if (delta < 0 && lastDir.current !== 'up') {
        lastDir.current = 'up';
        el.classList.remove('navbar-compact');
      }

      lastScrollY.current = y;
    };

    if (!lenis) return;
    const onLenisScroll = (e: { scroll: number }) => applyNavState(e.scroll);
    lenis.on('scroll', onLenisScroll);
    return () => {
      lenis.off('scroll', onLenisScroll);
    };
  }, [lenis]);

  // Track active section via single IntersectionObserver (-45% 0px -45% 0px)
  useEffect(() => {
    if (location.pathname !== '/') return;
    const sectionIds = ['hero', ...navItems.map((item) => item.href.replace('#', ''))];

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      {
        rootMargin: '-45% 0px -45% 0px',
        threshold: 0,
      }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [location.pathname, navItems, setActiveSection]);

  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    if (location.pathname === '/') {
      e.preventDefault();
      isNavClickLocked.current = true;
      headerRef.current?.classList.remove('navbar-compact');
      if (unlockTimerRef.current) window.clearTimeout(unlockTimerRef.current);
      unlockTimerRef.current = window.setTimeout(() => {
        isNavClickLocked.current = false;
      }, 1300);

      scrollTo(`#${id}`, {
        offset: -96,
        duration: 1.2,
        onComplete: () => {
          isNavClickLocked.current = false;
        },
      });
    } else {
      navigate('/' + '#' + id);
    }
  };

  return (
    <>
      {/* Mobile Drawer Click-Outside Backdrop */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[65] lg:hidden pointer-events-auto"
          />
        )}
      </AnimatePresence>

      {/* Fixed height wrapper to prevent layout shift */}
      <div className="no-print fixed top-3 left-0 right-0 h-14 lg:h-16 z-[70] pointer-events-none">
        <header
          ref={headerRef}
          className="navbar-gpu-layer top-0 left-1/2 w-[calc(100%-2rem)] max-w-6xl pointer-events-none"
        >
          <nav
            className="w-full h-14 lg:h-16 flex items-center justify-between gap-3 sm:gap-6 px-3.5 sm:px-5 rounded-full border border-white/10 bg-black/60 backdrop-blur-xl pointer-events-auto relative shadow-[0_8px_32px_rgba(0,0,0,0.65)]"
            aria-label="Main Navigation"
          >
          {/* Zone 1: Logo + Brand Identity */}
          <Link
            to="/"
            onClick={(e) => {
              if (location.pathname === '/') {
                e.preventDefault();
                scrollTo(0, { duration: 1.1 });
              }
            }}
            className="flex items-center gap-3 group cursor-pointer select-none py-0.5 shrink-0"
          >
            <div className="w-9 h-9 lg:w-10 lg:h-10 rounded-full overflow-hidden border border-white/20 group-hover:border-orange-500 group-hover:shadow-[0_0_12px_rgba(245,165,36,0.4)] transition-all duration-300 flex items-center justify-center bg-[#111317] shrink-0">
              <img
                src={(portfolioData.navbar?.avatarUrl && portfolioData.navbar.avatarUrl !== '/umesh.jpg') ? portfolioData.navbar.avatarUrl : ((portfolioData.hero.profilePhoto && portfolioData.hero.profilePhoto !== '/umesh.jpg') ? portfolioData.hero.profilePhoto : '/umesh-cutout.png')}
                alt={portfolioData.navbar?.brandName || portfolioData.hero.name || 'Umesh Temburwar'}
                className="w-full h-full object-cover object-center group-hover:scale-110 transition-transform duration-300"
              />
            </div>
            <div className="flex flex-col text-left">
              <span className="font-bold text-xs sm:text-sm lg:text-base text-white leading-tight whitespace-nowrap group-hover:text-orange-400 transition-colors">
                {portfolioData.navbar?.brandName || portfolioData.hero.name || 'Umesh Temburwar'}
              </span>
              <span className="text-[10px] sm:text-xs font-mono text-orange-400 whitespace-nowrap hidden sm:inline-block">
                {portfolioData.navbar?.brandRole && portfolioData.navbar.brandRole !== 'Computer Science Engineer'
                  ? portfolioData.navbar.brandRole
                  : 'Full Stack Developer'}
              </span>
            </div>
          </Link>

          {/* Zone 2: Navigation Links (Centered, whitespace-nowrap) */}
          <div className="hidden lg:flex items-center justify-center gap-6 xl:gap-8 font-mono text-sm text-white/70 shrink-0">
            {navItems.map((item) => {
              const targetId = item.href.replace('#', '');
              const isActive = location.pathname === '/' && activeSection === targetId;

              return (
                <a
                  key={item.name}
                  href={item.href}
                  onClick={(e) => scrollToSection(e, targetId)}
                  className={`relative py-1 whitespace-nowrap transition-colors ${isActive ? 'text-white font-medium' : 'hover:text-white text-white/70'
                    }`}
                >
                  {item.name}
                  {isActive && (
                    <motion.div
                      layoutId="activeNavIndicator"
                      className="absolute -bottom-1 left-0 right-0 h-[2px] bg-orange-500 rounded-full"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                </a>
              );
            })}
          </div>

          {/* Zone 3: CTA & Mobile Drawer Toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={portfolioData.navbar?.ctaLink || "/contact"}
              className="shrink-0 h-10 px-4 sm:px-5 rounded-full border border-white/20 bg-white/[0.04] text-xs font-mono text-white hover:bg-white hover:text-black transition-all flex items-center gap-1.5 shadow-sm group whitespace-nowrap"
            >
              <span>{portfolioData.navbar?.ctaText || "Let's talk"}</span>
              <span className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform">↗</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className="p-2 text-zinc-200 hover:text-white lg:hidden rounded-lg hover:bg-white/10 transition-colors cursor-pointer shrink-0 min-w-[40px] min-h-[40px] flex items-center justify-center"
              aria-label="Toggle Navigation Menu"
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </nav>
      </header>
      </div>

      {/* Mobile Dropdown Panel Rendered Outside Header Layer (Never Clipped) */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-20 left-4 right-4 bg-[#0a0a0c]/95 backdrop-blur-2xl border border-white/15 rounded-3xl shadow-[0_24px_60px_rgba(0,0,0,0.85)] p-5 flex flex-col gap-3 lg:hidden z-[75] pointer-events-auto max-h-[80vh] overflow-y-auto"
          >
            {/* Drawer Header with explicit Close (X) button */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#FF6A00]">
                <span className="w-2 h-2 rounded-full bg-[#FF6A00]" />
                <span>Navigation</span>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Close Navigation Menu"
                className="w-10 h-10 rounded-full border border-white/15 bg-white/5 text-white hover:border-[#FF6A00] hover:text-[#FF6A00] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Navigation Links */}
            <div className="flex flex-col gap-1">
              {navItems.map((item) => {
                const targetId = item.href.replace('#', '');
                const isActive = location.pathname === '/' && activeSection === targetId;
                return (
                  <a
                    key={item.name}
                    href={item.href}
                    onClick={(e) => {
                      scrollToSection(e, targetId);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`min-h-[46px] px-3.5 rounded-xl flex items-center justify-between text-sm font-mono transition-colors ${
                      isActive
                        ? 'bg-[#FF6A00]/15 text-[#FF6A00] border border-[#FF6A00]/30 font-semibold'
                        : 'text-zinc-200 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span>{item.name}</span>
                    <span className={`text-xs ${isActive ? 'text-[#FF6A00]' : 'text-zinc-500'}`}>↗</span>
                  </a>
                );
              })}
            </div>

            {/* Bottom Action Buttons */}
            <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-2.5">
              <Link
                to="/resume"
                onClick={() => setIsMobileMenuOpen(false)}
                className="min-h-[44px] rounded-full border border-white/20 bg-white/[0.03] flex items-center justify-center text-xs font-mono uppercase tracking-wider text-white hover:border-[#FF6A00] transition-colors"
              >
                View CV
              </Link>
              <Link
                to="/contact"
                onClick={() => setIsMobileMenuOpen(false)}
                className="min-h-[44px] rounded-full bg-[#FF6A00] text-black flex items-center justify-center gap-1.5 text-xs font-mono uppercase tracking-wider font-bold hover:bg-[#ff7f24] transition-colors"
              >
                <span>Let's Talk</span>
                <span>↗</span>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

// --- MAIN APP CONTENT ---
const AppContent = () => {
  const { data: portfolioData } = usePortfolio();
  const { sceneReady } = useIntro();
  const { scrollTo, stop, start } = useSmoothScroll();
  const [selectedProject, setSelectedProject] = useState<ProjectItem | typeof portfolioData.projects[0] | null>(null);
  const [projectExitPulse, setProjectExitPulse] = useState(0);
  const [syncedGalleryProjectId, setSyncedGalleryProjectId] = useState<string | undefined>(undefined);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [masterPassModalOpen, setMasterPassModalOpen] = useState(false);
  const [masterPassInput, setMasterPassInput] = useState('');
  const [masterPassError, setMasterPassError] = useState('');
  const [masterUnlocked, setMasterUnlocked] = useState(false);

  const openMasterModal = () => {
    setMasterPassInput('');
    setMasterPassError('');
    setMasterUnlocked(false);
    setMasterPassModalOpen(true);
  };

  const closeProjectModal = () => {
    setSelectedProject(null);
    setProjectExitPulse((c) => c + 1);
  };
  const [activeSection, setActiveSection] = useState('hero');
  const [copyToast, setCopyToast] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const handleCopy = (value: string, label: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(value);
      setCopyToast(`${label} copied to clipboard`);
      window.setTimeout(() => setCopyToast(null), 2200);
    }
  };

  // Scroll Progress
  const { scrollYProgress } = useScroll();

  const experienceRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const { scrollYProgress: expScrollY } = useScroll({ target: experienceRef, offset: ["start center", "end center"] });

  useEffect(() => {
    if (location.pathname !== '/') return;
    return initSectionScrollOrchestrator(mainRef.current);
  }, [location.pathname]);

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash;
      const timer = setTimeout(() => {
        scrollTo(targetId, { offset: -70, duration: 1.1 });
      }, 100);
      return () => clearTimeout(timer);
    } else {
      scrollTo(0, { immediate: true });
    }
  }, [location, scrollTo]);

  useEffect(() => {
    if (selectedProject || masterPassModalOpen) {
      document.body.style.overflow = 'hidden';
      stop();
    } else {
      document.body.style.overflow = 'unset';
      start();
    }
    return () => {
      document.body.style.overflow = 'unset';
      start();
    };
  }, [selectedProject, masterPassModalOpen, stop, start]);

  // Desktop keyboard shortcut (Ctrl+Shift+A or Alt+Shift+A) & Escape close for Master / Admin Access
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey || e.altKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        openMasterModal();
      } else if (e.key === 'Escape' && masterPassModalOpen) {
        setMasterPassModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [masterPassModalOpen]);

  const allTech = portfolioData.projects.flatMap(p => p.tech).filter((v, i, a) => a.indexOf(v) === i);

  // Resume summary text
  const resumeSummary =
    "Full Stack Developer (React.js, Node.js) and Computer Science graduate with hands-on experience building responsive web applications and REST APIs using React.js, Next.js, JavaScript, TypeScript, Node.js, Express.js, PostgreSQL, MongoDB, Supabase, and Git.";

  if (location.pathname.startsWith('/admin')) {
    return (
      <Routes>
        <Route
          path="/admin/*"
          element={
            <Suspense
              fallback={
                <div className="min-h-screen bg-[#0a0a0a] text-zinc-400 flex items-center justify-center font-mono text-xs">
                  Loading Admin CMS...
                </div>
              }
            >
              <Admin />
            </Suspense>
          }
        />
      </Routes>
    );
  }

  const visibilityMap = portfolioData.sectionVisibility as Record<string, boolean> | undefined;
  const emptyListSections: Record<string, boolean> = {
    projects: portfolioData.projects.every((p) => p.visible === false),
    experience: portfolioData.experience.every((e) => e.visible === false),
    education: portfolioData.education.every((e) => e.visible === false),
    certifications: portfolioData.certifications.every((c) => c.visible === false),
  };
  const hiddenSectionIds = ['about', 'skills', 'projects', 'experience', 'education', 'certifications', 'contact'].filter(
    (k) => visibilityMap?.[k] === false || emptyListSections[k]
  );

  return (
    <LayoutGroup>
      <div className="portfolio-themed-root relative min-h-screen bg-[#0a0a0a] text-[#EDEDED] selection:bg-[#FF6A00]/25 selection:text-[#FF6A00] z-0">
        <LaptopIntro />
        {sceneReady ? (
          <Suspense fallback={<div className="fixed inset-0 z-0 bg-[#0a0a0a]" aria-hidden="true" />}>
            <Scene />
          </Suspense>
        ) : (
          <div className="fixed inset-0 z-0 bg-[#0a0a0a]" aria-hidden="true" />
        )}
        <CustomCursor />

        {/* Global Scroll Progress Bar */}
        <motion.div
          className="fixed top-0 left-0 right-0 h-[2px] origin-left z-[100] pointer-events-none"
          style={{
            scaleX: scrollYProgress,
            background:
              'linear-gradient(90deg, var(--theme-accent), var(--theme-secondary), var(--theme-accent))',
          }}
        />

        <FloatingNavBar activeSection={activeSection} setActiveSection={setActiveSection} />
        {location.pathname === '/' && <SectionDotIndicator activeSection={activeSection} hiddenSectionIds={hiddenSectionIds} />}

        <main ref={mainRef} className="relative z-10">
          <Routes>
            <Route path="/" element={
              <>
                <HeroSection
                  portfolioData={portfolioData}
                  resumeSummary={resumeSummary}
                  scrollTo={scrollTo}
                />

                {(() => {
                  const defaultOrder = ['about', 'skills', 'projects', 'experience', 'education', 'certifications', 'contact'];
                  const rawOrder = (portfolioData as { sectionOrder?: string[] }).sectionOrder;
                  const baseOrder = Array.isArray(rawOrder) && rawOrder.length > 0 ? rawOrder : defaultOrder;
                  const orderedKeys = [...baseOrder, ...defaultOrder.filter((k) => !baseOrder.includes(k))];
                  const visibilityMap = portfolioData.sectionVisibility as Record<string, boolean> | undefined;
                  const metaMap = portfolioData.sectionMeta as Record<string, { num?: string; title?: string; subtitle?: string }> | undefined;

                  const builtInSections: Record<string, React.ReactNode> = {
                    about: (
                      <>
                        {/* 1. ABOUT ME */}
                        <section id="about" className="py-16 md:py-28 w-full max-w-6xl mx-auto px-5 md:px-10 scroll-mt-28 border-t border-white/10">
                          <SectionHeader
                            num={metaMap?.about?.num || "01 / ABOUT ME"}
                            title={metaMap?.about?.title || portfolioData.about.title || "About Me"}
                            subtitle={metaMap?.about?.subtitle || portfolioData.about.subtitle || "THE PERSON BEHIND THE WORK"}
                          />

                  {/* Clean 3-Card Impact Metrics Grid */}
                  <AnimatedTable variant="stats" className="mb-10 md:mb-14 rounded-xl">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6">
                      {[
                        { value: "2,000+", label: "ByteFest Visitors", count: "2,000+" },
                        { value: "4+", label: "Production Projects", count: "4+" },
                        { value: "AWS", label: "Certified (Data & AI/ML)", count: undefined },
                      ].map((metric, idx) => (
                        <div
                          key={idx}
                          data-table-row
                          className="p-6 rounded-xl bg-black/50 backdrop-blur-md border border-white/10 flex flex-col justify-between"
                        >
                          <div
                            data-table-counter={metric.count}
                            className="font-editorial text-4xl sm:text-5xl text-white leading-none"
                          >
                            {metric.value}
                          </div>
                          <p className="font-mono text-xs text-zinc-400 mt-3 uppercase tracking-wider">
                            {metric.label}
                          </p>
                        </div>
                      ))}
                    </div>
                  </AnimatedTable>

                  <div className="grid grid-cols-12 gap-6 md:gap-8 items-start">
                    <div className="col-span-12 lg:col-span-7">
                      <TiltCard3D maxTilt={4} scale={1.006} className="p-6 sm:p-8 rounded-xl border border-white/10 bg-black/50 backdrop-blur-md">
                        <p className="text-lg sm:text-2xl font-editorial italic text-zinc-200 leading-relaxed mb-4 line-clamp-3 md:line-clamp-none">
                          {portfolioData.about.content}
                        </p>
                        <p className="hidden md:block text-[15px] md:text-base text-zinc-400 font-sans leading-[1.6]">
                          {portfolioData.about.bio || "I am dedicated to building robust, accessible, and high-performance digital solutions. My experience ranges from architecting end-to-end full-stack web platforms with React and Node.js to designing resilient REST APIs, automated backend workers, and cloud storage workflows."}
                        </p>
                      </TiltCard3D>
                    </div>

                    {/* Merged Single Info Card: Degree / Institution / Location */}
                    <div className="col-span-12 lg:col-span-5">
                      <div className="p-6 sm:p-7 rounded-xl border border-white/10 bg-black/50 backdrop-blur-md space-y-4 font-mono text-xs">
                        <div>
                          <span className="text-zinc-500 uppercase tracking-wider block mb-1">Academic Degree</span>
                          <span className="text-white text-sm font-sans">{portfolioData.education[0]?.degree}</span>
                        </div>
                        <div className="pt-3 border-t border-white/10">
                          <span className="text-zinc-500 uppercase tracking-wider block mb-1">Institution</span>
                          <span className="text-white text-sm font-sans">{portfolioData.education[0]?.institution}</span>
                        </div>
                        <div className="pt-3 border-t border-white/10">
                          <span className="text-zinc-500 uppercase tracking-wider block mb-1">Location</span>
                          <span className="text-white text-sm font-sans">{portfolioData.experience[0]?.location || "Ambajogai, Maharashtra"}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                <Marquee items={allTech} />
                      </>
                    ),
                    skills: <SkillsSection scrollTo={scrollTo} />,
                    projects: (
                      <>
                {/* 3. FEATURED PROJECTS */}
                <section id="projects" className="py-28 md:py-36 w-full max-w-7xl mx-auto px-6 md:px-10 lg:px-16 scroll-mt-28 border-t border-white/10 content-scrim">
                  {/* Projects Intro: Desktop = heading left + DeviceShowcase right; Mobile = DeviceShowcase above heading */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center mb-12 md:mb-16">
                    <div className="order-2 lg:order-1 lg:col-span-5">
                      <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.25em] text-[#FF7A1A] mb-3">
                        <span className="inline-block w-2 h-2 bg-[#FF7A1A]" />
                        <span>{metaMap?.projects?.num || "03 / PROJECTS"}</span>
                      </div>
                      <h2
                        className="font-editorial tracking-tight text-white uppercase leading-[1.08] mb-3"
                        style={{ fontSize: 'clamp(1.85rem, 4vw, 3.2rem)' }}
                      >
                        {metaMap?.projects?.title || "Featured Projects"}
                      </h2>
                      <p className="font-mono text-xs text-zinc-400 uppercase tracking-widest mb-4">
                        {metaMap?.projects?.subtitle || "SELECT CASE STUDIES & PRODUCTION WORK"}
                      </p>
                      <p className="text-sm text-zinc-400 font-sans leading-relaxed">
                        Browse featured builds on the ASUS TUF display or click the screen to explore the case study.
                      </p>
                    </div>

                    <div className="order-1 lg:order-2 lg:col-span-7">
                      <DeviceShowcase
                        projects={portfolioData.projects}
                        exitPulse={projectExitPulse}
                        externalProjectId={syncedGalleryProjectId}
                        onSelectProject={(proj) => navigate(`/projects/${proj.id}`)}
                      />
                    </div>
                  </div>

                  {(portfolioData.projectsGallery?.effect ?? 'coverflow') !== 'grid' ? (
                    <ProjectsCoverflowGallery
                      projects={portfolioData.projects}
                      effectMode={
                        portfolioData.projectsGallery?.effect === 'flat' ? 'flat' : 'coverflow'
                      }
                      reflection={portfolioData.projectsGallery?.reflection ?? true}
                      desktopRotate={portfolioData.projectsGallery?.rotate ?? 44}
                      depth={portfolioData.projectsGallery?.depth ?? 0.6}
                      onActiveProjectChange={(proj) => setSyncedGalleryProjectId(proj.id)}
                    />
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {portfolioData.projects.filter((project) => project.visible !== false).slice(0, 4).map((project, idx) => (
                        <motion.div
                          key={project.id}
                          initial={{ opacity: 0, y: 18 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.12 }}
                          transition={{ duration: 0.35, delay: idx * 0.05 }}
                          data-cursor="project"
                          className="h-full rounded-xl"
                        >
                          <TiltCard3D
                            maxTilt={5}
                            scale={1.01}
                            className="h-full border border-white/10 bg-[#0b0b0e]/92 rounded-xl flex flex-col justify-between group hover:border-[#FF7A1A]/40 transition-colors overflow-hidden shadow-xl"
                          >
                            {project.coverImage && (
                              <div
                                onClick={() => navigate(`/projects/${project.id}`)}
                                className="w-full h-52 overflow-hidden bg-black/80 relative cursor-pointer"
                              >
                                <img
                                  src={project.coverImage}
                                  alt={project.title}
                                  loading="lazy"
                                  decoding="async"
                                  className="w-full h-full object-cover object-top opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-transform duration-500"
                                  onError={(e) => {
                                    (e.target as HTMLElement).style.display = 'none';
                                  }}
                                />
                                <div
                                  className="absolute inset-0 pointer-events-none"
                                  style={{
                                    background:
                                      'linear-gradient(to top, var(--theme-surface), transparent 65%)',
                                  }}
                                />
                              </div>
                            )}

                            <div className="p-7 flex flex-col flex-grow">
                              <div className="flex items-center justify-between mb-3 font-mono text-[11px] text-[#FF7A1A] uppercase tracking-widest">
                                <span>{project.category || 'Full-Stack Application'}</span>
                                <span className="text-zinc-500">{project.status}</span>
                              </div>

                              <h3 className="font-editorial text-2xl sm:text-3xl text-white mb-3 group-hover:text-[#FF7A1A] transition-colors">
                                {project.title}
                              </h3>

                              <p className="text-zinc-400 text-sm leading-relaxed mb-6">
                                {project.shortDescription || project.description}
                              </p>

                              <div className="flex flex-wrap gap-2 mb-8 mt-auto">
                                {project.tech.slice(0, 5).map((t) => (
                                  <span
                                    key={t}
                                    className="font-mono text-[11px] text-zinc-400 bg-white/[0.03] border border-white/10 px-2.5 py-1 rounded"
                                  >
                                    {t}
                                  </span>
                                ))}
                              </div>

                              <div className="flex items-center justify-between pt-5 border-t border-white/10">
                                <button
                                  onClick={() => navigate(`/projects/${project.id}`)}
                                  className="font-mono text-xs text-zinc-300 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  View Project Page <ArrowRight size={14} />
                                </button>

                                <div className="flex items-center gap-3">
                                  {project.liveUrl && (
                                    <a
                                      href={project.liveUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="p-2 border border-white/10 hover:border-[#FF7A1A] hover:text-[#FF7A1A] rounded transition-colors"
                                      title="Live Demo"
                                    >
                                      <ExternalLink size={16} />
                                    </a>
                                  )}
                                  {project.githubUrl && (
                                    <a
                                      href={project.githubUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="p-2 border border-white/10 hover:border-[#FF7A1A] hover:text-[#FF7A1A] rounded transition-colors"
                                      title="Source Code"
                                    >
                                      <Github size={16} />
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>
                          </TiltCard3D>
                        </motion.div>
                      ))}
                    </div>
                  )}

                  <div className="mt-12 text-center">
                    <Link
                      to="/projects"
                      className="inline-flex items-center gap-2 px-8 py-3 rounded-full border border-white/20 bg-white/[0.02] text-xs font-mono uppercase tracking-widest text-white hover:bg-white hover:text-black transition-all"
                    >
                      View All Projects & Architectures <ArrowRight size={14} />
                    </Link>
                  </div>
                </section>
                      </>
                    ),
                    experience: (
                      <>
                {/* 4. WORK EXPERIENCE */}
                <section id="experience" ref={experienceRef} className="py-28 md:py-36 w-full max-w-7xl mx-auto px-6 md:px-10 lg:px-16 scroll-mt-28 border-t border-white/10 content-scrim">
                  <SectionHeader
                    num={metaMap?.experience?.num || "04 / EXPERIENCE"}
                    title={metaMap?.experience?.title || "Work Experience"}
                    subtitle={metaMap?.experience?.subtitle || "PROJECT COORDINATION & TECHNICAL ROLES"}
                  />

                  <div className="col-span-12 lg:col-span-10 lg:col-start-2 relative">
                    {/* Animated Scroll Timeline Line */}
                    <div className="absolute left-0 md:left-1/2 top-0 bottom-0 w-px bg-white/10 -translate-x-1/2" />
                    <motion.div
                      className="absolute left-0 md:left-1/2 top-0 bottom-0 w-px bg-orange-500 -translate-x-1/2 origin-top"
                      style={{ scaleY: expScrollY }}
                    />

                    <AnimatedTable variant="experience">
                      <div className="space-y-16">
                        {/* Work Experience */}
                        {portfolioData.experience.filter((exp) => exp.visible !== false).map((exp, idx) => (
                          <div
                            key={idx}
                            data-table-row
                            className="relative flex flex-col md:flex-row items-start justify-between w-full rounded-xl p-4"
                          >
                            <div
                              className="absolute left-0 md:left-1/2 top-4 w-3.5 h-3.5 bg-[#0A0A0B] border-2 border-[#FF7A1A] rounded-full -translate-x-1/2 mt-1.5 z-10"
                              style={{ boxShadow: '0 0 8px var(--theme-accent-glow)' }}
                            />

                            <div className="w-full md:w-[45%] pl-8 md:pl-0 md:pr-12 text-left md:text-right mb-4 md:mb-0">
                              <h3 className="font-editorial text-2xl md:text-3xl text-white mb-1">{exp.role}</h3>
                              <div className="font-mono text-xs text-[#FF7A1A] mb-2">{exp.company}</div>
                              <div className="font-mono text-xs text-zinc-500">{exp.duration} • {exp.location}</div>
                            </div>

                            <div className="w-full md:w-[45%] pl-8 md:pl-12">
                              <ul className="space-y-3">
                                {(exp.highlights || []).map((h, i) => (
                                  <li key={i} className="text-zinc-400 text-sm leading-relaxed flex items-start gap-2">
                                    <span className="text-[#FF7A1A] mt-1">✦</span>
                                    <span>{h}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        ))}
                      </div>
                    </AnimatedTable>
                  </div>
                </section>
                      </>
                    ),
                    education: (
                      <>
                {/* 5. EDUCATION (DEDICATED SECTION) */}
                <section id="education" className="py-28 md:py-36 w-full max-w-7xl mx-auto px-6 md:px-10 lg:px-16 scroll-mt-28 border-t border-white/10 content-scrim">
                  <SectionHeader
                    num={metaMap?.education?.num || "05 / EDUCATION"}
                    title={metaMap?.education?.title || "Education"}
                    subtitle={metaMap?.education?.subtitle || "ACADEMIC BACKGROUND & FORMAL STUDIES"}
                  />

                  <AnimatedTable variant="default" className="rounded-xl">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
                      {portfolioData.education.filter((edu) => edu.visible !== false).map((edu, idx) => (
                        <div key={idx} data-table-row className="md:col-span-12 rounded-xl">
                          <TiltCard3D
                            maxTilt={4}
                            scale={1.008}
                            className="border border-white/10 bg-black/50 backdrop-blur-md backdrop-blur-md rounded-xl p-8 hover:border-[#FF7A1A]/40 transition-all shadow-xl"
                          >
                            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-6 border-b border-white/10" style={{ transform: 'translateZ(18px)' }}>
                              <div>
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#FF7A1A]/30 bg-[#FF7A1A]/10 font-mono text-xs text-[#FF7A1A] mb-3">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF7A1A]" />
                                  <span>{edu.degreeType || 'Bachelor of Technology (B.Tech)'}</span>
                                </div>
                                <h3 className="font-editorial text-3xl sm:text-4xl text-white mb-2">{edu.degree}</h3>
                                <div className="font-mono text-sm text-zinc-300">{edu.institution}</div>
                                <div className="font-mono text-xs text-zinc-500 mt-1">{edu.location}</div>
                              </div>

                              <div className="flex flex-col lg:items-end font-mono text-xs gap-2">
                                <span className="px-3 py-1.5 rounded border border-white/10 bg-white/5 text-[#FF7A1A]">
                                  {edu.duration}
                                </span>
                                <span className="text-zinc-400">
                                  CGPA: <strong className="text-white">{edu.cgpa || '6.06'}</strong> / 10.0
                                </span>
                              </div>
                            </div>

                            <div className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6" style={{ transform: 'translateZ(12px)' }}>
                              <div>
                                <h4 className="font-mono text-xs text-[#FF7A1A] uppercase tracking-widest mb-3">
                                  Core Focus & Fundamentals
                                </h4>
                                <p className="text-zinc-400 text-sm leading-relaxed">
                                  {edu.coreFocus || 'Focusing on Computer Science fundamentals: Data Structures, Algorithms, DBMS, Operating Systems, Computer Networks, and Full-Stack Engineering.'}
                                </p>
                              </div>

                              <div>
                                <h4 className="font-mono text-xs text-[#FF7A1A] uppercase tracking-widest mb-3">
                                  Key Competencies Developed
                                </h4>
                                <div className="flex flex-wrap gap-2">
                                  {(edu.competencies || ["Data Structures", "Algorithms", "DBMS & SQL", "Operating Systems", "Computer Networks", "OOP", "Full-Stack Web Dev", "REST APIs"]).map((sub) => (
                                    <span key={sub} data-table-chip className="px-3 py-1 rounded bg-black/60 border border-white/10 font-mono text-xs text-zinc-300">
                                      {sub}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </TiltCard3D>
                        </div>
                      ))}
                    </div>
                  </AnimatedTable>
                </section>
                      </>
                    ),
                    certifications: (
                      <>
                {/* 6. CERTIFICATIONS */}
                <section id="certifications" className="py-28 md:py-36 w-full max-w-7xl mx-auto px-6 md:px-10 lg:px-16 scroll-mt-28 border-t border-white/10 content-scrim">
                  <SectionHeader
                    num={metaMap?.certifications?.num || "06 / CERTIFICATIONS"}
                    title={metaMap?.certifications?.title || "Certifications & Credentials"}
                    subtitle={metaMap?.certifications?.subtitle || "VERIFIED TECHNICAL ACHIEVEMENTS"}
                  />

                  <AnimatedTable variant="certifications" className="rounded-xl">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {portfolioData.certifications.filter((cert) => cert.visible !== false).map((cert, idx) => (
                        <CertificationFlipCard key={idx} cert={cert} />
                      ))}
                    </div>
                  </AnimatedTable>
                </section>
                      </>
                    ),
                    contact: (
                      <>
                {/* 7. CONTACT */}
                <section
                  id="contact"
                  className="pt-32 pb-20 md:pt-36 md:pb-28 min-h-screen flex flex-col justify-center w-full max-w-6xl mx-auto px-5 md:px-10 scroll-mt-28 border-t border-white/10"
                >
                  <div className="w-full max-w-5xl mx-auto px-6 md:px-16 py-14 md:py-16 rounded-3xl border border-white/10 bg-black/60 backdrop-blur-md relative overflow-hidden text-center flex flex-col items-center shadow-2xl">
                    <div
                      className="absolute -top-24 left-1/2 -translate-x-1/2 w-[360px] h-[220px] rounded-full pointer-events-none opacity-45 blur-3xl animate-pulse"
                      style={{
                        background: 'radial-gradient(circle, rgba(var(--theme-accent-rgb), 0.26), transparent 70%)',
                      }}
                    />
                    <div className="font-mono text-xs text-[#FF6A00] uppercase tracking-[0.3em] mb-6">
                      {metaMap?.contact?.num || portfolioData.contact.tag || '■ 07 / INITIATE A CONVERSATION'}
                    </div>

                    <h2
                      className="font-editorial italic leading-[1.08] text-balance text-center text-white max-w-4xl mb-6"
                      style={{ fontSize: 'clamp(2.25rem, 5vw, 4.5rem)' }}
                    >
                      {metaMap?.contact?.title || portfolioData.contact.heading || "Let's build something exceptional together."}
                    </h2>

                    <p className="text-zinc-400 text-[15px] md:text-base max-w-xl text-center font-sans mb-10 leading-[1.6] font-light">
                      {portfolioData.contact.description || "Whether you have an engineering role opening, an ambitious full-stack project, or simply want to connect, my inbox is always open."}
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto mb-10">
                      <MagneticButton className="w-full sm:w-auto">
                        <Link
                          to="/contact"
                          className="min-h-[48px] px-8 rounded-full bg-[#FF6A00] text-black font-mono text-xs md:text-sm uppercase tracking-wider font-bold hover:opacity-90 transition-all flex items-center justify-center gap-2 w-full sm:w-auto"
                          style={{ boxShadow: '0 0 24px var(--theme-accent-glow)' }}
                        >
                          <span>Send a message</span>
                          <span className="text-base">↗</span>
                        </Link>
                      </MagneticButton>

                      {portfolioData.resume.exists && (
                        <MagneticButton className="w-full sm:w-auto">
                          <Link
                            to="/resume"
                            className="min-h-[48px] px-8 rounded-full border border-white/25 bg-black/40 text-white font-mono text-xs md:text-sm uppercase tracking-wider hover:border-[#FF6A00] hover:text-[#FF6A00] transition-all flex items-center justify-center gap-2 w-full sm:w-auto"
                          >
                            <span>Review full CV</span>
                          </Link>
                        </MagneticButton>
                      )}
                    </div>

                    {/* Contact Info Row: Stacked full-width on mobile (min 48px), row on desktop */}
                    <div className="pt-8 border-t border-white/10 w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5">
                      <button
                        type="button"
                        onClick={() => handleCopy(portfolioData.contact.email, 'Email')}
                        className="w-full sm:w-auto border border-white/10 rounded-2xl px-4 sm:px-5 py-3 bg-white/[0.02] hover:border-[#FF6A00] hover:bg-[#FF6A00]/[0.05] transition-all flex items-center gap-3 group shadow-sm justify-center sm:justify-start cursor-pointer min-h-[48px]"
                        title="Click to copy email"
                      >
                        <div className="w-8 h-8 rounded-full bg-[#FF6A00]/15 border border-[#FF6A00]/30 flex items-center justify-center text-[#FF6A00] group-hover:bg-[#FF6A00] group-hover:text-black transition-colors shrink-0">
                          <Mail size={16} />
                        </div>
                        <span className="text-xs sm:text-sm md:text-base font-mono text-zinc-300 group-hover:text-white transition-colors break-all sm:break-normal">
                          {portfolioData.contact.email}
                        </span>
                        <Copy size={14} className="text-zinc-500 group-hover:text-[#FF6A00] ml-1 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopy(portfolioData.contact.phone || '+91 8856087984', 'Phone')}
                        className="w-full sm:w-auto border border-white/10 rounded-2xl px-4 sm:px-5 py-3 bg-white/[0.02] hover:border-[#FF6A00] hover:bg-[#FF6A00]/[0.05] transition-all flex items-center gap-3 group shadow-sm justify-center sm:justify-start cursor-pointer min-h-[48px]"
                        title="Click to copy phone"
                      >
                        <div className="w-8 h-8 rounded-full bg-[#FF6A00]/15 border border-[#FF6A00]/30 flex items-center justify-center text-[#FF6A00] group-hover:bg-[#FF6A00] group-hover:text-black transition-colors shrink-0">
                          <Phone size={16} />
                        </div>
                        <span className="text-xs sm:text-sm md:text-base font-mono text-zinc-300 group-hover:text-white transition-colors">
                          {portfolioData.contact.phone}
                        </span>
                        <Copy size={14} className="text-zinc-500 group-hover:text-[#FF6A00] ml-1 shrink-0" />
                      </button>

                      <div className="flex items-center gap-3 justify-center w-full sm:w-auto">
                        {portfolioData.hero.githubUrl && (
                          <a
                            href={portfolioData.hero.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 sm:flex-initial min-w-[48px] h-12 rounded-2xl border border-white/10 bg-white/[0.02] hover:border-[#FF6A00] hover:text-[#FF6A00] text-zinc-400 transition-all flex items-center justify-center shadow-sm"
                            title="GitHub Profile"
                            aria-label="GitHub Profile"
                          >
                            <Github size={18} />
                          </a>
                        )}
                        {portfolioData.hero.linkedinUrl && (
                          <a
                            href={portfolioData.hero.linkedinUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 sm:flex-initial min-w-[48px] h-12 rounded-2xl border border-white/10 bg-white/[0.02] hover:border-[#FF6A00] hover:text-[#FF6A00] text-zinc-400 transition-all flex items-center justify-center shadow-sm"
                            title="LinkedIn Profile"
                            aria-label="LinkedIn Profile"
                          >
                            <IconLinkedin className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </section>
                      </>
                    ),
                  };

                  return (
                    <>
                      {orderedKeys
                        .filter(
                          (secKey) =>
                            builtInSections[secKey] &&
                            visibilityMap?.[secKey] !== false &&
                            !emptyListSections[secKey]
                        )
                        .map((secKey) => (
                          <React.Fragment key={secKey}>{builtInSections[secKey]}</React.Fragment>
                        ))}

                      {/* CUSTOM CMS SECTIONS */}
                      {(portfolioData.customSections || [])
                        .filter((sec) => sec.visible !== false)
                        .map((sec) => (
                          <section
                            key={sec.id}
                            id={sec.id}
                            className="py-28 md:py-36 w-full max-w-7xl mx-auto px-6 md:px-10 lg:px-16 scroll-mt-28 border-t border-white/10 content-scrim"
                          >
                            <SectionHeader
                              num={sec.tag}
                              title={sec.title}
                              subtitle={sec.subtitle}
                            />
                            {sec.description && (
                              <p className="text-sm md:text-base text-zinc-400 font-sans leading-relaxed max-w-3xl mb-6">
                                {sec.description}
                              </p>
                            )}
                            {sec.items && sec.items.length > 0 && (
                              <ul className="space-y-3 border border-white/10 bg-[#111114]/90 rounded-xl p-6 sm:p-8">
                                {sec.items.map((item, idx) => (
                                  <li key={idx} className="flex items-start gap-3 text-sm text-zinc-200 font-sans">
                                    <span className="text-[#FF7A1A] font-mono text-xs mt-1">■</span>
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </section>
                        ))}
                    </>
                  );
                })()}
              </>
            } />

            {/* OTHER APP ROUTES */}
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:id" element={<ProjectDetail />} />
            <Route path="/resume" element={<Resume />} />
            <Route path="/contact" element={<Contact />} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>

        {/* Copy-to-Clipboard Toast */}
        <AnimatePresence>
          {copyToast && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="fixed bottom-6 right-6 z-[85] flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#111114]/95 border border-[#FF7A1A]/50 text-white font-mono text-xs shadow-2xl backdrop-blur-md"
              role="status"
              aria-live="polite"
            >
              <Check size={14} className="text-[#FF7A1A]" />
              <span>{copyToast}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 3-COLUMN FOOTER (Centered & stacked on mobile) */}
        <footer className="no-print relative z-20 py-10 border-t border-white/10 px-5 md:px-10 bg-black/75 backdrop-blur-md">
          <div className="w-full max-w-6xl mx-auto flex flex-col items-center text-center md:grid md:grid-cols-3 gap-5 md:gap-6 font-mono text-xs text-zinc-500 uppercase tracking-widest">
            {/* Left Column: Copyright (double-click Umesh or copyright line to open Master/Admin modal) */}
            <div className="md:text-left">
              <span
                className="md:whitespace-nowrap select-none"
                onDoubleClick={openMasterModal}
              >
                {(
                  portfolioData.footer?.copyrightText ||
                  `© ${new Date().getFullYear()} ${portfolioData.hero.name || 'Umesh Temburwar'} • ALL RIGHTS RESERVED`
                )
                  .split(/\b(umesh)\b/i)
                  .map((part, idx) =>
                    part.toLowerCase() === 'umesh' ? (
                      <span
                        key={idx}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          openMasterModal();
                        }}
                        title="Double-click for Master / Admin Access"
                        className="cursor-pointer select-none hover:text-[#FF7A1A] transition-colors"
                      >
                        {part}
                      </span>
                    ) : (
                      <React.Fragment key={idx}>{part}</React.Fragment>
                    )
                  )}
              </span>
            </div>

            {/* Center Column: GitHub · LinkedIn · Resume · Credits */}
            <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-6 text-zinc-400">
              {portfolioData.hero.githubUrl && (
                <a
                  href={portfolioData.hero.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  GitHub
                </a>
              )}
              {portfolioData.hero.linkedinUrl && (
                <a
                  href={portfolioData.hero.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  LinkedIn
                </a>
              )}
              <Link to="/resume" className="hover:text-white transition-colors">
                Resume
              </Link>
              <button
                type="button"
                onClick={() => setCreditsOpen(true)}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Credits
              </button>
            </div>

            {/* Right Column: Admin/Master Trigger & Back to Top */}
            <div className="flex items-center justify-center md:justify-end gap-4">
              <button
                type="button"
                onClick={openMasterModal}
                aria-label="Open Master Password and Admin CMS"
                title="Admin & Master Access (Ctrl+Shift+A)"
                className="inline-flex items-center gap-1.5 text-zinc-500 hover:text-[#FF7A1A] transition-colors cursor-pointer p-1.5 rounded-lg"
              >
                <Lock size={13} />
                <span className="text-[11px]">Admin</span>
              </button>
              <button
                onClick={() => scrollTo(0, { duration: 1.1 })}
                className="hover:text-white transition-colors flex items-center gap-2 group cursor-pointer"
                aria-label="Scroll back to top"
              >
                <span>Back to Top</span>
                <span className="text-orange-400 group-hover:-translate-y-1 transition-transform font-bold">↑</span>
              </button>
            </div>
          </div>
        </footer>

        <CreditsModal open={creditsOpen} onClose={() => setCreditsOpen(false)} />

        {/* Master Password & Admin Access Modal */}
        <AnimatePresence>
          {masterPassModalOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMasterPassModalOpen(false)}
              className="fixed inset-0 z-[250] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
            >
              {masterUnlocked ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: 12 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#0b0b0e] p-6 shadow-2xl space-y-4 text-white"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-emerald-400">
                      <ShieldCheck size={15} />
                      Master Access Unlocked
                    </span>
                    <button
                      type="button"
                      onClick={() => setMasterPassModalOpen(false)}
                      aria-label="Close"
                      className="text-zinc-400 hover:text-white cursor-pointer"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <p className="font-sans text-xs text-zinc-400 leading-relaxed">
                    Choose your destination below. Direct links avoid desktop popup blockers.
                  </p>
                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMasterPassModalOpen(false);
                        navigate('/admin');
                      }}
                      className="w-full min-h-[44px] rounded-full bg-[#FF6A00] hover:bg-[#ff7f24] text-black font-mono text-xs uppercase tracking-widest font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>Open Admin CMS</span>
                      <ArrowRight size={14} />
                    </button>
                    <a
                      href="https://portfolio-updates-amber.vercel.app/"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMasterPassModalOpen(false)}
                      className="w-full min-h-[44px] rounded-full border border-white/20 hover:border-[#FF6A00] text-white font-mono text-xs uppercase tracking-widest font-semibold transition-colors flex items-center justify-center gap-2"
                    >
                      <span>Portfolio Updates Portal</span>
                      <ExternalLink size={14} />
                    </a>
                  </div>
                </motion.div>
              ) : (
                <motion.form
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: 12 }}
                  onClick={(e) => e.stopPropagation()}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (masterPassInput === 'IISC@123') {
                      setMasterPassInput('');
                      setMasterPassError('');
                      setMasterUnlocked(true);
                      try {
                        window.open(
                          'https://portfolio-updates-amber.vercel.app/',
                          '_blank',
                          'noopener,noreferrer'
                        );
                      } catch {
                        // Fallback action button remains visible in unlocked panel
                      }
                    } else {
                      setMasterPassError('Incorrect master password');
                    }
                  }}
                  className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#0b0b0e] p-6 shadow-2xl space-y-4 text-white"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#FF6A00]">
                      Master &amp; Admin Access
                    </span>
                    <button
                      type="button"
                      onClick={() => setMasterPassModalOpen(false)}
                      aria-label="Close"
                      className="text-zinc-400 hover:text-white cursor-pointer"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <input
                    type="password"
                    autoFocus
                    value={masterPassInput}
                    onChange={(e) => {
                      setMasterPassInput(e.target.value);
                      if (masterPassError) setMasterPassError('');
                    }}
                    placeholder="Enter master password"
                    className="w-full rounded-xl border border-white/15 bg-black/70 px-3.5 py-2.5 font-mono text-sm text-white placeholder:text-zinc-500 focus:border-[#FF6A00] focus:outline-none"
                  />
                  {masterPassError ? (
                    <p className="font-mono text-xs text-red-400">{masterPassError}</p>
                  ) : null}
                  <button
                    type="submit"
                    className="w-full min-h-[42px] rounded-full bg-[#FF6A00] hover:bg-[#ff7f24] text-black font-mono text-xs uppercase tracking-widest font-semibold transition-colors cursor-pointer"
                  >
                    Unlock &amp; Open
                  </button>
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                    <span className="font-mono text-[10px] text-zinc-500 uppercase tracking-wider">
                      CMS Dashboard
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setMasterPassModalOpen(false);
                        navigate('/admin');
                      }}
                      className="font-mono text-[11px] text-zinc-300 hover:text-[#FF6A00] transition-colors cursor-pointer"
                    >
                      Go to /admin →
                    </button>
                  </div>
                </motion.form>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* PROJECT DETAIL MODAL */}
        <AnimatePresence>
          {selectedProject && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 md:p-12">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={closeProjectModal}
                className="absolute inset-0 bg-black/85 backdrop-blur-md cursor-pointer"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 24 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.84, y: 12 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-full max-w-4xl bg-[#0f1115] border border-white/10 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden rounded-xl"
              >
                <div className="p-8 border-b border-white/10 flex justify-between items-start">
                  <div>
                    <span className="font-mono text-xs text-orange-400 uppercase tracking-widest block mb-1">
                      {selectedProject.status}
                    </span>
                    <h3 className="font-editorial text-3xl sm:text-4xl text-white uppercase tracking-tight">
                      {selectedProject.title}
                    </h3>
                  </div>
                  <button
                    onClick={closeProjectModal}
                    className="p-2 border border-white/10 hover:border-white rounded transition-colors text-zinc-400 hover:text-white"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div data-lenis-prevent className="p-8 overflow-y-auto custom-scrollbar flex flex-col gap-8">
                  <div>
                    <div className="text-xs font-mono text-orange-400 uppercase tracking-widest mb-3">Project Overview</div>
                    <p className="text-zinc-300 text-base sm:text-lg leading-relaxed">
                      {selectedProject.description || selectedProject.shortDescription}
                    </p>
                  </div>

                  {'problem' in selectedProject && selectedProject.problem && (
                    <div className="bg-black/50 border border-white/10 p-5 rounded-lg">
                      <div className="text-xs font-mono text-orange-400 uppercase tracking-widest mb-2">Problem Statement</div>
                      <p className="text-zinc-400 text-sm leading-relaxed">{selectedProject.problem}</p>
                    </div>
                  )}

                  {'solution' in selectedProject && selectedProject.solution && (
                    <div className="bg-black/50 border border-white/10 p-5 rounded-lg">
                      <div className="text-xs font-mono text-orange-400 uppercase tracking-widest mb-2">Engineered Solution</div>
                      <p className="text-zinc-400 text-sm leading-relaxed">{selectedProject.solution}</p>
                    </div>
                  )}

                  {'features' in selectedProject && selectedProject.features && selectedProject.features.length > 0 && (
                    <div>
                      <div className="text-xs font-mono text-orange-400 uppercase tracking-widest mb-3">Key Capabilities</div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {selectedProject.features.map((feat: string, i: number) => (
                          <div key={i} className="flex items-start gap-2 bg-black/40 border border-white/10 p-3 rounded text-xs text-zinc-300">
                            <span className="text-orange-500 mt-0.5">✦</span>
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {'architecture' in selectedProject && selectedProject.architecture && (
                    <div>
                      <div className="text-xs font-mono text-orange-400 uppercase tracking-widest mb-3">System Architecture</div>
                      <div className="bg-black/60 border border-white/10 p-4 rounded text-xs font-mono text-zinc-400">
                        <p>{selectedProject.architecture}</p>
                      </div>
                    </div>
                  )}

                  <div>
                    <div className="font-mono text-xs uppercase text-orange-400 mb-3 tracking-widest">Technologies</div>
                    <div className="flex flex-wrap gap-2">
                      {selectedProject.tech.map((t: string) => (
                        <span key={t} className="px-3 py-1 bg-black border border-white/10 font-mono text-xs text-zinc-300 rounded">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-4 border-t border-white/10">
                    {selectedProject.liveUrl && (
                      <a
                        href={selectedProject.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-6 py-2.5 bg-white text-black hover:bg-orange-500 hover:text-white font-mono text-xs uppercase tracking-widest transition-colors flex items-center gap-2 rounded-full font-semibold"
                      >
                        <ExternalLink size={14} /> Live Demo
                      </a>
                    )}
                    {selectedProject.githubUrl && (
                      <a
                        href={selectedProject.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-6 py-2.5 border border-white/20 hover:border-orange-500 text-white font-mono text-xs uppercase tracking-widest transition-colors flex items-center gap-2 rounded-full"
                      >
                        <Github size={14} /> GitHub Repo
                      </a>
                    )}
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </LayoutGroup>
  );
};

const App = () => {
  return (
    <IntroProvider>
      <PortfolioProvider>
        <SmoothScrollProvider>
          <AppContent />
        </SmoothScrollProvider>
      </PortfolioProvider>
    </IntroProvider>
  );
};

export default App;
