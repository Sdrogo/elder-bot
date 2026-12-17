import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// #154: on the Scheda and on Tira a roll's summary is the plain OBS roll box: the overlay's own
// stylesheet, in a shadow root, and the same markup as frame.js renderRoll.
const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');

/** The body of a top-level function, from its name to the first line that is only `}`. */
function body(code: string, name: string): string {
  const start = code.search(new RegExp(`^(?:export )?function ${name}\\(`, 'm'));
  expect(start, name).toBeGreaterThan(-1);
  const end = code.indexOf('\n}\n', start);
  return code.slice(start, end);
}

/** The class names an el('tag', 'a b') call or an OUTCOME_CLASS-like map gives. */
const classesOf = (code: string) =>
  new Set(
    [...code.matchAll(/el\(\s*'[a-z]+',\s*[`']([^`'$]+)/g)].flatMap((m) =>
      m[1]!.trim().split(/\s+/),
    ),
  );

describe('the roll box of the Scheda and Tira (#154)', () => {
  it('draws the same parts as the OBS roll box, with the same classes', () => {
    const obs = classesOf(body(read('overlay/static/frame.js'), 'renderRoll'));
    const panel = classesOf(body(read('panel/rolldom.js'), 'obsBox'));
    for (const name of ['roll', 'rhead', 'what', 'diff', 'sides', 'side', 'who', 'dice', 'succ']) {
      expect(obs, `frame.js ${name}`).toContain(name);
    }
    for (const name of obs) expect(panel, name).toContain(name);
    // The dice are the overlay's (icons.js), the result colour the same classes on the box.
    expect(body(read('panel/rolldom.js'), 'obsBox')).toContain('window.ELDER.die');
    expect(read('panel/rolldom.js')).toContain(
      "{ win: 'win', critical: 'crit', fail: 'fail', bestial: 'beast' }",
    );
    expect(read('overlay/static/frame.js')).toContain(
      "{ win: 'win', critical: 'crit', fail: 'fail', bestial: 'beast' }",
    );
  });

  it('loads the overlay stylesheet the OBS page loads, same version, in a shadow root', () => {
    const version = /href="static\/overlay\.css\?v=(\d+)"/.exec(
      read('overlay/static/frame.html'),
    )![1];
    const dom = read('panel/rolldom.js');
    expect(dom).toContain(`'/overlay/static/overlay.css?v=${version}'`);
    expect(dom).toContain("attachShadow({ mode: 'open' })");
    // No frame theme in the panel: frames.js (ornaments, textures) is not loaded there.
    for (const page of ['scheda.html', 'tira.html']) {
      expect(read(`panel/${page}`), page).not.toContain('frames.js');
    }
  });

  it('loads the overlay dice (common.js and icons.js) before the module on both pages', () => {
    for (const page of ['scheda.html', 'tira.html']) {
      const html = read(`panel/${page}`);
      const common = html.indexOf('<script src="/overlay/static/common.js?v=');
      const icons = html.indexOf('<script src="/overlay/static/icons.js?v=');
      const module = html.indexOf('<script type="module"');
      expect(common, page).toBeGreaterThan(-1);
      expect(icons, page).toBeGreaterThan(common);
      expect(module, page).toBeGreaterThan(icons);
    }
  });

  it('uses the box for the result under the bar, the other tests and every history entry', () => {
    expect(read('panel/roll.js')).toMatch(/obsBox\(/);
    expect(read('panel/history.js')).toMatch(/obsBox\(/);
    // The old drawings are gone.
    expect(read('panel/history.js')).not.toContain("'roll-dice'");
    expect(read('panel/roll.js')).not.toContain('roll-result-head');
  });

  it('lets the result and the roll name wrap in the panel box, never cut (QA on #155)', () => {
    // A Contest against a long NPC name ('Vince Maximilian von Ravensberg-Adlerstein il Vecchio')
    // was cut mid-word at the box edge; the overlay keeps one line, the panel box wraps.
    // Through parts: the panel's CSP (style-src 'self') refuses an inline <style> in the shadow.
    const box = body(read('panel/rolldom.js'), 'obsBox');
    expect(box).toMatch(/what\.setAttribute\('part', 'what'\)/);
    expect(box).toMatch(/word\.setAttribute\('part', 'outcome'\)/);
    expect(read('panel/roll.css')).toMatch(
      /\.obs-roll::part\(what\),\s*\.obs-roll::part\(outcome\)\s*\{[^}]*white-space:\s*normal/,
    );
    // The overlay's own one-line rule stays as it is.
    expect(read('overlay/static/overlay.css')).toMatch(/\.outcome \{[^}]*white-space: nowrap/);
  });

  it('keeps the box inside the width: never wider than the bar, so no sideways scroll', () => {
    const css = read('panel/roll.css');
    expect(css).toMatch(/\.obs-roll\s*\{[^}]*overflow:\s*hidden/);
    expect(css).toMatch(/\.obs-roll::part\(slot\)\s*\{[^}]*width:\s*var\(--obs-w\)/);
  });
});
