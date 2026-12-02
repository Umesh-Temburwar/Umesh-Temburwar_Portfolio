import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei';
import { THEME_3D_CONFIG, getInterpolated3DIntensity } from '@/config/theme3d';
import { useDeviceCapabilities } from '@/hooks/useDeviceCapabilities';
import { useScrollRailTracker, scrollRailState } from '@/hooks/useScrollRail';
import { CameraRail } from './CameraRail';
import { GridFloor } from './GridFloor';
import { ParticlesField } from './ParticlesField';
import { HeroObject } from './HeroObject';
import { SectionLandmarks } from './SectionLandmarks';
import { PostEffects } from './PostEffects';

/**
 * Lightweight CSS-3D fallback for mobile, low-power devices, or missing WebGL.
 */
const LightweightGridFallback: React.FC = () => (
  <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none bg-[#0A0A0B]" aria-hidden="true">
    <div
      className="absolute inset-0 opacity-40"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(255,122,26,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,122,26,0.18) 1px, transparent 1px)',
        backgroundSize: '42px 42px',
        transform: 'perspective(540px) rotateX(62deg) translateY(18%) scale(1.65)',
        transformOrigin: 'bottom center',
        maskImage: 'linear-gradient(to top, rgba(0,0,0,0.9) 0%, transparent 78%)',
        WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.9) 0%, transparent 78%)',
      }}
    />
    <div
      className="absolute top-24 right-8 w-56 h-56 rounded-full border border-[#FF7A1A]/20 opacity-45"
      style={{ transform: 'perspective(400px) rotateX(60deg) rotateZ(20deg)' }}
    />
    <div
      className="fixed inset-0 pointer-events-none"
      style={{
        background:
          'radial-gradient(ellipse at center, transparent 30%, rgba(10,10,11,0.55) 85%, #0A0A0B 100%)',
      }}
    />
  </div>
);

export const GlobalScene: React.FC = () => {
  const caps = useDeviceCapabilities();
  const [degraded, setDegraded] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(() =>
    typeof document !== 'undefined' ? document.visibilityState === 'visible' : true
  );
  const bgLayerRef = useRef<HTMLDivElement>(null);

  useScrollRailTracker(caps.enableHeavy3D);

  // Pause rendering when tab is hidden
  useEffect(() => {
    const onVisibilityChange = () => {
      setIsTabVisible(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  // Smooth opacity & pointer parallax (max 30% in Hero, 12-15% in text-heavy sections)
  useEffect(() => {
    if (!caps.enableHeavy3D || caps.prefersReducedMotion) return;

    let rafId: number;
    const maxPx = THEME_3D_CONFIG.parallax.maxMouseOffsetPx;
    let curX = 0;
    let curY = 0;
    let curOpacity = 0.3;

    const tick = () => {
      if (document.visibilityState === 'visible') {
        const targetX = Math.max(-maxPx, Math.min(maxPx, -scrollRailState.pointerX * maxPx));
        const targetY = Math.max(-maxPx, Math.min(maxPx, scrollRailState.pointerY * maxPx));
        const targetIntensity = getInterpolated3DIntensity(scrollRailState.progress).bgIntensity;

        curX += (targetX - curX) * 0.08;
        curY += (targetY - curY) * 0.08;
        curOpacity += (targetIntensity - curOpacity) * 0.06;

        if (bgLayerRef.current) {
          bgLayerRef.current.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0)`;
          bgLayerRef.current.style.opacity = curOpacity.toFixed(3);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [caps.enableHeavy3D, caps.prefersReducedMotion]);

  if (!caps.enableHeavy3D) {
    return <LightweightGridFallback />;
  }

  return (
    <div className="fixed inset-0 z-0 pointer-events-none bg-[#0A0A0B] overflow-hidden" aria-hidden="true">
      <div
        ref={bgLayerRef}
        className="w-full h-full will-change-transform"
        style={{ opacity: 0.3 }}
      >
        <Canvas
          dpr={[1, 1.5]}
          frameloop={isTabVisible ? 'always' : 'never'}
          camera={{ position: [0, 1.2, 8.5], fov: 48, near: 0.1, far: 45 }}
          gl={{ antialias: true, powerPreference: 'high-performance', alpha: false }}
        >
          <color attach="background" args={[THEME_3D_CONFIG.colors.base]} />
          <fog
            attach="fog"
            args={[
              THEME_3D_CONFIG.colors.fog,
              THEME_3D_CONFIG.fog.near,
              THEME_3D_CONFIG.fog.far,
            ]}
          />

          <AdaptiveDpr pixelated />
          <PerformanceMonitor
            onDecline={() => setDegraded(true)}
            onIncline={() => setDegraded(false)}
          />

          <ambientLight intensity={0.35} />
          <pointLight position={[4, 4, 4]} intensity={1.1} color={THEME_3D_CONFIG.colors.gridAccentHex} />
          <pointLight position={[-5, 2, -4]} intensity={0.5} color={THEME_3D_CONFIG.colors.particleTeal} />

          <Suspense fallback={null}>
            <CameraRail reducedMotion={caps.prefersReducedMotion} />
            <GridFloor />
            <ParticlesField
              count={THEME_3D_CONFIG.particles.maxCount}
              reducedMotion={caps.prefersReducedMotion}
            />
            <HeroObject reducedMotion={caps.prefersReducedMotion} />
            <SectionLandmarks reducedMotion={caps.prefersReducedMotion} />
            {caps.enablePostprocessing && !degraded && <PostEffects />}
          </Suspense>
        </Canvas>
      </div>

      {/* Soft Radial Vignette Overlay so 3D tech stays visible while content leads */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(10,10,11,0.0) 0%, rgba(10,10,11,0.34) 72%, rgba(10,10,11,0.76) 100%)',
        }}
      />
    </div>
  );
};

export default GlobalScene;
