import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MOTION_CONFIG } from '@/config/motion.config';
import { THEME_3D_CONFIG } from '@/config/theme3d';

/**
 * Subtle, low-opacity architectural 3D landmarks positioned along the camera rail
 * so each section has distinct spatial depth without brightening the background.
 */
export const SectionLandmarks: React.FC<{ reducedMotion?: boolean }> = ({
  reducedMotion = false,
}) => {
  const groupRefs = useRef<(THREE.Mesh | null)[]>([]);

  const geometries = useMemo(() => {
    return {
      ring: new THREE.TorusGeometry(0.95, 0.008, 8, 64),
      octa: new THREE.OctahedronGeometry(0.55, 0),
      box: new THREE.BoxGeometry(0.85, 0.85, 0.85),
    };
  }, []);

  useEffect(() => {
    return () => {
      geometries.ring.dispose();
      geometries.octa.dispose();
      geometries.box.dispose();
    };
  }, [geometries]);

  const landmarks = useMemo(
    () =>
      MOTION_CONFIG.cameraRail.slice(1).map((wp, idx) => ({
        id: wp.id,
        position: [
          wp.lookAt[0] + (idx % 2 === 0 ? -2.2 : 2.2),
          wp.lookAt[1] + 0.3,
          wp.lookAt[2] - 0.6,
        ] as [number, number, number],
        type: idx % 3 === 0 ? 'ring' : idx % 3 === 1 ? 'octa' : 'box',
        isOrange: idx % 2 === 0,
      })),
    []
  );

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    groupRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      mesh.rotation.y = t * (0.12 + idx * 0.02);
      mesh.rotation.x = Math.sin(t * 0.25 + idx) * 0.18;
    });
  });

  return (
    <group>
      {landmarks.map((item, idx) => (
        <mesh
          key={item.id}
          ref={(el) => {
            groupRefs.current[idx] = el;
          }}
          position={item.position}
          geometry={
            item.type === 'ring'
              ? geometries.ring
              : item.type === 'octa'
                ? geometries.octa
                : geometries.box
          }
        >
          <meshBasicMaterial
            color={
              item.isOrange
                ? THEME_3D_CONFIG.colors.gridAccentHex
                : THEME_3D_CONFIG.colors.particleTeal
            }
            wireframe
            transparent
            opacity={0.34}
          />
        </mesh>
      ))}
    </group>
  );
};
