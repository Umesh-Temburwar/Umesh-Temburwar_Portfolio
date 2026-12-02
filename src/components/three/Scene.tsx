import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei';
import { THEME_3D_CONFIG, getInterpolated3DIntensity } from '@/config/theme3d';
import { useDeviceCapabilities } from '@/hooks/useDeviceCapabilities';
import { useScrollRailTracker, scrollRailState } from '@/hooks/useScrollRail';
import { useIntro } from '@/context/IntroContext';
import { SceneRig } from './SceneRig';
import { GridFloor } from './GridFloor';
import { ParticlesField } from './ParticlesField';

/**
 * Lightweight CSS-3D fallback for mobile, low-power devices, or prefers-reduced-motion.
 */
const LightweightSceneFallback: React.FC = () => (
  <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none bg-[#0a0a0a]" aria-hidden="true">
    <div
      className="absolute inset-0 opacity-20"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(255,106,0,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,106,0,0.12) 1px, transparent 1px)',
        backgroundSize: '44px 44px',
        transform: 'perspective(540px) rotateX(62deg) translateY(20%) scale(1.6)',
        transformOrigin: 'bottom center',
        maskImage: 'linear-gradient(to top, rgba(0,0,0,0.8) 0%, transparent 72%)',
        WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.8) 0%, transparent 72%)',
      }}
    />
  </div>
);

export const Scene: React.FC = () => {
  const caps = useDeviceCapabilities();
  const { sceneReady } = useIntro();
  const [isTabVisible, setIsTabVisible] = useState(() =>
    typeof document !== 'undefined' ? document.visibilityState === 'visible' : true
  );
  const bgLayerRef = useRef<HTMLDivElement>(null);

  useScrollRailTracker(caps.hasWebGL && !caps.prefersReducedMotion);

  useEffect(() => {
    const onVisibilityChange = () => {
      setIsTabVisible(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  // Canvas opacity max 30% in Hero, dropping to 12-15% in text-heavy sections
  useEffect(() => {
    if (!caps.hasWebGL || caps.prefersReducedMotion) return;

    let rafId: number;
    let curOpacity = 0.28;

    const tick = () => {
      if (document.visibilityState === 'visible') {
        const targetIntensity = getInterpolated3DIntensity(scrollRailState.progress).bgIntensity;
        curOpacity += (targetIntensity - curOpacity) * 0.06;
        if (bgLayerRef.current) {
          bgLayerRef.current.style.opacity = curOpacity.toFixed(3);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [caps.hasWebGL, caps.prefersReducedMotion]);

  if (!caps.hasWebGL || caps.prefersReducedMotion) {
    return <LightweightSceneFallback />;
  }

  const particleCount = caps.isMobile || caps.isLowPower
    ? THEME_3D_CONFIG.particles.mobileCount
    : THEME_3D_CONFIG.particles.maxCount;

  return (
    <div className="fixed inset-0 z-0 pointer-events-none bg-[#0a0a0a] overflow-hidden" aria-hidden="true">
      <div ref={bgLayerRef} className="w-full h-full will-change-opacity" style={{ opacity: 0.28 }}>
        <Canvas
          dpr={[1, 1.5]}
          frameloop={isTabVisible && sceneReady ? 'always' : 'never'}
          camera={{ position: [0, 1.2, 8.5], fov: 48, near: 0.1, far: 45 }}
          gl={{ antialias: !caps.isMobile, powerPreference: 'high-performance', alpha: false }}
        >
          <color attach="background" args={['#0a0a0a']} />
          <fog
            attach="fog"
            args={['#0a0a0a', THEME_3D_CONFIG.fog.near, THEME_3D_CONFIG.fog.far]}
          />

          <AdaptiveDpr pixelated />
          <PerformanceMonitor />

          <ambientLight intensity={0.35} />
          <pointLight position={[4, 4, 4]} intensity={1.0} color="#ff6a00" />

          <Suspense fallback={null}>
            <SceneRig reducedMotion={caps.prefersReducedMotion} />
            <GridFloor />
            <ParticlesField
              count={particleCount}
              reducedMotion={caps.prefersReducedMotion}
            />
          </Suspense>
        </Canvas>
      </div>
    </div>
  );
};

export default Scene;
