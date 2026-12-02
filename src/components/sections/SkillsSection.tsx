import React, { Suspense, useState } from 'react';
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
} from 'lucide-react';
import { FiGithub } from 'react-icons/fi';
import { TiltCard3D } from '@/components/TiltCard3D';
import { useDeviceCapabilities } from '@/hooks/useDeviceCapabilities';

const SkillsOrbit3D = React.lazy(() => import('@/components/three/SkillsOrbit3D'));

type SkillLevel = 'Primary' | 'Comfortable' | 'Familiar';
type CategoryKey = 'All' | 'Languages' | 'Frontend' | 'Backend' | 'Databases' | 'Tools';

interface SkillEntry {
  name: string;
  level: SkillLevel;
  icon: React.ReactNode;
}

interface SkillCategoryGroup {
  key: Exclude<CategoryKey, 'All'>;
  title: string;
  tagline: string;
  bentoSpan: string;
  usedIn: string[];
  skills: SkillEntry[];
}

const SKILL_CATEGORIES: SkillCategoryGroup[] = [
  {
    key: 'Frontend',
    title: 'Frontend',
    tagline: 'Responsive component systems, state management & accessible UI.',
    bentoSpan: 'lg:col-span-6',
    usedIn: ['Inventory Management System', 'EdTech Learning Platform', 'E-Commerce Storefront'],
    skills: [
      { name: 'React.js', level: 'Primary', icon: <Atom size={15} className="text-[#FF6A00]" /> },
      { name: 'Tailwind CSS', level: 'Primary', icon: <Wind size={15} className="text-[#FF6A00]" /> },
      { name: 'HTML/CSS', level: 'Primary', icon: <Layout size={15} className="text-[#FF6A00]" /> },
    ],
  },
  {
    key: 'Backend',
    title: 'Backend',
    tagline: 'RESTful services, role-based middleware & transactional workflows.',
    bentoSpan: 'lg:col-span-6',
    usedIn: ['Inventory Management System', 'EdTech Learning Platform', 'E-Commerce Storefront'],
    skills: [
      { name: 'Node.js', level: 'Primary', icon: <Server size={15} className="text-[#FF6A00]" /> },
      { name: 'Express.js', level: 'Primary', icon: <Workflow size={15} className="text-[#FF6A00]" /> },
      { name: 'REST APIs', level: 'Primary', icon: <Globe size={15} className="text-[#FF6A00]" /> },
    ],
  },
  {
    key: 'Languages',
    title: 'Languages',
    tagline: 'Core programming languages for web apps, ETL scripts & CS foundations.',
    bentoSpan: 'lg:col-span-4',
    usedIn: ['Inventory Management System', 'E-Commerce Storefront'],
    skills: [
      { name: 'JavaScript (ES6+)', level: 'Primary', icon: <Braces size={15} className="text-[#FF6A00]" /> },
      { name: 'TypeScript', level: 'Primary', icon: <FileCode2 size={15} className="text-[#FF6A00]" /> },
      { name: 'SQL', level: 'Comfortable', icon: <Database size={15} className="text-[#FF6A00]" /> },
      { name: 'Python', level: 'Comfortable', icon: <Terminal size={15} className="text-[#FF6A00]" /> },
      { name: 'C', level: 'Familiar', icon: <Code2 size={15} className="text-[#FF6A00]" /> },
      { name: 'C++', level: 'Familiar', icon: <Cpu size={15} className="text-[#FF6A00]" /> },
    ],
  },
  {
    key: 'Databases',
    title: 'Databases & Cloud',
    tagline: 'Relational schemas, RLS security, realtime sync & NoSQL basics.',
    bentoSpan: 'lg:col-span-4',
    usedIn: ['Inventory Management System', 'EdTech Learning Platform', 'E-Commerce Storefront'],
    skills: [
      { name: 'PostgreSQL', level: 'Primary', icon: <Database size={15} className="text-[#FF6A00]" /> },
      { name: 'Supabase', level: 'Primary', icon: <Cloud size={15} className="text-[#FF6A00]" /> },
      { name: 'MongoDB', level: 'Comfortable', icon: <HardDrive size={15} className="text-[#FF6A00]" /> },
      { name: 'Firebase', level: 'Familiar', icon: <Flame size={15} className="text-[#FF6A00]" /> },
    ],
  },
  {
    key: 'Tools',
    title: 'Tools',
    tagline: 'Version control, payment verification & cloud foundations.',
    bentoSpan: 'lg:col-span-4',
    usedIn: ['EdTech Learning Platform', 'Inventory Management System'],
    skills: [
      { name: 'Git', level: 'Primary', icon: <GitBranch size={15} className="text-[#FF6A00]" /> },
      { name: 'GitHub', level: 'Primary', icon: <FiGithub size={15} className="text-[#FF6A00]" /> },
      { name: 'Razorpay (payments)', level: 'Comfortable', icon: <CreditCard size={15} className="text-[#FF6A00]" /> },
      { name: 'AWS (certified)', level: 'Familiar', icon: <Cloud size={15} className="text-[#FF6A00]" /> },
    ],
  },
];

const FILTER_TABS: CategoryKey[] = ['All', 'Languages', 'Frontend', 'Backend', 'Databases', 'Tools'];

const LEVEL_DOTS: Record<SkillLevel, number> = {
  Primary: 3,
  Comfortable: 2,
  Familiar: 1,
};

const ALL_TECH_MARQUEE = SKILL_CATEGORIES.flatMap((c) => c.skills.map((s) => s.name));

export const SkillsSection: React.FC<{
  scrollTo: (target: string | number | HTMLElement, options?: { offset?: number; duration?: number }) => void;
}> = ({ scrollTo }) => {
  const [activeTab, setActiveTab] = useState<CategoryKey>('All');
  const [openMobileKey, setOpenMobileKey] = useState<string>('Frontend');
  const [marqueePaused, setMarqueePaused] = useState(false);
  const caps = useDeviceCapabilities();
  const shouldReduceMotion = useReducedMotion();

  const filtered =
    activeTab === 'All'
      ? SKILL_CATEGORIES
      : SKILL_CATEGORIES.filter((c) => c.key === activeTab);

  return (
    <section
      id="skills"
      className="relative py-16 md:py-28 w-full max-w-6xl mx-auto px-5 md:px-10 scroll-mt-28 border-t border-white/10"
    >
      {/* Desktop-only lazy 3D orbit accent behind heading */}
      {caps.enableHeavy3D && !shouldReduceMotion && (
        <Suspense fallback={null}>
          <SkillsOrbit3D />
        </Suspense>
      )}

      {/* Section Header */}
      <div className="relative z-10 mb-8 md:mb-12">
        <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.25em] text-[#FF6A00] mb-3">
          <span className="inline-block w-2 h-2 bg-[#FF6A00]" />
          <span>02 / SKILLS</span>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2
              className="text-white tracking-tight leading-[1.06] mb-2"
              style={{ fontSize: 'clamp(2rem, 4.5vw, 3.5rem)' }}
            >
              <span className="font-sans font-bold">Tools I </span>
              <span className="font-editorial italic font-normal text-[#FF6A00]">build with.</span>
            </h2>
            <p className="text-zinc-400 text-[15px] md:text-base font-sans leading-[1.6] max-w-xl">
              Production-tested stack across full-stack web apps, relational databases, and automation.
            </p>
          </div>

          {/* Honest 3-level legend */}
          <div className="flex items-center gap-4 font-mono text-[11px] text-zinc-400 shrink-0">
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

      {/* Category Tabs (Horizontal scroll on mobile) */}
      <div
        role="tablist"
        aria-label="Filter skills by category"
        className="relative z-10 flex items-center gap-2 mb-8 overflow-x-auto pb-2 no-scrollbar"
      >
        {FILTER_TABS.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab)}
              className={`min-h-[44px] shrink-0 px-4 rounded-full font-mono text-xs uppercase tracking-wider transition-all cursor-pointer border ${
                isActive
                  ? 'bg-[#FF6A00] text-black border-[#FF6A00] font-bold'
                  : 'bg-black/50 text-zinc-300 border-white/10 hover:border-[#FF6A00]/50 hover:text-white'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* DESKTOP BENTO GRID (>= 768px) */}
      <div className="hidden md:grid grid-cols-12 gap-6 relative z-10">
        {filtered.map((group, idx) => (
          <motion.div
            key={group.key}
            layout={!shouldReduceMotion}
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.3, delay: idx * 0.05 }}
            className={activeTab === 'All' ? group.bentoSpan : 'col-span-12'}
          >
            <TiltCard3D
              maxTilt={6}
              scale={1.01}
              className="h-full p-7 rounded-3xl border border-white/10 bg-black/50 backdrop-blur-md hover:border-[#FF6A00]/50 transition-colors flex flex-col justify-between shadow-xl"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-4 pb-4 border-b border-white/10">
                  <div>
                    <h3 className="font-mono text-xs text-[#FF6A00] uppercase tracking-[0.2em] font-semibold">
                      {group.title}
                    </h3>
                    <p className="text-zinc-400 text-sm font-sans mt-1.5">{group.tagline}</p>
                  </div>
                  <span className="font-mono text-xs text-zinc-500 bg-white/5 px-2.5 py-1 rounded-full">
                    {group.skills.length}
                  </span>
                </div>

                {/* Icon + Name + Honest 3-Dot Level Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
                  {group.skills.map((skill) => {
                    const dots = LEVEL_DOTS[skill.level];
                    return (
                      <div
                        key={skill.name}
                        className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-white/10 bg-white/[0.03]"
                        title={`${skill.name} — ${skill.level}`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="shrink-0">{skill.icon}</span>
                          <span className="font-mono text-xs text-zinc-100 truncate">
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

              {/* Used in Projects Row */}
              <div className="pt-4 border-t border-white/10 flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 mr-1">
                  Used in:
                </span>
                {group.usedIn.map((proj) => (
                  <button
                    key={proj}
                    type="button"
                    onClick={() => scrollTo('#projects', { offset: -96, duration: 1.0 })}
                    className="font-mono text-[11px] text-zinc-300 hover:text-[#FF6A00] bg-white/[0.04] border border-white/10 hover:border-[#FF6A00]/40 px-2.5 py-1 rounded-full transition-colors cursor-pointer"
                  >
                    {proj} ↗
                  </button>
                ))}
              </div>
            </TiltCard3D>
          </motion.div>
        ))}
      </div>

      {/* MOBILE ACCORDION STACK (< 768px) */}
      <div className="flex flex-col gap-3 md:hidden relative z-10">
        {filtered.map((group) => {
          const isOpen = openMobileKey === group.key || activeTab !== 'All';
          return (
            <div
              key={group.key}
              className="rounded-2xl border border-white/10 bg-black/50 backdrop-blur-md overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpenMobileKey(isOpen && activeTab === 'All' ? '' : group.key)}
                aria-expanded={isOpen}
                className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between text-left cursor-pointer"
              >
                <div>
                  <span className="font-mono text-xs text-[#FF6A00] uppercase tracking-widest font-semibold block">
                    {group.title}
                  </span>
                  <span className="text-xs text-zinc-400 font-sans">{group.skills.length} skills</span>
                </div>
                <ChevronDown
                  size={18}
                  className={`text-zinc-400 transition-transform duration-300 ${
                    isOpen ? 'rotate-180 text-[#FF6A00]' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="px-4 pb-4 pt-1 border-t border-white/10">
                  <p className="text-xs text-zinc-400 font-sans mb-3">{group.tagline}</p>
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {group.skills.map((skill) => {
                      const dots = LEVEL_DOTS[skill.level];
                      return (
                        <div
                          key={skill.name}
                          className="min-h-[44px] flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl border border-white/10 bg-white/[0.03]"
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
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
                    {group.usedIn.map((proj) => (
                      <button
                        key={proj}
                        type="button"
                        onClick={() => scrollTo('#projects', { offset: -96, duration: 1.0 })}
                        className="font-mono text-[10px] text-zinc-300 bg-white/[0.04] border border-white/10 px-2 py-1 rounded-full"
                      >
                        {proj}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Slim Infinite Tech Marquee (pauses on hover, respects reduced motion) */}
      <div
        onMouseEnter={() => setMarqueePaused(true)}
        onMouseLeave={() => setMarqueePaused(false)}
        className="mt-10 py-3.5 border-y border-white/10 overflow-hidden bg-black/40 rounded-xl"
      >
        <div
          className={`flex gap-8 whitespace-nowrap w-max ${
            shouldReduceMotion ? '' : 'animate-[skillsMarquee_28s_linear_infinite]'
          }`}
          style={{ animationPlayState: marqueePaused ? 'paused' : 'running' }}
        >
          {[...ALL_TECH_MARQUEE, ...ALL_TECH_MARQUEE].map((item, i) => (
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
    </section>
  );
};
