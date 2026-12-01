import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { THEME_CONFIG } from '@/config/theme';
import { scrollRailState } from '@/hooks/useScrollRail';

interface ParticlesFieldProps {
  count?: number;
  reducedMotion?: boolean;
}

export const ParticlesField: React.FC<ParticlesFieldProps> = ({
  count = THEME_CONFIG.performance.particleCountDesktop,
  reducedMotion = false,
}) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const { geometry, material, seeds } = useMemo(() => {
    const geo = new THREE.OctahedronGeometry(0.032, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.72,
    });

    const seedData = Array.from({ length: count }, (_, i) => {
      // Deterministic pseudo-random distribution across 3D corridor
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const s2 = Math.sin(i * 78.233) * 24634.6345;
      const r2 = s2 - Math.floor(s2);
      const s3 = Math.sin(i * 39.425) * 19283.4712;
      const r3 = s3 - Math.floor(s3);

      return {
        x: (r1 - 0.5) * 26,
        y: (r2 - 0.15) * 12,
        z: (r3 - 0.5) * 24 - 3,
        speed: 0.18 + r1 * 0.35,
        phase: r2 * Math.PI * 2,
        scale: 0.45 + r3 * 1.15,
        isOrange: i % 5 === 0,
      };
    });

    return { geometry: geo, material: mat, seeds: seedData };
  }, [count]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const orange = new THREE.Color(THEME_CONFIG.colors.accent);
    const teal = new THREE.Color(THEME_CONFIG.colors.secondaryTeal);

    seeds.forEach((s, i) => {
      dummy.position.set(s.x, s.y, s.z);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, s.isOrange ? orange : teal);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [seeds, dummy]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state, delta) => {
    if (!meshRef.current || !groupRef.current) return;

    // Gentle mouse parallax on the entire particle field
    const targetRotY = scrollRailState.pointerX * 0.06;
    const targetRotX = -scrollRailState.pointerY * 0.04;
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, Math.min(1, delta * 2.5));
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, Math.min(1, delta * 2.5));

    if (reducedMotion) return;

    const t = state.clock.elapsedTime;
    const mesh = meshRef.current;

    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      const yOffset = Math.sin(t * s.speed + s.phase) * 0.32;
      const xOffset = Math.cos(t * s.speed * 0.7 + s.phase) * 0.18;
      dummy.position.set(s.x + xOffset, s.y + yOffset, s.z);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={groupRef}>
      <instancedMesh ref={meshRef} args={[geometry, material, count]} frustumCulled={false} />
    </group>
  );
};
