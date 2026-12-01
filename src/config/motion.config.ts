/**
 * Master Motion & 3D Camera Rail Configuration
 * Single source of truth for durations, easings, parallax speeds,
 * stagger values, and per-section 3D camera waypoints.
 */

export const MOTION_CONFIG = {
  durations: {
    fast: 0.6,
    medium: 0.85,
    slow: 1.2,
  },
  easings: {
    css: 'cubic-bezier(0.16, 1, 0.3, 1)',
    framer: [0.16, 1, 0.3, 1] as const,
    gsapTrigger: 'expo.out',
    gsapScrub: 'none' as const,
  },
  parallax: {
    background: 0.2,
    decorative3d: 0.5,
    content: 1.0,
    floatingUi: 1.15,
  },
  stagger: {
    fast: 0.04,
    medium: 0.08,
    slow: 0.12,
  },
  tableReveal: {
    duration: 0.8,
    stagger: 0.06,
    ease: 'power3.out',
    triggerStart: 'top 85%',
  },
  scrollVelocity: {
    maxSkewDeg: 2,
  },
  cameraRail: [
    {
      id: 'hero',
      label: 'Hero',
      progress: 0.0,
      position: [0, 1.2, 8.5] as [number, number, number],
      lookAt: [0, 0.4, 0] as [number, number, number],
    },
    {
      id: 'about',
      label: 'About',
      progress: 0.14,
      position: [-2.1, 1.45, 6.2] as [number, number, number],
      lookAt: [0.3, 0.3, -1.5] as [number, number, number],
    },
    {
      id: 'skills',
      label: 'Skills',
      progress: 0.28,
      position: [2.2, 1.75, 5.8] as [number, number, number],
      lookAt: [-0.2, 0.2, -2.5] as [number, number, number],
    },
    {
      id: 'projects',
      label: 'Projects',
      progress: 0.45,
      position: [0.3, 2.0, 6.9] as [number, number, number],
      lookAt: [0, 0.0, -4.0] as [number, number, number],
    },
    {
      id: 'experience',
      label: 'Experience',
      progress: 0.62,
      position: [-1.7, 1.35, 5.5] as [number, number, number],
      lookAt: [0.2, 0.1, -5.5] as [number, number, number],
    },
    {
      id: 'education',
      label: 'Education',
      progress: 0.76,
      position: [1.5, 1.4, 5.1] as [number, number, number],
      lookAt: [0, 0.2, -6.5] as [number, number, number],
    },
    {
      id: 'certifications',
      label: 'Certifications',
      progress: 0.88,
      position: [-0.7, 1.25, 4.8] as [number, number, number],
      lookAt: [0, 0.1, -7.2] as [number, number, number],
    },
    {
      id: 'contact',
      label: 'Contact',
      progress: 1.0,
      position: [0, 1.55, 4.4] as [number, number, number],
      lookAt: [0, 0.0, -8.5] as [number, number, number],
    },
  ],
} as const;

export type MotionConfig = typeof MOTION_CONFIG;
