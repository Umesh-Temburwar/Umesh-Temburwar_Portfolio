import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { THEME_CONFIG } from '@/config/theme';
import { scrollRailState } from '@/hooks/useScrollRail';

export const GridFloor: React.FC = () => {
  const gridRef = useRef<THREE.GridHelper>(null);
  const glowMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const glowPlaneGeo = useMemo(() => new THREE.PlaneGeometry(42, 42), []);

  useEffect(() => {
    return () => {
      glowPlaneGeo.dispose();
    };
  }, [glowPlaneGeo]);

  useFrame((_, delta) => {
    // Grid floor glows brighter as the camera settles into the Contact section
    const p = scrollRailState.progress;
    const contactBoost = p > 0.78 ? (p - 0.78) / 0.22 : 0;
    if (glowMatRef.current) {
      const targetOpacity = 0.04 + contactBoost * 0.14;
      glowMatRef.current.opacity = THREE.MathUtils.lerp(
        glowMatRef.current.opacity,
        targetOpacity,
        Math.min(1, delta * 3)
      );
    }
    if (gridRef.current) {
      const mat = gridRef.current.material as THREE.Material & { opacity?: number };
      if (mat && typeof mat.opacity === 'number') {
        mat.transparent = true;
        mat.opacity = THREE.MathUtils.lerp(mat.opacity, 0.24 + contactBoost * 0.26, Math.min(1, delta * 3));
      }
    }
  });

  return (
    <group position={[0, -2.15, -3.5]}>
      <gridHelper
        ref={gridRef}
        args={[64, 54, THEME_CONFIG.colors.accent, '#222229']}
        position={[0, 0, 0]}
      />
      {/* Subtle orange horizon glow plane */}
      <mesh geometry={glowPlaneGeo} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -4]}>
        <meshBasicMaterial
          ref={glowMatRef}
          color={THEME_CONFIG.colors.accent}
          transparent
          opacity={0.05}
        />
      </mesh>
    </group>
  );
};
