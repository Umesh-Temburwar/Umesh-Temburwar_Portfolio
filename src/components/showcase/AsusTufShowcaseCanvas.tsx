import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { AsusTufLaptop, HINGE_OPEN_RAD } from '@/components/intro/AsusTufLaptop';
import type { ShowcaseProjectSlide } from './projectScreenTexture';

export interface AsusTufShowcaseCanvasProps {
  slide: ShowcaseProjectSlide;
  slides: ShowcaseProjectSlide[];
  accentHex: string;
  isInView: boolean;
  pointerOffset: { x: number; y: number };
  onSelectProject: () => void;
  onError: () => void;
}

const loadedImageCache = new Map<string, HTMLImageElement>();

function getCandidateUrls(slide: ShowcaseProjectSlide): string[] {
  const candidates: string[] = [];
  const pushUnique = (u?: string) => {
    if (!u || typeof u !== 'string') return;
    const trimmed = u.trim();
    if (trimmed && !candidates.includes(trimmed)) candidates.push(trimmed);
  };

  pushUnique(slide.coverImage);
  if (Array.isArray(slide.project?.screenshots)) {
    for (const s of slide.project.screenshots) {
      pushUnique(s);
    }
  }
  pushUnique(slide.screenPath);
  return candidates;
}

function loadImageWithFallback(
  urls: string[],
  onLoaded: (img: HTMLImageElement, url: string) => void,
  isCancelled: () => boolean
) {
  let idx = 0;

  const tryNext = () => {
    if (isCancelled() || idx >= urls.length) return;
    const rawUrl = urls[idx++];
    const cached = loadedImageCache.get(rawUrl);
    if (cached && cached.complete && cached.naturalWidth > 0) {
      onLoaded(cached, rawUrl);
      return;
    }

    const img = new Image();
    if (/^https?:\/\//i.test(rawUrl) && !rawUrl.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (isCancelled()) return;
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        loadedImageCache.set(rawUrl, img);
        onLoaded(img, rawUrl);
      } else {
        tryNext();
      }
    };
    img.onerror = () => {
      tryNext();
    };
    img.src = rawUrl;
  };

  tryNext();
}

function drawProjectPhotoScreen(
  ctx: CanvasRenderingContext2D,
  slide: ShowcaseProjectSlide,
  accentHex: string,
  coverImg: HTMLImageElement | null
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;

  // Clean dark display base
  ctx.fillStyle = '#090a0d';
  ctx.fillRect(0, 0, W, H);

  if (coverImg && coverImg.naturalWidth > 0 && coverImg.naturalHeight > 0) {
    // Pure original project image — 100% bright, unobstructed, no dark scrim or overlaid text/buttons.
    // Anchored at top (object-cover object-top) just like the project cards below so navbars stay visible.
    const imgAspect = coverImg.naturalWidth / coverImg.naturalHeight;
    const canvasAspect = W / H;
    let drawW = W;
    let drawH = H;
    let dx = 0;
    let dy = 0;
    if (imgAspect > canvasAspect) {
      drawW = H * imgAspect;
      dx = (W - drawW) / 2;
    } else {
      drawH = W / imgAspect;
      dy = 0;
    }
    ctx.drawImage(coverImg, dx, dy, drawW, drawH);
    return;
  }

  // Fallback card only if a project has zero image/screenshot available
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#0f1116');
  bgGrad.addColorStop(1, '#07080b');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accentHex;
  ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText((slide.category || 'FEATURED PROJECT').toUpperCase(), W / 2, H / 2 - 48);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 48px "Space Grotesk", "Segoe UI", sans-serif';
  ctx.fillText(slide.title || 'Project Showcase', W / 2, H / 2 + 8);

  ctx.fillStyle = '#9ca3af';
  ctx.font = '500 20px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText((slide.tech || []).slice(0, 4).join('  •  '), W / 2, H / 2 + 64);
}

interface StageProps {
  slide: ShowcaseProjectSlide;
  slides: ShowcaseProjectSlide[];
  accentHex: string;
  pointerOffset: { x: number; y: number };
  onSelectProject: () => void;
}

const ShowcaseTufStage: React.FC<StageProps> = ({
  slide,
  slides,
  accentHex,
  pointerOffset,
  onSelectProject,
}) => {
  const size = useThree((s) => s.size);
  const rigRef = useRef<THREE.Group>(null);
  const rgbElapsedRef = useRef(0);
  const screenMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const slideFadeRef = useRef(1);
  const lastSlideIdRef = useRef(slide.id);

  const prevTexRef = useRef<THREE.CanvasTexture | null>(null);
  const currTexRef = useRef<THREE.CanvasTexture | null>(null);

  // Two canvas textures for crisp slide crossfade
  const prevTex = useMemo(() => {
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

  const currTex = useMemo(() => {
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
    prevTexRef.current = prevTex;
    currTexRef.current = currTex;
    return () => {
      prevTexRef.current = null;
      currTexRef.current = null;
      prevTex.dispose();
      currTex.dispose();
    };
  }, [currTex, prevTex]);

  // Preload all project photos so slide transitions show real photos instantaneously
  useEffect(() => {
    let cancelled = false;
    for (const s of slides) {
      const urls = getCandidateUrls(s);
      if (urls.length > 0) {
        loadImageWithFallback(urls, () => {}, () => cancelled);
      }
    }
    return () => {
      cancelled = true;
    };
  }, [slides]);

  // Redraw crisp full-bleed project photo whenever active slide or theme changes
  useEffect(() => {
    const prevT = prevTexRef.current;
    const currT = currTexRef.current;
    if (!prevT || !currT) return;
    const prevCanvas = prevT.image as HTMLCanvasElement;
    const currCanvas = currT.image as HTMLCanvasElement;
    const prevCtx = prevCanvas.getContext('2d');
    const currCtx = currCanvas.getContext('2d');
    if (!currCtx) return;

    const urls = getCandidateUrls(slide);
    const cachedImg = urls.map((u) => loadedImageCache.get(u)).find((im) => im && im.naturalWidth > 0) ?? null;

    if (slide.id !== lastSlideIdRef.current && prevCtx) {
      prevCtx.clearRect(0, 0, 1280, 740);
      prevCtx.drawImage(currCanvas, 0, 0);
      prevT.needsUpdate = true;
      lastSlideIdRef.current = slide.id;
      slideFadeRef.current = 0;
    }

    drawProjectPhotoScreen(currCtx, slide, accentHex, cachedImg);
    currT.needsUpdate = true;

    if (cachedImg || urls.length === 0) return;

    let cancelled = false;
    loadImageWithFallback(
      urls,
      (img) => {
        if (cancelled || !currTexRef.current) return;
        const ctx = (currTexRef.current.image as HTMLCanvasElement).getContext('2d');
        if (!ctx) return;
        drawProjectPhotoScreen(ctx, slide, accentHex, img);
        currTexRef.current.needsUpdate = true;
      },
      () => cancelled
    );

    return () => {
      cancelled = true;
    };
  }, [accentHex, slide]);

  // Fit ASUS TUF generously inside the showcase container across mobile & desktop
  const aspect = Math.max(0.5, size.width / Math.max(1, size.height));
  const fovRad = THREE.MathUtils.degToRad(34);
  const tanHalfFov = Math.tan(fovRad / 2);
  const fitZ = Math.max(11.6, 5.45 / (tanHalfFov * aspect));

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    rgbElapsedRef.current += dt;
    const t = rgbElapsedRef.current;

    // Crossfade previous slide -> active slide smoothly
    if (slideFadeRef.current < 1) {
      slideFadeRef.current = Math.min(1, slideFadeRef.current + dt * 3.5);
    }
    if (screenMatRef.current) {
      screenMatRef.current.uniforms.uPower.value = 1;
      screenMatRef.current.uniforms.uHeroMix.value = slideFadeRef.current;
    }

    // Subtle pointer tilt + gentle idle sway to show off black chassis & RGB keyboard
    if (rigRef.current) {
      const targetRotY = pointerOffset.x * 0.24 + Math.sin(t * 0.55) * 0.08;
      const targetRotX = 0.08 + pointerOffset.y * 0.09 + Math.cos(t * 0.45) * 0.02;
      rigRef.current.rotation.y = THREE.MathUtils.lerp(rigRef.current.rotation.y, targetRotY, 0.08);
      rigRef.current.rotation.x = THREE.MathUtils.lerp(rigRef.current.rotation.x, targetRotX, 0.08);
      rigRef.current.position.y = -1.6 + Math.sin(t * 0.9) * 0.08;
    }

    state.camera.position.set(0, fitZ * 0.36, fitZ);
    state.camera.lookAt(0, 0.85, -0.35);
  });

  return (
    <group ref={rigRef} position={[0, -1.6, 0]}>
      <AsusTufLaptop
        screenTexture={currTex}
        googleTexture={prevTex}
        initialHingeRad={HINGE_OPEN_RAD}
        screenMatRef={screenMatRef}
        accentHex={accentHex}
        rgbElapsedRef={rgbElapsedRef}
        initialHeroMix={1}
        initialPower={1}
        onScreenClick={onSelectProject}
      />
    </group>
  );
};

class ShowcaseErrorBoundary extends React.Component<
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
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export const AsusTufShowcaseCanvas: React.FC<AsusTufShowcaseCanvasProps> = ({
  slide,
  slides,
  accentHex,
  isInView,
  pointerOffset,
  onSelectProject,
  onError,
}) => {
  const glRef = useRef<THREE.WebGLRenderer | null>(null);

  useEffect(() => {
    return () => {
      document.body.style.cursor = '';
      if (glRef.current) {
        glRef.current.dispose();
        glRef.current = null;
      }
    };
  }, []);

  return (
    <ShowcaseErrorBoundary onError={onError}>
      <Canvas
        dpr={[1, 2]}
        frameloop={isInView ? 'always' : 'demand'}
        camera={{ fov: 34, near: 0.1, far: 80, position: [0, 4.4, 12.2] }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
        onCreated={({ gl }) => {
          glRef.current = gl;
        }}
      >
        <ambientLight intensity={0.44} />
        <directionalLight position={[5, 9, 6]} intensity={1.25} color="#f8fafc" />
        <directionalLight position={[-6, 5, 3]} intensity={0.65} color="#cbd5e1" />
        <pointLight position={[4.5, 3.2, -5.2]} intensity={16} distance={18} decay={2} color={accentHex} />
        <pointLight position={[-4.5, 2.5, -4.6]} intensity={10} distance={16} decay={2} color={accentHex} />

        <Suspense fallback={null}>
          <Environment resolution={128} frames={1}>
            <group rotation={[-Math.PI / 3, 0, 0]}>
              <Lightformer form="rect" intensity={1.65} position={[0, 7, 3]} rotation={[Math.PI / 2, 0, 0]} scale={[14, 6, 1]} color="#ffffff" />
              <Lightformer form="rect" intensity={1.15} position={[-9, 3, 2]} rotation={[0, Math.PI / 2, 0]} scale={[10, 6, 1]} color="#dbeafe" />
              <Lightformer form="rect" intensity={1.85} position={[9, 2.5, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[10, 5, 1]} color={accentHex} />
              <Lightformer form="rect" intensity={0.85} position={[0, 1.2, 10]} scale={[14, 4, 1]} color="#f8fafc" />
            </group>
          </Environment>

          <ShowcaseTufStage
            slide={slide}
            slides={slides}
            accentHex={accentHex}
            pointerOffset={pointerOffset}
            onSelectProject={onSelectProject}
          />
        </Suspense>

        <ContactShadows
          position={[0, -2.05, 0]}
          opacity={0.55}
          scale={18}
          blur={2.5}
          far={6}
          resolution={256}
          color="#000000"
        />
      </Canvas>
    </ShowcaseErrorBoundary>
  );
};

export default AsusTufShowcaseCanvas;
