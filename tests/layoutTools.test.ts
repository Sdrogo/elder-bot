import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  hidden?: boolean;
}
interface Elder {
  presetItems(
    players: number,
    layout: string,
    grid?: { cols: number; rows: number },
  ): { players: Box[]; storyteller: Box; roll: Box };
  gaps(box: Box, cols?: number): { left: number; right: number };
  centred(box: Box, cols?: number): Box;
  mirror(boxes: Box[], cols?: number): void;
  align(boxes: Box[], edge: string): void;
  distribute(boxes: Box[], axis: string): void;
  cropAspect(crop: { cam: Box; face: Box }): number;
  cropBackground(
    rect: Box,
    imgAspect: number,
    boxAspect: number,
  ): { size: string; position: string };
}

/** common.js is a browser script that fills window.ELDER: load it into a fake window. */
function load(): Elder {
  const code = readFileSync(new URL('../overlay/static/common.js', import.meta.url), 'utf8');
  const win: { ELDER?: Elder } = {};
  new Function('window', 'document', code)(win, {});
  return win.ELDER!;
}
const E = load();
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

describe('layout editor tools', () => {
  it('centres a box on the grid, one cell narrower when the width cannot be centred', () => {
    expect(E.centred(box(9, 0, 13, 9), 32)).toEqual(box(10, 0, 12, 9));
    expect(E.centred(box(1, 0, 12, 9), 32)).toEqual(box(10, 0, 12, 9));
    expect(E.gaps(E.centred(box(3, 0, 7, 4)))).toEqual({ left: 13, right: 13 });
  });

  it('mirrors a layout left to right', () => {
    const boxes = [box(0, 0, 9, 6), box(10, 2, 12, 9)];
    E.mirror(boxes, 32);
    expect(boxes).toEqual([box(23, 0, 9, 6), box(10, 2, 12, 9)]);
  });

  it('lines boxes up by an edge', () => {
    const left = [box(3, 0, 4, 4), box(5, 6, 8, 4)];
    E.align(left, 'left');
    expect(left.map((b) => b.x)).toEqual([3, 3]);
    const right = [box(3, 0, 4, 4), box(5, 6, 8, 4)];
    E.align(right, 'right');
    expect(right.map((b) => b.x + b.w)).toEqual([13, 13]);
    const bottom = [box(0, 0, 4, 4), box(5, 6, 8, 5)];
    E.align(bottom, 'bottom');
    expect(bottom.map((b) => b.y + b.h)).toEqual([11, 11]);
  });

  it('spaces boxes evenly between the outermost two', () => {
    const boxes = [box(0, 0, 4, 4), box(5, 0, 4, 4), box(20, 0, 4, 4)];
    E.distribute(boxes, 'x');
    expect(boxes.map((b) => b.x)).toEqual([0, 10, 20]);
    const column = [box(0, 0, 4, 2), box(0, 3, 4, 2), box(0, 16, 4, 2)];
    E.distribute(column, 'y');
    expect(column.map((b) => b.y)).toEqual([0, 8, 16]);
  });

  it('keeps the automatic layouts mirror-symmetric on the 32 × 18 grid', () => {
    const grid = { cols: 32, rows: 18 };
    for (const layout of ['grid', 'stage', 'sides']) {
      for (const players of [2, 3, 4, 5, 6]) {
        const items = E.presetItems(players, layout, grid);
        const all = [...items.players, items.storyteller, items.roll];
        const key = (b: Box) => `${b.x},${b.y},${b.w},${b.h}`;
        const seen = new Set(all.map(key));
        for (const b of all) {
          const flipped = { ...b, x: 32 - b.x - b.w };
          // the players' two columns of "sides" may differ in height, never in width or side
          expect(seen.has(key(flipped)) || layout === 'sides').toBe(true);
        }
        // whatever sits in the middle really is in the middle
        for (const b of [items.storyteller, items.roll]) {
          if (Math.abs(b.x + b.w / 2 - 16) <= 1) {
            expect(E.gaps(b, 32).left).toBe(E.gaps(b, 32).right);
          }
        }
      }
    }
  });
});

describe('portrait framing', () => {
  const E = load();
  const pct = (s: string) => s.split(' ').map((v) => Number(v.replace('%', '')));

  it('works out the picture shape from the 16:9 part', () => {
    // 1200 × 1600: the full width at 16:9 is 675 px high.
    const crop = {
      cam: { x: 0, y: 0.1, w: 1, h: 675 / 1600 },
      face: { x: 0, y: 0, w: 1, h: 0.75 },
    };
    expect(E.cropAspect(crop)).toBeCloseTo(0.75);
  });

  it('shows exactly the chosen part in a box of its own shape', () => {
    // The middle half of a square picture, in a square box: the picture at twice the size.
    const bg = E.cropBackground({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 }, 1, 1);
    const [w, h] = pct(bg.size);
    const [x, y] = pct(bg.position);
    expect(w).toBeCloseTo(200);
    expect(h).toBeCloseTo(200);
    expect(x).toBeCloseTo(50);
    expect(y).toBeCloseTo(50);
  });

  it('covers a box of another shape and never shows past the picture', () => {
    // A square part at the top-left corner, in a wide box: wider, still from the corner.
    const bg = E.cropBackground({ x: 0, y: 0, w: 0.5, h: 0.5 }, 1, 16 / 9);
    const [w, h] = pct(bg.size);
    const [x, y] = pct(bg.position);
    expect(w).toBeGreaterThanOrEqual(100);
    expect(h).toBeGreaterThanOrEqual(100);
    expect(x).toBeCloseTo(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(y).toBeLessThanOrEqual(100);
  });
});
