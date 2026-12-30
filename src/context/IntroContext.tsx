import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';

interface IntroContextType {
  shouldPlayIntro: boolean;
  introDone: boolean;
  sceneReady: boolean;
  markSceneReady: () => void;
  completeIntro: () => void;
}

const IntroContext = createContext<IntroContextType>({
  shouldPlayIntro: false,
  introDone: true,
  sceneReady: true,
  markSceneReady: () => {},
  completeIntro: () => {},
});

export const useIntro = () => useContext(IntroContext);

function hasWebGLContext(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') ||
          canvas.getContext('webgl') ||
          canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

function evaluateShouldPlayIntro(): boolean {
  if (typeof window === 'undefined') return false;

  const params = new URLSearchParams(window.location.search);
  const introParam = params.get('intro');
  if (introParam === '0') return false;
  const forceReplay = introParam === '1';

  // Respect prefers-reduced-motion
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }

  // Respect missing WebGL
  if (!hasWebGLContext()) {
    return false;
  }

  // Respect saveData or low-memory devices
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
  };
  if (nav.connection?.saveData) return false;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) return false;

  if (forceReplay) return true;

  try {
    return sessionStorage.getItem('intro-played') !== '1';
  } catch {
    return true;
  }
}

export const IntroProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [shouldPlayIntro] = useState<boolean>(() => evaluateShouldPlayIntro());
  const [introDone, setIntroDone] = useState<boolean>(() => !evaluateShouldPlayIntro());
  const [sceneReady, setSceneReady] = useState<boolean>(() => !evaluateShouldPlayIntro());

  const markSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const completeIntro = useCallback(() => {
    try {
      sessionStorage.setItem('intro-played', '1');
    } catch {
      // ignore storage errors
    }
    setSceneReady(true);
    setIntroDone(true);
  }, []);

  return (
    <IntroContext.Provider
      value={{
        shouldPlayIntro,
        introDone,
        sceneReady,
        markSceneReady,
        completeIntro,
      }}
    >
      {children}
    </IntroContext.Provider>
  );
};
