import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import type { ThemeTokens } from '@/config/themes';
import {
  AsusTufLaptop,
  HINGE_CLOSED_RAD,
  HINGE_OPEN_RAD,
  TUF_SCREEN_LOCAL_HEIGHT,
} from './AsusTufLaptop';
import { drawGoogleSearchScreen } from './googleSearchCanvas';
import { drawHeroScreen, type HeroScreenPreviewData } from './heroScreenCanvas';

const CAMERA_FOV_DEG = 36;

// Unified ~8.4s cinematic intro timeline:
// 0.0-0.55s: closed black laptop fades in & scales 0.85 -> 1
// 0.55-2.65s: full 360° Y-axis turntable; lid opens 35% -> 100%
// 2.65-3.25s: settles front-facing & screen powers on to Google Search
// 3.25-4.15s: camera slowly zooms in close to the Google search bar
// 3.45-5.65s: slow, natural keystroke typing ("umesh temburwar portfolio")
// 5.65-6.25s: result card fades in smoothly
// 6.15-6.7s: pointer glides over result link & clicks with orange ripple
// 6.7-7.15s: dissolves smoothly into portfolio hero screen
// 7.15-8.05s: slow cinematic zoom straight into the full portfolio screen
// 8.05-8.4s: seamless crossfade to live site
const T_SCALE_END = 0.55;
const T_TURN_START = 0.55;
const T_TURN_END = 2.65;
const TURN_DURATION = T_TURN_END - T_TURN_START;
const T_LID_START = T_TURN_START + TURN_DURATION * 0.35;
const LID_DURATION = T_TURN_END - T_LID_START;
const T_SETTLE_END = 3.25;
const T_SEARCH_ZOOM_START = 3.25;
const T_SEARCH_ZOOM_END = 4.15;
const T_TYPE_START = 3.45;
const T_TYPE_END = 5.65;
const T_RESULT_START = 5.65;
const T_RESULT_END = 6.05;
const T_POINTER_START = 5.95;
const T_POINTER_END = 6.45;
const T_CLICK_START = 6.45;
const T_CLICK_END = 6.78;
const T_HERO_MIX_START = 6.72;
const T_HERO_MIX_END = 7.15;
const T_ZOOM_START = 7.15;
const T_ZOOM_END = 8.05;
const T_WAKE_SCENE = 7.9;
const T_CROSSFADE_START = 8.05;

export interface LaptopIntroSceneProps {
  accentHex: string;
  accentRgb: string;
  baseHex: string;
  baseRgb: string;
  themeMode: 'dark' | 'light';
  themeTokens: ThemeTokens;
  heroPreview: HeroScreenPreviewData;
  ownerName: string;
  domainLabel: string;
  isMobile: boolean;
  onReady: () => void;
  onWakeScene: () => void;
  onFinish: () => void;
  onError: () => void;
}

function easeInOutCubic(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeInOutQuart(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
}

interface TufStageProps {
  accentHex: string;
  accentRgb: string;
  baseRgb: string;
  themeMode: 'dark' | 'light';
  themeTokens: ThemeTokens;
  heroPreview: HeroScreenPreviewData;
  ownerName: string;
  domainLabel: string;
  isMobile: boolean;
  onReady: () => void;
  onWakeScene: () => void;
  onFinish: () => void;
}

const TufIntroStage: React.FC<TufStageProps> = ({
  accentHex,
  accentRgb,
  baseRgb,
  themeMode,
  themeTokens,
  heroPreview,
  ownerName,
  domainLabel,
  isMobile,
  onReady,
  onWakeScene,
  onFinish,
}) => {
  const size = useThree((s) => s.size);

  const rigRef = useRef<THREE.Group>(null);
  const hingeRef = useRef<THREE.Group | null>(null);
  const screenMeshRef = useRef<THREE.Mesh | null>(null);
  const screenMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const elapsedRef = useRef<number>(0);
  const rgbElapsedRef = useRef<number>(0);
  const warmupFramesRef = useRef<number>(0);
  const readyFiredRef = useRef(false);
  const wakeFiredRef = useRef(false);
  const finishFiredRef = useRef(false);
  const lastGoogleKeyRef = useRef<string>('');
  const heroPhotoRef = useRef<HTMLImageElement | null>(null);

  const queryText = `${ownerName.toLowerCase()} portfolio`;
  const titleLabel = `${ownerName} — ${heroPreview.roleLead} ${heroPreview.roleAccent}`.trim();
  const badgeInitials = useMemo(() => {
    const parts = ownerName.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    return (parts[0]?.slice(0, 2) || 'UT').toUpperCase();
  }, [ownerName]);

  // Reusable math vectors (zero per-frame allocations)
  const mathRefs = useRef({
    center: new THREE.Vector3(),
    normal: new THREE.Vector3(),
    quat: new THREE.Quaternion(),
    turnCam: new THREE.Vector3(),
    preZoomCam: new THREE.Vector3(),
    searchZoomCam: new THREE.Vector3(),
    endCam: new THREE.Vector3(),
    turnLook: new THREE.Vector3(0, 0.25, 0),
    curLook: new THREE.Vector3(),
  });

  const heroCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const heroTexRef = useRef<THREE.CanvasTexture | null>(null);
  const googleCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const googleTexRef = useRef<THREE.CanvasTexture | null>(null);

  // Stable dynamic 1280x740 Hero CanvasTexture (redrawn in-place when theme or hero changes)
  const screenTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 740;
    const tex = new THREE.CanvasTexture(canvas);
    tex.flipY = true;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 8;
    return tex;
  }, []);

  // Stable dynamic 1280x740 Google Search typing CanvasTexture
  const googleTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 740;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 8;
    return tex;
  }, []);

  useEffect(() => {
    const hCanvas = screenTexture.image as HTMLCanvasElement | undefined;
    heroCtxRef.current = hCanvas?.getContext('2d') ?? null;
    heroTexRef.current = screenTexture;

    const gCanvas = googleTexture.image as HTMLCanvasElement | undefined;
    googleCtxRef.current = gCanvas?.getContext('2d') ?? null;
    googleTexRef.current = googleTexture;

    return () => {
      heroCtxRef.current = null;
      heroTexRef.current = null;
      googleCtxRef.current = null;
      googleTexRef.current = null;
      screenTexture.dispose();
      googleTexture.dispose();
    };
  }, [googleTexture, screenTexture]);

  // Redraw Hero Screen whenever active theme tokens or hero data change (zero saffron flash!)
  useEffect(() => {
    const redrawHero = (img: HTMLImageElement | null) => {
      const ctx = heroCtxRef.current;
      const tex = heroTexRef.current;
      if (!ctx || !tex) return;
      drawHeroScreen(ctx, {
        tokens: themeTokens,
        accentRgb,
        baseRgb,
        themeMode,
        hero: heroPreview,
        photoImg: img,
      });
      tex.needsUpdate = true;
    };

    // Draw immediately with current cached portrait (or null if still loading)
    redrawHero(heroPhotoRef.current);

    // Load portrait cutout if not already loaded for this URL
    const photoUrl = heroPreview.photoUrl || '/umesh-cutout.png';
    if (heroPhotoRef.current && heroPhotoRef.current.dataset.src === photoUrl && heroPhotoRef.current.complete) {
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.dataset.src = photoUrl;
    if (/^https?:\/\//i.test(photoUrl) && !photoUrl.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (cancelled) return;
      heroPhotoRef.current = img;
      redrawHero(img);
    };
    img.src = photoUrl;

    return () => {
      cancelled = true;
    };
  }, [accentRgb, baseRgb, heroPreview, themeMode, themeTokens]);

  // Reset Google canvas cache key whenever theme accent changes so it redraws immediately
  useEffect(() => {
    lastGoogleKeyRef.current = '';
    const ctx = googleCtxRef.current;
    const tex = googleTexRef.current;
    if (!ctx || !tex) return;
    drawGoogleSearchScreen(ctx, {
      queryText,
      typedCount: 0,
      cursorOn: true,
      resultReveal: 0,
      pointerProgress: 0,
      clickPulse: 0,
      domainLabel,
      titleLabel,
      accentHex,
      accentRgb,
      accentContrast: themeTokens.accentContrast,
      badgeInitials,
    });
    tex.needsUpdate = true;
  }, [accentHex, accentRgb, badgeInitials, domainLabel, queryText, themeTokens.accentContrast, titleLabel]);

  // Elevated 36° view angle + generous halfWidth margin so rotating laptop never clips on 360px mobile
  const aspect = Math.max(0.32, size.width / Math.max(1, size.height));
  const fovRad = THREE.MathUtils.degToRad(CAMERA_FOV_DEG);
  const tanHalfFov = Math.tan(fovRad / 2);
  const fitDistance = Math.max(20.0, 7.45 / (tanHalfFov * aspect));

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    rgbElapsedRef.current += dt;

    // Skip first 2 rendered frames so WebGL shader compile never eats intro timeline
    if (warmupFramesRef.current < 2) {
      warmupFramesRef.current += 1;
      if (rigRef.current) {
        rigRef.current.scale.setScalar(0.85);
        rigRef.current.rotation.set(0, 0, 0);
      }
      if (warmupFramesRef.current === 2 && !readyFiredRef.current) {
        readyFiredRef.current = true;
        onReady();
      }
      state.camera.position.set(0, fitDistance * 0.59, fitDistance * 0.81);
      state.camera.lookAt(0, -0.1, 0);
      return;
    }

    elapsedRef.current += dt;
    const elapsed = elapsedRef.current;

    // 0.0-0.55s: closed laptop fades in and scales 0.85 -> 1
    const scaleP = easeInOutCubic(elapsed / T_SCALE_END);
    // 0.55-2.65s: full 360° Y turntable; lid opens 35% -> 100%
    const turnP = easeInOutCubic((elapsed - T_TURN_START) / TURN_DURATION);
    const lidP = easeInOutCubic((elapsed - T_LID_START) / LID_DURATION);
    // 2.65-3.25s: camera moves from elevated 36° keyboard angle into screen-normal view
    const settleP = easeInOutCubic((elapsed - T_TURN_END) / (T_SETTLE_END - T_TURN_END));
    // 3.25-4.15s: slow cinematic zoom closer into Google search bar
    const searchZoomP = easeInOutCubic(
      (elapsed - T_SEARCH_ZOOM_START) / (T_SEARCH_ZOOM_END - T_SEARCH_ZOOM_START)
    );
    // Screen powers on as lid finishes opening (2.05s -> 2.85s)
    const screenOnP = easeInOutCubic((elapsed - 2.05) / 0.8);
    // Google -> Hero crossfade (6.72s -> 7.15s)
    const heroMixP = easeInOutCubic(
      (elapsed - T_HERO_MIX_START) / (T_HERO_MIX_END - T_HERO_MIX_START)
    );
    // 7.15-8.05s: slow cinematic zoom straight into full portfolio hero screen
    const zoomP = easeInOutQuart((elapsed - T_ZOOM_START) / (T_ZOOM_END - T_ZOOM_START));

    // Redraw Google Search typing frame only when visual state changes
    if (googleCtxRef.current && googleTexRef.current && elapsed <= T_HERO_MIX_END + 0.1) {
      const typeFrac = Math.min(
        1,
        Math.max(0, (elapsed - T_TYPE_START) / (T_TYPE_END - T_TYPE_START))
      );
      const typedCount = Math.round(typeFrac * queryText.length);
      const cursorOn = Math.floor(elapsed * 3.2) % 2 === 0 || (typeFrac > 0 && typeFrac < 1);
      const resultReveal = easeInOutCubic(
        (elapsed - T_RESULT_START) / (T_RESULT_END - T_RESULT_START)
      );
      const pointerProgress = Math.min(
        1,
        Math.max(0, (elapsed - T_POINTER_START) / (T_POINTER_END - T_POINTER_START))
      );
      const clickPulse = Math.min(
        1,
        Math.max(0, (elapsed - T_CLICK_START) / (T_CLICK_END - T_CLICK_START))
      );
      const stateKey = `${accentHex}_${typedCount}_${cursorOn ? 1 : 0}_${resultReveal.toFixed(2)}_${pointerProgress.toFixed(2)}_${clickPulse.toFixed(2)}`;
      if (stateKey !== lastGoogleKeyRef.current) {
        lastGoogleKeyRef.current = stateKey;
        drawGoogleSearchScreen(googleCtxRef.current, {
          queryText,
          typedCount,
          cursorOn,
          resultReveal,
          pointerProgress,
          clickPulse,
          domainLabel,
          titleLabel,
          accentHex,
          accentRgb,
          accentContrast: themeTokens.accentContrast,
          badgeInitials,
        });
        googleTexRef.current.needsUpdate = true;
      }
    }

    // Animate lid hinge separately from parent turntable rotation
    if (hingeRef.current) {
      hingeRef.current.rotation.x = THREE.MathUtils.lerp(HINGE_CLOSED_RAD, HINGE_OPEN_RAD, lidP);
    }

    // Rotate parent group purely around vertical Y axis at visual center (0, 0, 0)
    if (rigRef.current) {
      const s = THREE.MathUtils.lerp(0.85, 1.0, scaleP);
      rigRef.current.scale.setScalar(s);
      rigRef.current.rotation.set(0, turnP * Math.PI * 2, 0);
      rigRef.current.updateMatrixWorld(true);
    }

    if (screenMatRef.current) {
      screenMatRef.current.uniforms.uPower.value = screenOnP;
      screenMatRef.current.uniforms.uHeroMix.value = heroMixP;
    }

    const v = mathRefs.current;
    const screenMesh = screenMeshRef.current;
    if (screenMesh) {
      screenMesh.geometry.computeBoundingBox();
      const bb = screenMesh.geometry.boundingBox;
      if (bb) {
        bb.getCenter(v.center);
        screenMesh.localToWorld(v.center);
      }
      screenMesh.getWorldQuaternion(v.quat);
      // PlaneGeometry local front normal is +Z
      v.normal.set(0, 0, 1).applyQuaternion(v.quat).normalize();
    } else {
      v.center.set(0, 2.5, -2.52);
      v.normal.set(0, 0.218, 0.976).normalize();
    }

    const fillDist = ((TUF_SCREEN_LOCAL_HEIGHT / 2) / tanHalfFov) * (isMobile ? 0.54 : 0.95);

    // High ~36° elevated camera during 360° spin so the entire black RGB keyboard & WASD shine clearly
    v.turnCam.set(0, fitDistance * 0.59, fitDistance * 0.81);
    const preZoomDist = Math.min(v.turnCam.distanceTo(v.center), isMobile ? 42 : 16.2);
    // Closer cinematic search framing: highlights Google bar typing while keeping subtle RGB glow edge
    const searchDist = THREE.MathUtils.lerp(preZoomDist, fillDist * 1.24, isMobile ? 0.82 : 1.0);
    v.preZoomCam.copy(v.center).addScaledVector(v.normal, preZoomDist);
    v.searchZoomCam.copy(v.center).addScaledVector(v.normal, searchDist);
    v.endCam.copy(v.center).addScaledVector(v.normal, fillDist);
    v.turnLook.set(0, THREE.MathUtils.lerp(-0.1, 0.9, lidP), 0);

    const cam = state.camera;
    if (elapsed <= T_TURN_END) {
      cam.position.copy(v.turnCam);
      v.curLook.copy(v.turnLook);
    } else if (elapsed <= T_SETTLE_END) {
      cam.position.lerpVectors(v.turnCam, v.preZoomCam, settleP);
      v.curLook.lerpVectors(v.turnLook, v.center, settleP);
    } else if (elapsed <= T_SEARCH_ZOOM_END) {
      // Smoothly dolly closer onto Google Search as typing begins
      cam.position.lerpVectors(v.preZoomCam, v.searchZoomCam, searchZoomP);
      v.curLook.copy(v.center);
    } else if (elapsed < T_ZOOM_START) {
      // Hold close cinematic Google Search view during slow typing, result fade & click
      cam.position.copy(v.searchZoomCam);
      v.curLook.copy(v.center);
    } else {
      // Final straight dolly from search framing into bezel-free portfolio hero
      cam.position.lerpVectors(v.searchZoomCam, v.endCam, zoomP);
      v.curLook.copy(v.center);
    }
    cam.lookAt(v.curLook);

    if (elapsed >= T_WAKE_SCENE && !wakeFiredRef.current) {
      wakeFiredRef.current = true;
      onWakeScene();
    }

    if (elapsed >= T_CROSSFADE_START && !finishFiredRef.current) {
      finishFiredRef.current = true;
      onFinish();
    }
  });

  return (
    <group ref={rigRef}>
      <group position={[0, -0.35, 0]}>
        <AsusTufLaptop
          screenTexture={screenTexture}
          googleTexture={googleTexture}
          hingeRef={hingeRef}
          screenMeshRef={screenMeshRef}
          screenMatRef={screenMatRef}
          accentHex={accentHex}
          rgbElapsedRef={rgbElapsedRef}
        />
      </group>
    </group>
  );
};

class SceneErrorBoundary extends React.Component<
  { onError: () => void; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(err: unknown) {
    console.error('[LaptopIntroScene] ErrorBoundary caught:', err);
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

const LaptopIntroScene: React.FC<LaptopIntroSceneProps> = ({
  accentHex,
  accentRgb,
  baseHex,
  baseRgb,
  themeMode,
  themeTokens,
  heroPreview,
  ownerName,
  domainLabel,
  isMobile,
  onReady,
  onWakeScene,
  onFinish,
  onError,
}) => {
  const glRef = useRef<THREE.WebGLRenderer | null>(null);

  useEffect(() => {
    return () => {
      if (glRef.current) {
        glRef.current.dispose();
        glRef.current = null;
      }
    };
  }, []);

  return (
    <SceneErrorBoundary onError={onError}>
      <Canvas
        dpr={[1, 2]}
        camera={{ fov: CAMERA_FOV_DEG, near: 0.1, far: 120, position: [0, 11.8, 16.2] }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
        }}
        onCreated={({ gl }) => {
          glRef.current = gl;
        }}
      >
        <color attach="background" args={[baseHex]} />

        {/* Controlled Edge-Highlight Lighting for Matte Stealth Black ASUS TUF */}
        <ambientLight intensity={0.38} />
        <directionalLight position={[5, 10, 6]} intensity={1.15} color="#f8fafc" />
        <directionalLight position={[-6, 6, 3]} intensity={0.62} color="#cbd5e1" />
        <directionalLight position={[0, 5, -7]} intensity={0.85} color="#e2e8f0" />
        <pointLight
          position={[4.2, 3.4, -5.6]}
          intensity={16}
          distance={20}
          decay={2}
          color={accentHex}
        />
        <pointLight
          position={[-4.2, 2.6, -5.0]}
          intensity={10}
          distance={18}
          decay={2}
          color={accentHex}
        />

        <SceneErrorBoundary onError={onError}>
          <Suspense fallback={null}>
            {/* Procedural Studio Rim Environment (keeps matte black rich while picking up bevel highlights) */}
            <Environment resolution={128} frames={1}>
              <group rotation={[-Math.PI / 3, 0, 0]}>
                <Lightformer
                  form="rect"
                  intensity={1.55}
                  position={[0, 7, 3]}
                  rotation={[Math.PI / 2, 0, 0]}
                  scale={[14, 6, 1]}
                  color="#ffffff"
                />
                <Lightformer
                  form="rect"
                  intensity={1.1}
                  position={[-9, 3, 2]}
                  rotation={[0, Math.PI / 2, 0]}
                  scale={[10, 6, 1]}
                  color="#dbeafe"
                />
                <Lightformer
                  form="rect"
                  intensity={1.75}
                  position={[9, 2.5, -2]}
                  rotation={[0, -Math.PI / 2, 0]}
                  scale={[10, 5, 1]}
                  color={accentHex}
                />
                <Lightformer
                  form="rect"
                  intensity={1.1}
                  position={[0, 3.5, -9]}
                  rotation={[0, Math.PI, 0]}
                  scale={[14, 5, 1]}
                  color="#f8fafc"
                />
                <Lightformer
                  form="rect"
                  intensity={0.65}
                  position={[0, 1.2, 10]}
                  scale={[14, 4, 1]}
                  color="#f8fafc"
                />
              </group>
            </Environment>

            <TufIntroStage
              accentHex={accentHex}
              accentRgb={accentRgb}
              baseRgb={baseRgb}
              themeMode={themeMode}
              themeTokens={themeTokens}
              heroPreview={heroPreview}
              ownerName={ownerName}
              domainLabel={domainLabel}
              isMobile={isMobile}
              onReady={onReady}
              onWakeScene={onWakeScene}
              onFinish={onFinish}
            />
          </Suspense>
        </SceneErrorBoundary>

        <ContactShadows
          position={[0, -0.58, 0]}
          opacity={0.6}
          scale={20}
          blur={2.4}
          far={6}
          resolution={256}
          color="#000000"
        />
      </Canvas>
    </SceneErrorBoundary>
  );
};

export default LaptopIntroScene;
