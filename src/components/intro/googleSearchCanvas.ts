/**
 * Draws a crisp dark-mode Google Search typing animation frame onto a 2D canvas
 * sized 1:1 (1280x740) to the ASUS TUF 3D screen mesh.
 */
export interface GoogleScreenState {
  queryText: string;
  typedCount: number;
  cursorOn: boolean;
  resultReveal: number; // 0 -> 1 smooth fade-in of search result card
  pointerProgress: number; // 0 -> 1 cursor glides onto result link
  clickPulse: number; // 0 -> 1 click highlight & ripple animation
  domainLabel: string;
  titleLabel: string;
  accentHex: string;
  accentRgb: string;
  accentContrast: string;
  badgeInitials: string;
}

export function drawGoogleSearchScreen(
  ctx: CanvasRenderingContext2D,
  state: GoogleScreenState
): void {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;

  // Browser chrome background (dark theme)
  ctx.fillStyle = '#18191c';
  ctx.fillRect(0, 0, W, H);

  // Subtle browser top tab bar
  ctx.fillStyle = '#111214';
  ctx.fillRect(0, 0, W, 46);

  // Window traffic dots
  const dotColors = ['#ef4444', '#f59e0b', '#22c55e'];
  dotColors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(28 + i * 20, 23, 5.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Active Chrome Tab
  ctx.fillStyle = '#202124';
  ctx.beginPath();
  ctx.roundRect(102, 10, 220, 36, [10, 10, 0, 0]);
  ctx.fill();
  ctx.fillStyle = '#e5e7eb';
  ctx.font = '500 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Google — Search', 124, 28);

  // Address bar strip
  ctx.fillStyle = '#202124';
  ctx.fillRect(0, 46, W, 44);
  ctx.fillStyle = '#151619';
  ctx.beginPath();
  ctx.roundRect(96, 54, W - 140, 28, 14);
  ctx.fill();
  ctx.fillStyle = '#9ca3af';
  ctx.font = '400 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('google.com', 118, 68);

  // Main Google dark page canvas
  ctx.fillStyle = '#202124';
  ctx.fillRect(0, 90, W, H - 90);

  // Center Google wordmark (multi-color Google palette)
  const logoShift = state.resultReveal;
  const logoY = 250 - logoShift * 75;
  const letters: Array<[string, string]> = [
    ['G', '#4285F4'],
    ['o', '#EA4335'],
    ['o', '#FBBC05'],
    ['g', '#4285F4'],
    ['l', '#34A853'],
    ['e', '#EA4335'],
  ];
  ctx.font = '700 72px "Product Sans", "Segoe UI", system-ui, sans-serif';
  const widths = letters.map(([ch]) => ctx.measureText(ch).width);
  const totalLogoW = widths.reduce((a, b) => a + b, 0);
  let lx = W / 2 - totalLogoW / 2;
  letters.forEach(([ch, col], idx) => {
    ctx.fillStyle = col;
    ctx.fillText(ch, lx, logoY);
    lx += widths[idx];
  });

  // Search Pill Box
  const boxW = 680;
  const boxH = 58;
  const boxX = (W - boxW) / 2;
  const boxY = 308 - logoShift * 76;

  ctx.fillStyle = '#303134';
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 29);
  ctx.fill();
  ctx.strokeStyle = state.typedCount > 0 ? '#7c828a' : '#5f6368';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Magnifying glass icon
  ctx.strokeStyle = '#9aa0a6';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(boxX + 30, boxY + boxH / 2 - 2, 8.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(boxX + 36, boxY + boxH / 2 + 4);
  ctx.lineTo(boxX + 43, boxY + boxH / 2 + 11);
  ctx.stroke();

  // Typed Query Text + Blinking Caret
  const visibleText = state.queryText.slice(0, state.typedCount);
  ctx.fillStyle = '#e8eaed';
  ctx.font = '400 22px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  const textX = boxX + 60;
  const textY = boxY + boxH / 2 + 1;
  ctx.fillText(visibleText, textX, textY);

  if (state.cursorOn) {
    const tw = ctx.measureText(visibleText).width;
    ctx.fillStyle = state.accentHex;
    ctx.fillRect(textX + tw + 3, boxY + 15, 2.5, 28);
  }

  // Search Suggestions / Top Portfolio Result Card (smooth fade + glide + click ripple)
  if (state.resultReveal > 0.01) {
    const cardX = boxX + 8;
    const cardY = boxY + boxH + 22 + (1 - state.resultReveal) * 18;
    const cardW = boxW - 16;
    const cardH = 148;
    const isClicked = state.clickPulse > 0.05;

    ctx.save();
    ctx.globalAlpha = Math.min(1, Math.max(0, state.resultReveal));

    ctx.fillStyle = isClicked ? `rgba(${state.accentRgb}, 0.14)` : '#26282c';
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 16);
    ctx.fill();
    ctx.strokeStyle = isClicked ? state.accentHex : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = isClicked ? 2.4 : 1.2;
    ctx.stroke();

    // Result badge + URL breadcrumb
    ctx.fillStyle = state.accentHex;
    ctx.beginPath();
    ctx.arc(cardX + 32, cardY + 34, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = state.accentContrast;
    ctx.font = '700 11.5px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.badgeInitials, cardX + 32, cardY + 35);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#9aa0a6';
    ctx.font = '400 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(state.domainLabel, cardX + 54, cardY + 34);

    // Search Result Link Title
    ctx.fillStyle = isClicked ? state.accentHex : '#8ab4f8';
    ctx.font = '600 23px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(state.titleLabel, cardX + 24, cardY + 76);

    // Snippet line
    ctx.fillStyle = '#bdc1c6';
    ctx.font = '400 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      'Full Stack Developer — React, TypeScript, Node.js, PostgreSQL & 3D Web.',
      cardX + 24,
      cardY + 114
    );

    // Smooth mouse pointer gliding in to click the link + click ripple
    if (state.pointerProgress > 0.01) {
      const targetX = cardX + 360;
      const targetY = cardY + 76;
      const startX = cardX + cardW - 20;
      const startY = cardY + cardH + 40;
      const p = Math.min(1, Math.max(0, state.pointerProgress));
      const easedP = 1 - Math.pow(1 - p, 3);
      const px = startX + (targetX - startX) * easedP;
      const py = startY + (targetY - startY) * easedP;

      if (state.clickPulse > 0.02) {
        const rippleR = 8 + state.clickPulse * 34;
        ctx.strokeStyle = `rgba(${state.accentRgb}, ${(1 - state.clickPulse) * 0.9})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(targetX, targetY, rippleR, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py + 24);
      ctx.lineTo(px + 7, py + 19);
      ctx.lineTo(px + 13, py + 28);
      ctx.lineTo(px + 17, py + 26);
      ctx.lineTo(px + 11, py + 17);
      ctx.lineTo(px + 19, py + 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}
