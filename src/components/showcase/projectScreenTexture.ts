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

/**
 * Generates a crisp offscreen canvas texture for a project slide when
 * `public/screens/*.webp` is not yet placed.
 */
export function createFallbackScreenTexture(
  slide: ShowcaseProjectSlide,
  aspect: 'portrait' | 'landscape',
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const width = aspect === 'portrait' ? 585 : 960;
  const height = aspect === 'portrait' ? 1266 : 600;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Dark #0a0a0a background + subtle radial orange accent glow
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, width, height);

    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.28,
      20,
      width * 0.5,
      height * 0.28,
      width * 0.7
    );
    grad.addColorStop(0, 'rgba(255, 106, 0, 0.22)');
    grad.addColorStop(1, 'rgba(10, 10, 10, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    const step = 48;
    for (let x = 0; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const padX = aspect === 'portrait' ? 44 : 64;
    let cursorY = aspect === 'portrait' ? 220 : 120;

    // Category tag
    ctx.fillStyle = '#FF6A00';
    ctx.font = `600 ${aspect === 'portrait' ? 18 : 16}px "JetBrains Mono", monospace`;
    ctx.fillText((slide.category || 'FEATURED PROJECT').toUpperCase(), padX, cursorY);
    cursorY += aspect === 'portrait' ? 54 : 48;

    // Project title (word-wrapped)
    ctx.fillStyle = '#FFFFFF';
    const titleSize = aspect === 'portrait' ? 44 : 46;
    ctx.font = `700 ${titleSize}px "Space Grotesk", sans-serif`;
    const words = slide.title.split(' ');
    let line = '';
    for (const word of words) {
      const testLine = line ? `${line} ${word}` : word;
      if (ctx.measureText(testLine).width > width - padX * 2) {
        ctx.fillText(line, padX, cursorY);
        cursorY += titleSize * 1.18;
        line = word;
      } else {
        line = testLine;
      }
    }
    if (line) {
      ctx.fillText(line, padX, cursorY);
      cursorY += titleSize * 1.3;
    }

    // Tech chips
    ctx.font = `500 ${aspect === 'portrait' ? 17 : 15}px "JetBrains Mono", monospace`;
    let chipX = padX;
    const chipH = aspect === 'portrait' ? 38 : 34;
    for (const tech of slide.tech.slice(0, 6)) {
      const label = tech;
      const chipW = ctx.measureText(label).width + 28;
      if (chipX + chipW > width - padX) {
        chipX = padX;
        cursorY += chipH + 12;
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.strokeStyle = 'rgba(255, 106, 0, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(chipX, cursorY, chipW, chipH, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#E4E4E7';
      ctx.fillText(label, chipX + 14, cursorY + chipH * 0.65);
      chipX += chipW + 10;
    }

    // Bottom CTA hint
    ctx.fillStyle = '#FF6A00';
    ctx.font = `600 ${aspect === 'portrait' ? 17 : 15}px "JetBrains Mono", monospace`;
    ctx.fillText('CLICK TO VIEW CASE STUDY ↗', padX, height - (aspect === 'portrait' ? 96 : 64));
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

/**
 * Loads `/screens/*.webp` if present, otherwise returns the offscreen canvas texture.
 */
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
