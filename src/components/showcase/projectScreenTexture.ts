import * as THREE from 'three';
import type { ProjectItem } from '@/data/portfolio';

export interface ShowcaseProjectSlide {
  id: string;
  title: string;
  category: string;
  tech: string[];
  screenPath: string;
  coverImage?: string;
  project?: ProjectItem;
}

export type OledScreenPhase = 'off' | 'wake' | 'lock' | 'slideshow';

export interface OledDrawOptions {
  phase: OledScreenPhase;
  brightness?: number; // 0..1 during wake
  swipeProgress?: number; // 0..1 lock-to-slideshow swipe up
  slideTransition?: number; // 0..1
  aspect?: 'portrait' | 'landscape';
}

const imageCache = new Map<string, HTMLImageElement | null>();

export async function preloadSlideImage(url?: string): Promise<HTMLImageElement | null> {
  if (!url) return null;
  if (imageCache.has(url)) return imageCache.get(url) ?? null;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(url, img);
      resolve(img);
    };
    img.onerror = () => {
      imageCache.set(url, null);
      resolve(null);
    };
    img.src = url;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawDynamicIslandAndStatusBar(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
) {
  // Status time 9:41
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 26px "Space Grotesk", -apple-system, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('9:41', 42, 48);

  // Centered Dynamic Island pill
  const diW = 166;
  const diH = 44;
  const diX = (w - diW) / 2;
  const diY = 26;
  ctx.fillStyle = '#000000';
  drawRoundedRectPath(ctx, diX, diY, diW, diH, diH / 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Front camera lens inside Dynamic Island
  ctx.beginPath();
  ctx.arc(diX + diW - 26, diY + diH / 2, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#0d1526';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(diX + diW - 26, diY + diH / 2, 4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(96, 165, 250, 0.55)';
  ctx.fill();

  // Right icons: Signal bars + Wi-Fi + Battery
  const rightBase = w - 134;
  ctx.fillStyle = '#FFFFFF';
  for (let i = 0; i < 4; i++) {
    const bh = 7 + i * 4;
    ctx.fillRect(rightBase + i * 7, 56 - bh, 4, bh);
  }

  // Wi-Fi arc
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(rightBase + 46, 56, 4 + i * 5, -Math.PI * 0.78, -Math.PI * 0.22);
    ctx.stroke();
  }

  // Battery
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  drawRoundedRectPath(ctx, rightBase + 66, 39, 38, 18, 5);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(rightBase + 69, 42, 30, 12);
  ctx.fillRect(rightBase + 106, 45, 3, 6);

  // Bottom home bar indicator (unused corner check)
  void h;
}

/**
 * Draws the realistic OLED screen (rounded-corner mask, Dynamic Island, 9:41 status bar,
 * and off/wake/lock/project-slideshow states) onto a portrait canvas for iPhone 18 Pro.
 */
export function drawIphoneOledCanvas(
  canvas: HTMLCanvasElement,
  slide: ShowcaseProjectSlide,
  options: OledDrawOptions,
  coverImg?: HTMLImageElement | null
) {
  const w = 585; // exact 1170/2 aspect ratio
  const h = 1266; // exact 2532/2 aspect ratio
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // Pure black corner mask matching real iPhone OLED radius
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);

  drawRoundedRectPath(ctx, 0, 0, w, h, 88);
  ctx.clip();

  if (options.phase === 'off') {
    ctx.fillStyle = '#020203';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    return;
  }

  const brightness = options.brightness ?? 1;
  ctx.globalAlpha = Math.max(0.02, Math.min(1, brightness));

  // OLED dark + orange atmospheric wallpaper
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, w, h);

  const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.34, 30, w * 0.5, h * 0.34, w * 0.95);
  bgGrad.addColorStop(0, 'rgba(255, 106, 0, 0.28)');
  bgGrad.addColorStop(0.55, 'rgba(255, 106, 0, 0.06)');
  bgGrad.addColorStop(1, 'rgba(9, 9, 11, 0)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  if (options.phase === 'lock' || options.phase === 'wake') {
    const swipeY = (options.swipeProgress ?? 0) * -280;
    ctx.save();
    ctx.translate(0, swipeY);

    // Date & Large Lock Screen Time (Real-Time)
    const now = new Date();
    const liveDateStr = now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
    const liveTimeStr = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.font = '500 24px "Space Grotesk", sans-serif';
    ctx.fillText(liveDateStr, w / 2, 178);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 132px "Space Grotesk", sans-serif';
    ctx.fillText(liveTimeStr, w / 2, 282);

    // "Umesh Temburwar - Portfolio" Notification Card
    const cardX = 36;
    const cardY = 670;
    const cardW = w - 72;
    const cardH = 148;
    ctx.fillStyle = 'rgba(24, 24, 29, 0.86)';
    drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 30);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Notification badge icon
    ctx.fillStyle = '#FF6A00';
    drawRoundedRectPath(ctx, cardX + 24, cardY + 34, 54, 54, 14);
    ctx.fill();
    ctx.fillStyle = '#000000';
    ctx.font = '700 22px "Space Grotesk", sans-serif';
    ctx.fillText('UT', cardX + 51, cardY + 63);

    // Notification copy
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 22px "Space Grotesk", sans-serif';
    ctx.fillText('Umesh Temburwar - Portfolio', cardX + 96, cardY + 52);
    ctx.fillStyle = 'rgba(212, 212, 216, 0.85)';
    ctx.font = '400 19px "Space Grotesk", sans-serif';
    ctx.fillText('Swipe up to explore 3 full-stack apps', cardX + 96, cardY + 86);
    ctx.fillStyle = '#FF6A00';
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillText('NOW • INTERACTIVE SHOWCASE', cardX + 96, cardY + 118);

    ctx.restore();
  } else {
    // Project Slideshow App-Screen View
    const padX = 34;

    // App Header
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FF6A00';
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillText((slide.category || 'PRODUCTION APP').toUpperCase(), padX, 134);

    // Project Title wrapped nicely
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 40px "Space Grotesk", sans-serif';
    const words = slide.title.split(' ');
    let line = '';
    let ty = 186;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > w - padX * 2) {
        ctx.fillText(line, padX, ty);
        ty += 46;
        line = word;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, padX, ty);
      ty += 52;
    }

    // Cover image showcase card inside app screen
    const imgBoxY = Math.max(ty + 10, 290);
    const imgBoxH = 440;
    ctx.save();
    drawRoundedRectPath(ctx, padX, imgBoxY, w - padX * 2, imgBoxH, 28);
    ctx.clip();
    if (coverImg) {
      const imgAspect = coverImg.width / Math.max(1, coverImg.height);
      const boxW = w - padX * 2;
      const boxAspect = boxW / imgBoxH;
      let drawW = boxW;
      let drawH = imgBoxH;
      let dx = padX;
      let dy = imgBoxY;
      if (imgAspect > boxAspect) {
        drawW = imgBoxH * imgAspect;
        dx = padX - (drawW - boxW) / 2;
      } else {
        drawH = boxW / imgAspect;
        dy = imgBoxY - (drawH - imgBoxH) / 2;
      }
      ctx.drawImage(coverImg, dx, dy, drawW, drawH);
    } else {
      ctx.fillStyle = '#141418';
      ctx.fillRect(padX, imgBoxY, w - padX * 2, imgBoxH);
      const innerGrad = ctx.createLinearGradient(padX, imgBoxY, w - padX, imgBoxY + imgBoxH);
      innerGrad.addColorStop(0, 'rgba(255,106,0,0.22)');
      innerGrad.addColorStop(1, 'rgba(24,24,27,0.9)');
      ctx.fillStyle = innerGrad;
      ctx.fillRect(padX, imgBoxY, w - padX * 2, imgBoxH);
    }
    // Bottom scrim inside image card
    const scrim = ctx.createLinearGradient(0, imgBoxY + imgBoxH - 120, 0, imgBoxY + imgBoxH);
    scrim.addColorStop(0, 'rgba(0,0,0,0)');
    scrim.addColorStop(1, 'rgba(0,0,0,0.85)');
    ctx.fillStyle = scrim;
    ctx.fillRect(padX, imgBoxY, w - padX * 2, imgBoxH);
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    drawRoundedRectPath(ctx, padX, imgBoxY, w - padX * 2, imgBoxH, 28);
    ctx.stroke();

    // Tech Stack Pills
    let chipX = padX;
    let chipY = imgBoxY + imgBoxH + 34;
    ctx.font = '500 17px "JetBrains Mono", monospace';
    for (const tech of slide.tech.slice(0, 6)) {
      const chipW = ctx.measureText(tech).width + 30;
      if (chipX + chipW > w - padX) {
        chipX = padX;
        chipY += 50;
      }
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      drawRoundedRectPath(ctx, chipX, chipY, chipW, 40, 20);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,106,0,0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#E4E4E7';
      ctx.fillText(tech, chipX + 15, chipY + 21);
      chipX += chipW + 10;
    }

    // Bottom Interactive Hints
    ctx.fillStyle = 'rgba(255, 106, 0, 0.14)';
    drawRoundedRectPath(ctx, padX, h - 168, w - padX * 2, 64, 32);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 106, 0, 0.5)';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FF6A00';
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText('TAP: NEXT  •  DOUBLE TAP: OPEN ↗', w / 2, h - 134);
  }

  // Dynamic Island & Status Bar always crisp at top
  ctx.textAlign = 'left';
  drawDynamicIslandAndStatusBar(ctx, w, h);

  // Swipe-Up Animated Home Indicator Bar
  const swipeLift = options.phase === 'lock' ? (options.swipeProgress ?? 0) * 90 : 0;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  drawRoundedRectPath(ctx, (w - 200) / 2, h - 36 - swipeLift, 200, 9, 5);
  ctx.fill();

  ctx.restore();
}

/**
 * Creates a crisp CanvasTexture or ImageTexture for MacBook / non-dynamic paths.
 */
export function createFallbackScreenTexture(
  slide: ShowcaseProjectSlide,
  aspect: 'portrait' | 'landscape',
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  if (aspect === 'portrait') {
    drawIphoneOledCanvas(canvas, slide, { phase: 'slideshow', brightness: 1 });
  } else {
    canvas.width = 960;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0a0a0a';
      ctx.fillRect(0, 0, 960, 600);
      ctx.fillStyle = '#FF6A00';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillText((slide.category || 'FEATURED PROJECT').toUpperCase(), 56, 110);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 44px "Space Grotesk", sans-serif';
      ctx.fillText(slide.title, 56, 175);
      ctx.fillStyle = '#FF6A00';
      ctx.font = '600 16px "JetBrains Mono", monospace';
      ctx.fillText('CLICK TO VIEW CASE STUDY ↗', 56, 530);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export async function loadProjectScreenTexture(
  slide: ShowcaseProjectSlide,
  aspect: 'portrait' | 'landscape',
  maxAnisotropy = 4
): Promise<THREE.Texture> {
  const candidateUrl = slide.coverImage || slide.screenPath;
  try {
    const res = await fetch(candidateUrl, { method: 'HEAD' });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && !ct.includes('text/html')) {
      const loader = new THREE.TextureLoader();
      const tex = await loader.loadAsync(candidateUrl);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.flipY = false;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = maxAnisotropy;
      tex.needsUpdate = true;
      return tex;
    }
  } catch {
    // Fallback to offscreen canvas texture below
  }
  return createFallbackScreenTexture(slide, aspect, maxAnisotropy);
}
