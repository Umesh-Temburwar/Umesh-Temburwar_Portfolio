import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import {
  loadProjectScreenTexture,
  type ShowcaseProjectSlide,
} from './projectScreenTexture';

export type DeviceKind = 'iphone' | 'macbook';

interface DeviceCanvas3DProps {
  device: DeviceKind;
  modelUrl: string;
  slides: ShowcaseProjectSlide[];
  activeSlideIndex: number;
  isTouch: boolean;
  isInView: boolean;
  reducedMotion: boolean;
  scrollProgress: number;
  pointerOffset: { x: number; y: number };
  gyroTilt: { x: number; y: number } | null;
  onSelectProject: () => void;
  onModelError: () => void;
}

const SCREEN_NAME_PATTERN = /screen|display|glass|monitor|panel|lcd|oled/i;
const LID_NAME_PATTERN = /lid|top|display_assembly|screen_assembly|upper/i;

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (!mat) continue;
        for (const key of Object.keys(mat)) {
          const val = (mat as unknown as Record<string, unknown>)[key];
          if (val && typeof val === 'object' && 'isTexture' in val) {
            (val as THREE.Texture).dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}

interface ModelSceneProps {
  device: DeviceKind;
  modelUrl: string;
  slides: ShowcaseProjectSlide[];
  activeSlideIndex: number;
  isTouch: boolean;
  isInView: boolean;
  reducedMotion: boolean;
  scrollProgress: number;
  pointerOffset: { x: number; y: number };
  gyroTilt: { x: number; y: number } | null;
  onSelectProject: () => void;
}

const ModelScene: React.FC<ModelSceneProps> = ({
  device,
  modelUrl,
  slides,
  activeSlideIndex,
  isTouch,
  isInView,
  reducedMotion,
  scrollProgress,
  pointerOffset,
  gyroTilt,
  onSelectProject,
}) => {
  const gltf = useGLTF(modelUrl);
  const { gl, invalidate } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const lidNodeRef = useRef<THREE.Object3D | null>(null);
  const screenMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const texturesRef = useRef<Map<string, THREE.Texture>>(new Map());

  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const targetScale = (device === 'iphone' ? 2.6 : 3.2) / maxDim;
    clone.scale.setScalar(targetScale);
    clone.position.set(-center.x * targetScale, -center.y * targetScale, -center.z * targetScale);

    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.2,
      metalness: 0.05,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.18,
      toneMapped: false,
      name: '__showcase_screen__',
    });

    clone.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) {
        const mesh = node as THREE.Mesh;
        const matName = Array.isArray(mesh.material)
          ? mesh.material.map((m) => m.name).join(' ')
          : mesh.material?.name || '';
        if (SCREEN_NAME_PATTERN.test(mesh.name) || SCREEN_NAME_PATTERN.test(matName)) {
          mesh.material = mat;
        }
      }
    });

    return clone;
  }, [gltf.scene, device]);

  // Locate screen material & optional lid node in an effect (satisfies React hooks lint rules)
  useEffect(() => {
    let foundLid: THREE.Object3D | null = null;
    let foundMat: THREE.MeshStandardMaterial | null = null;

    clonedScene.traverse((node) => {
      if (!foundLid && device === 'macbook' && LID_NAME_PATTERN.test(node.name)) {
        foundLid = node;
      }
      if (!foundMat && (node as THREE.Mesh).isMesh) {
        const mesh = node as THREE.Mesh;
        const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
        if (mat?.name === '__showcase_screen__') {
          foundMat = mat;
        }
      }
    });

    lidNodeRef.current = foundLid;
    screenMatRef.current = foundMat;
  }, [clonedScene, device]);

  // Dispose cloned scene & cached textures on unmount
  useEffect(() => {
    const texMap = texturesRef.current;
    return () => {
      disposeObject3D(clonedScene);
      texMap.forEach((tex) => tex.dispose());
      texMap.clear();
    };
  }, [clonedScene]);

  // Swap project screen texture whenever activeSlideIndex or device changes
  useEffect(() => {
    const slide = slides[activeSlideIndex];
    const targetMat = screenMatRef.current;
    if (!slide || !targetMat) return;

    let active = true;
    const aspect = device === 'iphone' ? 'portrait' : 'landscape';
    const cacheKey = `${slide.id}-${aspect}`;
    const cached = texturesRef.current.get(cacheKey);
    const maxAniso = gl.capabilities.getMaxAnisotropy();

    const applyTex = (tex: THREE.Texture) => {
      if (!active || !screenMatRef.current) return;
      screenMatRef.current.map = tex;
      screenMatRef.current.emissiveMap = tex;
      screenMatRef.current.needsUpdate = true;
      invalidate();
    };

    if (cached) {
      applyTex(cached);
    } else {
      loadProjectScreenTexture(slide, aspect, maxAniso).then((tex) => {
        texturesRef.current.set(cacheKey, tex);
        applyTex(tex);
      });
    }

    return () => {
      active = false;
    };
  }, [slides, activeSlideIndex, device, gl, invalidate, clonedScene]);

  // Trigger demand frames while visible & animating
  useEffect(() => {
    if (!isInView || reducedMotion) {
      invalidate();
      return;
    }
    let rafId = 0;
    const loop = () => {
      if (document.visibilityState === 'visible') {
        invalidate();
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isInView, reducedMotion, invalidate]);

  useFrame((state, delta) => {
    const g = groupRef.current;
    if (!g) return;

    if (reducedMotion) {
      g.position.y = 0;
      g.rotation.set(0, 0, 0);
      return;
    }

    const t = state.clock.elapsedTime;
    // Idle float (y +/- 0.05)
    g.position.y = Math.sin(t * 1.4) * 0.05;

    // Gentle auto-rotate limited to +/- 25 deg (0.436 rad) + scroll-driven 3/4 -> front
    const scrollAngle = (1 - Math.min(1, Math.max(0, scrollProgress))) * 0.45;
    const autoSwing = Math.sin(t * 0.55) * 0.28; // ~16 deg swing within +/-25 deg

    const tiltX = gyroTilt ? gyroTilt.x : !isTouch ? pointerOffset.y * 0.14 : 0; // max ~8 deg
    const tiltY = gyroTilt ? gyroTilt.y : !isTouch ? pointerOffset.x * 0.14 : 0;

    const targetRotY = scrollAngle + autoSwing + tiltY;
    const targetRotX = tiltX;

    const lerpFactor = Math.min(1, delta * 5);
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, targetRotY, lerpFactor);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, targetRotX, lerpFactor);

    // Optional MacBook lid opening on scroll if separate node exists
    if (lidNodeRef.current && device === 'macbook') {
      const openAngle = THREE.MathUtils.lerp(-1.45, 0, Math.min(1, scrollProgress * 1.2));
      lidNodeRef.current.rotation.x = THREE.MathUtils.lerp(
        lidNodeRef.current.rotation.x,
        openAngle,
        lerpFactor
      );
    }
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onSelectProject();
      }}
    >
      <primitive object={clonedScene} />
    </group>
  );
};

class ModelErrorBoundary extends React.Component<
  { onError: () => void; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

export const DeviceCanvas3D: React.FC<DeviceCanvas3DProps> = ({
  device,
  modelUrl,
  slides,
  activeSlideIndex,
  isTouch,
  isInView,
  reducedMotion,
  scrollProgress,
  pointerOffset,
  gyroTilt,
  onSelectProject,
  onModelError,
}) => {
  useEffect(() => {
    if (isInView && modelUrl) {
      useGLTF.preload(modelUrl);
    }
  }, [isInView, modelUrl]);

  return (
    <ModelErrorBoundary onError={onModelError}>
      <Canvas
        dpr={[1, 1.5]}
        frameloop="demand"
        camera={{ position: [0, 0.2, 4.4], fov: 36 }}
        gl={{ antialias: !isTouch, alpha: true, powerPreference: 'high-performance' }}
        className="w-full h-full cursor-pointer"
      >
        {/* Procedural lighting & environment (zero remote HDR/CDN requests) */}
        <Environment resolution={128}>
          <Lightformer
            form="rect"
            intensity={2.2}
            color="#ffffff"
            scale={[6, 3, 1]}
            position={[3, 4, 4]}
          />
          <Lightformer
            form="ring"
            intensity={2.6}
            color="#ff6a00"
            scale={[4, 4, 1]}
            position={[-3, 1.5, -4]}
          />
        </Environment>

        {/* Cool white key light + soft orange rim light */}
        <directionalLight position={[3, 4, 4]} intensity={1.8} color="#f4f7ff" />
        <pointLight position={[-3, 1.5, -3.5]} intensity={2.4} color="#ff6a00" />
        <ambientLight intensity={0.35} />

        <ModelScene
          device={device}
          modelUrl={modelUrl}
          slides={slides}
          activeSlideIndex={activeSlideIndex}
          isTouch={isTouch}
          isInView={isInView}
          reducedMotion={reducedMotion}
          scrollProgress={scrollProgress}
          pointerOffset={pointerOffset}
          gyroTilt={gyroTilt}
          onSelectProject={onSelectProject}
        />

        <ContactShadows
          position={[0, -1.5, 0]}
          opacity={0.45}
          scale={7}
          blur={2.2}
          far={3}
          resolution={isTouch ? 128 : 256}
        />

        {isTouch && !reducedMotion && (
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            minPolarAngle={Math.PI / 3}
            maxPolarAngle={(Math.PI * 2) / 3}
            minAzimuthAngle={-0.44}
            maxAzimuthAngle={0.44}
          />
        )}
      </Canvas>
    </ModelErrorBoundary>
  );
};

export default DeviceCanvas3D;
