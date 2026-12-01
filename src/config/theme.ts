/**
 * Single source of truth for colors, typography, animation timings,
 * 3D camera rail waypoints, and performance settings.
 */

export const THEME_CONFIG = {
  colors: {
    base: '#0A0A0B',
    surface: '#111114',
    surfaceElevated: '#16161B',
    border: 'rgba(255, 255, 255, 0.08)',
    borderHover: 'rgba(255, 122, 26, 0.45)',
    textMain: '#EDEDED',
    textMuted: '#8A8F98',
    accent: '#FF7A1A',
    accentGlow: 'rgba(255, 122, 26, 0.35)',
    secondaryTeal: '#2DD4BF',
    secondaryTealMuted: 'rgba(45, 212, 191, 0.35)',
    fog: '#0A0A0B',
  },
  fonts: {
    sans: "'Space Grotesk', sans-serif",
    mono: "'JetBrains Mono', monospace",
    serif: "'Instrument Serif', 'Playfair Display', Georgia, serif",
  },
  motion: {
    ease: [0.16, 1, 0.3, 1] as const,
    easeCss: 'cubic-bezier(0.16, 1, 0.3, 1)',
    durations: {
      fast: 0.6,
      medium: 0.85,
      slow: 1.2,
    },
  },
  performance: {
    dpr: [1, 1.75] as [number, number],
    particleCountDesktop: 800,
    particleCountMobile: 0, // Lightweight fallback on mobile/low-power
    targetFps: 60,
  },
  /**
   * 3D Camera Rail Waypoints mapped to scroll progress [0..1].
   * Each section has a distinct camera position, lookAt target,
   * and grid glow intensity.
   */
  cameraRail: [
    {
      id: 'hero',
      progress: 0.0,
      position: [0, 1.2, 8.5] as [number, number, number],
      lookAt: [0, 0.4, 0] as [number, number, number],
      gridGlow: 0.35,
    },
    {
      id: 'about',
      progress: 0.14,
      position: [-2.4, 1.5, 6.8] as [number, number, number],
      lookAt: [0.4, 0.3, -1.5] as [number, number, number],
      gridGlow: 0.38,
    },
    {
      id: 'skills',
      progress: 0.28,
      position: [2.6, 1.8, 6.2] as [number, number, number],
      lookAt: [-0.3, 0.2, -2.5] as [number, number, number],
      gridGlow: 0.42,
    },
    {
      id: 'projects',
      progress: 0.46,
      position: [0.4, 2.2, 7.6] as [number, number, number],
      lookAt: [0, 0.0, -4.0] as [number, number, number],
      gridGlow: 0.45,
    },
    {
      id: 'experience',
      progress: 0.62,
      position: [-1.8, 1.3, 5.8] as [number, number, number],
      lookAt: [0.2, 0.1, -5.5] as [number, number, number],
      gridGlow: 0.48,
    },
    {
      id: 'education',
      progress: 0.76,
      position: [1.6, 1.4, 5.4] as [number, number, number],
      lookAt: [0, 0.2, -6.5] as [number, number, number],
      gridGlow: 0.5,
    },
    {
      id: 'certifications',
      progress: 0.88,
      position: [-0.8, 1.2, 5.0] as [number, number, number],
      lookAt: [0, 0.1, -7.2] as [number, number, number],
      gridGlow: 0.55,
    },
    {
      id: 'contact',
      progress: 1.0,
      position: [0, 1.6, 4.6] as [number, number, number],
      lookAt: [0, 0.0, -8.5] as [number, number, number],
      gridGlow: 0.85,
    },
  ],
} as const;

export type ThemeConfig = typeof THEME_CONFIG;
