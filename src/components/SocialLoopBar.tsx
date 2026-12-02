import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Mail, Phone } from 'lucide-react';
import { IconLinkedin, IconInstagram } from '@/components/icons/BrandIcons';
import { usePortfolio } from '@/context/PortfolioContext';

const GithubIcon = ({ size = 18 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

interface SocialLoopBarProps {
  includePhone?: boolean;
  className?: string;
}

/**
 * Animated social row that alternates every 0.90s between platform logos
 * and white platform names with a smooth 3D flip.
 */
export const SocialLoopBar: React.FC<SocialLoopBarProps> = ({
  includePhone = true,
  className = '',
}) => {
  const { data } = usePortfolio();
  const shouldReduceMotion = useReducedMotion();
  const [showNames, setShowNames] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (shouldReduceMotion || paused) return;
    const timer = window.setInterval(() => {
      setShowNames((prev) => !prev);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [shouldReduceMotion, paused]);

  const items = [
    {
      name: 'GitHub',
      href: data.hero.githubUrl || 'https://github.com/Umesh-Temburwar',
      external: true,
      icon: <GithubIcon size={18} />,
    },
    {
      name: 'LinkedIn',
      href: data.hero.linkedinUrl || 'https://www.linkedin.com/in/umesh-temburwar',
      external: true,
      icon: <IconLinkedin className="w-[18px] h-[18px]" />,
    },
    {
      name: 'Instagram',
      href: data.hero.instagramUrl || 'https://www.instagram.com/umesh_temburwar',
      external: true,
      icon: <IconInstagram className="w-[18px] h-[18px]" />,
    },
    {
      name: 'Email',
      href: `mailto:${data.contact.email || 'umeshtemburwar2002@gmail.com'}`,
      external: false,
      icon: <Mail size={18} />,
    },
    ...(includePhone
      ? [
          {
            name: 'Phone',
            href: `tel:${(data.contact.phone || '+91 8856087984').replace(/\s+/g, '')}`,
            external: false,
            icon: <Phone size={18} />,
          },
        ]
      : []),
  ];

  return (
    <div
      className={`grid grid-cols-5 sm:flex sm:flex-nowrap items-center gap-1.5 sm:gap-2.5 w-full sm:w-auto ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {items.map((item) => (
        <a
          key={item.name}
          href={item.href}
          target={item.external ? '_blank' : undefined}
          rel={item.external ? 'noopener noreferrer' : undefined}
          aria-label={item.name}
          title={item.name}
          className="relative min-w-0 sm:min-w-[88px] h-10 sm:h-11 px-1 sm:px-3 rounded-xl border border-white/10 bg-black/50 flex items-center justify-center text-zinc-200 hover:border-[#FF6A00] hover:text-white transition-colors overflow-hidden"
        >
          {shouldReduceMotion ? (
            item.icon
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              {showNames ? (
                <motion.span
                  key="name"
                  initial={{ opacity: 0, rotateX: -75, y: 6 }}
                  animate={{ opacity: 1, rotateX: 0, y: 0 }}
                  exit={{ opacity: 0, rotateX: 75, y: -6 }}
                  transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                  className="font-mono text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-white whitespace-nowrap"
                >
                  {item.name}
                </motion.span>
              ) : (
                <motion.span
                  key="logo"
                  initial={{ opacity: 0, rotateX: -75, y: 6 }}
                  animate={{ opacity: 1, rotateX: 0, y: 0 }}
                  exit={{ opacity: 0, rotateX: 75, y: -6 }}
                  transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                  className="flex items-center justify-center"
                >
                  {item.icon}
                </motion.span>
              )}
            </AnimatePresence>
          )}
        </a>
      ))}
    </div>
  );
};
