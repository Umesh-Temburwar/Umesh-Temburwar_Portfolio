import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import {
  drawIphoneOledCanvas,
  loadProjectScreenTexture,
  preloadSlideImage,
  type OledScreenPhase,
  type ShowcaseProjectSlide,
} from './projectScreenTexture';

export type DeviceKind = 'iphone' | 'macbook';

export interface ModelDebugReport {
  device: DeviceKind;
  modelUrl: string;
  meshNames: string[];
  materialNames: string[];
  screenMeshName: string | null;
  fittedSize: { x: number; y: number; z: number };
  wOverH: number;
  dOverH: number;
  wDeviationPct: number;
  dDeviationPct: number;
  withinTwoPercent: boolean;
  nonUniformAdjusted: boolean;
}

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
  onNextSlide?: () => void;
  onModelError: () => void;
  onDebugReport?: (report: ModelDebugReport) => void;
  onOledPhaseChange?: (phase: OledScreenPhase) => void;
}

// iPhone 17/18 Pro 6.3-inch physical specs: 71.5 x 149.6 x 8.25 mm
const IPHONE_TARGET_HEIGHT = 2.4;
const IPHONE_EXPECTED_W_H = 71.5 / 149.6;
const IPHONE_EXPECTED_D_H = 8.25 / 149.6;
const IPHONE_DEFAULT_YAW_RAD = THREE.MathUtils.degToRad(8);
const IPHONE_SESSION_REVEALED_KEY = 'ut_iphone_reveal_done_v1';

const SCREEN_NAME_PATTERN = /screen|display|oled|lcd|panel_front|front_glass|monitor/i;
const BACK_GLASS_PATTERN = /back.?glass|rear.?glass|backplate|back.?cover|rear.?panel/i;
const LENS_GLASS_PATTERN = /lens|camera.?glass|cam.?glass|sapphire|aperture|optic/i;
const LENS_RING_PATTERN = /ring|cam.?rim|lens.?bezel|camera.?bezel|collar/i;
const FLASH_SENSOR_PATTERN = /flash|lidar|sensor|scanner|truedepth|led/i;
const BUTTON_PORT_PATTERN = /button|btn|port|usb|speaker|mic|antenna|action|power|volume|switch|sim/i;
const FRAME_PATTERN = /frame|body|chassis|unibody|edge|band|side|alum|titanium|housing|plateau|bump/i;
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

function easeInOutCubic(x: number): number {
  const t = Math.min(1, Math.max(0, x));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function isFlatBlack(mat: THREE.MeshStandardMaterial): boolean {
  if (mat.map) return false;
  const c = mat.color;
  return c.r < 0.03 && c.g < 0.03 && c.b < 0.03;
}

function getUvBounds(geometry: THREE.BufferGeometry): {
  repeatX: number;
  repeatY: number;
  offsetX: number;
  offsetY: number;
} {
  const uvAttr = geometry.getAttribute('uv');
  if (!uvAttr || uvAttr.count === 0) {
    return { repeatX: 1, repeatY: 1, offsetX: 0, offsetY: 0 };
  }
  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  for (let i = 0; i < uvAttr.count; i++) {
    const u = uvAttr.getX(i);
    const v = uvAttr.getY(i);
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }
  const spanU = maxU - minU;
  const spanV = maxV - minV;
  if (spanU > 0.02 && spanV > 0.02 && (spanU < 0.96 || spanV < 0.96 || minU > 0.02 || minV > 0.02)) {
    return {
      repeatX: 1 / spanU,
      repeatY: 1 / spanV,
      offsetX: -minU / spanU,
      offsetY: -minV / spanV,
    };
  }
  return { repeatX: 1, repeatY: 1, offsetX: 0, offsetY: 0 };
}

function upgradeIphoneMaterial(
  mesh: THREE.Mesh,
  mat: THREE.Material
): THREE.Material {
  const label = `${mesh.name} ${mat.name}`;

  if (LENS_RING_PATTERN.test(label)) {
    const src = mat as THREE.MeshStandardMaterial;
    const upgraded = src.clone();
    upgraded.metalness = 1.0;
    upgraded.roughness = 0.16;
    upgraded.envMapIntensity = 1.5;
    if (isFlatBlack(upgraded)) upgraded.color.set('#555962');
    return upgraded;
  }

  if (LENS_GLASS_PATTERN.test(label)) {
    const src = mat as THREE.MeshStandardMaterial;
    return new THREE.MeshPhysicalMaterial({
      name: src.name || 'iphone_lens_glass',
      color: new THREE.Color('#060a14'),
      metalness: 0.04,
      roughness: 0.04,
      transmission: 0.6,
      ior: 1.5,
      thickness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.6,
      normalMap: src.normalMap ?? null,
    });
  }

  if (BACK_GLASS_PATTERN.test(label)) {
    const src = mat as THREE.MeshStandardMaterial;
    const baseColor = isFlatBlack(src) ? new THREE.Color('#1f2229') : src.color.clone();
    return new THREE.MeshPhysicalMaterial({
      name: src.name || 'iphone_back_glass',
      color: baseColor,
      map: src.map ?? null,
      normalMap: src.normalMap ?? null,
      roughnessMap: src.roughnessMap ?? null,
      metalness: 0.06,
      roughness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.15,
    });
  }

  if (FLASH_SENSOR_PATTERN.test(label)) {
    const src = mat as THREE.MeshStandardMaterial;
    const upgraded = src.clone();
    const isFlash = /flash|led/i.test(label);
    if (isFlatBlack(upgraded)) {
      upgraded.color.set(isFlash ? '#efe3cf' : '#12161f');
    }
    upgraded.metalness = isFlash ? 0.15 : 0.25;
    upgraded.roughness = isFlash ? 0.25 : 0.18;
    upgraded.envMapIntensity = 1.3;
    return upgraded;
  }

  if (BUTTON_PORT_PATTERN.test(label) || FRAME_PATTERN.test(label)) {
    const src = mat as THREE.MeshStandardMaterial;
    const upgraded = src.clone();
    upgraded.metalness = 1.0;
    upgraded.roughness = upgraded.roughnessMap ? Math.min(0.35, Math.max(0.28, upgraded.roughness)) : 0.3;
    upgraded.envMapIntensity = 1.25;
    if (isFlatBlack(upgraded)) upgraded.color.set('#3d4149');
    return upgraded;
  }

  // Fallback check: repair flat black generic materials so parts don't crush to void black
  if (mat instanceof THREE.MeshStandardMaterial) {
    const upgraded = mat.clone();
    if (isFlatBlack(upgraded)) {
      upgraded.color.set('#32363e');
      upgraded.metalness = 0.88;
      upgraded.roughness = 0.32;
      upgraded.envMapIntensity = 1.2;
    }
    return upgraded;
  }

  return mat;
}

const SPECULAR_VERTEX = /* glsl */ `
  varying vec2 vScreenUv;
  void main() {
    vScreenUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SPECULAR_FRAGMENT = /* glsl */ `
  uniform float uSweep;
  uniform float uOpacity;
  varying vec2 vScreenUv;
  void main() {
    float diag = vScreenUv.x * 0.72 + vScreenUv.y * 0.68;
    float center = mix(-0.25, 1.65, uSweep);
    float band = smoothstep(center - 0.22, center, diag) * (1.0 - smoothstep(center, center + 0.18, diag));
    float edgeSheen = pow(band, 1.35) * uOpacity;
    gl_FragColor = vec4(vec3(0.95, 0.97, 1.0) * edgeSheen, edgeSheen);
  }
`;

interface SweepingStudioLightsProps {
  device: DeviceKind;
  revealProgressRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}

const SweepingStudioLights: React.FC<SweepingStudioLightsProps> = ({
  device,
  revealProgressRef,
  reducedMotion,
}) => {
  const rightStripRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const mesh = rightStripRef.current;
    if (!mesh || device !== 'iphone') return;
    if (reducedMotion) {
      mesh.position.set(4.4, 0.4, 1.6);
      mesh.rotation.set(0, -Math.PI / 2.2, 0);
      return;
    }
    const rev = revealProgressRef.current;
    if (rev < 1) {
      const eased = easeInOutCubic(rev);
      mesh.position.set(
        THREE.MathUtils.lerp(4.8, 3.2, Math.sin(eased * Math.PI)),
        0.5,
        THREE.MathUtils.lerp(-2.2, 2.4, eased)
      );
    } else {
      const drift = Math.sin(clock.elapsedTime * 0.45) * 0.65;
      mesh.position.set(4.3, 0.5, 1.5 + drift);
    }
  });

  if (device === 'iphone') {
    return (
      <Environment resolution={256}>
        {/* Top softbox */}
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#ffffff"
          position={[0, 5.2, 1.4]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[8.5, 4.2, 1]}
        />
        {/* Left vertical strip light */}
        <Lightformer
          form="rect"
          intensity={3.1}
          color="#f4f8ff"
          position={[-4.4, 0.4, 1.8]}
          rotation={[0, Math.PI / 2.2, 0]}
          scale={[0.85, 9, 1]}
        />
        {/* Right sweeping vertical strip light */}
        <Lightformer
          ref={rightStripRef}
          form="rect"
          intensity={3.3}
          color="#ffffff"
          position={[4.4, 0.5, 1.5]}
          rotation={[0, -Math.PI / 2.2, 0]}
          scale={[0.85, 9, 1]}
        />
        {/* Faint warm orange rear accent */}
        <Lightformer
          form="ring"
          intensity={2.0}
          color="#ff6a00"
          position={[-1.9, 1.1, -4.6]}
          scale={[4.8, 4.8, 1]}
        />
        {/* Dim floor card for bottom reflections */}
        <Lightformer
          form="rect"
          intensity={0.42}
          color="#cbd5e1"
          position={[0, -4.5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[10, 10, 1]}
        />
      </Environment>
    );
  }

  return (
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
  );
};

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
  revealProgressRef: React.MutableRefObject<number>;
  onSelectProject: () => void;
  onNextSlide?: () => void;
  onDebugReport?: (report: ModelDebugReport) => void;
  onOledPhaseChange?: (phase: OledScreenPhase) => void;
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
  revealProgressRef,
  onSelectProject,
  onNextSlide,
  onDebugReport,
  onOledPhaseChange,
}) => {
  const gltf = useGLTF(modelUrl);
  const { gl, invalidate } = useThree();

  const groupRef = useRef<THREE.Group>(null);
  const lidNodeRef = useRef<THREE.Object3D | null>(null);
  const screenMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const specularMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const macTexturesRef = useRef<Map<string, THREE.Texture>>(new Map());

  // Persistent iPhone OLED canvas + dynamic CanvasTexture
  const oledCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const oledTextureRef = useRef<THREE.CanvasTexture | null>(null);
  const coverImageCacheRef = useRef<Map<string, HTMLImageElement | null>>(new Map());
  const prevSlideIdxRef = useRef(activeSlideIndex);
  const slideAnimRef = useRef(1);
  const prevOledDrawKeyRef = useRef('');
  const reportedPhaseRef = useRef<OledScreenPhase | null>(null);

  // Intro reveal & interaction spring state for iPhone
  const revealElapsedRef = useRef(0);
  const alreadyRevealedRef = useRef(false);
  const dragStateRef = useRef({
    active: false,
    lastX: 0,
    lastY: 0,
    downX: 0,
    downY: 0,
    downTime: 0,
    movedDist: 0,
    lastTapTime: 0,
    yawOffset: 0,
    pitchOffset: 0,
    velYaw: 0,
    velPitch: 0,
    lastInteractTime: -99,
  });
  const tapTimerRef = useRef<number | null>(null);

  // Clone and configure scene geometry + materials purely inside useMemo
  const prepared = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const meshNames: string[] = [];
    const materialNames: string[] = [];
    let screenMeshName: string | null = null;
    let screenUvNorm = { repeatX: 1, repeatY: 1, offsetX: 0, offsetY: 0 };

    let nonUniformAdjusted = false;
    let fittedSize: { x: number; y: number; z: number };
    let wOverH = IPHONE_EXPECTED_W_H;
    let dOverH = IPHONE_EXPECTED_D_H;
    let wDeviationPct = 0;
    let dDeviationPct = 0;

    if (device === 'iphone') {
      const rawH = size.y || 1;
      const baseScale = IPHONE_TARGET_HEIGHT / rawH;
      let scaleX = baseScale;
      const scaleY = baseScale;
      const scaleZ = baseScale;

      const rawWOverH = size.x / rawH;
      const rawWDevPct = ((rawWOverH - IPHONE_EXPECTED_W_H) / IPHONE_EXPECTED_W_H) * 100;

      // Scale non-uniformly ONLY if width ratio is clearly distorted (> 15%)
      if (Math.abs(rawWDevPct) > 15 && rawWOverH > 0.05) {
        const fixFactor = IPHONE_EXPECTED_W_H / rawWOverH;
        scaleX = baseScale * fixFactor;
        nonUniformAdjusted = true;
      }

      clone.scale.set(scaleX, scaleY, scaleZ);
      clone.position.set(-center.x * scaleX, -center.y * scaleY, -center.z * scaleZ);

      const postBox = new THREE.Box3().setFromObject(clone);
      const postSize = new THREE.Vector3();
      postBox.getSize(postSize);
      fittedSize = { x: postSize.x, y: postSize.y, z: postSize.z };
      wOverH = postSize.x / (postSize.y || 1);
      dOverH = postSize.z / (postSize.y || 1);
      wDeviationPct = ((wOverH - IPHONE_EXPECTED_W_H) / IPHONE_EXPECTED_W_H) * 100;
      dDeviationPct = ((dOverH - IPHONE_EXPECTED_D_H) / IPHONE_EXPECTED_D_H) * 100;
    } else {
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const targetScale = 3.5 / maxDim;
      clone.scale.setScalar(targetScale);
      clone.position.set(
        -center.x * targetScale,
        -center.y * targetScale,
        -center.z * targetScale
      );
      fittedSize = {
        x: size.x * targetScale,
        y: size.y * targetScale,
        z: size.z * targetScale,
      };
    }

    const screenMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: device === 'iphone' ? 0.14 : 0.2,
      metalness: device === 'iphone' ? 0.04 : 0.05,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: device === 'iphone' ? 0.9 : 0.18,
      toneMapped: false,
      name: '__showcase_screen__',
    });

    clone.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) {
        const mesh = node as THREE.Mesh;
        if (mesh.name) meshNames.push(mesh.name);
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          if (m?.name && !materialNames.includes(m.name)) {
            materialNames.push(m.name);
          }
        }
        const matLabel = mats.map((m) => m?.name || '').join(' ');
        const combined = `${mesh.name} ${matLabel}`;

        const isBackOrCam =
          BACK_GLASS_PATTERN.test(combined) || LENS_GLASS_PATTERN.test(combined);
        const isScreen = !isBackOrCam && SCREEN_NAME_PATTERN.test(combined);

        if (isScreen) {
          if (!screenMeshName) {
            screenMeshName = mesh.name || 'UnnamedScreenMesh';
            screenUvNorm = getUvBounds(mesh.geometry);
          }
          mesh.material = screenMat;

          if (device === 'iphone') {
            const specMat = new THREE.ShaderMaterial({
              name: '__iphone_specular_sweep__',
              vertexShader: SPECULAR_VERTEX,
              fragmentShader: SPECULAR_FRAGMENT,
              transparent: true,
              depthWrite: false,
              polygonOffset: true,
              polygonOffsetFactor: -2,
              polygonOffsetUnits: -2,
              blending: THREE.AdditiveBlending,
              uniforms: {
                uSweep: { value: 0.25 },
                uOpacity: { value: 0.16 },
              },
            });
            const overlay = new THREE.Mesh(mesh.geometry, specMat);
            overlay.name = '__iphone_specular_overlay__';
            overlay.renderOrder = 2;
            mesh.add(overlay);
          }
        } else if (device === 'iphone') {
          if (Array.isArray(mesh.material)) {
            mesh.material = mesh.material.map((m) => upgradeIphoneMaterial(mesh, m));
          } else if (mesh.material) {
            mesh.material = upgradeIphoneMaterial(mesh, mesh.material);
          }
        }
      }
    });

    const report: ModelDebugReport = {
      device,
      modelUrl,
      meshNames,
      materialNames,
      screenMeshName,
      fittedSize,
      wOverH,
      dOverH,
      wDeviationPct,
      dDeviationPct,
      withinTwoPercent: Math.abs(wDeviationPct) <= 2,
      nonUniformAdjusted,
    };

    return { clone, screenUvNorm, report };
  }, [gltf.scene, device, modelUrl]);

  // Report diagnostic info + initialize session reveal status & screen refs in effect
  useEffect(() => {
    onDebugReport?.(prepared.report);

    let foundLid: THREE.Object3D | null = null;
    let foundMat: THREE.MeshStandardMaterial | null = null;
    let foundSpec: THREE.ShaderMaterial | null = null;

    prepared.clone.traverse((node) => {
      if (!foundLid && device === 'macbook' && LID_NAME_PATTERN.test(node.name)) {
        foundLid = node;
      }
      if ((node as THREE.Mesh).isMesh) {
        const mesh = node as THREE.Mesh;
        const m = mesh.material as THREE.Material | undefined;
        if (!foundMat && m?.name === '__showcase_screen__') {
          foundMat = m as THREE.MeshStandardMaterial;
        }
        if (!foundSpec && m?.name === '__iphone_specular_sweep__') {
          foundSpec = m as THREE.ShaderMaterial;
        }
      }
    });

    lidNodeRef.current = foundLid;
    screenMatRef.current = foundMat;
    specularMatRef.current = foundSpec;

    if (device === 'iphone') {
      let revealed: boolean;
      try {
        revealed = window.sessionStorage.getItem(IPHONE_SESSION_REVEALED_KEY) === '1';
      } catch {
        revealed = false;
      }
      alreadyRevealedRef.current = revealed || reducedMotion;
      revealElapsedRef.current = alreadyRevealedRef.current ? 3.5 : 0;
      revealProgressRef.current = alreadyRevealedRef.current ? 1 : 0;
    }
  }, [prepared, device, reducedMotion, onDebugReport, revealProgressRef]);

  // Create persistent OLED CanvasTexture for iPhone & preload slide cover images
  useEffect(() => {
    if (device !== 'iphone' || !screenMatRef.current) return;

    const canvas = document.createElement('canvas');
    canvas.width = 585;
    canvas.height = 1266;
    oledCanvasRef.current = canvas;

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = false;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = gl.capabilities.getMaxAnisotropy();
    tex.repeat.set(prepared.screenUvNorm.repeatX, prepared.screenUvNorm.repeatY);
    tex.offset.set(prepared.screenUvNorm.offsetX, prepared.screenUvNorm.offsetY);
    oledTextureRef.current = tex;

    screenMatRef.current.map = tex;
    screenMatRef.current.emissiveMap = tex;
    screenMatRef.current.needsUpdate = true;

    let active = true;
    slides.forEach((s) => {
      if (s.coverImage && !coverImageCacheRef.current.has(s.coverImage)) {
        preloadSlideImage(s.coverImage).then((img) => {
          if (!active) return;
          coverImageCacheRef.current.set(s.coverImage!, img);
          prevOledDrawKeyRef.current = '';
          invalidate();
        });
      }
    });

    return () => {
      active = false;
      tex.dispose();
      oledTextureRef.current = null;
      oledCanvasRef.current = null;
    };
  }, [device, gl, invalidate, prepared, slides]);

  // Trigger slide wipe transition whenever activeSlideIndex changes on iPhone
  useEffect(() => {
    if (device !== 'iphone') return;
    if (prevSlideIdxRef.current !== activeSlideIndex) {
      prevSlideIdxRef.current = activeSlideIndex;
      slideAnimRef.current = reducedMotion ? 1 : 0;
      invalidate();
    }
  }, [activeSlideIndex, device, reducedMotion, invalidate]);

  // Swap static MacBook texture whenever activeSlideIndex changes
  useEffect(() => {
    if (device !== 'macbook') return;
    const slide = slides[activeSlideIndex];
    const targetMat = screenMatRef.current;
    if (!slide || !targetMat) return;

    let active = true;
    const cacheKey = `${slide.id}-landscape`;
    const cached = macTexturesRef.current.get(cacheKey);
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
      loadProjectScreenTexture(slide, 'landscape', maxAniso).then((tex) => {
        macTexturesRef.current.set(cacheKey, tex);
        applyTex(tex);
      });
    }

    return () => {
      active = false;
    };
  }, [slides, activeSlideIndex, device, gl, invalidate, prepared]);

  // Dispose cloned scene & MacBook texture cache on unmount
  useEffect(() => {
    const texMap = macTexturesRef.current;
    return () => {
      if (tapTimerRef.current !== null) {
        window.clearTimeout(tapTimerRef.current);
      }
      disposeObject3D(prepared.clone);
      texMap.forEach((tex) => tex.dispose());
      texMap.clear();
    };
  }, [prepared]);

  // Window pointer tracking for drag-with-inertia on iPhone
  useEffect(() => {
    if (device !== 'iphone') return;

    const handleMove = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds.active) return;
      const dx = e.clientX - ds.lastX;
      const dy = e.clientY - ds.lastY;
      ds.lastX = e.clientX;
      ds.lastY = e.clientY;
      ds.movedDist += Math.hypot(dx, dy);
      ds.yawOffset += dx * 0.009;
      ds.pitchOffset = THREE.MathUtils.clamp(ds.pitchOffset + dy * 0.005, -0.42, 0.42);
      ds.velYaw = dx * 0.16;
      ds.velPitch = dy * 0.08;
      ds.lastInteractTime = performance.now() / 1000;
      invalidate();
    };

    const handleUp = () => {
      const ds = dragStateRef.current;
      if (!ds.active) return;
      ds.active = false;
      ds.lastInteractTime = performance.now() / 1000;

      // Tap vs drag classification
      const tapDuration = performance.now() - ds.downTime;
      if (ds.movedDist < 8 && tapDuration < 280) {
        const now = performance.now();
        if (now - ds.lastTapTime < 280) {
          if (tapTimerRef.current !== null) {
            window.clearTimeout(tapTimerRef.current);
            tapTimerRef.current = null;
          }
          ds.lastTapTime = 0;
          onSelectProject();
        } else {
          ds.lastTapTime = now;
          tapTimerRef.current = window.setTimeout(() => {
            tapTimerRef.current = null;
            onNextSlide?.();
          }, 260);
        }
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [device, invalidate, onNextSlide, onSelectProject]);

  // Demand frame scheduler when in view & animating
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

  const handlePointerDown = useCallback(
    (e: { stopPropagation: () => void; nativeEvent: PointerEvent }) => {
      if (device !== 'iphone' || reducedMotion) return;
      e.stopPropagation();
      const ne = e.nativeEvent;
      const ds = dragStateRef.current;
      ds.active = true;
      ds.lastX = ne.clientX;
      ds.lastY = ne.clientY;
      ds.downX = ne.clientX;
      ds.downY = ne.clientY;
      ds.downTime = performance.now();
      ds.movedDist = 0;
      ds.velYaw = 0;
      ds.velPitch = 0;
    },
    [device, reducedMotion]
  );

  useFrame((state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (device === 'macbook') {
      if (reducedMotion) {
        g.position.y = 0;
        g.rotation.set(0, 0, 0);
        return;
      }
      g.position.y = Math.sin(t * 1.4) * 0.05;
      const scrollAngle = (1 - Math.min(1, Math.max(0, scrollProgress))) * 0.45;
      const autoSwing = Math.sin(t * 0.55) * 0.28;
      const tiltX = gyroTilt ? gyroTilt.x : !isTouch ? pointerOffset.y * 0.14 : 0;
      const tiltY = gyroTilt ? gyroTilt.y : !isTouch ? pointerOffset.x * 0.14 : 0;
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, scrollAngle + autoSwing + tiltY, 6, dt);
      g.rotation.x = THREE.MathUtils.damp(g.rotation.x, tiltX, 6, dt);

      if (lidNodeRef.current) {
        const openAngle = THREE.MathUtils.lerp(-1.45, 0, Math.min(1, scrollProgress * 1.2));
        lidNodeRef.current.rotation.x = THREE.MathUtils.damp(
          lidNodeRef.current.rotation.x,
          openAngle,
          6,
          dt
        );
      }
      return;
    }

    // ---- iPhone Apple-style reveal, OLED state machine, and spring physics ----
    const slide = slides[activeSlideIndex % slides.length] || slides[0];
    if (!slide) return;

    let phase: OledScreenPhase = 'slideshow';
    let brightness = 1;
    let swipeProgress = 1;
    let revealYawOffset = 0;
    let revealPitchOffset = 0;

    if (!reducedMotion && !alreadyRevealedRef.current && isInView) {
      revealElapsedRef.current += dt;
      const elapsed = revealElapsedRef.current;

      // 1.8s smooth back-to-front product rotate reveal
      const rotateProgress = easeInOutCubic(elapsed / 1.8);
      revealProgressRef.current = rotateProgress;
      revealYawOffset = THREE.MathUtils.lerp(Math.PI, 0, rotateProgress);
      revealPitchOffset = Math.sin(rotateProgress * Math.PI) * -0.18;

      if (elapsed < 0.45) {
        phase = 'off';
        brightness = 0;
      } else if (elapsed < 1.05) {
        phase = 'wake';
        brightness = easeInOutCubic((elapsed - 0.45) / 0.6);
      } else if (elapsed < 2.25) {
        phase = 'lock';
        brightness = 1;
        swipeProgress = 0;
      } else if (elapsed < 2.75) {
        phase = 'lock';
        brightness = 1;
        swipeProgress = easeInOutCubic((elapsed - 2.25) / 0.5);
      } else {
        phase = 'slideshow';
        brightness = 1;
        swipeProgress = 1;
        alreadyRevealedRef.current = true;
        revealProgressRef.current = 1;
        try {
          window.sessionStorage.setItem(IPHONE_SESSION_REVEALED_KEY, '1');
        } catch {
          // ignore private storage restrictions
        }
      }
    } else {
      revealProgressRef.current = 1;
    }

    if (reportedPhaseRef.current !== phase) {
      reportedPhaseRef.current = phase;
      onOledPhaseChange?.(phase);
    }

    // Slide wipe transition
    if (slideAnimRef.current < 1) {
      slideAnimRef.current = Math.min(1, slideAnimRef.current + dt * 2.6);
    }
    const slideTransition = easeInOutCubic(slideAnimRef.current);

    // Draw OLED texture only when visual state changed
    const canvas = oledCanvasRef.current;
    const tex = oledTextureRef.current;
    if (canvas && tex) {
      const coverImg = slide.coverImage
        ? coverImageCacheRef.current.get(slide.coverImage) ?? null
        : null;
      const drawKey = `${slide.id}|${phase}|${Math.round(brightness * 40)}|${Math.round(
        swipeProgress * 40
      )}|${Math.round(slideTransition * 40)}|${coverImg ? 'img' : 'noimg'}`;
      if (drawKey !== prevOledDrawKeyRef.current) {
        prevOledDrawKeyRef.current = drawKey;
        drawIphoneOledCanvas(
          canvas,
          slide,
          {
            phase,
            brightness,
            swipeProgress,
            slideTransition,
          },
          coverImg
        );
        tex.needsUpdate = true;
      }
    }

    // Update thin specular glass sweep shader over OLED
    if (specularMatRef.current) {
      const sweepPhase = reducedMotion ? 0.3 : (t * 0.22) % 1;
      specularMatRef.current.uniforms.uSweep.value = sweepPhase;
      specularMatRef.current.uniforms.uOpacity.value =
        phase === 'off' ? 0.08 : 0.14 * (0.4 + 0.6 * brightness);
    }

    if (reducedMotion) {
      g.position.set(0, 0, 0);
      g.rotation.set(0, IPHONE_DEFAULT_YAW_RAD, 0);
      return;
    }

    // Idle float & subtle breathing rotation
    const idleFloatY = Math.sin(t * 1.15) * 0.04;
    const idleBreathYaw = Math.sin(t * 0.42) * THREE.MathUtils.degToRad(6);

    // Scroll parallax +/- 20 deg around default +8 deg front pose
    const scrollYaw = (scrollProgress - 0.5) * THREE.MathUtils.degToRad(-28);
    const maxParallax = THREE.MathUtils.degToRad(10);
    const parallaxYaw = gyroTilt
      ? THREE.MathUtils.clamp(gyroTilt.y, -maxParallax, maxParallax)
      : !isTouch
      ? pointerOffset.x * maxParallax
      : 0;
    const parallaxPitch = gyroTilt
      ? THREE.MathUtils.clamp(gyroTilt.x, -maxParallax, maxParallax)
      : !isTouch
      ? pointerOffset.y * maxParallax * 0.7
      : 0;

    // Drag inertia + auto spring-back after 2s idle
    const ds = dragStateRef.current;
    if (!ds.active) {
      ds.yawOffset += ds.velYaw * dt;
      ds.pitchOffset = THREE.MathUtils.clamp(ds.pitchOffset + ds.velPitch * dt, -0.42, 0.42);
      ds.velYaw = THREE.MathUtils.damp(ds.velYaw, 0, 5.5, dt);
      ds.velPitch = THREE.MathUtils.damp(ds.velPitch, 0, 5.5, dt);

      const idleSecs = performance.now() / 1000 - ds.lastInteractTime;
      if (idleSecs > 2.0) {
        ds.yawOffset = THREE.MathUtils.damp(ds.yawOffset, 0, 3.2, dt);
        ds.pitchOffset = THREE.MathUtils.damp(ds.pitchOffset, 0, 3.2, dt);
      }
    }

    const targetYaw =
      IPHONE_DEFAULT_YAW_RAD +
      revealYawOffset +
      idleBreathYaw +
      scrollYaw +
      parallaxYaw +
      ds.yawOffset;
    const targetPitch = revealPitchOffset + parallaxPitch + ds.pitchOffset;

    g.position.y = THREE.MathUtils.damp(g.position.y, idleFloatY, 5, dt);
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, targetYaw, ds.active ? 16 : 6.5, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, targetPitch, ds.active ? 16 : 6.5, dt);
  });

  return (
    <group
      ref={groupRef}
      onPointerDown={handlePointerDown}
      onClick={(e) => {
        if (device === 'macbook') {
          e.stopPropagation();
          onSelectProject();
        }
      }}
    >
      <primitive object={prepared.clone} />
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
  onNextSlide,
  onModelError,
  onDebugReport,
  onOledPhaseChange,
}) => {
  const revealProgressRef = useRef(0);

  useEffect(() => {
    if (isInView && modelUrl) {
      useGLTF.preload(modelUrl);
    }
  }, [isInView, modelUrl]);

  const isIphone = device === 'iphone';

  return (
    <ModelErrorBoundary onError={onModelError}>
      <Canvas
        key={device}
        dpr={[1, 1.5]}
        frameloop="demand"
        camera={
          isIphone
            ? { position: [0, 0.04, 6.2], fov: 30 }
            : { position: [0, 0.2, 4.4], fov: 36 }
        }
        gl={{
          antialias: !isTouch,
          alpha: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
        className={`w-full h-full ${isIphone ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}`}
      >
        <SweepingStudioLights
          device={device}
          revealProgressRef={revealProgressRef}
          reducedMotion={reducedMotion}
        />

        {isIphone ? (
          <>
            <directionalLight position={[3.2, 4.4, 5.2]} intensity={1.7} color="#f5f8ff" />
            <directionalLight position={[-3.6, 1.5, 2.4]} intensity={0.75} color="#dbeafe" />
            <pointLight position={[-2.4, 1.2, -3.4]} intensity={2.1} color="#ff6a00" />
            <ambientLight intensity={0.28} />
          </>
        ) : (
          <>
            <directionalLight position={[3, 4, 4]} intensity={1.8} color="#f4f7ff" />
            <pointLight position={[-3, 1.5, -3.5]} intensity={2.4} color="#ff6a00" />
            <ambientLight intensity={0.35} />
          </>
        )}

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
          revealProgressRef={revealProgressRef}
          onSelectProject={onSelectProject}
          onNextSlide={onNextSlide}
          onDebugReport={onDebugReport}
          onOledPhaseChange={onOledPhaseChange}
        />

        <ContactShadows
          position={[0, isIphone ? -1.42 : -1.5, 0]}
          opacity={0.48}
          scale={isIphone ? 5.2 : 7}
          blur={2.4}
          far={3}
          resolution={isTouch ? 128 : 256}
        />

        {!isIphone && isTouch && !reducedMotion && (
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
