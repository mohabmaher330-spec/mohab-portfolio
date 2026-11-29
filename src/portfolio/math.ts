export const MOBILE_BREAKPOINT = 760;
export const ITEM_COUNT = 10;
export const STRIP_COPIES = 3;
export const TOTAL_SLOTS = ITEM_COUNT * STRIP_COPIES;

export interface StripMetrics {
  isMobile: boolean;
  cardWFrac: number;
  gapFrac: number;
  pitchFrac: number;
  cardW: number;
  gap: number;
  pitch: number;
}

export interface GridRect {
  /** Center X in CSS pixels */
  cx: number;
  /** Center Y in CSS pixels (top-down) */
  cy: number;
  /** Width in CSS pixels */
  w: number;
  /** Height in CSS pixels */
  h: number;
}

export interface CardSlotState {
  slotIndex: number;
  itemIndex: number;
  /** Card center X in viewport widths relative to center (0 = screen center) */
  uX: number;
  /** Hover scale factor (1.0 .. 1.015) */
  scale: number;
  /** Target rect in grid mode */
  gridRect: GridRect;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function getStripMetrics(W: number): StripMetrics {
  const isMobile = W < MOBILE_BREAKPOINT;
  // On desktop: CARD_W = 0.174 W, GAP = 0.0046 W, PITCH = 0.1786 W.
  // On narrow mobile screens (<760px), widen card fraction so posters keep legible proportions while preserving mobile smile curve constants.
  const cardWFrac = isMobile ? 0.36 : 0.174;
  const gapFrac = isMobile ? 0.018 : 0.0046;
  const pitchFrac = cardWFrac + gapFrac;
  return {
    isMobile,
    cardWFrac,
    gapFrac,
    pitchFrac,
    cardW: cardWFrac * W,
    gap: gapFrac * W,
    pitch: pitchFrac * W,
  };
}

/**
 * Wraps slot position infinitely into [-span/2, +span/2) in viewport-width units.
 */
export function wrapStripX(
  slotIndex: number,
  pos: number,
  pitchFrac: number,
  totalSlots: number = TOTAL_SLOTS,
): number {
  const span = totalSlots * pitchFrac;
  const half = span * 0.5;
  let x = slotIndex * pitchFrac - pos;
  x = ((((x + half) % span) + span) % span) - half;
  return x;
}

/**
 * Computes centered 5x2 grid rect on desktop (card width = 0.13 W, aspect = 0.68)
 * and a centered 2x5 grid rect on mobile (<760px) so all 10 cards remain tappable and unclipped.
 */
export function computeGridRect(itemIndex: number, W: number, H: number): GridRect {
  const isMobile = W < MOBILE_BREAKPOINT;
  const aspect = 0.68;

  if (!isMobile) {
    const cols = 5;
    const rows = 2;
    const col = itemIndex % cols;
    const row = Math.floor(itemIndex / cols);

    const maxCardH = (H * 0.66) / rows;
    const desiredW = 0.13 * W;
    const w = Math.min(desiredW, maxCardH * aspect);
    const h = w / aspect;
    const gapX = Math.max(12, 0.018 * W);
    const gapY = Math.max(26, 0.052 * H);

    const totalW = cols * w + (cols - 1) * gapX;
    const totalH = rows * h + (rows - 1) * gapY;
    const startX = (W - totalW) * 0.5;
    const startY = (H - totalH) * 0.5 + H * 0.01;

    return {
      cx: startX + col * (w + gapX) + w * 0.5,
      cy: startY + row * (h + gapY) + h * 0.5,
      w,
      h,
    };
  }

  // Mobile (<760px): 2 columns x 5 rows centered between nav and footer
  const cols = 2;
  const rows = 5;
  const col = itemIndex % cols;
  const row = Math.floor(itemIndex / cols);

  const availH = H * 0.72;
  const gapY = Math.max(20, H * 0.026);
  const gapX = Math.max(14, W * 0.05);
  const maxH = (availH - (rows - 1) * gapY) / rows;
  const maxW = (W * 0.82 - (cols - 1) * gapX) / cols;
  const w = Math.min(maxW, maxH * aspect);
  const h = w / aspect;

  const totalW = cols * w + (cols - 1) * gapX;
  const totalH = rows * h + (rows - 1) * gapY;
  const startX = (W - totalW) * 0.5;
  const startY = (H - totalH) * 0.5 + H * 0.01;

  return {
    cx: startX + col * (w + gapX) + w * 0.5,
    cy: startY + row * (h + gapY) + h * 0.5,
    w,
    h,
  };
}

/**
 * Exact CPU mirror of the card vertex shader.
 * u in [0, 1] left -> right, v in [0, 1] top -> bottom.
 * Returns CSS pixel coordinates (origin top-left).
 */
export function cardPt(
  uX: number,
  gridRect: GridRect,
  gridT: number,
  u: number,
  v: number,
  scale: number,
  W: number,
  H: number,
): { x: number; y: number } {
  const metrics = getStripMetrics(W);
  const topDistMul = metrics.isMobile ? 1.1 : 1.0;
  const botDistMul = metrics.isMobile ? 1.6 : 1.0;
  const topBase = metrics.isMobile ? 0.26 : 0.217;
  const botBase = metrics.isMobile ? 0.60 : 0.659;

  // Strip local coordinates around card center
  const localX = (u - 0.5) * metrics.cardW * scale;
  const stripX = W * 0.5 + uX * W + localX;
  const dxn = (stripX - W * 0.5) / W;

  const topY = H * (topBase - 0.03 * smoothstep(0.30, 0.45, Math.abs(dxn) * topDistMul));
  const botY = H * (botBase - 0.135 * smoothstep(0.12, 0.39, Math.abs(uX) * botDistMul));
  const midY = (topY + botY) * 0.5;
  const halfH = (botY - topY) * 0.5 * scale;
  const stripY = midY + (v - 0.5) * 2.0 * halfH;

  // Grid mode coordinates
  const gridX = gridRect.cx + (u - 0.5) * gridRect.w * scale;
  const gridY = gridRect.cy + (v - 0.5) * gridRect.h * scale;

  return {
    x: mix(stripX, gridX, gridT),
    y: mix(stripY, gridY, gridT),
  };
}

/**
 * Hit-tests a pointer coordinate against visible cards using the exact CPU curve mirror.
 */
export function hitTestCard(
  clientX: number,
  clientY: number,
  slots: CardSlotState[],
  gridT: number,
  W: number,
  H: number,
): CardSlotState | null {
  const isGridDominant = gridT > 0.5;

  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    if (isGridDominant && slot.slotIndex >= ITEM_COUNT) {
      continue;
    }
    if (!isGridDominant && Math.abs(slot.uX) > 0.72) {
      continue;
    }

    const tl = cardPt(slot.uX, slot.gridRect, gridT, 0, 0, slot.scale, W, H);
    const tr = cardPt(slot.uX, slot.gridRect, gridT, 1, 0, slot.scale, W, H);

    if (clientX < tl.x || clientX > tr.x) {
      continue;
    }

    const u = clamp((clientX - tl.x) / Math.max(1e-4, tr.x - tl.x), 0, 1);
    const topEdge = cardPt(slot.uX, slot.gridRect, gridT, u, 0, slot.scale, W, H);
    const botEdge = cardPt(slot.uX, slot.gridRect, gridT, u, 1, slot.scale, W, H);

    if (clientY >= topEdge.y && clientY <= botEdge.y) {
      return slot;
    }
  }
  return null;
}

/**
 * Finds the card slot closest to screen center (smallest |uX|).
 */
export function findCenterCard(slots: CardSlotState[]): { slotIndex: number; itemIndex: number } {
  let bestSlot = 0;
  let bestItem = 0;
  let bestDist = Infinity;

  for (let i = 0; i < slots.length; i++) {
    const d = Math.abs(slots[i].uX);
    if (d < bestDist) {
      bestDist = d;
      bestSlot = slots[i].slotIndex;
      bestItem = slots[i].itemIndex;
    }
  }

  return { slotIndex: bestSlot, itemIndex: bestItem };
}

/**
 * Frame-rate independent scroll inertia easing:
 * pos += (target - pos) * (1 - (1 - 0.12)^(dt * 30))
 */
export function stepInertia(pos: number, target: number, dtSeconds: number): number {
  const safeDt = clamp(dtSeconds, 0, 0.1);
  const alpha = 1 - Math.pow(1 - 0.12, safeDt * 30);
  return pos + (target - pos) * alpha;
}

/**
 * Frame-rate independent grid morph easing:
 * lerp factor = 1 - 0.88^(dt * 60)
 */
export function stepGridMorph(current: number, target: number, dtSeconds: number): number {
  const safeDt = clamp(dtSeconds, 0, 0.1);
  const alpha = 1 - Math.pow(0.88, safeDt * 60);
  return current + (target - current) * alpha;
}

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/**
 * Generates a random code: 2-3 chars + space + 3-4 chars from A-Z, 0-9.
 */
export function generateScrambleCode(rng: () => number = Math.random): string {
  const leftLen = rng() < 0.5 ? 2 : 3;
  const rightLen = rng() < 0.5 ? 3 : 4;
  let out = '';
  for (let i = 0; i < leftLen; i++) {
    out += SCRAMBLE_CHARS[Math.floor(rng() * SCRAMBLE_CHARS.length)];
  }
  out += ' ';
  for (let i = 0; i < rightLen; i++) {
    out += SCRAMBLE_CHARS[Math.floor(rng() * SCRAMBLE_CHARS.length)];
  }
  return out;
}
