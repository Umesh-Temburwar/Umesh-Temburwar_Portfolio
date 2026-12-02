import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { MOTION_CONFIG } from '@/config/motion.config';
import { scrollRailState } from '@/hooks/useScrollRail';

interface SceneRigProps {
  reducedMotion?: boolean;
}

/**
 * Scroll-driven 3D camera rig with smooth damping (lerp, no jitter).
 * Respects prefers-reduced-motion by locking to the initial Hero viewpoint.
 */
export const SceneRig: React.FC<SceneRigProps> = ({ reducedMotion = false }) => {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());
  const currentLook = useRef(new THREE.Vector3(0, 0.4, 0));

  useFrame((_, delta) => {
    const waypoints = MOTION_CONFIG.cameraRail;
    const p = reducedMotion ? 0 : scrollRailState.progress;

    let from: (typeof waypoints)[number] = waypoints[0];
    let to: (typeof waypoints)[number] = waypoints[waypoints.length - 1];

    for (let i = 0; i < waypoints.length - 1; i++) {
      if (p >= waypoints[i].progress && p <= waypoints[i + 1].progress) {
        from = waypoints[i];
        to = waypoints[i + 1];
        break;
      }
    }

    const span = Math.max(0.0001, to.progress - from.progress);
    const localT = THREE.MathUtils.clamp((p - from.progress) / span, 0, 1);
    const easedT = localT * localT * (3 - 2 * localT);

    const px =
      THREE.MathUtils.lerp(from.position[0], to.position[0], easedT) +
      (reducedMotion ? 0 : THREE.MathUtils.clamp(scrollRailState.pointerX * 0.14, -0.14, 0.14));
    const py =
      THREE.MathUtils.lerp(from.position[1], to.position[1], easedT) +
      (reducedMotion ? 0 : THREE.MathUtils.clamp(scrollRailState.pointerY * 0.08, -0.08, 0.08));
    const pz = THREE.MathUtils.lerp(from.position[2], to.position[2], easedT);

    targetPos.current.set(px, py, pz);

    targetLook.current.set(
      THREE.MathUtils.lerp(from.lookAt[0], to.lookAt[0], easedT),
      THREE.MathUtils.lerp(from.lookAt[1], to.lookAt[1], easedT),
      THREE.MathUtils.lerp(from.lookAt[2], to.lookAt[2], easedT)
    );

    const smoothFactor = Math.min(1, delta * 4.5);
    camera.position.lerp(targetPos.current, smoothFactor);
    currentLook.current.lerp(targetLook.current, smoothFactor);
    camera.lookAt(currentLook.current);
  });

  return null;
};
