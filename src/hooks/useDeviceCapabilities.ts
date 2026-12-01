import { useEffect, useState } from 'react';

export interface DeviceCapabilities {
  isMobile: boolean;
  isLowPower: boolean;
  prefersReducedMotion: boolean;
  hasWebGL: boolean;
  enableHeavy3D: boolean;
  enablePostprocessing: boolean;
}

function detectWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export function useDeviceCapabilities(): DeviceCapabilities {
  const [caps, setCaps] = useState<DeviceCapabilities>(() => {
    if (typeof window === 'undefined') {
      return {
        isMobile: false,
        isLowPower: false,
        prefersReducedMotion: false,
        hasWebGL: true,
        enableHeavy3D: false,
        enablePostprocessing: false,
      };
    }

    const isMobile = window.matchMedia('(max-width: 768px)').matches || 'ontouchstart' in window && window.innerWidth < 900;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hardwareConcurrency = navigator.hardwareConcurrency ?? 4;
    const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
    const isLowPower = hardwareConcurrency <= 2 || deviceMemory <= 2;
    const hasWebGL = detectWebGL();
    const enableHeavy3D = hasWebGL && !isMobile && !isLowPower;
    const enablePostprocessing = enableHeavy3D && !prefersReducedMotion;

    return {
      isMobile,
      isLowPower,
      prefersReducedMotion,
      hasWebGL,
      enableHeavy3D,
      enablePostprocessing,
    };
  });

  useEffect(() => {
    const mqMobile = window.matchMedia('(max-width: 768px)');
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const update = () => {
      const isMobile = mqMobile.matches;
      const prefersReducedMotion = mqMotion.matches;
      const hardwareConcurrency = navigator.hardwareConcurrency ?? 4;
      const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
      const isLowPower = hardwareConcurrency <= 2 || deviceMemory <= 2;
      const hasWebGL = detectWebGL();
      const enableHeavy3D = hasWebGL && !isMobile && !isLowPower;
      const enablePostprocessing = enableHeavy3D && !prefersReducedMotion;

      setCaps({
        isMobile,
        isLowPower,
        prefersReducedMotion,
        hasWebGL,
        enableHeavy3D,
        enablePostprocessing,
      });
    };

    mqMobile.addEventListener('change', update);
    mqMotion.addEventListener('change', update);
    return () => {
      mqMobile.removeEventListener('change', update);
      mqMotion.removeEventListener('change', update);
    };
  }, []);

  return caps;
}
