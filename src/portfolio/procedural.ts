import type { PortfolioItem } from './data';

interface CardAccent {
  hueA: string;
  hueB: string;
  motif: 'horizon' | 'cinema' | 'biometric' | 'portrait' | 'toon' | 'insert' | 'relight' | 'loc' | 'vox' | 'vfx';
}

const CARD_ACCENTS: CardAccent[] = [
  { hueA: '#4e7cff', hueB: '#90f2e6', motif: 'horizon' },
  { hueA: '#ff6c5c', hueB: '#ffd48a', motif: 'cinema' },
  { hueA: '#64d2ff', hueB: '#b99cff', motif: 'biometric' },
  { hueA: '#b47aff', hueB: '#ff8fb8', motif: 'portrait' },
  { hueA: '#ff9a52', hueB: '#7af0c9', motif: 'toon' },
  { hueA: '#70a4ff', hueB: '#e39eff', motif: 'insert' },
  { hueA: '#ff6b9e', hueB: '#6be5ff', motif: 'relight' },
  { hueA: '#64f0b8', hueB: '#5b8dff', motif: 'loc' },
  { hueA: '#9f8cff', hueB: '#73f0df', motif: 'vox' },
  { hueA: '#ff7a66', hueB: '#9d7bff', motif: 'vfx' },
];

const cachedDataUrls = new Map<number, string>();

/**
 * Generates a high-contrast dark procedural canvas texture with the card's code,
 * subtle cyber grid, cinema framing marks, and distinct visual motif.
 */
export function createProceduralCardCanvas(item: PortfolioItem, width = 680, height = 1000): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const accent = CARD_ACCENTS[item.index % CARD_ACCENTS.length];

  // Deep dark cinema base
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#0d0c14');
  bg.addColorStop(0.52, '#151320');
  bg.addColorStop(1, '#0b0a10');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Atmospheric radial light pools
  const glow1 = ctx.createRadialGradient(
    width * 0.28,
    height * 0.34,
    width * 0.04,
    width * 0.28,
    height * 0.34,
    width * 0.72,
  );
  glow1.addColorStop(0, `${accent.hueA}44`);
  glow1.addColorStop(0.55, `${accent.hueA}14`);
  glow1.addColorStop(1, 'rgba(15,14,20,0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, width, height);

  const glow2 = ctx.createRadialGradient(
    width * 0.76,
    height * 0.68,
    width * 0.02,
    width * 0.76,
    height * 0.68,
    width * 0.65,
  );
  glow2.addColorStop(0, `${accent.hueB}38`);
  glow2.addColorStop(0.6, `${accent.hueB}0f`);
  glow2.addColorStop(1, 'rgba(15,14,20,0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, width, height);

  // Subtle cyber grid
  ctx.save();
  ctx.strokeStyle = 'rgba(231, 228, 238, 0.065)';
  ctx.lineWidth = 1;
  const step = Math.round(width / 10);
  for (let x = step; x < width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, height);
    ctx.stroke();
  }
  for (let y = step; y < height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(width, y + 0.5);
    ctx.stroke();
  }
  ctx.restore();

  // Bespoke central generative graphic per card
  ctx.save();
  const cx = width * 0.5;
  const cy = height * 0.45;
  ctx.strokeStyle = `${accent.hueB}88`;
  ctx.lineWidth = 1.6;

  if (accent.motif === 'horizon' || accent.motif === 'loc') {
    // Perspective altitude rings & horizon lines
    for (let i = 0; i < 6; i++) {
      const r = width * (0.12 + i * 0.068);
      ctx.beginPath();
      ctx.ellipse(cx, cy + i * 18, r, r * 0.34, -0.14, 0, Math.PI * 2);
      ctx.globalAlpha = 0.55 - i * 0.07;
      ctx.stroke();
    }
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(width * 0.14, cy);
    ctx.lineTo(width * 0.86, cy);
    ctx.stroke();
  } else if (accent.motif === 'cinema' || accent.motif === 'insert') {
    // Anamorphic frame nested brackets & lens aperture
    const frames = [0.68, 0.52, 0.36];
    frames.forEach((f, idx) => {
      const fw = width * f;
      const fh = fw * 0.62;
      ctx.globalAlpha = 0.55 - idx * 0.12;
      ctx.strokeRect(cx - fw * 0.5, cy - fh * 0.5, fw, fh);
    });
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(cx, cy, width * 0.11, 0, Math.PI * 2);
    ctx.stroke();
  } else if (accent.motif === 'biometric' || accent.motif === 'portrait') {
    // Wireframe tracking reticle & face/body mesh curves
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.ellipse(cx, cy, width * 0.22, height * 0.19, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = -3; i <= 3; i++) {
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.moveTo(cx - width * 0.26, cy + i * 28);
      ctx.lineTo(cx + width * 0.26, cy + i * 28);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = accent.hueA;
    ctx.beginPath();
    ctx.moveTo(cx, cy - height * 0.24);
    ctx.lineTo(cx, cy + height * 0.24);
    ctx.stroke();
  } else if (accent.motif === 'vox') {
    // Waveform bars
    const bars = 27;
    const barW = (width * 0.68) / bars;
    for (let i = 0; i < bars; i++) {
      const t = i / (bars - 1);
      const amp = Math.sin(t * Math.PI) * (0.35 + 0.65 * Math.abs(Math.sin(i * 1.45)));
      const bh = height * 0.24 * amp;
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = i % 2 === 0 ? accent.hueA : accent.hueB;
      ctx.fillRect(width * 0.16 + i * barW, cy - bh * 0.5, barW * 0.45, bh);
    }
  } else {
    // Stylized orbital / VFX geometry
    for (let i = 0; i < 5; i++) {
      ctx.globalAlpha = 0.65 - i * 0.1;
      ctx.beginPath();
      ctx.arc(cx, cy, width * (0.1 + i * 0.065), i * 0.5, i * 0.5 + Math.PI * 1.45);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(cx - width * 0.24, cy - width * 0.24);
    ctx.lineTo(cx + width * 0.24, cy + width * 0.24);
    ctx.moveTo(cx + width * 0.24, cy - width * 0.24);
    ctx.lineTo(cx - width * 0.24, cy + width * 0.24);
    ctx.stroke();
  }
  ctx.restore();

  // Corner viewfinder registration ticks
  ctx.save();
  ctx.strokeStyle = 'rgba(231, 228, 238, 0.34)';
  ctx.lineWidth = 2;
  const pad = 34;
  const arm = 22;
  const corners: Array<[number, number, number, number]> = [
    [pad, pad, 1, 1],
    [width - pad, pad, -1, 1],
    [pad, height - pad, 1, -1],
    [width - pad, height - pad, -1, -1],
  ];
  for (const [x, y, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(x, y + sy * arm);
    ctx.lineTo(x, y);
    ctx.lineTo(x + sx * arm, y);
    ctx.stroke();
  }
  ctx.restore();

  // Top metadata strip (left-aligned inside safe zone so top-right UNMUTE button stays clear)
  ctx.save();
  ctx.fillStyle = 'rgba(231, 228, 238, 0.58)';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  const indexLabel = String(item.index + 1).padStart(2, '0');
  ctx.fillText(`${indexLabel} · LIVE WORK`, pad + 8, pad + 56);
  ctx.restore();

  // Bottom typographic title lockup (placed inside center-crop safe zone for curved outer cards)
  ctx.save();
  const bottomGrad = ctx.createLinearGradient(0, height * 0.56, 0, height);
  bottomGrad.addColorStop(0, 'rgba(15,14,20,0)');
  bottomGrad.addColorStop(1, 'rgba(15,14,20,0.94)');
  ctx.fillStyle = bottomGrad;
  ctx.fillRect(0, height * 0.56, width, height * 0.44);

  const safeBottom = Math.round(height * 0.82);

  // Subtle accent hairline
  ctx.fillStyle = accent.hueB;
  ctx.fillRect(pad + 8, safeBottom - 92, 64, 2);

  const titleFontSize = item.code.length > 13 ? 40 : item.code.length > 10 ? 48 : 54;
  ctx.fillStyle = '#e7e4ee';
  ctx.font = `500 ${titleFontSize}px "JetBrains Mono", monospace`;
  ctx.fillText(item.code, pad + 6, safeBottom - 30);

  ctx.fillStyle = 'rgba(231, 228, 238, 0.62)';
  ctx.font = '400 16px "JetBrains Mono", monospace';
  ctx.fillText(item.badge, pad + 8, safeBottom + 8);
  ctx.restore();

  return canvas;
}

export function getProceduralCardDataUrl(item: PortfolioItem): string {
  const existing = cachedDataUrls.get(item.index);
  if (existing) return existing;
  const canvas = createProceduralCardCanvas(item, 680, 1000);
  const url = canvas.toDataURL('image/jpeg', 0.9);
  cachedDataUrls.set(item.index, url);
  return url;
}
