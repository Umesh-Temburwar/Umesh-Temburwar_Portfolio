import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei';
import { THEME_CONFIG } from '@/config/theme';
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
      className="absolute inset-0 opacity-20"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(255,122,26,0.10) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,122,26,0.10) 1px, transparent 1px)',
        backgroundSize: '48px 48px',
        transform: 'perspective(600px) rotateX(62deg) translateY(20%) scale(1.6)',
        transformOrigin: 'bottom center',
        maskImage: 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 72%)',
        WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 72%)',
      }}
    />
    <div
      className="fixed inset-0 pointer-events-none"
      style={{
        background:
          'radial-gradient(ellipse at center, transparent 20%, rgba(10,10,11,0.72) 80%, #0A0A0B 100%)',
      }}
    />
  </div>
);

export const GlobalScene: React.FC = () => {
  const caps = useDeviceCapabilities();
  const [degraded, setDegraded] = useState(false);
  const bgLayerRef = useRef<HTMLDivElement>(null);

  useScrollRailTracker(caps.enableHeavy3D);

  // Depth-of-field parallax (0.2x scroll speed) & mouse parallax clamped to +/-10px
  useEffect(() => {
    if (!caps.enableHeavy3D || caps.prefersReducedMotion) return;

    let rafId: number;
    const maxPx = THEME_3D_CONFIG.parallax.maxMouseOffsetPx;
    let curX = 0;
    let curY = 0;
    let curScrollShift = 0;
    let curOpacity = 0.9;

    const tick = () => {
      const targetX = Math.max(-maxPx, Math.min(maxPx, -scrollRailState.pointerX * maxPx));
      const targetY = Math.max(-maxPx, Math.min(maxPx, scrollRailState.pointerY * maxPx));
      const targetScrollShift = -scrollRailState.progress * 36 * THEME_3D_CONFIG.parallax.scrollFactor;
      const targetIntensity = getInterpolated3DIntensity(scrollRailState.progress).bgIntensity;

      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;
      curScrollShift += (targetScrollShift - curScrollShift) * 0.08;
      curOpacity += (targetIntensity - curOpacity) * 0.06;

      if (bgLayerRef.current) {
        bgLayerRef.current.style.transform = `translate3d(${curX.toFixed(2)}px, ${(curY + curScrollShift).toFixed(2)}px, 0) scale(1.03)`;
        bgLayerRef.current.style.opacity = curOpacity.toFixed(3);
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
    <div className="fixed inset-0 -z-10 pointer-events-none bg-[#0A0A0B] overflow-hidden" aria-hidden="true">
      {/* Subtle 3D Canvas layer with soft depth-of-field blur & 0.2x parallax */}
      <div
        ref={bgLayerRef}
        className="w-full h-full will-change-transform"
        style={{ filter: 'blur(0.6px)' }}
      >
        <Canvas
          dpr={THEME_CONFIG.performance.dpr}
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

      {/* Radial Vignette Overlay so content always leads */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(10,10,11,0.12) 0%, rgba(10,10,11,0.58) 68%, rgba(10,10,11,0.92) 100%)',
        }}
      />
    </div>
  );
};

export default GlobalScene;
