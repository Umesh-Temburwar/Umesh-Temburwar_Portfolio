import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export interface AsusTufLaptopProps {
  screenTexture: THREE.Texture;
  googleTexture?: THREE.Texture;
  hingeRef?: React.MutableRefObject<THREE.Group | null>;
  initialHingeRad?: number;
  screenMeshRef?: React.MutableRefObject<THREE.Mesh | null>;
  screenMatRef?: React.MutableRefObject<THREE.ShaderMaterial | null>;
  accentHex: string;
  rgbElapsedRef: React.MutableRefObject<number>;
  initialHeroMix?: number;
  initialPower?: number;
  onScreenClick?: () => void;
}

interface KeySpec {
  x: number;
  z: number;
  w: number;
  d: number;
  isWasd?: boolean;
  isAccent?: boolean;
}

const CHASSIS_W = 8.6;
const CHASSIS_D = 5.95;
const CHASSIS_H = 0.4;
const LID_W = 8.56;
const LID_H = 5.18;
const LID_D = 0.14;
const HINGE_Y = 0.36;
const HINGE_Z = -2.52;
const SCREEN_W = 8.06;
const SCREEN_H = 4.66;

export const HINGE_CLOSED_RAD = 1.565;
export const HINGE_OPEN_RAD = -0.22;
export const TUF_SCREEN_LOCAL_HEIGHT = SCREEN_H;

function buildKeyLayout(): KeySpec[] {
  const keys: KeySpec[] = [];
  const startX = -3.72;
  const startZ = -1.78;
  const rowPitch = 0.42;
  const keyDepth = 0.35;

  // Row 0: 4 dedicated ASUS TUF hotkeys (top-left) + Hex Power (separate mesh)
  const hotkeyX = [-3.54, -3.12, -2.7, -2.28];
  for (const hx of hotkeyX) {
    keys.push({ x: hx, z: -2.14, w: 0.34, d: 0.18, isAccent: true });
  }

  // Helper to lay out weighted keys along a row matching total width
  const addRow = (z: number, specs: Array<{ w: number; wasd?: boolean }>, rowW: number) => {
    const gap = 0.045;
    const totalUnits = specs.reduce((s, k) => s + k.w, 0);
    const availW = rowW - gap * (specs.length - 1);
    const unitW = availW / totalUnits;
    let cursorX = startX;
    for (const spec of specs) {
      const kw = spec.w * unitW;
      keys.push({
        x: cursorX + kw / 2,
        z,
        w: kw,
        d: keyDepth,
        isWasd: spec.wasd,
      });
      cursorX += kw + gap;
    }
  };

  // Main keyboard block width = 5.56, leaving room on right for TUF numpad
  const mainW = 5.56;

  // Row 1: Function row (compact height)
  const fRow = Array.from({ length: 15 }, () => ({ w: 1 }));
  addRow(startZ, fRow, mainW);

  // Row 2: Number row
  addRow(
    startZ + rowPitch,
    [
      { w: 0.9 },
      ...Array.from({ length: 12 }, () => ({ w: 1 })),
      { w: 1.7 },
    ],
    mainW
  );

  // Row 3: QWERTY (W highlighted)
  addRow(
    startZ + rowPitch * 2,
    [
      { w: 1.35 },
      { w: 1 },
      { w: 1, wasd: true }, // W
      ...Array.from({ length: 10 }, () => ({ w: 1 })),
      { w: 1.25 },
    ],
    mainW
  );

  // Row 4: ASDF (A, S, D highlighted)
  addRow(
    startZ + rowPitch * 3,
    [
      { w: 1.6 },
      { w: 1, wasd: true }, // A
      { w: 1, wasd: true }, // S
      { w: 1, wasd: true }, // D
      ...Array.from({ length: 8 }, () => ({ w: 1 })),
      { w: 1.95 },
    ],
    mainW
  );

  // Row 5: ZXCV
  addRow(
    startZ + rowPitch * 4,
    [
      { w: 2.05 },
      ...Array.from({ length: 10 }, () => ({ w: 1 })),
      { w: 2.35 },
    ],
    mainW
  );

  // Row 6: Bottom modifiers + Spacebar + compact Arrows
  addRow(
    startZ + rowPitch * 5,
    [
      { w: 1.2 },
      { w: 1 },
      { w: 1 },
      { w: 1.2 },
      { w: 4.8 },
      { w: 1.1 },
      { w: 1.1 },
      { w: 0.9 },
      { w: 0.9 },
      { w: 0.9 },
    ],
    mainW
  );

  // Numpad cluster on the right (ASUS TUF A15/A16 signature)
  const numStartX = 2.06;
  const numUnit = 0.37;
  const numGap = 0.045;
  for (let r = 0; r < 6; r++) {
    const cols = r === 0 ? 4 : 4;
    for (let c = 0; c < cols; c++) {
      keys.push({
        x: numStartX + c * (numUnit + numGap) + numUnit / 2,
        z: startZ + r * rowPitch,
        w: numUnit,
        d: r === 0 ? 0.24 : keyDepth,
      });
    }
  }

  return keys;
}

const KEY_SPECS = buildKeyLayout();
const REGULAR_KEYS = KEY_SPECS.filter((k) => !k.isWasd);
const WASD_KEYS = KEY_SPECS.filter((k) => k.isWasd);
const FIN_OFFSETS = [-2.85, -2.55, -2.25, -1.95, -1.65, 1.65, 1.95, 2.25, 2.55, 2.85];

function createBrushedMetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep Obsidian / Stealth Black Anodized Finish
    ctx.fillStyle = '#0c0d11';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y++) {
      const alpha = (Math.sin(y * 1.7) * 0.5 + 0.5) * 0.03 + (Math.cos(y * 0.43) * 0.5 + 0.5) * 0.02;
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
      ctx.fillRect(0, y, 512, 1);
    }
    for (let i = 0; i < 650; i++) {
      const x = (i * 73) % 512;
      const y = (i * 197) % 512;
      const w = 40 + (i % 120);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(x, y, w, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTufLidArtTexture(accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Matte Eclipse Black lid gradient
    const grad = ctx.createLinearGradient(0, 0, 1024, 640);
    grad.addColorStop(0, '#07080b');
    grad.addColorStop(0.5, '#0e1015');
    grad.addColorStop(1, '#050608');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 640);

    // Subtle dark brushed grain
    for (let y = 0; y < 640; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.012)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(0, y, 1024, 1);
    }

    // Angular TUF mecha contour lines
    ctx.strokeStyle = 'rgba(255,255,255,0.075)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(90, 48);
    ctx.lineTo(934, 48);
    ctx.lineTo(980, 140);
    ctx.lineTo(980, 560);
    ctx.lineTo(44, 560);
    ctx.lineTo(44, 140);
    ctx.closePath();
    ctx.stroke();

    // Diagonal mecha accent hatch lines in corner
    ctx.strokeStyle = accentHex;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) {
      const off = i * 24;
      ctx.beginPath();
      ctx.moveTo(78 + off, 540);
      ctx.lineTo(126 + off, 492);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 4 Corner Industrial Hex Marks
    const corners: Array<[number, number]> = [
      [84, 88],
      [940, 88],
      [84, 552],
      [940, 552],
    ];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = '#040507';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Stylized ASUS TUF Wings Emblem (center)
    const ex = 512;
    const ey = 285;
    ctx.save();
    ctx.translate(ex, ey);
    ctx.fillStyle = '#cbd5e1';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 12;

    // Left wing
    ctx.beginPath();
    ctx.moveTo(-12, 18);
    ctx.lineTo(-96, -34);
    ctx.lineTo(-68, -48);
    ctx.lineTo(-14, -8);
    ctx.lineTo(-14, -36);
    ctx.lineTo(-42, -52);
    ctx.lineTo(-12, -70);
    ctx.lineTo(-4, -52);
    ctx.closePath();
    ctx.fill();

    // Right mirrored wing
    ctx.beginPath();
    ctx.moveTo(12, 18);
    ctx.lineTo(96, -34);
    ctx.lineTo(68, -48);
    ctx.lineTo(14, -8);
    ctx.lineTo(14, -36);
    ctx.lineTo(42, -52);
    ctx.lineTo(12, -70);
    ctx.lineTo(4, -52);
    ctx.closePath();
    ctx.fill();

    // Center shield core
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(12, -8);
    ctx.lineTo(0, 34);
    ctx.lineTo(-12, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Typography under emblem
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 26px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('T U F   G A M I N G', 512, 376);

    ctx.fillStyle = 'rgba(203,213,225,0.42)';
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('A15 / A16 BLACK EDITION', 512, 404);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createTrackpadTexture(accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0c0e13';
    ctx.fillRect(0, 0, 512, 320);

    // Subtle geometric crosshair TUF trackpad detail
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, 20);
    ctx.lineTo(54, 20);
    ctx.moveTo(20, 20);
    ctx.lineTo(20, 54);

    ctx.moveTo(492, 300);
    ctx.lineTo(458, 300);
    ctx.moveTo(492, 300);
    ctx.lineTo(492, 266);
    ctx.stroke();

    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.6;
    ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('TUF', 480, 44);
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createScreenBezelChinTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#090a0d';
    ctx.fillRect(0, 0, 1024, 96);
    ctx.fillStyle = '#a1a8b5';
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ASUS  TUF  GAMING', 512, 48);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const AsusTufLaptop: React.FC<AsusTufLaptopProps> = ({
  screenTexture,
  googleTexture,
  hingeRef,
  initialHingeRad = HINGE_CLOSED_RAD,
  screenMeshRef,
  screenMatRef,
  accentHex,
  rgbElapsedRef,
  initialHeroMix = 0,
  initialPower = 0,
  onScreenClick,
}) => {
  const keyMeshRef = useRef<THREE.InstancedMesh>(null);
  const keyGlowMeshRef = useRef<THREE.InstancedMesh>(null);
  const wasdMeshRef = useRef<THREE.InstancedMesh>(null);
  const wasdGlowMeshRef = useRef<THREE.InstancedMesh>(null);
  const diffuserMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const powerLedMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const statusBarMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  // Pre-build geometries & textures so they dispose deterministically
  const resources = useMemo(() => {
    const baseGeo = new RoundedBoxGeometry(CHASSIS_W, CHASSIS_H, CHASSIS_D, 4, 0.09);
    const rearShelfGeo = new RoundedBoxGeometry(7.9, 0.18, 0.65, 3, 0.04);
    const lidShellGeo = new RoundedBoxGeometry(LID_W, LID_H, LID_D, 4, 0.06);
    const keycapGeo = new RoundedBoxGeometry(1, 0.068, 1, 2, 0.016);
    const keyGlowGeo = new THREE.BoxGeometry(1.09, 0.032, 1.09);

    const metalTex = createBrushedMetalTexture();
    const lidArtTex = createTufLidArtTexture(accentHex);
    const trackpadTex = createTrackpadTexture(accentHex);
    const chinTex = createScreenBezelChinTexture();

    const chassisMat = new THREE.MeshStandardMaterial({
      color: '#111318',
      map: metalTex,
      roughness: 0.48,
      metalness: 0.44,
      envMapIntensity: 0.72,
    });

    const darkTrimMat = new THREE.MeshStandardMaterial({
      color: '#07080a',
      roughness: 0.58,
      metalness: 0.25,
      envMapIntensity: 0.55,
    });

    const bezelMat = new THREE.MeshStandardMaterial({
      color: '#050608',
      roughness: 0.5,
      metalness: 0.15,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });

    const lidBackMat = new THREE.MeshStandardMaterial({
      map: lidArtTex,
      roughness: 0.44,
      metalness: 0.48,
      envMapIntensity: 0.75,
    });

    const trackpadMat = new THREE.MeshStandardMaterial({
      map: trackpadTex,
      roughness: 0.34,
      metalness: 0.28,
      envMapIntensity: 0.65,
    });

    const chinMat = new THREE.MeshStandardMaterial({
      map: chinTex,
      roughness: 0.45,
      metalness: 0.18,
    });

    const copperFinMat = new THREE.MeshStandardMaterial({
      color: '#b4693e',
      roughness: 0.28,
      metalness: 0.92,
      envMapIntensity: 1.0,
    });

    const keycapMat = new THREE.MeshStandardMaterial({
      color: '#0b0c10',
      roughness: 0.46,
      metalness: 0.15,
    });

    const keyGlowMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      toneMapped: false,
    });

    const wasdMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.92,
      toneMapped: false,
    });

    // Dual-layer screen shader: smooth blend from Google typing screen -> portfolio/project screen
    const screenMat = new THREE.ShaderMaterial({
      uniforms: {
        uGoogleTex: { value: googleTexture ?? screenTexture },
        uHeroTex: { value: screenTexture },
        uPower: { value: initialPower },
        uHeroMix: { value: initialHeroMix },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uGoogleTex;
        uniform sampler2D uHeroTex;
        uniform float uPower;
        uniform float uHeroMix;
        varying vec2 vUv;

        void main() {
          vec4 gCol = texture2D(uGoogleTex, vUv);
          vec4 hCol = texture2D(uHeroTex, vUv);
          vec3 mixed = mix(gCol.rgb, hCol.rgb, smoothstep(0.0, 1.0, uHeroMix));
          vec3 offScreen = vec3(0.02, 0.022, 0.028);
          vec3 finalCol = mix(offScreen, mixed, clamp(uPower, 0.0, 1.0));
          gl_FragColor = vec4(finalCol, 1.0);
          #include <colorspace_fragment>
        }
      `,
      toneMapped: false,
    });

    // Animated under-key Aura Sync RGB gradient diffuser
    const diffuserMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 1.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uIntensity;
        varying vec2 vUv;

        vec3 hsv2rgb(vec3 c) {
          vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
          vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
          return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
        }

        void main() {
          float wave = vUv.x * 1.15 + vUv.y * 0.42 - uTime * 0.58;
          vec3 col = hsv2rgb(vec3(fract(wave), 0.92, 1.0));
          float pulse = 0.72 + 0.28 * sin(uTime * 3.4 + vUv.x * 5.0);
          gl_FragColor = vec4(col * pulse * uIntensity * 0.85, 1.0);
        }
      `,
      toneMapped: false,
    });

    return {
      baseGeo,
      rearShelfGeo,
      lidShellGeo,
      keycapGeo,
      keyGlowGeo,
      metalTex,
      lidArtTex,
      trackpadTex,
      chinTex,
      chassisMat,
      darkTrimMat,
      bezelMat,
      lidBackMat,
      trackpadMat,
      chinMat,
      copperFinMat,
      keycapMat,
      keyGlowMat,
      wasdMat,
      screenMat,
      diffuserMat,
    };
  }, [accentHex, googleTexture, initialHeroMix, initialPower, screenTexture]);

  useEffect(() => {
    if (screenMatRef) {
      screenMatRef.current = resources.screenMat;
    }
    diffuserMatRef.current = resources.diffuserMat;
    return () => {
      if (screenMatRef) {
        screenMatRef.current = null;
      }
      diffuserMatRef.current = null;
      resources.baseGeo.dispose();
      resources.rearShelfGeo.dispose();
      resources.lidShellGeo.dispose();
      resources.keycapGeo.dispose();
      resources.keyGlowGeo.dispose();
      resources.metalTex.dispose();
      resources.lidArtTex.dispose();
      resources.trackpadTex.dispose();
      resources.chinTex.dispose();
      resources.chassisMat.dispose();
      resources.darkTrimMat.dispose();
      resources.bezelMat.dispose();
      resources.lidBackMat.dispose();
      resources.trackpadMat.dispose();
      resources.chinMat.dispose();
      resources.copperFinMat.dispose();
      resources.keycapMat.dispose();
      resources.keyGlowMat.dispose();
      resources.wasdMat.dispose();
      resources.screenMat.dispose();
      resources.diffuserMat.dispose();
    };
  }, [resources, screenMatRef]);

  // Populate static instance matrices once
  useEffect(() => {
    const dummy = new THREE.Object3D();

    const applyLayout = (
      capMesh: THREE.InstancedMesh | null,
      glowMesh: THREE.InstancedMesh | null,
      list: readonly KeySpec[]
    ) => {
      if (!capMesh || !glowMesh) return;
      list.forEach((k, idx) => {
        dummy.position.set(k.x, 0.244, k.z);
        dummy.scale.set(k.w, 1, k.d);
        dummy.updateMatrix();
        capMesh.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(k.x, 0.218, k.z);
        dummy.scale.set(k.w, 1, k.d);
        dummy.updateMatrix();
        glowMesh.setMatrixAt(idx, dummy.matrix);
      });
      capMesh.instanceMatrix.needsUpdate = true;
      glowMesh.instanceMatrix.needsUpdate = true;
    };

    applyLayout(keyMeshRef.current, keyGlowMeshRef.current, REGULAR_KEYS);
    applyLayout(wasdMeshRef.current, wasdGlowMeshRef.current, WASD_KEYS);
  }, []);

  // Animate real-time Aura Sync RGB wave across every keycap & WASD cluster
  const tmpColor = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    const t = rgbElapsedRef.current;

    if (diffuserMatRef.current) {
      diffuserMatRef.current.uniforms.uTime.value = t;
    }

    const updateRgbGroup = (
      glowMesh: THREE.InstancedMesh | null,
      list: readonly KeySpec[],
      brightness: number
    ) => {
      if (!glowMesh) return;
      for (let i = 0; i < list.length; i++) {
        const k = list[i];
        const normX = (k.x + 3.8) / 7.6;
        const normZ = (k.z + 2.2) / 2.6;
        const hue = (normX * 0.95 + normZ * 0.35 - t * 0.55) % 1;
        const wrappedHue = hue < 0 ? hue + 1 : hue;
        const waveBoost = 0.78 + 0.22 * Math.sin(t * 4.2 + k.x * 0.9);
        tmpColor.setHSL(wrappedHue, 0.96, 0.55 * brightness * waveBoost);
        glowMesh.setColorAt(i, tmpColor);
      }
      if (glowMesh.instanceColor) {
        glowMesh.instanceColor.needsUpdate = true;
      }
    };

    updateRgbGroup(keyGlowMeshRef.current, REGULAR_KEYS, 1.0);
    updateRgbGroup(wasdGlowMeshRef.current, WASD_KEYS, 1.25);

    if (wasdMeshRef.current) {
      for (let i = 0; i < WASD_KEYS.length; i++) {
        const k = WASD_KEYS[i];
        const hue = ((k.x + 3.8) / 7.6 - t * 0.55) % 1;
        tmpColor.setHSL(hue < 0 ? hue + 1 : hue, 0.95, 0.68);
        wasdMeshRef.current.setColorAt(i, tmpColor);
      }
      if (wasdMeshRef.current.instanceColor) {
        wasdMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (powerLedMatRef.current) {
      powerLedMatRef.current.emissiveIntensity = 1.4 + Math.sin(t * 5.0) * 0.5;
    }

    if (statusBarMatRef.current) {
      const h = (t * 0.35) % 1;
      statusBarMatRef.current.emissive.setHSL(h, 0.95, 0.55);
    }
  });

  return (
    <group>
      {/* Main TUF Chassis Deck centered visually around X=0, Z=0 */}
      <mesh geometry={resources.baseGeo} material={resources.chassisMat} position={[0, 0, 0]} castShadow receiveShadow />

      {/* Raised Rear Thermal Spine (behind the hinge notches) */}
      <mesh
        geometry={resources.rearShelfGeo}
        material={resources.chassisMat}
        position={[0, 0.23, -2.62]}
      />

      {/* Keyboard Recessed Well & Tight Under-Key Aura Sync RGB Diffuser (glows through key gaps & WASD) */}
      <mesh position={[-0.11, 0.201, -0.82]} rotation={[-Math.PI / 2, 0, 0]} material={resources.darkTrimMat}>
        <planeGeometry args={[7.46, 2.8]} />
      </mesh>
      <mesh position={[-0.11, 0.203, -0.82]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7.22, 2.48]} />
        <primitive object={resources.diffuserMat} attach="material" />
      </mesh>

      {/* Main QWERTY + Numpad RGB Keycaps */}
      <instancedMesh
        ref={keyGlowMeshRef}
        args={[resources.keyGlowGeo, resources.keyGlowMat, REGULAR_KEYS.length]}
      />
      <instancedMesh
        ref={keyMeshRef}
        args={[resources.keycapGeo, resources.keycapMat, REGULAR_KEYS.length]}
      />

      {/* Iconic ASUS TUF Translucent Glowing WASD Keycaps */}
      <instancedMesh
        ref={wasdGlowMeshRef}
        args={[resources.keyGlowGeo, resources.keyGlowMat, WASD_KEYS.length]}
      />
      <instancedMesh
        ref={wasdMeshRef}
        args={[resources.keycapGeo, resources.wasdMat, WASD_KEYS.length]}
      />

      {/* Hexagonal ASUS TUF Power Button (top right above Numpad) */}
      <mesh position={[3.42, 0.21, -2.14]} rotation={[0, Math.PI / 6, 0]} material={resources.darkTrimMat}>
        <cylinderGeometry args={[0.14, 0.15, 0.05, 6]} />
      </mesh>
      <mesh position={[3.42, 0.238, -2.14]}>
        <cylinderGeometry args={[0.05, 0.05, 0.015, 6]} />
        <meshStandardMaterial
          ref={powerLedMatRef}
          color={accentHex}
          emissive={accentHex}
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>

      {/* Offset TUF Gaming Trackpad */}
      <mesh position={[-0.72, 0.203, 1.88]} rotation={[-Math.PI / 2, 0, 0]} material={resources.trackpadMat}>
        <planeGeometry args={[2.76, 1.66]} />
      </mesh>
      <mesh position={[-0.72, 0.201, 1.88]} material={resources.darkTrimMat}>
        <boxGeometry args={[2.82, 0.012, 1.72]} />
      </mesh>

      {/* Front Lip Opening Thumb Notch + Rear-Deck 4-LED Status Cluster (like TUF A15/A16) */}
      <mesh position={[0, 0.12, 2.97]} material={resources.darkTrimMat}>
        <boxGeometry args={[1.95, 0.12, 0.08]} />
      </mesh>
      <mesh position={[0, 0.228, -2.32]}>
        <boxGeometry args={[0.38, 0.018, 0.032]} />
        <meshStandardMaterial
          ref={statusBarMatRef}
          color="#ffffff"
          emissive={accentHex}
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>

      {/* Dual Offset Hinge Barrels */}
      <mesh position={[-2.68, HINGE_Y - 0.04, HINGE_Z]} rotation={[0, 0, Math.PI / 2]} material={resources.darkTrimMat}>
        <cylinderGeometry args={[0.11, 0.11, 0.85, 16]} />
      </mesh>
      <mesh position={[2.68, HINGE_Y - 0.04, HINGE_Z]} rotation={[0, 0, Math.PI / 2]} material={resources.darkTrimMat}>
        <cylinderGeometry args={[0.11, 0.11, 0.85, 16]} />
      </mesh>

      {/* Rear Copper Thermal Exhaust Vents & Fin Array (visible on 360° back view) */}
      <mesh position={[-2.25, 0.0, -2.96]} material={resources.darkTrimMat}>
        <boxGeometry args={[2.1, 0.24, 0.08]} />
      </mesh>
      <mesh position={[2.25, 0.0, -2.96]} material={resources.darkTrimMat}>
        <boxGeometry args={[2.1, 0.24, 0.08]} />
      </mesh>
      {FIN_OFFSETS.map((fx) => (
        <mesh key={fx} position={[fx, 0.0, -2.99]} material={resources.copperFinMat}>
          <boxGeometry args={[0.04, 0.19, 0.05]} />
        </mesh>
      ))}

      {/* Left & Right Side Exhaust Grilles + I/O Port Cutouts (visible during 90° / 270° side spin) */}
      <mesh position={[-4.31, -0.02, -1.65]} material={resources.darkTrimMat}>
        <boxGeometry args={[0.05, 0.18, 1.35]} />
      </mesh>
      <mesh position={[4.31, -0.02, -1.65]} material={resources.darkTrimMat}>
        <boxGeometry args={[0.05, 0.18, 1.35]} />
      </mesh>
      {/* Left I/O ports: RJ45, HDMI, dual USB-C, USB-A */}
      {[-0.45, -0.05, 0.25, 0.5, 0.85].map((pz, idx) => (
        <mesh key={pz} position={[-4.31, -0.02, pz]} material={resources.darkTrimMat}>
          <boxGeometry args={[0.04, idx === 0 ? 0.14 : 0.09, idx === 0 ? 0.26 : 0.16]} />
        </mesh>
      ))}

      {/* Underside Rubberized TUF Corner Feet */}
      {[
        [-3.6, -2.35],
        [3.6, -2.35],
        [-3.6, 2.35],
        [3.6, 2.35],
      ].map(([fx, fz]) => (
        <mesh key={`${fx}_${fz}`} position={[fx, -0.21, fz]} material={resources.darkTrimMat}>
          <boxGeometry args={[0.55, 0.04, 0.22]} />
        </mesh>
      ))}

      {/* Articulated Lid & Display Assembly rotating around Real Rear Hinge Axis */}
      <group ref={hingeRef} position={[0, HINGE_Y, HINGE_Z]} rotation={[initialHingeRad, 0, 0]}>
        {/* Outer Anodized Lid Shell */}
        <mesh
          geometry={resources.lidShellGeo}
          material={resources.chassisMat}
          position={[0, LID_H / 2 + 0.08, 0]}
          castShadow
        />

        {/* Back Cover Plate with ASUS TUF Wings Emblem (upright facing viewer when closed & crisp at 180°) */}
        <mesh
          position={[0, LID_H / 2 + 0.08, -(LID_D / 2 + 0.004)]}
          rotation={[0, Math.PI, Math.PI]}
          material={resources.lidBackMat}
        >
          <planeGeometry args={[LID_W - 0.18, LID_H - 0.18]} />
        </mesh>

        {/* Subtle Glowing Edge Accent Strip along Lid Rear Notch */}
        <mesh position={[0, 0.18, -(LID_D / 2 + 0.006)]}>
          <boxGeometry args={[2.1, 0.035, 0.015]} />
          <meshStandardMaterial
            color={accentHex}
            emissive={accentHex}
            emissiveIntensity={0.9}
            toneMapped={false}
          />
        </mesh>

        {/* Inner Matte Display Bezel */}
        <mesh
          position={[0, LID_H / 2 + 0.08, LID_D / 2 + 0.002]}
          material={resources.bezelMat}
        >
          <planeGeometry args={[LID_W - 0.16, LID_H - 0.16]} />
        </mesh>

        {/* Top Webcam Tab + Camera Lens (ASUS TUF reverse-notch bump) */}
        <mesh position={[0, LID_H + 0.12, 0]} material={resources.chassisMat}>
          <boxGeometry args={[1.65, 0.12, LID_D]} />
        </mesh>
        <mesh position={[0, LID_H + 0.01, LID_D / 2 + 0.008]} material={resources.darkTrimMat}>
          <circleGeometry args={[0.045, 16]} />
        </mesh>
        <mesh position={[0.14, LID_H + 0.01, LID_D / 2 + 0.008]}>
          <circleGeometry args={[0.02, 12]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>

        {/* Bottom Display Chin Branding ("ASUS TUF GAMING") */}
        <mesh position={[0, 0.25, LID_D / 2 + 0.005]} material={resources.chinMat}>
          <planeGeometry args={[2.6, 0.24]} />
        </mesh>

        {/* Active Hero / Project Screen Display (unmirrored) */}
        <mesh
          ref={screenMeshRef}
          position={[0, LID_H / 2 + 0.14, LID_D / 2 + 0.006]}
          material={resources.screenMat}
          onClick={onScreenClick ? (e) => { e.stopPropagation(); onScreenClick(); } : undefined}
          onPointerOver={onScreenClick ? () => { document.body.style.cursor = 'pointer'; } : undefined}
          onPointerOut={onScreenClick ? () => { document.body.style.cursor = ''; } : undefined}
        >
          <planeGeometry args={[SCREEN_W, SCREEN_H]} />
        </mesh>
      </group>
    </group>
  );
};
