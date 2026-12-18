import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * The music box at a bottom corner while the default roll box shows a roll or a Document (#134,
 * product owner's answer (b) on PR #166): it stays in its corner and narrows so it ends 0.6 cqw
 * before the roll box starts. `musicRoom` in overlay/static/common.js gives that width.
 */
interface Elder {
  musicRoom(width?: number): number;
}
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

function load(): Elder {
  const win: { ELDER?: Elder } = {};
  new Function('window', 'document', read('overlay/static/common.js'))(win, {});
  return win.ELDER!;
}
const E = load();

describe('the music box next to the roll box (#134)', () => {
  it('is as wide as the room between its 2 cqw margin and 0.6 cqw before the roll box', () => {
    // 1080p: the roll box starts at x 530; 530 - 38.4 - 11.52 = 480.08.
    expect(E.musicRoom(1920)).toBe(480);
    // 1440p: the roll box starts at x 707; 707 - 51.2 - 15.36 = 640.44.
    expect(E.musicRoom(2560)).toBe(640);
    expect(E.musicRoom()).toBe(480);
  });

  it('narrows at a bottom corner instead of going up', () => {
    const css = read('overlay/static/overlay.css');
    const js = read('overlay/static/frame.js');
    expect(css, 'the old raise is gone').not.toMatch(/\.np\.pos-b[lr]\.lift/);
    expect(js, 'the old raise is gone').not.toMatch(/--lift/);
    expect(css).toMatch(
      /\.np\.pos-bl\.beside,\s*\.np\.pos-br\.beside\s*\{\s*max-width:\s*var\(--room/,
    );
    expect(js).toMatch(/musicRoom\(stage\.width\)/);
  });
});
