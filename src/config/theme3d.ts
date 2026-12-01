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
    maxCount: 250,
    minSizePx: 1,
    maxSizePx: 2,
    baseOpacity: 0.3, // 25-35% muted teal
    driftSpeed: 0.08, // very slow drift
  },
  parallax: {
    /** Background scrolls at 0.2x relative to content (1x) */
    scrollFactor: 0.2,
    /** Mouse parallax strictly clamped to +/- 10px */
    maxMouseOffsetPx: 10,
  },
  postprocessing: {
    bloomIntensity: 0.2, // <= 0.25 subtle bloom
    bloomThreshold: 0.85,
    vignetteDarkness: 0.65,
    noiseOpacity: 0.02,
  },
  fog: {
    near: 4.5,
    far: 17.5,
  },
  sections: {
    hero: {
      progress: 0.0,
      bgIntensity: 0.9,
      gridOpacity: 0.22,
      particleOpacity: 0.34,
      particleSpeed: 1.0,
      warmth: 0.25,
    },
    about: {
      progress: 0.16,
      bgIntensity: 0.4, // Dimmer in text-heavy sections
      gridOpacity: 0.12,
      particleOpacity: 0.24,
      particleSpeed: 0.55,
      warmth: 0.08,
    },
    skills: {
      progress: 0.32,
      bgIntensity: 0.55,
      gridOpacity: 0.15,
      particleOpacity: 0.28,
      particleSpeed: 0.75,
      warmth: 0.12,
    },
    projects: {
      progress: 0.5,
      bgIntensity: 0.5,
      gridOpacity: 0.14,
      particleOpacity: 0.26,
      particleSpeed: 0.7,
      warmth: 0.12,
    },
    experience: {
      progress: 0.65,
      bgIntensity: 0.38, // Dimmer for readability
      gridOpacity: 0.11,
      particleOpacity: 0.22,
      particleSpeed: 0.5,
      warmth: 0.08,
    },
    education: {
      progress: 0.78,
      bgIntensity: 0.38,
      gridOpacity: 0.11,
      particleOpacity: 0.22,
      particleSpeed: 0.5,
      warmth: 0.08,
    },
    certifications: {
      progress: 0.88,
      bgIntensity: 0.45,
      gridOpacity: 0.13,
      particleOpacity: 0.25,
      particleSpeed: 0.6,
      warmth: 0.12,
    },
    contact: {
      progress: 1.0,
      bgIntensity: 0.65, // Slightly warmer again in Contact
      gridOpacity: 0.2,
      particleOpacity: 0.3,
      particleSpeed: 0.8,
      warmth: 0.24,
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
