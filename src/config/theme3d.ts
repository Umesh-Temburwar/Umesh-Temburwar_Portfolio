/**
 * Single 3D Background & Intensity Config
 * Tune per-section background brightness, grid opacity, particle drift,
 * and bloom without touching scene code.
 */

export type SectionId =
  | 'hero'
  | 'about'
  | 'skills'
  | 'projects'
  | 'experience'
  | 'education'
  | 'certifications'
  | 'contact';

export interface SectionIntensityConfig {
  progress: number;
  /** Overall background multiplier (0.0 - 1.0) */
  bgIntensity: number;
  /** Grid line opacity multiplier (base 0.10) */
  gridOpacity: number;
  /** Particle opacity (0.20 - 0.35) */
  particleOpacity: number;
  /** Particle drift speed multiplier */
  particleSpeed: number;
  /** Subtle warm floor tint strength */
  warmth: number;
}

export const THEME_3D_CONFIG = {
  colors: {
    base: '#0A0A0B',
    warmFloor: '#140A04',
    gridLine: 'rgba(255, 122, 26, 0.10)',
    gridAccentHex: '#FF7A1A',
    particleTeal: '#2DD4BF',
    fog: '#0A0A0B',
  },
  particles: {
    maxCount: 600,
    mobileCount: 200,
    minSizePx: 1.2,
    maxSizePx: 2.2,
    baseOpacity: 0.28,
    driftSpeed: 0.08,
  },
  parallax: {
    scrollFactor: 0.2,
    maxMouseOffsetPx: 10,
  },
  postprocessing: {
    bloomIntensity: 0.18,
    bloomThreshold: 0.82,
    vignetteDarkness: 0.55,
    noiseOpacity: 0.015,
  },
  fog: {
    near: 6.0,
    far: 22.0,
  },
  sections: {
    hero: {
      progress: 0.0,
      bgIntensity: 0.3, // Max 30%
      gridOpacity: 0.28,
      particleOpacity: 0.3,
      particleSpeed: 1.0,
      warmth: 0.25,
    },
    about: {
      progress: 0.16,
      bgIntensity: 0.14, // 12-15% in text-heavy sections
      gridOpacity: 0.14,
      particleOpacity: 0.16,
      particleSpeed: 0.45,
      warmth: 0.08,
    },
    skills: {
      progress: 0.32,
      bgIntensity: 0.26,
      gridOpacity: 0.24,
      particleOpacity: 0.28,
      particleSpeed: 0.75,
      warmth: 0.16,
    },
    projects: {
      progress: 0.5,
      bgIntensity: 0.14, // 12-15% in text-heavy sections
      gridOpacity: 0.14,
      particleOpacity: 0.18,
      particleSpeed: 0.6,
      warmth: 0.1,
    },
    experience: {
      progress: 0.65,
      bgIntensity: 0.13,
      gridOpacity: 0.13,
      particleOpacity: 0.16,
      particleSpeed: 0.5,
      warmth: 0.08,
    },
    education: {
      progress: 0.78,
      bgIntensity: 0.13,
      gridOpacity: 0.13,
      particleOpacity: 0.16,
      particleSpeed: 0.5,
      warmth: 0.08,
    },
    certifications: {
      progress: 0.88,
      bgIntensity: 0.18,
      gridOpacity: 0.18,
      particleOpacity: 0.22,
      particleSpeed: 0.6,
      warmth: 0.12,
    },
    contact: {
      progress: 1.0,
      bgIntensity: 0.15, // 12-15% in Contact
      gridOpacity: 0.16,
      particleOpacity: 0.2,
      particleSpeed: 0.65,
      warmth: 0.18,
    },
  } satisfies Record<SectionId, SectionIntensityConfig>,
} as const;

const ORDERED_SECTIONS = Object.values(THEME_3D_CONFIG.sections).sort(
  (a, b) => a.progress - b.progress
);

/**
 * Interpolates section intensity values smoothly for any scroll progress [0..1].
 */
export function getInterpolated3DIntensity(progress: number): SectionIntensityConfig {
  const p = Math.min(1, Math.max(0, progress));
  let from = ORDERED_SECTIONS[0];
  let to = ORDERED_SECTIONS[ORDERED_SECTIONS.length - 1];

  for (let i = 0; i < ORDERED_SECTIONS.length - 1; i++) {
    if (p >= ORDERED_SECTIONS[i].progress && p <= ORDERED_SECTIONS[i + 1].progress) {
      from = ORDERED_SECTIONS[i];
      to = ORDERED_SECTIONS[i + 1];
      break;
    }
  }

  const span = Math.max(0.0001, to.progress - from.progress);
  const t = Math.min(1, Math.max(0, (p - from.progress) / span));
  const lerp = (a: number, b: number) => a + (b - a) * t;

  return {
    progress: p,
    bgIntensity: lerp(from.bgIntensity, to.bgIntensity),
    gridOpacity: lerp(from.gridOpacity, to.gridOpacity),
    particleOpacity: lerp(from.particleOpacity, to.particleOpacity),
    particleSpeed: lerp(from.particleSpeed, to.particleSpeed),
    warmth: lerp(from.warmth, to.warmth),
  };
}
