import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { THEME_3D_CONFIG, getInterpolated3DIntensity } from '@/config/theme3d';
import { scrollRailState } from '@/hooks/useScrollRail';

interface GridFloorProps {
  baseColor?: string;
  warmFloorColor?: string;
  gridHex?: string;
  secondaryGridHex?: string;
}

export const GridFloor: React.FC<GridFloorProps> = ({
  baseColor = THEME_3D_CONFIG.colors.base,
  warmFloorColor = THEME_3D_CONFIG.colors.warmFloor,
  gridHex = THEME_3D_CONFIG.colors.gridAccentHex,
  secondaryGridHex = '#2A221D',
}) => {
  const gridRef = useRef<THREE.GridHelper>(null);
  const floorMatRef = useRef<THREE.ShaderMaterial>(null);

  const floorGeo = useMemo(() => new THREE.PlaneGeometry(60, 60), []);

  // Subtle radial gradient floor synced to active theme
  const floorShader = useMemo(
    () => ({
      uniforms: {
        uColorOuter: { value: new THREE.Color(THEME_3D_CONFIG.colors.base) },
        uColorInner: { value: new THREE.Color(THEME_3D_CONFIG.colors.warmFloor) },
        uWarmth: { value: 0.25 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColorOuter;
        uniform vec3 uColorInner;
        uniform float uWarmth;
        varying vec2 vUv;
        void main() {
          float dist = length(vUv - vec2(0.5)) * 2.0;
          float radial = smoothstep(1.0, 0.0, dist);
          vec3 col = mix(uColorOuter, uColorInner, radial * uWarmth);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
    []
  );

  useEffect(() => {
    if (floorMatRef.current) {
      floorMatRef.current.uniforms.uColorOuter.value.set(baseColor);
      floorMatRef.current.uniforms.uColorInner.value.set(warmFloorColor);
    }
  }, [baseColor, warmFloorColor]);

  useEffect(() => {
    return () => {
      floorGeo.dispose();
    };
  }, [floorGeo]);

  useFrame((_, delta) => {
    const sectionState = getInterpolated3DIntensity(scrollRailState.progress);

    if (floorMatRef.current) {
      floorMatRef.current.uniforms.uWarmth.value = THREE.MathUtils.lerp(
        floorMatRef.current.uniforms.uWarmth.value,
        sectionState.warmth,
        Math.min(1, delta * 3)
      );
    }

    if (gridRef.current) {
      const mat = gridRef.current.material as THREE.Material & { opacity?: number };
      if (mat) {
        mat.transparent = true;
        // Thin 1px-feel grid lines kept subtle (~10-22% opacity)
        mat.opacity = THREE.MathUtils.lerp(
          mat.opacity ?? 0.14,
          sectionState.gridOpacity,
          Math.min(1, delta * 3)
        );
      }
    }
  });

  return (
    <group position={[0, -2.15, -3.5]}>
      {/* Dark gradient floor (#0A0A0B to #140A04) */}
      <mesh geometry={floorGeo} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -2]}>
        <shaderMaterial
          ref={floorMatRef}
          args={[floorShader]}
          depthWrite={false}
        />
      </mesh>

      {/* Thin grid lines synced to active theme, fading into fog */}
      <gridHelper
        key={`${gridHex}-${secondaryGridHex}`}
        ref={gridRef}
        args={[64, 56, gridHex, secondaryGridHex]}
        position={[0, 0, 0]}
      />
    </group>
  );
};
