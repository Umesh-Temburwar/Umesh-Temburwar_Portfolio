import type { ThemeTokens } from '@/config/themes';

export interface HeroScreenPreviewData {
  fullName: string;
  brandName: string;
  roleLead: string;
  roleAccent: string;
  subtitle: string;
  description: string;
  openToWorkBadge: string;
  chips: string[];
  extraChipCount: number;
  photoUrl: string;
}

export interface DrawHeroScreenParams {
  tokens: ThemeTokens;
  accentRgb: string;
  baseRgb: string;
  themeMode: 'dark' | 'light';
  hero: HeroScreenPreviewData;
  photoImg: HTMLImageElement | null;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines) {
        break;
      }
    } else {
      current = candidate;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

/**
 * Draws a crisp 1280x740 preview of the user's live Hero section
 * using the exact active portfolio theme tokens (never hardcoded saffron).
 */
export function drawHeroScreen(
  ctx: CanvasRenderingContext2D,
  params: DrawHeroScreenParams
): void {
  const { tokens, accentRgb, baseRgb, themeMode, hero, photoImg } = params;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const isLight = themeMode === 'light';

  // 1. Base theme background
  ctx.fillStyle = tokens.base;
  ctx.fillRect(0, 0, W, H);

  // 2. Subtle ambient radial glow matching active theme accent (right portrait area)
  const glow = ctx.createRadialGradient(W * 0.72, H * 0.48, 24, W * 0.72, H * 0.48, 340);
  glow.addColorStop(0, `rgba(${accentRgb}, ${isLight ? 0.16 : 0.28})`);
  glow.addColorStop(0.45, `rgba(${accentRgb}, ${isLight ? 0.06 : 0.08})`);
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 3. Subtle background particle specks matching theme particleHex
  ctx.save();
  ctx.fillStyle = tokens.particleHex || tokens.accent;
  for (let i = 0; i < 42; i++) {
    const px = ((i * 173 + 97) % (W - 80)) + 40;
    const py = ((i * 127 + 61) % (H - 120)) + 60;
    const r = (i % 3) * 0.7 + 0.9;
    ctx.globalAlpha = isLight ? 0.14 : 0.18 + (i % 4) * 0.04;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 4. Floating Pill Navbar (matches real site layout)
  const navW = 796;
  const navH = 54;
  const navX = (W - navW) / 2;
  const navY = 22;

  ctx.save();
  ctx.fillStyle = tokens.navBg;
  ctx.beginPath();
  ctx.roundRect(navX, navY, navW, navH, 27);
  ctx.fill();
  ctx.strokeStyle = tokens.border;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Navbar avatar circle
  const avR = 16;
  const avX = navX + 28;
  const avY = navY + navH / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(avX, avY, avR, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = tokens.elevated;
  ctx.fillRect(avX - avR, avY - avR, avR * 2, avR * 2);
  if (photoImg && photoImg.naturalWidth > 0) {
    const aspect = photoImg.naturalWidth / photoImg.naturalHeight;
    const drawW = avR * 2.4 * Math.max(1, aspect);
    const drawH = drawW / aspect;
    ctx.drawImage(photoImg, avX - drawW / 2, avY - avR + 2, drawW, drawH);
  }
  ctx.restore();

  // Brand name + role micro-label
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = tokens.textMain;
  ctx.font = '600 13px "Space Grotesk", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(hero.brandName, avX + 24, avY - 6);
  ctx.fillStyle = tokens.textMuted;
  ctx.font = '400 10.5px "JetBrains Mono", "Segoe UI", monospace';
  ctx.fillText(`${hero.roleLead} ${hero.roleAccent}`, avX + 24, avY + 9);

  // Nav links
  const navLinks = ['About', 'Skills', 'Projects', 'Education', 'Contact'];
  ctx.font = '500 12px "Space Grotesk", "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = tokens.textMuted;
  ctx.textAlign = 'center';
  let linkX = navX + 318;
  for (const label of navLinks) {
    ctx.fillText(label, linkX, avY);
    linkX += 64;
  }

  // Let's talk button
  const talkW = 98;
  const talkH = 34;
  const talkX = navX + navW - talkW - 12;
  const talkY = navY + (navH - talkH) / 2;
  ctx.fillStyle = tokens.pillBg;
  ctx.beginPath();
  ctx.roundRect(talkX, talkY, talkW, talkH, 17);
  ctx.fill();
  ctx.strokeStyle = tokens.border;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = tokens.textMain;
  ctx.font = '500 12px "Space Grotesk", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText("Let's talk ↗", talkX + talkW / 2, talkY + talkH / 2 + 0.5);
  ctx.restore();

  // 5. LEFT COLUMN: Hero content
  const leftX = 118;

  // Open-to-work pill
  const badgeText = hero.openToWorkBadge.toUpperCase();
  ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
  const badgeW = Math.min(460, ctx.measureText(badgeText).width + 44);
  const badgeY = 186;
  ctx.fillStyle = `rgba(${accentRgb}, ${isLight ? 0.1 : 0.12})`;
  ctx.beginPath();
  ctx.roundRect(leftX, badgeY, badgeW, 30, 15);
  ctx.fill();
  ctx.strokeStyle = `rgba(${accentRgb}, 0.45)`;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.fillStyle = tokens.accent;
  ctx.beginPath();
  ctx.arc(leftX + 16, badgeY + 15, 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = tokens.accent;
  ctx.fillText(badgeText, leftX + 29, badgeY + 15.5);

  // Split Role Headline
  ctx.fillStyle = tokens.textMain;
  ctx.font = '700 84px "Space Grotesk", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(hero.roleLead, leftX, 278);

  ctx.fillStyle = tokens.accent;
  ctx.font = 'italic 400 86px "Instrument Serif", "Playfair Display", Georgia, serif';
  ctx.fillText(hero.roleAccent, leftX, 358);

  // Mono Subtitle with accent square
  ctx.fillStyle = tokens.accent;
  ctx.fillRect(leftX, 412, 9, 9);
  ctx.fillStyle = tokens.textMuted;
  ctx.font = '500 13.5px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(hero.subtitle.toUpperCase(), leftX + 20, 417);

  // Wrapped value statement description
  ctx.fillStyle = tokens.textMuted;
  ctx.font = '400 15px "Space Grotesk", "Segoe UI", system-ui, sans-serif';
  const descLines = wrapLines(ctx, hero.description, 520, 4);
  descLines.forEach((line, idx) => {
    ctx.fillText(line, leftX, 452 + idx * 21);
  });

  // Tech Chips + "+N more"
  let chipX = leftX;
  const chipY = 548;
  ctx.font = '500 12.5px "JetBrains Mono", ui-monospace, monospace';
  for (const chip of hero.chips.slice(0, 4)) {
    const cw = ctx.measureText(chip).width + 26;
    if (chipX + cw > leftX + 460) break;
    ctx.fillStyle = tokens.pillBg;
    ctx.beginPath();
    ctx.roundRect(chipX, chipY, cw, 30, 15);
    ctx.fill();
    ctx.strokeStyle = tokens.border;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = tokens.textMain;
    ctx.fillText(chip, chipX + 13, chipY + 15.5);
    chipX += cw + 10;
  }

  const moreText = hero.extraChipCount > 0 ? `+${hero.extraChipCount} more` : '+2 more';
  const moreW = ctx.measureText(moreText).width + 26;
  ctx.fillStyle = `rgba(${accentRgb}, 0.14)`;
  ctx.beginPath();
  ctx.roundRect(chipX, chipY, moreW, 30, 15);
  ctx.fill();
  ctx.strokeStyle = `rgba(${accentRgb}, 0.45)`;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.fillStyle = tokens.accent;
  ctx.fillText(moreText, chipX + 13, chipY + 15.5);

  // CTA Buttons: HIRE ME (accent fill + accentContrast text) & VIEW CV
  const btnY = 592;
  const hireW = 140;
  const btnH = 44;

  ctx.save();
  ctx.shadowColor = tokens.accentGlow;
  ctx.shadowBlur = 22;
  ctx.fillStyle = tokens.accent;
  ctx.beginPath();
  ctx.roundRect(leftX, btnY, hireW, btnH, 22);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = tokens.accentContrast;
  ctx.font = '700 12.5px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('HIRE ME ↗', leftX + hireW / 2, btnY + btnH / 2 + 0.5);

  const cvX = leftX + hireW + 14;
  const cvW = 136;
  ctx.fillStyle = tokens.cardBg;
  ctx.beginPath();
  ctx.roundRect(cvX, btnY, cvW, btnH, 22);
  ctx.fill();
  ctx.strokeStyle = tokens.border;
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.fillStyle = tokens.textMain;
  ctx.fillText('VIEW CV', cvX + cvW / 2, btnY + btnH / 2 + 0.5);

  // Minimal social row placeholder circles
  const iconLabels = ['GH', 'IN', 'IG', '@', '☎'];
  iconLabels.forEach((lbl, idx) => {
    const ix = leftX + idx * 44 + 18;
    const iy = 664;
    ctx.fillStyle = tokens.cardBg;
    ctx.beginPath();
    ctx.arc(ix, iy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = tokens.border;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = tokens.textMuted;
    ctx.font = '600 9.5px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(lbl, ix, iy + 0.5);
  });

  // 6. RIGHT COLUMN: Portrait cutout with theme-matched fade mask
  if (photoImg && photoImg.naturalWidth > 0 && photoImg.naturalHeight > 0) {
    const maxH = 440;
    const maxW = 360;
    const aspect = photoImg.naturalWidth / photoImg.naturalHeight;
    let drawH = maxH;
    let drawW = drawH * aspect;
    if (drawW > maxW) {
      drawW = maxW;
      drawH = drawW / aspect;
    }
    const drawX = W * 0.72 - drawW / 2;
    const drawY = 610 - drawH;
    ctx.drawImage(photoImg, drawX, drawY, drawW, drawH);

    // Seamless bottom fade matching tokens.base (using baseRgb avoids dark gray banding on light themes)
    const fadeGrad = ctx.createLinearGradient(0, 520, 0, 616);
    fadeGrad.addColorStop(0, `rgba(${baseRgb}, 0)`);
    fadeGrad.addColorStop(1, tokens.base);
    ctx.fillStyle = fadeGrad;
    ctx.fillRect(drawX - 10, 520, drawW + 20, 102);
  }

  // 7. Right-side minimal section rail indicator
  const railX = W - 78;
  for (let i = 0; i < 6; i++) {
    const ry = H / 2 - 48 + i * 20;
    ctx.fillStyle = i === 0 ? tokens.accent : tokens.border;
    ctx.beginPath();
    ctx.arc(railX, ry, i === 0 ? 4 : 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = tokens.accent;
  ctx.font = '600 9px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('HERO', railX - 12, H / 2 - 47.5);

  // 8. Bottom Discover Strip
  ctx.textAlign = 'left';
  ctx.fillStyle = tokens.accent;
  ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('↓', leftX, H - 30);
  ctx.fillStyle = tokens.textMuted;
  ctx.fillText('SCROLL TO DISCOVER', leftX + 18, H - 30);

  ctx.textAlign = 'right';
  ctx.fillStyle = tokens.textMuted;
  ctx.fillText('BUILDING & SHIPPING SINCE 2021', W - 118, H - 30);
}
