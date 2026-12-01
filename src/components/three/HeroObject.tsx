import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { THEME_CONFIG } from '@/config/theme';
import { scrollRailState } from '@/hooks/useScrollRail';

interface HeroObjectProps {
  reducedMotion?: boolean;
}

const ORBIT_NODES = [
  { label: 'React', radius: 2.15, speed: 0.42, yAmp: 0.22, offset: 0 },
  { label: 'TS', radius: 2.35, speed: -0.34, yAmp: 0.3, offset: 1.57 },
  { label: 'Node', radius: 2.05, speed: 0.38, yAmp: 0.25, offset: 3.14 },
  { label: 'SQL', radius: 2.45, speed: -0.29, yAmp: 0.18, offset: 4.71 },
];

export const HeroObject: React.FC<HeroObjectProps> = ({ reducedMotion = false }) => {
  const rootRef = useRef<THREE.Group>(null);
  const outerRef = useRef<THREE.Mesh>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const nodeRefs = useRef<(THREE.Mesh | null)[]>([]);

  const geometries = useMemo(() => {
    return {
      outer: new THREE.IcosahedronGeometry(1.38, 1),
      inner: new THREE.TorusKnotGeometry(0.62, 0.16, 96, 16),
      ring: new THREE.TorusGeometry(2.1, 0.012, 12, 96),
      node: new THREE.OctahedronGeometry(0.085, 0),
    };
  }, []);

  useEffect(() => {
    return () => {
      geometries.outer.dispose();
      geometries.inner.dispose();
      geometries.ring.dispose();
      geometries.node.dispose();
    };
  }, [geometries]);

  useFrame((state, delta) => {
    if (!rootRef.current) return;

    // Scroll choreography: rotateY 0->180deg, scale 1->0.6, drift toward corner
    const heroProgress = Math.min(1, scrollRailState.progress * 4.5);
    const heroFade = Math.max(0, 1 - scrollRailState.progress * 3.6);
    rootRef.current.visible = heroFade > 0.02;
    if (!rootRef.current.visible) return;

    const targetScale = THREE.MathUtils.lerp(1.0, 0.6, heroProgress);
    rootRef.current.scale.setScalar(
      THREE.MathUtils.lerp(rootRef.current.scale.x, targetScale, Math.min(1, delta * 5))
    );

    const targetPosX = THREE.MathUtils.lerp(2.25, 3.6, heroProgress);
    const targetPosY = THREE.MathUtils.lerp(0.35, 1.3, heroProgress);
    rootRef.current.position.x = THREE.MathUtils.lerp(rootRef.current.position.x, targetPosX, Math.min(1, delta * 5));
    rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, targetPosY, Math.min(1, delta * 5));

    // Mouse tilt + scroll 180deg rotation
    const targetRotX = scrollRailState.pointerY * 0.35;
    const targetRotY = scrollRailState.pointerX * 0.45 + heroProgress * Math.PI;
    rootRef.current.rotation.x = THREE.MathUtils.lerp(
      rootRef.current.rotation.x,
      targetRotX,
      Math.min(1, delta * 4)
    );
    rootRef.current.rotation.y = THREE.MathUtils.lerp(
      rootRef.current.rotation.y,
      targetRotY,
      Math.min(1, delta * 4)
    );

    if (reducedMotion) return;

    const t = state.clock.elapsedTime;
    if (outerRef.current) {
      outerRef.current.rotation.y = t * 0.16;
      outerRef.current.rotation.x = Math.sin(t * 0.2) * 0.15;
    }
    if (innerRef.current) {
      innerRef.current.rotation.y = -t * 0.28;
      innerRef.current.rotation.z = t * 0.18;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.12;
    }

    ORBIT_NODES.forEach((node, idx) => {
      const mesh = nodeRefs.current[idx];
      if (!mesh) return;
      const angle = t * node.speed + node.offset;
      mesh.position.set(
        Math.cos(angle) * node.radius,
        Math.sin(t * 0.9 + node.offset) * node.yAmp,
        Math.sin(angle) * node.radius
      );
      mesh.rotation.y = t * 0.8;
    });
  });

  return (
    <group ref={rootRef} position={[2.25, 0.35, 0.2]}>
      {/* Outer low-poly wireframe icosahedron with orange edge glow */}
      <mesh ref={outerRef} geometry={geometries.outer}>
        <meshBasicMaterial
          color={THEME_CONFIG.colors.accent}
          wireframe
          transparent
          opacity={0.42}
        />
      </mesh>

      {/* Inner rotating torus-knot core */}
      <mesh ref={innerRef} geometry={geometries.inner}>
        <meshStandardMaterial
          color="#16161B"
          emissive={THEME_CONFIG.colors.accent}
          emissiveIntensity={1.25}
          metalness={0.8}
          roughness={0.25}
          wireframe
        />
      </mesh>

      {/* Subtle orbital ring */}
      <mesh ref={ringRef} geometry={geometries.ring} rotation={[Math.PI / 2.6, 0.25, 0]}>
        <meshBasicMaterial color={THEME_CONFIG.colors.secondaryTeal} transparent opacity={0.26} />
      </mesh>

      {/* Orbiting tech-stack nodes */}
      {ORBIT_NODES.map((node, idx) => (
        <mesh
          key={node.label}
          ref={(el) => {
            nodeRefs.current[idx] = el;
          }}
          geometry={geometries.node}
        >
          <meshBasicMaterial
            color={idx % 2 === 0 ? THEME_CONFIG.colors.accent : THEME_CONFIG.colors.secondaryTeal}
          />
        </mesh>
      ))}
    </group>
  );
};
