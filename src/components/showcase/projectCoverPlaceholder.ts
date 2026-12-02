function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Generates a crisp 16:10 (1280x800) inline SVG data URI placeholder
 * matching the dark #0a0a0a + #FF6A00 + italic serif portfolio aesthetic.
 */
export function createProjectPlaceholderSvgDataUri(
  title: string,
  category = 'Full-Stack Project',
  tech: string[] = []
): string {
  const words = title.trim().split(/\s+/);
  const lead = words.length > 1 ? words.slice(0, -1).join(' ') : title;
  const accentWord = words.length > 1 ? words[words.length - 1] : '';
  const chips = tech.slice(0, 4);

  const chipMarkup = chips
    .map((label, idx) => {
      const x = 96 + idx * 172;
      return `
        <rect x="${x}" y="610" width="156" height="44" rx="22" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.14)" />
        <text x="${x + 78}" y="638" text-anchor="middle" fill="#E4E4E7" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="18">${escapeXml(label.slice(0, 13))}</text>
      `;
    })
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800">
    <defs>
      <radialGradient id="glow" cx="76%" cy="24%" r="55%">
        <stop offset="0%" stop-color="#FF6A00" stop-opacity="0.28" />
        <stop offset="55%" stop-color="#FF6A00" stop-opacity="0.06" />
        <stop offset="100%" stop-color="#0A0A0A" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0D0D11" />
        <stop offset="100%" stop-color="#070709" />
      </linearGradient>
    </defs>
    <rect width="1280" height="800" fill="url(#bg)" />
    <rect width="1280" height="800" fill="url(#glow)" />
    <rect x="44" y="44" width="1192" height="712" rx="28" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="2" />
    <circle cx="106" cy="116" r="6" fill="#FF6A00" />
    <text x="128" y="123" fill="#FF7A1A" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="20" letter-spacing="4">${escapeXml(category.toUpperCase())}</text>
    <text x="96" y="340" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="64">${escapeXml(lead)}</text>
    ${
      accentWord
        ? `<text x="96" y="425" fill="#FF6A00" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="70">${escapeXml(accentWord)}</text>`
        : ''
    }
    <line x1="96" y1="540" x2="1184" y2="540" stroke="rgba(255,255,255,0.1)" stroke-width="1.5" />
    ${chipMarkup}
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
