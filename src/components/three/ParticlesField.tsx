import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { THEME_3D_CONFIG, getInterpolated3DIntensity } from '@/config/theme3d';
import { scrollRailState } from '@/hooks/useScrollRail';

interface ParticlesFieldProps {
  count?: number;
  reducedMotion?: boolean;
  colorHex?: string;
}

export const ParticlesField: React.FC<ParticlesFieldProps> = ({
  count = THEME_3D_CONFIG.particles.maxCount,
  reducedMotion = false,
  colorHex = THEME_3D_CONFIG.colors.particleTeal,
}) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const materialRef = useRef<THREE.MeshBasicMaterial>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Tiny 1-2px spherical dots, single theme secondary color family
  const { geometry, material, seeds } = useMemo(() => {
    const geo = new THREE.SphereGeometry(0.012, 6, 6);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: THEME_3D_CONFIG.particles.baseOpacity,
      depthWrite: false,
    });

    const seedData = Array.from({ length: count }, (_, i) => {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const s2 = Math.sin(i * 78.233) * 24634.6345;
      const r2 = s2 - Math.floor(s2);
      const s3 = Math.sin(i * 39.425) * 19283.4712;
      const r3 = s3 - Math.floor(s3);

      return {
        x: (r1 - 0.5) * 24,
        y: (r2 - 0.15) * 11,
        z: (r3 - 0.5) * 20 - 3,
        speed: THEME_3D_CONFIG.particles.driftSpeed * (0.6 + r1 * 0.8),
        phase: r2 * Math.PI * 2,
        // Tiny size range (~1-2px)
        scale: 0.75 + r3 * 0.65,
      };
    });

    return { geometry: geo, material: mat, seeds: seedData };
  }, [count, colorHex]);

  useEffect(() => {
    if (materialRef.current) {
      materialRef.current.color.set(colorHex);
    }
  }, [colorHex]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    seeds.forEach((s, i) => {
      dummy.position.set(s.x, s.y, s.z);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [seeds, dummy]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const sectionState = getInterpolated3DIntensity(scrollRailState.progress);

    if (materialRef.current) {
      materialRef.current.opacity = THREE.MathUtils.lerp(
        materialRef.current.opacity,
        sectionState.particleOpacity,
        Math.min(1, delta * 3)
      );
    }

    if (reducedMotion) return;

    const t = state.clock.elapsedTime;
    const speedFactor = sectionState.particleSpeed;

    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      // Dots stream inward from outer perimeter toward the center in a continuous loop
      const cycle = (t * 0.085 * s.speed * speedFactor + s.phase / (Math.PI * 2)) % 1;
      const inward = 1 - cycle; // 1.0 (outer) -> 0.0 (center)
      const spiralAngle = cycle * 0.65 + s.phase;
      const x = s.x * inward + Math.cos(spiralAngle) * 0.25 * inward;
      const y = 0.8 + (s.y - 0.8) * inward + Math.sin(spiralAngle) * 0.2 * inward;
      const z = -1.5 + (s.z + 1.5) * inward;
      const pulseScale = s.scale * (0.45 + 0.85 * Math.sin(cycle * Math.PI));

      dummy.position.set(x, y, z);
      dummy.scale.setScalar(pulseScale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, count]}
      material={material}
      frustumCulled={false}
    >
      <meshBasicMaterial
        ref={materialRef}
        color={colorHex}
        transparent
        opacity={THEME_3D_CONFIG.particles.baseOpacity}
        depthWrite={false}
      />
    </instancedMesh>
  );
};
