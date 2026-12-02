import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const TECH_NODES = [
  { name: 'React', color: '#2DD4BF', radius: 1.9, speed: 0.38, yOffset: 0.25, phase: 0 },
  { name: 'TS', color: '#FF6A00', radius: 2.1, speed: -0.32, yOffset: -0.2, phase: 1.05 },
  { name: 'Node', color: '#2DD4BF', radius: 1.75, speed: 0.42, yOffset: 0.35, phase: 2.1 },
  { name: 'Postgres', color: '#FF6A00', radius: 2.25, speed: -0.28, yOffset: -0.1, phase: 3.15 },
  { name: 'MongoDB', color: '#2DD4BF', radius: 1.85, speed: 0.35, yOffset: -0.3, phase: 4.2 },
  { name: 'Supabase', color: '#FF6A00', radius: 2.05, speed: -0.36, yOffset: 0.15, phase: 5.25 },
];

const OrbitCluster: React.FC<{ pointerRef: React.MutableRefObject<{ x: number; y: number }> }> = ({
  pointerRef,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const meshRefs = useRef<(THREE.Mesh | null)[]>([]);

  const geometries = useMemo(
    () => ({
      core: new THREE.IcosahedronGeometry(0.75, 0),
      node: new THREE.OctahedronGeometry(0.16, 0),
      ring: new THREE.TorusGeometry(2.0, 0.01, 8, 64),
    }),
    []
  );

  useEffect(() => {
    return () => {
      geometries.core.dispose();
      geometries.node.dispose();
      geometries.ring.dispose();
    };
  }, [geometries]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;

    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      pointerRef.current.x * 0.35,
      Math.min(1, delta * 3)
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      pointerRef.current.y * 0.25,
      Math.min(1, delta * 3)
    );

    TECH_NODES.forEach((n, i) => {
      const m = meshRefs.current[i];
      if (!m) return;
      const angle = t * n.speed + n.phase;
      m.position.set(
        Math.cos(angle) * n.radius,
        n.yOffset + Math.sin(t * 0.8 + n.phase) * 0.15,
        Math.sin(angle) * n.radius
      );
      m.rotation.y = t * 0.6;
      m.rotation.x = t * 0.4;
    });
  });

  return (
    <group ref={groupRef}>
      <mesh geometry={geometries.core}>
        <meshBasicMaterial color="#FF6A00" wireframe transparent opacity={0.45} />
      </mesh>
      <mesh geometry={geometries.ring} rotation={[Math.PI / 2.4, 0.2, 0]}>
        <meshBasicMaterial color="#2DD4BF" transparent opacity={0.22} />
      </mesh>
      {TECH_NODES.map((n, idx) => (
        <mesh
          key={n.name}
          ref={(el) => {
            meshRefs.current[idx] = el;
          }}
          geometry={geometries.node}
        >
          <meshBasicMaterial color={n.color} wireframe />
        </mesh>
      ))}
    </group>
  );
};

export const SkillsOrbit3D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    obs.observe(el);

    const onMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    return () => {
      obs.disconnect();
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="hidden md:block absolute -top-6 right-0 w-[340px] h-[220px] pointer-events-none opacity-30 z-0"
      aria-hidden="true"
    >
      <Canvas
        dpr={[1, 1.5]}
        frameloop={inView ? 'always' : 'never'}
        camera={{ position: [0, 0.4, 5.2], fov: 42 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      >
        <OrbitCluster pointerRef={pointerRef} />
      </Canvas>
    </div>
  );
};

export default SkillsOrbit3D;
