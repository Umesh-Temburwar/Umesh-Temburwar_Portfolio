import React, { Suspense, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei';
import { THEME_CONFIG } from '@/config/theme';
import { useDeviceCapabilities } from '@/hooks/useDeviceCapabilities';
import { useScrollRailTracker } from '@/hooks/useScrollRail';
import { CameraRail } from './CameraRail';
import { GridFloor } from './GridFloor';
import { ParticlesField } from './ParticlesField';
import { HeroObject } from './HeroObject';
import { PostEffects } from './PostEffects';

/**
 * Lightweight CSS-3D fallback for mobile, low-power devices, or missing WebGL.
 */
const LightweightGridFallback: React.FC = () => (
  <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none bg-[#0A0A0B]" aria-hidden="true">
    <div
      className="absolute inset-0 opacity-30"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(255,122,26,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,122,26,0.12) 1px, transparent 1px)',
        backgroundSize: '48px 48px',
        transform: 'perspective(600px) rotateX(62deg) translateY(20%) scale(1.6)',
        transformOrigin: 'bottom center',
        maskImage: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, transparent 75%)',
        WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, transparent 75%)',
      }}
    />
    <div
      className="absolute top-1/4 right-1/4 w-96 h-96 rounded-full opacity-20 blur-3xl"
      style={{ background: 'radial-gradient(circle, rgba(255,122,26,0.35), transparent 70%)' }}
    />
  </div>
);

export const GlobalScene: React.FC = () => {
  const caps = useDeviceCapabilities();
  const [degraded, setDegraded] = useState(false);

  useScrollRailTracker(caps.enableHeavy3D);

  if (!caps.enableHeavy3D) {
    return <LightweightGridFallback />;
  }

  return (
    <div className="fixed inset-0 -z-10 pointer-events-none bg-[#0A0A0B]" aria-hidden="true">
      <Canvas
        dpr={THEME_CONFIG.performance.dpr}
        camera={{ position: [0, 1.2, 8.5], fov: 48, near: 0.1, far: 60 }}
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: false }}
      >
        <color attach="background" args={[THEME_CONFIG.colors.base]} />
        <fog attach="fog" args={[THEME_CONFIG.colors.fog, 7, 25]} />

        <AdaptiveDpr pixelated />
        <PerformanceMonitor
          onDecline={() => setDegraded(true)}
          onIncline={() => setDegraded(false)}
        />

        <ambientLight intensity={0.45} />
        <pointLight position={[4, 4, 4]} intensity={1.8} color={THEME_CONFIG.colors.accent} />
        <pointLight position={[-5, 2, -4]} intensity={0.9} color={THEME_CONFIG.colors.secondaryTeal} />

        <Suspense fallback={null}>
          <CameraRail reducedMotion={caps.prefersReducedMotion} />
          <GridFloor />
          <ParticlesField
            count={THEME_CONFIG.performance.particleCountDesktop}
            reducedMotion={caps.prefersReducedMotion}
          />
          <HeroObject reducedMotion={caps.prefersReducedMotion} />
          {caps.enablePostprocessing && !degraded && <PostEffects />}
        </Suspense>
      </Canvas>
    </div>
  );
};

export default GlobalScene;
