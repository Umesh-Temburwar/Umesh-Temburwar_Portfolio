import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  ExternalLink,
  FileText,
  Film,
  Images,
  Layers,
  Play,
  ShieldAlert,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import { FiGithub } from 'react-icons/fi';
import { usePortfolio } from '@/context/PortfolioContext';
import type { ProjectItem } from '@/data/portfolio';

type DetailTab = 'all' | 'overview' | 'photos' | 'videos' | 'docs';

interface NormalizedVideo {
  title: string;
  url: string;
  duration?: string;
  embedUrl: string | null;
  isDirectVideo: boolean;
}

function toEmbedVideo(url: string, title: string, duration?: string): NormalizedVideo {
  const trimmed = url.trim();
  const ytWatch = trimmed.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{6,})/);
  if (ytWatch) {
    return {
      title,
      url: trimmed,
      duration,
      embedUrl: `https://www.youtube.com/embed/${ytWatch[1]}?rel=0`,
      isDirectVideo: false,
    };
  }
  if (/youtube\.com\/embed\//i.test(trimmed)) {
    return { title, url: trimmed, duration, embedUrl: trimmed, isDirectVideo: false };
  }
  const vimeoMatch = trimmed.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch) {
    return {
      title,
      url: trimmed,
      duration,
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
      isDirectVideo: false,
    };
  }
  const loomMatch = trimmed.match(/loom\.com\/share\/([A-Za-z0-9]+)/);
  if (loomMatch) {
    return {
      title,
      url: trimmed,
      duration,
      embedUrl: `https://www.loom.com/embed/${loomMatch[1]}`,
      isDirectVideo: false,
    };
  }
  const isDirect = /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(trimmed) || trimmed.startsWith('/');
  return {
    title,
    url: trimmed,
    duration,
    embedUrl: isDirect ? null : trimmed,
    isDirectVideo: isDirect,
  };
}

function parseArchitectureNodes(architecture?: string): string[] {
  if (!architecture) return [];
  return architecture
    .split(/→|↔|->|<->/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: portfolioData } = usePortfolio();

  const [activeTab, setActiveTab] = useState<DetailTab>('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const visibleProjects = useMemo(
    () => portfolioData.projects.filter((p) => p.visible !== false),
    [portfolioData.projects]
  );

  const projectIndex = useMemo(
    () => visibleProjects.findIndex((p) => p.id === id),
    [visibleProjects, id]
  );

  const project: ProjectItem | undefined =
    projectIndex >= 0 ? visibleProjects[projectIndex] : undefined;

  const prevProject =
    projectIndex > 0 ? visibleProjects[projectIndex - 1] : visibleProjects[visibleProjects.length - 1];
  const nextProject =
    projectIndex >= 0 && projectIndex < visibleProjects.length - 1
      ? visibleProjects[projectIndex + 1]
      : visibleProjects[0];

  // Scroll to top & update document title on project switch
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (project) {
      document.title = `${project.title} | Case Study & Documentation`;
    } else {
      document.title = 'Project Not Found | Umesh Temburwar';
    }
  }, [project]);

  const photos = useMemo(() => {
    if (!project) return [];
    const list: string[] = [];
    if (project.coverImage) list.push(project.coverImage);
    for (const shot of project.screenshots || []) {
      if (shot && !list.includes(shot)) {
        list.push(shot);
      }
    }
    return list;
  }, [project]);

  const videos = useMemo(() => {
    if (!project) return [];
    const items: NormalizedVideo[] = [];
    if (project.videoUrl) {
      items.push(toEmbedVideo(project.videoUrl, `${project.title} — Product Walkthrough`));
    }
    for (const v of project.videos || []) {
      if (v?.url) {
        items.push(toEmbedVideo(v.url, v.title || 'Project Demo', v.duration));
      }
    }
    return items;
  }, [project]);

  const archNodes = useMemo(
    () => parseArchitectureNodes(project?.architecture),
    [project?.architecture]
  );

  // Keyboard navigation for photo lightbox
  useEffect(() => {
    if (lightboxIndex === null || photos.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') setLightboxIndex((i) => (i === null ? 0 : (i + 1) % photos.length));
      if (e.key === 'ArrowLeft')
        setLightboxIndex((i) => (i === null ? 0 : (i - 1 + photos.length) % photos.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex, photos.length]);

  const handleCopyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (!project) {
    return (
      <div className="min-h-screen pt-36 pb-24 px-5 max-w-4xl mx-auto text-center flex flex-col items-center justify-center">
        <span className="font-mono text-xs uppercase tracking-[0.25em] text-[#FF7A1A] mb-3">
          404 / PROJECT NOT FOUND
        </span>
        <h1 className="font-editorial text-3xl sm:text-5xl text-white mb-4">
          This project could not be located.
        </h1>
        <p className="text-zinc-400 text-sm max-w-md mb-8">
          The project link may have changed or been hidden. Browse all available builds below.
        </p>
        <div className="flex flex-wrap gap-3 justify-center">
          <Link
            to="/projects"
            className="px-6 py-3 rounded-full bg-[#FF6A00] text-black font-mono text-xs uppercase tracking-widest font-semibold hover:bg-[#ff7f24] transition-colors inline-flex items-center gap-2"
          >
            <ArrowLeft size={14} /> View All Projects
          </Link>
          <Link
            to="/"
            className="px-6 py-3 rounded-full border border-white/15 text-zinc-200 hover:border-white/40 font-mono text-xs uppercase tracking-widest transition-colors"
          >
            Back Home
          </Link>
        </div>
      </div>
    );
  }

  const showSection = (section: Exclude<DetailTab, 'all'>) =>
    activeTab === 'all' || activeTab === section;

  const docsOverview =
    project.documentation?.overview ||
    project.solution ||
    project.description ||
    project.shortDescription;
  const docsSetupSteps = project.documentation?.setupSteps || [
    project.githubUrl
      ? `git clone ${project.githubUrl}.git`
      : `Clone the ${project.title} repository`,
    `Install dependencies & configure environment variables (${project.tech.slice(0, 3).join(', ')})`,
    'Start the development / API server and verify database or service health checks',
  ];
  const docsModules =
    project.documentation?.apiOrModules ||
    (project.features && project.features.length > 0 ? project.features : []);

  return (
    <div className="min-h-screen pt-28 pb-24 px-5 md:px-10 max-w-6xl mx-auto text-zinc-100">
      {/* Top Breadcrumb & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/15 bg-white/[0.03] hover:border-[#FF6A00] hover:text-[#FF7A1A] font-mono text-xs uppercase tracking-widest text-zinc-300 transition-colors cursor-pointer"
        >
          <ArrowLeft size={14} />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            to="/projects"
            className="px-3.5 py-2 rounded-full border border-white/10 hover:border-white/30 font-mono text-[11px] uppercase tracking-widest text-zinc-400 hover:text-white transition-colors"
          >
            All Projects
          </Link>
          <button
            type="button"
            onClick={handleCopyShareUrl}
            className="px-3.5 py-2 rounded-full border border-white/10 hover:border-[#FF6A00]/60 font-mono text-[11px] uppercase tracking-widest text-zinc-300 hover:text-[#FF7A1A] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copiedLink ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
            <span>{copiedLink ? 'Copied' : 'Share'}</span>
          </button>
        </div>
      </div>

      {/* Hero Header: Visual-first split layout so project photo is immediately visible */}
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="border border-white/10 bg-[#0d0d10]/90 rounded-2xl p-6 sm:p-8 mb-8 shadow-2xl relative overflow-hidden"
      >
        <div
          className="absolute -top-24 -right-24 w-72 h-72 rounded-full pointer-events-none opacity-35 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(255,106,0,0.35), transparent 70%)',
          }}
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Primary Project Image Shown First on Mobile & Right/Featured on Desktop */}
          {photos.length > 0 ? (
            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              className="order-1 lg:order-2 lg:col-span-6 group relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/15 bg-black/80 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]"
            >
              <img
                src={photos[0]}
                alt={project.title}
                loading="eager"
                decoding="async"
                fetchPriority="high"
                className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-75 group-hover:opacity-95 transition-opacity" />
              <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between font-mono text-[11px] text-zinc-200">
                <span className="px-2.5 py-1 rounded-full bg-black/75 border border-white/15">
                  {photos.length} {photos.length === 1 ? 'Photo' : 'Photos'}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#FF6A00] text-black font-semibold">
                  Click to Zoom
                </span>
              </div>
            </button>
          ) : null}

          <div className={`order-2 lg:order-1 ${photos.length > 0 ? 'lg:col-span-6' : 'lg:col-span-12'}`}>
            <div className="flex flex-wrap items-center gap-3 mb-4 font-mono text-[11px] uppercase tracking-[0.22em]">
              <span className="px-3 py-1 rounded-full bg-[#FF6A00]/15 border border-[#FF6A00]/40 text-[#FF7A1A]">
                {project.category || 'Full-Stack Application'}
              </span>
              <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-zinc-300">
                Status: {project.status || 'Completed'}
              </span>
            </div>

            <h1
              className="font-editorial text-white tracking-tight uppercase leading-[1.05] mb-3"
              style={{ fontSize: 'clamp(1.85rem, 3.8vw, 3.1rem)' }}
            >
              {project.title}
            </h1>

            {project.subtitle ? (
              <p className="font-mono text-xs sm:text-sm text-[#FF7A1A]/90 uppercase tracking-widest mb-4">
                {project.subtitle}
              </p>
            ) : null}

            <p className="text-zinc-300 text-sm sm:text-base leading-relaxed mb-6">
              {project.shortDescription || project.description}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              {project.liveUrl ? (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 rounded-full bg-[#FF6A00] hover:bg-[#ff7f24] text-black font-mono text-xs uppercase tracking-widest font-semibold transition-colors inline-flex items-center gap-2"
                >
                  <ExternalLink size={14} />
                  <span>Live Demo</span>
                </a>
              ) : null}
              {project.githubUrl ? (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 rounded-full border border-white/20 hover:border-[#FF6A00] text-white hover:text-[#FF7A1A] font-mono text-xs uppercase tracking-widest transition-colors inline-flex items-center gap-2"
                >
                  <FiGithub size={14} />
                  <span>Source Code</span>
                </a>
              ) : null}
              {(project.documentation?.docsUrl || project.githubUrl) ? (
                <a
                  href={project.documentation?.docsUrl || `${project.githubUrl}#readme`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-full border border-white/10 bg-white/[0.03] hover:border-white/30 text-zinc-300 hover:text-white font-mono text-xs uppercase tracking-widest transition-colors inline-flex items-center gap-2"
                >
                  <BookOpen size={14} />
                  <span>README / Docs</span>
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </motion.header>

      {/* Section Filter Tabs (Visual-first order: Photos -> Videos -> Overview -> Documentation) */}
      <div
        role="tablist"
        aria-label="Project detail sections"
        className="sticky top-20 z-30 mb-8 p-1.5 rounded-2xl bg-[#0b0b0e]/90 border border-white/10 backdrop-blur-md flex flex-wrap gap-1.5 shadow-lg"
      >
        {[
          { id: 'all' as DetailTab, label: 'All Details', icon: Layers },
          { id: 'photos' as DetailTab, label: `Photos (${photos.length})`, icon: Images },
          { id: 'videos' as DetailTab, label: `Videos (${videos.length})`, icon: Film },
          { id: 'overview' as DetailTab, label: 'Overview', icon: FileText },
          { id: 'docs' as DetailTab, label: 'Documentation', icon: BookOpen },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[40px] px-4 rounded-xl font-mono text-[11px] uppercase tracking-wider inline-flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#FF6A00] text-black font-semibold'
                  : 'text-zinc-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon size={13} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="space-y-12">
        {/* 01 / PHOTOS & SCREENSHOTS GALLERY (FIRST) */}
        {showSection('photos') ? (
          <section aria-labelledby="sec-photos" className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.25em] text-[#FF7A1A]">
                <span className="inline-block w-2 h-2 bg-[#FF7A1A]" />
                <h2 id="sec-photos">01 / Photos &amp; Screenshots</h2>
              </div>
              <span className="font-mono text-[11px] text-zinc-500 uppercase">
                Click any photo to enlarge
              </span>
            </div>

            {photos.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {photos.map((src, idx) => (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className={`group relative overflow-hidden rounded-2xl border border-white/10 bg-black/70 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] ${
                      idx === 0 && photos.length > 1 ? 'md:col-span-2 aspect-[16/9]' : 'aspect-[16/10]'
                    }`}
                  >
                    <img
                      src={src}
                      alt={`${project.title} screenshot ${idx + 1}`}
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                      className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between font-mono text-[11px] text-zinc-200">
                      <span>
                        {idx === 0 ? 'Primary Preview' : `Screenshot ${idx + 1}`}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-black/70 border border-white/15 text-[#FF7A1A]">
                        Zoom
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="border border-white/10 bg-[#0d0d10]/80 rounded-2xl p-8 text-center font-mono text-xs text-zinc-400">
                No screenshots attached to this project yet.
              </div>
            )}
          </section>
        ) : null}

        {/* 02 / VIDEOS & DEMO WALKTHROUGHS */}
        {showSection('videos') ? (
          <section aria-labelledby="sec-videos" className="space-y-6">
            <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.25em] text-[#FF7A1A]">
              <span className="inline-block w-2 h-2 bg-[#FF7A1A]" />
              <h2 id="sec-videos">02 / Videos &amp; Walkthroughs</h2>
            </div>

            {videos.length > 0 ? (
              <div className="grid grid-cols-1 gap-6">
                {videos.map((vid, idx) => (
                  <div
                    key={`${vid.url}-${idx}`}
                    className="border border-white/10 bg-[#0d0d10]/90 rounded-2xl overflow-hidden shadow-xl"
                  >
                    <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 font-mono text-xs text-white">
                        <Play size={13} className="text-[#FF7A1A]" />
                        <span>{vid.title}</span>
                      </div>
                      {vid.duration ? (
                        <span className="font-mono text-[11px] text-zinc-400">{vid.duration}</span>
                      ) : null}
                    </div>
                    <div className="aspect-video w-full bg-black">
                      {vid.isDirectVideo ? (
                        <video
                          src={vid.url}
                          controls
                          playsInline
                          preload="metadata"
                          poster={project.coverImage}
                          className="w-full h-full object-contain"
                        />
                      ) : vid.embedUrl ? (
                        <iframe
                          src={vid.embedUrl}
                          title={vid.title}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="w-full h-full border-0"
                        />
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="border border-white/10 bg-[#0d0d10]/85 rounded-2xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                <div>
                  <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-white mb-2">
                    <Film size={15} className="text-[#FF7A1A]" />
                    <span>Video Walkthrough</span>
                  </div>
                  <p className="text-sm text-zinc-400 max-w-xl">
                    A recorded demo video has not been linked for this build yet. You can explore the live deployed application directly or inspect the source repository.
                  </p>
                </div>
                {project.liveUrl ? (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 px-5 py-2.5 rounded-full bg-[#FF6A00] hover:bg-[#ff7f24] text-black font-mono text-xs uppercase tracking-widest font-semibold inline-flex items-center gap-2 transition-colors"
                  >
                    <ExternalLink size={13} />
                    <span>Launch Live App</span>
                  </a>
                ) : null}
              </div>
            )}
          </section>
        ) : null}

        {/* 03 / OVERVIEW & ALL ABOUT PROJECT */}
        {showSection('overview') ? (
          <section aria-labelledby="sec-overview" className="space-y-6">
            <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.25em] text-[#FF7A1A]">
              <span className="inline-block w-2 h-2 bg-[#FF7A1A]" />
              <h2 id="sec-overview">03 / All About Project</h2>
            </div>

            <div className="border border-white/10 bg-[#0d0d10]/90 rounded-2xl p-6 sm:p-8 space-y-6">
              <div>
                <h3 className="font-mono text-xs uppercase tracking-widest text-zinc-400 mb-3">
                  Detailed Summary
                </h3>
                <p className="text-zinc-200 text-sm sm:text-base leading-relaxed whitespace-pre-line">
                  {project.description || project.shortDescription}
                </p>
              </div>

              {(project.problem || project.solution) ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                  {project.problem ? (
                    <div className="bg-black/55 border border-white/10 rounded-xl p-5">
                      <div className="font-mono text-[11px] uppercase tracking-widest text-[#FF7A1A] mb-2">
                        Problem Statement
                      </div>
                      <p className="text-zinc-300 text-sm leading-relaxed">{project.problem}</p>
                    </div>
                  ) : null}
                  {project.solution ? (
                    <div className="bg-black/55 border border-white/10 rounded-xl p-5">
                      <div className="font-mono text-[11px] uppercase tracking-widest text-emerald-400 mb-2">
                        Engineered Solution
                      </div>
                      <p className="text-zinc-300 text-sm leading-relaxed">{project.solution}</p>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {project.features && project.features.length > 0 ? (
                <div className="pt-2">
                  <h3 className="font-mono text-xs uppercase tracking-widest text-zinc-400 mb-3 flex items-center gap-2">
                    <Sparkles size={13} className="text-[#FF7A1A]" />
                    <span>Key Capabilities &amp; Features</span>
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {project.features.map((feat, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 bg-black/45 border border-white/10 p-3.5 rounded-xl text-xs sm:text-sm text-zinc-200 leading-relaxed"
                      >
                        <span className="text-[#FF7A1A] mt-0.5 shrink-0">✦</span>
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="pt-2">
                <h3 className="font-mono text-xs uppercase tracking-widest text-zinc-400 mb-3 flex items-center gap-2">
                  <Code2 size={13} className="text-[#FF7A1A]" />
                  <span>Tech Stack</span>
                </h3>
                <div className="flex flex-wrap gap-2">
                  {project.tech.map((t) => (
                    <span
                      key={t}
                      className="px-3 py-1.5 rounded-lg bg-black/70 border border-white/10 font-mono text-xs text-zinc-200"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {/* 04 / TECHNICAL DOCUMENTATION & ARCHITECTURE */}
        {showSection('docs') ? (
          <section aria-labelledby="sec-docs" className="space-y-6">
            <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.25em] text-[#FF7A1A]">
              <span className="inline-block w-2 h-2 bg-[#FF7A1A]" />
              <h2 id="sec-docs">04 / Documentation &amp; Architecture</h2>
            </div>

            <div className="border border-white/10 bg-[#0d0d10]/90 rounded-2xl p-6 sm:p-8 space-y-8">
              {/* System Architecture Flow */}
              {project.architecture ? (
                <div>
                  <h3 className="font-mono text-xs uppercase tracking-widest text-zinc-400 mb-3 flex items-center gap-2">
                    <Layers size={13} className="text-[#FF7A1A]" />
                    <span>System Architecture</span>
                  </h3>
                  {archNodes.length > 1 ? (
                    <div className="flex flex-wrap items-center gap-2.5 bg-black/60 border border-white/10 p-4 rounded-xl">
                      {archNodes.map((node, i) => (
                        <React.Fragment key={i}>
                          <span className="px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 font-mono text-xs text-zinc-200">
                            {node}
                          </span>
                          {i < archNodes.length - 1 ? (
                            <ArrowRight size={14} className="text-[#FF7A1A] shrink-0" />
                          ) : null}
                        </React.Fragment>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-black/60 border border-white/10 p-4 rounded-xl font-mono text-xs text-zinc-300 leading-relaxed">
                      {project.architecture}
                    </div>
                  )}
                </div>
              ) : null}

              {/* Engineering Challenges */}
              {project.challenges ? (
                <div>
                  <h3 className="font-mono text-xs uppercase tracking-widest text-zinc-400 mb-3 flex items-center gap-2">
                    <ShieldAlert size={13} className="text-[#FF7A1A]" />
                    <span>Technical Challenges &amp; Engineering Decisions</span>
                  </h3>
                  <div className="bg-black/55 border border-white/10 p-5 rounded-xl text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
                    {project.challenges}
                  </div>
                </div>
              ) : null}

              {/* Documentation Overview & Quickstart */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-black/55 border border-white/10 rounded-xl p-5 space-y-3">
                  <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#FF7A1A]">
                    <Terminal size={13} />
                    <span>Setup &amp; Local Runbook</span>
                  </div>
                  <ol className="space-y-2.5">
                    {docsSetupSteps.map((step, i) => (
                      <li key={i} className="flex items-start gap-3 text-xs font-mono text-zinc-300">
                        <span className="px-1.5 py-0.5 rounded bg-white/10 text-[#FF7A1A] shrink-0">
                          0{i + 1}
                        </span>
                        <span className="leading-relaxed break-all">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="bg-black/55 border border-white/10 rounded-xl p-5 space-y-3">
                  <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#FF7A1A]">
                    <BookOpen size={13} />
                    <span>Module &amp; Implementation Notes</span>
                  </div>
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">{docsOverview}</p>
                  {docsModules.length > 0 ? (
                    <ul className="space-y-1.5 pt-1">
                      {docsModules.slice(0, 4).map((m, i) => (
                        <li key={i} className="text-xs text-zinc-400 flex items-start gap-2">
                          <span className="text-[#FF7A1A] mt-0.5">•</span>
                          <span>{m}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>
            </div>
          </section>
        ) : null}
      </div>

      {/* Previous / Next Project Navigation */}
      {visibleProjects.length > 1 ? (
        <nav
          aria-label="Project navigation"
          className="mt-16 pt-8 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          {prevProject ? (
            <Link
              to={`/projects/${prevProject.id}`}
              className="group p-5 rounded-2xl border border-white/10 bg-[#0d0d10]/85 hover:border-[#FF6A00]/60 transition-colors flex items-center justify-between gap-4"
            >
              <div>
                <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-500 mb-1">
                  Previous Project
                </div>
                <div className="font-editorial text-lg text-white group-hover:text-[#FF7A1A] transition-colors">
                  {prevProject.title}
                </div>
              </div>
              <ArrowLeft
                size={18}
                className="text-zinc-400 group-hover:text-[#FF7A1A] shrink-0 transition-colors"
              />
            </Link>
          ) : null}
          {nextProject ? (
            <Link
              to={`/projects/${nextProject.id}`}
              className="group p-5 rounded-2xl border border-white/10 bg-[#0d0d10]/85 hover:border-[#FF6A00]/60 transition-colors flex items-center justify-between gap-4 sm:text-right"
            >
              <ArrowRight
                size={18}
                className="text-zinc-400 group-hover:text-[#FF7A1A] shrink-0 sm:order-2 transition-colors"
              />
              <div className="sm:order-1 sm:ml-auto">
                <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-500 mb-1">
                  Next Project
                </div>
                <div className="font-editorial text-lg text-white group-hover:text-[#FF7A1A] transition-colors">
                  {nextProject.title}
                </div>
              </div>
            </Link>
          ) : null}
        </nav>
      ) : null}

      {/* Photo Lightbox Modal */}
      <AnimatePresence>
        {lightboxIndex !== null && photos[lightboxIndex] ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIndex(null)}
            className="fixed inset-0 z-[95] bg-black/92 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close photo"
              className="absolute top-5 right-5 w-11 h-11 rounded-full border border-white/20 bg-black/70 text-white hover:border-[#FF6A00] flex items-center justify-center cursor-pointer"
            >
              <X size={20} />
            </button>

            {photos.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((lightboxIndex - 1 + photos.length) % photos.length);
                  }}
                  aria-label="Previous photo"
                  className="absolute left-4 sm:left-8 w-11 h-11 rounded-full border border-white/20 bg-black/70 text-white hover:border-[#FF6A00] flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((lightboxIndex + 1) % photos.length);
                  }}
                  aria-label="Next photo"
                  className="absolute right-4 sm:right-8 w-11 h-11 rounded-full border border-white/20 bg-black/70 text-white hover:border-[#FF6A00] flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight size={20} />
                </button>
              </>
            ) : null}

            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-5xl w-full flex flex-col items-center gap-3"
            >
              <img
                src={photos[lightboxIndex]}
                alt={`${project.title} full view ${lightboxIndex + 1}`}
                className="max-h-[80vh] w-auto rounded-xl border border-white/15 shadow-2xl object-contain"
              />
              <div className="font-mono text-xs text-zinc-400">
                {lightboxIndex + 1} / {photos.length} — {project.title}
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
