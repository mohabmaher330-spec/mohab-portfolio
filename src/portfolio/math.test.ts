import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cardPt,
  computeGridRect,
  findCenterCard,
  generateScrambleCode,
  getStripMetrics,
  hitTestCard,
  ITEM_COUNT,
  stepGridMorph,
  stepInertia,
  TOTAL_SLOTS,
  wrapStripX,
  type CardSlotState,
} from './math';

test('wrapStripX loops seamlessly across 30 slots without gaps', () => {
  const { pitchFrac } = getStripMetrics(1440);
  const span = TOTAL_SLOTS * pitchFrac;
  const half = span * 0.5;

  for (let i = 0; i < TOTAL_SLOTS; i++) {
    const x = wrapStripX(i, 12.345, pitchFrac, TOTAL_SLOTS);
    assert.ok(x >= -half - 1e-9 && x < half + 1e-9, `x=${x} out of wrap bounds`);
  }

  // Advancing pos by exactly one pitch shifts slot 1 to where slot 0 was
  const x0Before = wrapStripX(0, 0, pitchFrac, TOTAL_SLOTS);
  const x1After = wrapStripX(1, pitchFrac, pitchFrac, TOTAL_SLOTS);
  assert.ok(Math.abs(x0Before - x1After) < 1e-9);
});

test('cardPt implements smile band: center card is tallest and outer cards step shorter', () => {
  const W = 1440;
  const H = 900;
  const dummyGrid = computeGridRect(0, W, H);

  const centerTop = cardPt(0, dummyGrid, 0, 0.5, 0, 1, W, H);
  const centerBot = cardPt(0, dummyGrid, 0, 0.5, 1, 1, W, H);
  const centerHeight = centerBot.y - centerTop.y;

  const outerTop = cardPt(0.45, dummyGrid, 0, 0.5, 0, 1, W, H);
  const outerBot = cardPt(0.45, dummyGrid, 0, 0.5, 1, 1, W, H);
  const outerHeight = outerBot.y - outerTop.y;

  // Exact center heights from spec: topY = 0.217 H, botY = 0.659 H
  assert.ok(Math.abs(centerTop.y - 0.217 * H) < 0.5);
  assert.ok(Math.abs(centerBot.y - 0.659 * H) < 0.5);

  // Smile curve: outer top sits higher (smaller y), outer bottom sits much higher, outer height < center height
  assert.ok(outerTop.y < centerTop.y, 'outer top edge should curve upward');
  assert.ok(outerBot.y < centerBot.y, 'outer bottom edge should curve upward');
  assert.ok(outerHeight < centerHeight, 'outer cards must be shorter than center card');
});

test('cardPt mobile curve uses mobile top/bot bases', () => {
  const W = 390;
  const H = 844;
  const dummyGrid = computeGridRect(0, W, H);

  const centerTop = cardPt(0, dummyGrid, 0, 0.5, 0, 1, W, H);
  const centerBot = cardPt(0, dummyGrid, 0, 0.5, 1, 1, W, H);

  assert.ok(Math.abs(centerTop.y - 0.26 * H) < 0.5);
  assert.ok(Math.abs(centerBot.y - 0.60 * H) < 0.5);
});

test('computeGridRect creates non-overlapping 5x1 desktop and 3+2 mobile grids inside viewport', () => {
  assert.equal(ITEM_COUNT, 5);
  assert.equal(TOTAL_SLOTS, 30);
  for (const [W, H] of [
    [1440, 900],
    [390, 844],
  ]) {
    const rects = Array.from({ length: ITEM_COUNT }, (_, i) => computeGridRect(i, W, H));
    for (const r of rects) {
      assert.ok(r.cx - r.w * 0.5 > 0 && r.cx + r.w * 0.5 < W);
      assert.ok(r.cy - r.h * 0.5 > 0 && r.cy + r.h * 0.5 < H);
      assert.ok(Math.abs(r.w / r.h - 0.68) < 1e-4, 'grid cards should maintain 0.68 aspect ratio');
    }
    // Check pairwise non-overlap
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i];
        const b = rects[j];
        const overlapX = Math.abs(a.cx - b.cx) < (a.w + b.w) * 0.5 - 1;
        const overlapY = Math.abs(a.cy - b.cy) < (a.h + b.h) * 0.5 - 1;
        assert.equal(overlapX && overlapY, false, `cards ${i} and ${j} overlap at ${W}x${H}`);
      }
    }
  }
});

test('hitTestCard and findCenterCard accurately identify cards in strip and grid modes', () => {
  const W = 1440;
  const H = 900;
  const { pitchFrac } = getStripMetrics(W);
  const slots: CardSlotState[] = Array.from({ length: TOTAL_SLOTS }, (_, s) => ({
    slotIndex: s,
    itemIndex: s % ITEM_COUNT,
    uX: wrapStripX(s, 0, pitchFrac, TOTAL_SLOTS),
    scale: 1,
    gridRect: computeGridRect(s % ITEM_COUNT, W, H),
  }));

  const center = findCenterCard(slots);
  assert.equal(center.itemIndex, 0);

  // Hit center of card 0 in strip mode
  const hitStrip = hitTestCard(W * 0.5, H * 0.44, slots, 0, W, H);
  assert.ok(hitStrip !== null);
  assert.equal(hitStrip.itemIndex, 0);

  // Miss below strip (footer area)
  const missStrip = hitTestCard(W * 0.5, H * 0.9, slots, 0, W, H);
  assert.equal(missStrip, null);

  // Hit item 4 (3D TOON) in grid mode
  const rect4 = computeGridRect(4, W, H);
  const hitGrid = hitTestCard(rect4.cx, rect4.cy, slots, 1, W, H);
  assert.ok(hitGrid !== null);
  assert.equal(hitGrid.itemIndex, 4);
});

test('stepInertia and stepGridMorph converge smoothly toward target', () => {
  let pos = 0;
  for (let i = 0; i < 120; i++) {
    pos = stepInertia(pos, 1, 1 / 60);
  }
  assert.ok(pos > 0.99 && pos <= 1.0);

  let grid = 0;
  for (let i = 0; i < 60; i++) {
    grid = stepGridMorph(grid, 1, 1 / 60);
  }
  assert.ok(grid > 0.99 && grid <= 1.0);
});

test('generateScrambleCode follows 2-3 chars + space + 3-4 chars A-Z0-9 format', () => {
  const pattern = /^[A-Z0-9]{2,3} [A-Z0-9]{3,4}$/;
  for (let i = 0; i < 50; i++) {
    const code = generateScrambleCode();
    assert.match(code, pattern);
  }
});
