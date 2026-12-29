import React, { Suspense, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Code2,
  FileCode2,
  Database,
  Terminal,
  Cpu,
  Braces,
  Atom,
  Wind,
  Layout,
  Server,
  Workflow,
  Globe,
  HardDrive,
  Flame,
  GitBranch,
  CreditCard,
  Cloud,
  ChevronDown,
  Shield,
  Wrench,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';
import { FiGithub } from 'react-icons/fi';
import { TiltCard3D } from '@/components/TiltCard3D';
import { useDeviceCapabilities } from '@/hooks/useDeviceCapabilities';
import { usePortfolio } from '@/context/PortfolioContext';

const SkillsOrbit3D = React.lazy(() => import('@/components/three/SkillsOrbit3D'));

type SkillLevel = 'Primary' | 'Comfortable' | 'Familiar';

interface SkillEntry {
  name: string;
  level: SkillLevel;
  icon: React.ReactNode;
}

interface UsedProjectLink {
  id: string;
  title: string;
}

interface SkillCategoryGroup {
  key: string;
  title: string;
  tagline: string;
  bentoSpan: string;
  usedIn: UsedProjectLink[];
  skills: SkillEntry[];
}

const LEVEL_DOTS: Record<SkillLevel, number> = {
  Primary: 3,
  Comfortable: 2,
  Familiar: 1,
};

const CATEGORY_ORDER: Record<string, number> = {
  Frontend: 1,
  Backend: 2,
  Databases: 3,
  'Databases & Cloud': 3,
  Languages: 4,
  Tools: 5,
  'CS Fundamentals': 6,
};

const CATEGORY_TAGLINES: Record<string, string> = {
  Frontend: 'Component architectures, responsive layouts & accessible interfaces.',
  Backend: 'RESTful APIs, auth middleware & transactional server workflows.',
  Databases: 'Relational schemas, RLS policies, realtime sync & NoSQL.',
  'Databases & Cloud': 'Relational schemas, RLS policies, realtime sync & NoSQL.',
  Languages: 'Core languages for full-stack apps, automation & CS foundations.',
  Tools: 'Version control, browser automation, containers & dev tooling.',
  'CS Fundamentals': 'Algorithms, OOP, DBMS, operating systems & networking.',
};

function getSkillMeta(name: string): { level: SkillLevel; icon: React.ReactNode } {
  const n = name.toLowerCase();
  if (n.includes('react')) return { level: 'Primary', icon: <Atom size={14} className="text-[#FF6A00]" /> };
  if (n.includes('tailwind')) return { level: 'Primary', icon: <Wind size={14} className="text-[#FF6A00]" /> };
  if (n.includes('html') || n.includes('css')) return { level: 'Primary', icon: <Layout size={14} className="text-[#FF6A00]" /> };
  if (n.includes('node')) return { level: 'Primary', icon: <Server size={14} className="text-[#FF6A00]" /> };
  if (n.includes('express') || n.includes('fastapi')) return { level: 'Primary', icon: <Workflow size={14} className="text-[#FF6A00]" /> };
  if (n.includes('rest') || n.includes('api')) return { level: 'Primary', icon: <Globe size={14} className="text-[#FF6A00]" /> };
  if (n.includes('auth') || n.includes('security') || n.includes('jwt')) return { level: 'Comfortable', icon: <Shield size={14} className="text-[#FF6A00]" /> };
  if (n.includes('javascript')) return { level: 'Primary', icon: <Braces size={14} className="text-[#FF6A00]" /> };
  if (n.includes('typescript')) return { level: 'Primary', icon: <FileCode2 size={14} className="text-[#FF6A00]" /> };
  if (n === 'sql' || n.includes('postgres')) return { level: 'Primary', icon: <Database size={14} className="text-[#FF6A00]" /> };
  if (n.includes('python')) return { level: 'Comfortable', icon: <Terminal size={14} className="text-[#FF6A00]" /> };
  if (n === 'c') return { level: 'Familiar', icon: <Code2 size={14} className="text-[#FF6A00]" /> };
  if (n === 'c++') return { level: 'Familiar', icon: <Cpu size={14} className="text-[#FF6A00]" /> };
  if (n.includes('supabase') || n.includes('aws') || n.includes('cloud') || n.includes('docker')) return { level: 'Primary', icon: <Cloud size={14} className="text-[#FF6A00]" /> };
  if (n.includes('mongo') || n.includes('sqlite')) return { level: 'Comfortable', icon: <HardDrive size={14} className="text-[#FF6A00]" /> };
  if (n.includes('firebase')) return { level: 'Familiar', icon: <Flame size={14} className="text-[#FF6A00]" /> };
  if (n.includes('github')) return { level: 'Primary', icon: <FiGithub size={14} className="text-[#FF6A00]" /> };
  if (n === 'git' || n.includes('git ')) return { level: 'Primary', icon: <GitBranch size={14} className="text-[#FF6A00]" /> };
  if (n.includes('razorpay')) return { level: 'Comfortable', icon: <CreditCard size={14} className="text-[#FF6A00]" /> };
  if (n.includes('selenium') || n.includes('postman') || n.includes('linux')) return { level: 'Comfortable', icon: <Wrench size={14} className="text-[#FF6A00]" /> };
  return { level: 'Comfortable', icon: <Code2 size={14} className="text-[#FF6A00]" /> };
}

function getBalancedSpan(index: number, total: number): string {
  if (total === 1) return 'lg:col-span-12';
  if (total === 2 || total === 4) return 'lg:col-span-6';
  if (total === 5) return index < 2 ? 'lg:col-span-6' : 'lg:col-span-4';
  // 3 or 6 categories: symmetrical 3-column rows with zero orphan cards
  return 'lg:col-span-4';
}

export const SkillsSection: React.FC<{
  scrollTo: (target: string | number | HTMLElement, options?: { offset?: number; duration?: number }) => void;
}> = () => {
  const navigate = useNavigate();
  const { data: portfolioData } = usePortfolio();
  const [activeTab, setActiveTab] = useState<string>('All');
  const [openMobileKey, setOpenMobileKey] = useState<string>('');
  const [marqueePaused, setMarqueePaused] = useState(false);
  const caps = useDeviceCapabilities();
  const shouldReduceMotion = useReducedMotion();

  const categories = useMemo<SkillCategoryGroup[]>(() => {
    const core = portfolioData.skills?.core || [];
    const projects = (portfolioData.projects || []).filter((p) => p.visible !== false);

    const sorted = [...core]
      .filter((group) => group.category && group.items && group.items.length > 0)
      .sort(
        (a, b) =>
          (CATEGORY_ORDER[a.category] ?? 99) - (CATEGORY_ORDER[b.category] ?? 99)
      );

    return sorted.map((group, index, arr) => {
      const itemsLower = group.items.map((item) => item.toLowerCase());
      const matchedProjects = projects
        .filter((proj) =>
          (proj.tech || []).some((s: string) =>
            itemsLower.some((it) => s.toLowerCase().includes(it) || it.includes(s.toLowerCase()))
          )
        )
        .slice(0, 2)
        .map((p) => ({ id: p.id, title: p.title }));

      const usedIn =
        matchedProjects.length > 0
          ? matchedProjects
          : projects.slice(0, 2).map((p) => ({ id: p.id, title: p.title }));

      return {
        key: group.category,
        title: group.category === 'Databases' ? 'Databases & Cloud' : group.category,
        tagline:
          CATEGORY_TAGLINES[group.category] ||
          'Production-tested tools and capabilities for this role.',
        bentoSpan: getBalancedSpan(index, arr.length),
        usedIn,
        skills: group.items.map((name) => {
          const meta = getSkillMeta(name);
          return { name, level: meta.level, icon: meta.icon };
        }),
      };
    });
  }, [portfolioData.skills?.core, portfolioData.projects]);

  const filterTabs = useMemo(() => ['All', ...categories.map((c) => c.key)], [categories]);
  const safeActiveTab = filterTabs.includes(activeTab) ? activeTab : 'All';

  const filtered = useMemo(
    () => (safeActiveTab === 'All' ? categories : categories.filter((c) => c.key === safeActiveTab)),
    [categories, safeActiveTab]
  );

  const allTechMarquee = useMemo(
    () => categories.flatMap((c) => c.skills.map((s) => s.name)),
    [categories]
  );

  const learningItems = portfolioData.skills?.learning || [];
  const effectiveMobileKey = openMobileKey || categories[0]?.key || '';

  return (
    <section
      id="skills"
      className="relative py-28 md:py-36 w-full max-w-7xl mx-auto px-6 md:px-10 lg:px-16 scroll-mt-28 border-t border-white/10"
    >
      {/* Desktop-only lazy 3D orbit accent behind heading */}
      {caps.enableHeavy3D && !shouldReduceMotion && (
        <Suspense fallback={null}>
          <SkillsOrbit3D />
        </Suspense>
      )}

      {/* Section Header */}
      <div className="relative z-10 mb-8 md:mb-10">
        <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.25em] text-[#FF6A00] mb-3">
          <span className="inline-block w-2 h-2 bg-[#FF6A00]" />
          <span>{portfolioData.sectionMeta?.skills?.num || '02 / SKILLS & STACK'}</span>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <h2
              className="text-white tracking-tight leading-[1.06] mb-2"
              style={{ fontSize: 'clamp(2rem, 4.5vw, 3.5rem)' }}
            >
              <span className="font-sans font-bold">Tools I </span>
              <span className="font-editorial italic font-normal text-[#FF6A00]">build with.</span>
            </h2>
            <p className="text-zinc-400 text-[15px] md:text-base font-sans leading-[1.6] max-w-xl">
              Production-tested stack across full-stack web apps, relational databases, and browser automation.
            </p>
          </div>

          {/* Proficiency Legend Pill */}
          <div className="inline-flex flex-wrap items-center gap-4 px-4 py-2.5 rounded-2xl border border-white/10 bg-[#0b0b0e]/90 font-mono text-[11px] text-zinc-300 shrink-0">
            <span className="flex items-center gap-1.5">
              <span className="flex gap-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF6A00]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF6A00]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF6A00]" />
              </span>
              Primary
            </span>
            <span className="flex items-center gap-1.5">
              <span className="flex gap-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF6A00]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF6A00]" />
                <span className="w-1.5 h-1.5 rounded-full bg-white/15" />
              </span>
              Comfortable
            </span>
            <span className="flex items-center gap-1.5">
              <span className="flex gap-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF6A00]" />
                <span className="w-1.5 h-1.5 rounded-full bg-white/15" />
                <span className="w-1.5 h-1.5 rounded-full bg-white/15" />
              </span>
              Familiar
            </span>
          </div>
        </div>
      </div>

      {/* Category Filter Toolbar */}
      <div
        role="tablist"
        aria-label="Filter skills by category"
        className="relative z-10 flex items-center gap-2 mb-8 overflow-x-auto pb-2 no-scrollbar"
      >
        {filterTabs.map((tab) => {
          const isActive = safeActiveTab === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab)}
              className={`min-h-[42px] shrink-0 px-4 rounded-full font-mono text-[11px] uppercase tracking-wider transition-all cursor-pointer border ${
                isActive
                  ? 'bg-[#FF6A00] text-black border-[#FF6A00] font-bold'
                  : 'bg-[#0b0b0e]/85 text-zinc-300 border-white/10 hover:border-[#FF6A00]/50 hover:text-white'
              }`}
              style={isActive ? { boxShadow: '0 0 18px var(--theme-accent-glow)' } : undefined}
            >
              {tab === 'Databases' ? 'Databases & Cloud' : tab}
            </button>
          );
        })}
      </div>

      {/* DESKTOP & TABLET BALANCED BENTO GRID (>= 768px) */}
      <div className="hidden md:grid grid-cols-12 gap-5 relative z-10">
        {filtered.map((group, idx) => (
          <motion.div
            key={group.key}
            layout={!shouldReduceMotion}
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.3, delay: idx * 0.04 }}
            className={safeActiveTab === 'All' ? group.bentoSpan : 'col-span-12'}
          >
            <TiltCard3D
              maxTilt={4}
              scale={1.01}
              className="h-full p-6 rounded-2xl border border-white/10 bg-[#0b0b0e]/92 backdrop-blur-md hover:border-[#FF6A00]/45 transition-colors flex flex-col justify-between shadow-xl"
            >
              <div>
                {/* Card Header */}
                <div className="flex items-start justify-between gap-3 mb-4 pb-3.5 border-b border-white/10">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-zinc-500">
                        0{idx + 1}
                      </span>
                      <h3 className="font-mono text-xs text-[#FF6A00] uppercase tracking-[0.18em] font-semibold">
                        {group.title}
                      </h3>
                    </div>
                    <p className="text-zinc-400 text-xs font-sans leading-relaxed mt-1.5">
                      {group.tagline}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-zinc-400 bg-white/[0.04] border border-white/10 px-2.5 py-0.5 rounded-full">
                    {group.skills.length}
                  </span>
                </div>

                {/* Structured 2-Column Skill Grid */}
                <div
                  className={`grid gap-2 mb-5 ${
                    safeActiveTab === 'All'
                      ? 'grid-cols-1 xl:grid-cols-2'
                      : 'grid-cols-2 lg:grid-cols-3'
                  }`}
                >
                  {group.skills.map((skill) => {
                    const dots = LEVEL_DOTS[skill.level];
                    const isLongLabel = skill.name.length > 20;
                    return (
                      <div
                        key={skill.name}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-white/[0.08] bg-white/[0.025] hover:border-white/20 transition-colors ${
                          isLongLabel && safeActiveTab === 'All' ? 'xl:col-span-2' : ''
                        }`}
                        title={`${skill.name} — ${skill.level}`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="shrink-0">{skill.icon}</span>
                          <span className="font-mono text-[11px] text-zinc-100 truncate">
                            {skill.name}
                          </span>
                        </div>
                        <span className="flex items-center gap-0.5 shrink-0" aria-label={skill.level}>
                          {[1, 2, 3].map((d) => (
                            <span
                              key={d}
                              className={`w-1.5 h-1.5 rounded-full ${
                                d <= dots ? 'bg-[#FF6A00]' : 'bg-white/15'
                              }`}
                            />
                          ))}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Applied In Projects Row */}
              {group.usedIn.length > 0 && (
                <div className="pt-3.5 border-t border-white/10 flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 mr-1">
                    Applied in:
                  </span>
                  {group.usedIn.map((proj) => (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => navigate(`/projects/${proj.id}`)}
                      className="font-mono text-[10px] text-zinc-300 hover:text-[#FF6A00] bg-white/[0.04] border border-white/10 hover:border-[#FF6A00]/45 px-2.5 py-1 rounded-full transition-colors inline-flex items-center gap-1 cursor-pointer max-w-full truncate"
                    >
                      <span className="truncate max-w-[165px]">{proj.title}</span>
                      <ArrowUpRight size={10} className="shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </TiltCard3D>
          </motion.div>
        ))}
      </div>

      {/* MOBILE ACCORDION STACK (< 768px) */}
      <div className="flex flex-col gap-3 md:hidden relative z-10">
        {filtered.map((group, idx) => {
          const isOpen = effectiveMobileKey === group.key || safeActiveTab !== 'All';
          return (
            <div
              key={group.key}
              className="rounded-2xl border border-white/10 bg-[#0b0b0e]/92 backdrop-blur-md overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpenMobileKey(isOpen && safeActiveTab === 'All' ? '' : group.key)}
                aria-expanded={isOpen}
                className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between text-left cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-zinc-500">0{idx + 1}</span>
                    <span className="font-mono text-xs text-[#FF6A00] uppercase tracking-widest font-semibold">
                      {group.title}
                    </span>
                  </div>
                  <span className="text-xs text-zinc-400 font-sans mt-0.5 block">
                    {group.skills.length} skills
                  </span>
                </div>
                <ChevronDown
                  size={18}
                  className={`text-zinc-400 transition-transform duration-300 ${
                    isOpen ? 'rotate-180 text-[#FF6A00]' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="px-4 pb-4 pt-2 border-t border-white/10">
                  <p className="text-xs text-zinc-400 font-sans mb-3">{group.tagline}</p>
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {group.skills.map((skill) => {
                      const dots = LEVEL_DOTS[skill.level];
                      const isLong = skill.name.length > 18;
                      return (
                        <div
                          key={skill.name}
                          className={`min-h-[40px] flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border border-white/10 bg-white/[0.03] ${
                            isLong ? 'col-span-2' : ''
                          }`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="shrink-0">{skill.icon}</span>
                            <span className="font-mono text-[11px] text-zinc-100 truncate">
                              {skill.name}
                            </span>
                          </div>
                          <span className="flex gap-0.5 shrink-0">
                            {[1, 2, 3].map((d) => (
                              <span
                                key={d}
                                className={`w-1 h-1 rounded-full ${
                                  d <= dots ? 'bg-[#FF6A00]' : 'bg-white/15'
                                }`}
                              />
                            ))}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  {group.usedIn.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-2.5 border-t border-white/10">
                      {group.usedIn.map((proj) => (
                        <button
                          key={proj.id}
                          type="button"
                          onClick={() => navigate(`/projects/${proj.id}`)}
                          className="font-mono text-[10px] text-zinc-300 hover:text-[#FF6A00] bg-white/[0.04] border border-white/10 px-2.5 py-1 rounded-full inline-flex items-center gap-1"
                        >
                          <span>{proj.title}</span>
                          <ArrowUpRight size={10} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Currently Exploring Strip */}
      {learningItems.length > 0 && (
        <div className="mt-8 p-4 rounded-2xl border border-white/10 bg-[#0b0b0e]/80 flex flex-wrap items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-[#FF7A1A]">
            <Sparkles size={13} />
            <span>Currently Exploring</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {learningItems.map((topic) => (
              <span
                key={topic}
                className="px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 font-mono text-[11px] text-zinc-300"
              >
                {topic}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Slim Infinite Tech Marquee */}
      {allTechMarquee.length > 0 && (
        <div
          onMouseEnter={() => setMarqueePaused(true)}
          onMouseLeave={() => setMarqueePaused(false)}
          className="mt-6 py-3.5 border-y border-white/10 overflow-hidden bg-black/40 rounded-xl"
        >
          <div
            className={`flex gap-8 whitespace-nowrap w-max ${
              shouldReduceMotion ? '' : 'animate-[skillsMarquee_28s_linear_infinite]'
            }`}
            style={{ animationPlayState: marqueePaused ? 'paused' : 'running' }}
          >
            {[...allTechMarquee, ...allTechMarquee].map((item, i) => (
              <span
                key={`${item}-${i}`}
                className="font-mono text-xs text-zinc-400 uppercase tracking-[0.2em] flex items-center gap-3"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF6A00]/70" />
                {item}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
