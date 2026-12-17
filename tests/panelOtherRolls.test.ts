import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// #153: the other tests of the roll bar (Contest, Frenzy, Prolonged Task) are three visible
// buttons with an icon and a name, beside «Lancia»; there is no «⋯» any more.
const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');

describe('the other tests as visible buttons (#153)', () => {
  it('has no «⋯» menu in the roll bar any more', () => {
    const code = read('panel/roll.js');
    expect(code).not.toContain('roll-more-button');
    expect(code).not.toContain('roll-menu');
    expect(code).not.toContain("icon('dots')");
    expect(read('panel/roll.css')).not.toContain('.roll-menu');
  });

  it('draws Contest, Frenzy and Prolonged Task as buttons with an icon, a name and a label', () => {
    const code = read('panel/roll.js');
    expect(code).toContain("for (const kind of ['contest', 'frenzy', 'prolonged'])");
    expect(code).toContain("el('button', 'roll-other-button')");
    expect(code).toContain('icon(kind)');
    const dom = read('panel/rolldom.js');
    for (const kind of ['contest', 'frenzy', 'prolonged']) expect(dom).toContain(`${kind}: [`);
    const text = read('panel/rolltext.js');
    for (const [key, it, en] of [
      ['contest', 'Contrapposto', 'Contest'],
      ['frenzy', 'Frenzy', 'Frenzy'],
      ['prolonged', 'Prolonged Task', 'Prolonged Task'],
    ] as const) {
      expect(text).toContain(`'other.${key}': '${it}'`);
      expect(text).toContain(`'other.${key}': '${en}'`);
      // The label for screen readers starts with the name on screen (WCAG 2.5.3).
      expect(text).toMatch(new RegExp(`'otherLabel\\.${key}': '${it},`));
      expect(text).toMatch(new RegExp(`'otherLabel\\.${key}': '${en},`));
    }
  });

  it('makes each button at least 44 px tall', () => {
    const rule = /\.roll-other-button\s*\{([^}]*)\}/.exec(read('panel/roll.css'));
    expect(rule).not.toBeNull();
    const min = /min-height:\s*(\d+)px/.exec(rule![1]!);
    expect(Number(min?.[1])).toBeGreaterThanOrEqual(44);
  });
});
