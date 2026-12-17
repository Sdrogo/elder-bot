import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * The panel's look as one system (issue #119, AC13): every colour, radius and breakpoint in the
 * panel's CSS comes from the tokens in panel.css `:root`, documented in context/ui-context.md.
 * The exceptions are the ones that file lists, with their reason.
 */

const FILES = ['panel.css', 'wizard.css', 'roll.css'] as const;
const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const css = (file: string): string => read(`../panel/${file}`);
const uiContext = read('../context/ui-context.md');

interface Declaration {
  file: string;
  line: number;
  /** The selectors and at-rules around it, outermost first. */
  context: string[];
  property: string;
  value: string;
}

/**
 * A small CSS reader: enough for the panel's own files (no strings with braces in them). Comments
 * become spaces so line numbers stay right.
 */
function declarations(file: string, source: string): Declaration[] {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  const out: Declaration[] = [];
  const stack: string[] = [];
  let buffer = '';
  let line = 1;
  let start = 1;
  for (const ch of text) {
    if (ch === '{') {
      stack.push(buffer.trim().replace(/\s+/g, ' '));
      buffer = '';
    } else if (ch === '}' || ch === ';') {
      const body = buffer.trim();
      const colon = body.indexOf(':');
      if (body && colon > 0 && stack.length) {
        out.push({
          file,
          line: start,
          context: [...stack],
          property: body.slice(0, colon).trim(),
          value: body.slice(colon + 1).trim(),
        });
      }
      if (ch === '}') stack.pop();
      buffer = '';
    } else {
      if (!buffer.trim() && ch.trim()) start = line;
      buffer += ch;
    }
    if (ch === '\n') line++;
  }
  return out;
}

const all = FILES.flatMap((file) => declarations(file, css(file)));
const where = (d: Declaration) => `${d.file}:${d.line} ${d.context.join(' > ')} { ${d.property} }`;

/** The rows of the markdown table that follows `heading` in ui-context.md. */
function tableAfter(heading: string): string[][] {
  const from = uiContext.indexOf(heading);
  if (from < 0) throw new Error(`ui-context.md has no "${heading}"`);
  const rows: string[][] = [];
  for (const line of uiContext
    .slice(from + heading.length)
    .split('\n')
    .slice(1)) {
    if (line.startsWith('#')) break;
    if (!line.startsWith('|') || /^\|\s*-/.test(line)) continue;
    rows.push(
      line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim()),
    );
  }
  return rows.slice(1); // the header row
}
const code = (cell: string) => /^`([^`]+)`$/.exec(cell)?.[1];

/** The selectors ui-context.md allows to keep a colour written by hand, with their reason. */
const exceptions = tableAfter('### Colours written by hand on purpose').map(([selector, why]) => ({
  selector: code(selector ?? ''),
  why,
}));

/** A colour written by hand: hex, rgb()/hsl() or a named colour. */
const LITERAL_COLOUR =
  /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(|(?<![-\w])(?:white|black|red|green|blue|gr[ae]y|pink|gold|silver|orange|yellow|purple)\b/i;

const insideRoot = (d: Declaration) => d.context.some((c) => c === ':root');

describe('panel CSS: colours (AC13)', () => {
  it('has no colour written by hand outside :root, except the ones ui-context.md lists', () => {
    const allowed = new Set(exceptions.map((e) => e.selector));
    const found = all
      .filter((d) => !insideRoot(d) && LITERAL_COLOUR.test(d.value))
      .filter((d) => !allowed.has(d.context.at(-1)))
      .map((d) => `${where(d)}: ${d.value}`);
    expect(found).toEqual([]);
  });

  it('lists each exception with a reason, and only selectors that still exist', () => {
    expect(exceptions.length).toBeGreaterThan(0);
    for (const e of exceptions) {
      expect(e.selector, 'a selector in backticks').toBeTruthy();
      expect(e.why?.length ?? 0, `a reason for ${e.selector}`).toBeGreaterThan(20);
      const used = all.some(
        (d) => d.context.at(-1) === e.selector && LITERAL_COLOUR.test(d.value) && !insideRoot(d),
      );
      expect(used, `${e.selector} still writes a colour by hand`).toBe(true);
    }
  });

  it('documents every token of :root in ui-context.md, with the same value', () => {
    const root = new Map(
      all
        .filter((d) => d.file === 'panel.css' && insideRoot(d) && d.property.startsWith('--'))
        .map((d) => [d.property, d.value]),
    );
    const documented = new Map(
      tableAfter('## 2. Web panel (`panel/`)')
        .map(([name, value]) => [code(name ?? ''), code(value ?? '')] as const)
        .filter((row): row is readonly [string, string] => Boolean(row[0] && row[1])),
    );
    expect(Object.fromEntries(documented)).toEqual(Object.fromEntries(root));
    // The tokens the design handoff asked for (design/119-pannello-telefono/HANDOFF.md).
    for (const token of [
      '--blood-text',
      '--field',
      '--raise',
      '--ok',
      '--ok-text',
      '--warn',
      '--warn-soft',
      '--live',
      '--health',
      '--will',
      '--vitae',
      '--human',
      '--r-sm',
      '--r-md',
      '--r-lg',
      '--r-pill',
      '--s1',
      '--s6',
      '--tap',
      '--tap-step',
      '--nav-h',
    ]) {
      expect(root.has(token), token).toBe(true);
    }
  });

  it('keeps :root to panel.css: the other files only use the tokens', () => {
    expect(all.filter((d) => d.file !== 'panel.css' && insideRoot(d)).map(where)).toEqual([]);
  });
});

describe('panel CSS: radii and breakpoints (AC13)', () => {
  it('uses only the radius scale: --r-sm/md/lg/pill, 50% and 0', () => {
    const ok = /^(?:var\(--r-(?:sm|md|lg|pill)\)|50%|0)$/;
    const found = all
      .filter((d) => d.property === 'border-radius' && !insideRoot(d))
      .filter((d) => !d.value.split(/\s+/).every((part) => ok.test(part)))
      .map((d) => `${where(d)}: ${d.value}`);
    expect(found).toEqual([]);
  });

  it('defines the radius tokens as 6, 8, 10 and 999 px', () => {
    const root = all.filter((d) => insideRoot(d));
    const value = (name: string) => root.find((d) => d.property === name)?.value;
    expect([value('--r-sm'), value('--r-md'), value('--r-lg'), value('--r-pill')]).toEqual([
      '6px',
      '8px',
      '10px',
      '999px',
    ]);
  });

  it('uses only the breakpoints of ui-context.md: 520, 760, 900 and 1279/1280 px', () => {
    const found: string[] = [];
    for (const file of FILES) {
      for (const [query] of css(file).matchAll(/@media[^{]+/g)) {
        for (const [, kind, px] of query.matchAll(/(max|min)-width:\s*(\d+)px/g)) {
          const allowed = kind === 'max' ? ['520', '760', '900', '1279'] : ['1280'];
          if (!allowed.includes(px!)) found.push(`${file}: ${query.trim()}`);
        }
      }
    }
    expect(found).toEqual([]);
  });

  it('puts the bottom nav and the phone touch targets at 760 px', () => {
    const nav = all.find(
      (d) => d.context.at(-1) === '.main-nav' && d.property === 'position' && d.value === 'fixed',
    );
    expect(nav?.context[0]).toBe('@media (max-width: 760px)');
    const tap = all.filter(
      (d) => d.context[0] === '@media (max-width: 760px)' && d.value.includes('var(--tap'),
    );
    expect(tap.length).toBeGreaterThan(0);
  });

  it('gives the layer name in the Editor and «Apri Ex Libris» a --tap target up to 760 px', () => {
    // The «Seleziona: …» label of a layer row and the link of the Ex Libris form were 24 px tall.
    const at = (selector: string, property: string) =>
      all.find(
        (d) =>
          d.file === 'panel.css' &&
          d.context[0] === '@media (max-width: 760px)' &&
          d.context.at(-1) === selector &&
          d.property === property,
      )?.value;
    expect(at('.frow .nm', 'min-height')).toBe('var(--tap)');
    const site = all.filter((d) => d.file === 'panel.css' && d.context.at(-1) === '.ex-site');
    expect(Object.fromEntries(site.map((d) => [d.property, d.value]))).toMatchObject({
      display: 'inline-flex',
      'min-height': 'var(--tap)',
    });
  });

  it('lets a busy control keep the tap: no pointer-events: none on [aria-busy] (AC8)', () => {
    // With pointer-events: none a second tap fell through to the container and the focus went to
    // <body>; ui.js swallows the click on a busy control instead.
    const through = all.filter(
      (d) => /aria-busy/.test(d.context.at(-1)!) && d.property === 'pointer-events',
    );
    expect(through.map(where)).toEqual([]);
  });

  it('keeps − and + at --tap-step on a phone: no later rule shrinks them back', () => {
    // Same selector, same specificity: the last declaration in panel.css that applies up to
    // 760 px wins. Rules under "not (max-width: 760px)" don't apply on a phone.
    const phone = (d: Declaration) =>
      d.file === 'panel.css' &&
      d.context.slice(0, -1).every((c) => c === '@media (max-width: 760px)');
    const won: Record<string, string> = {};
    for (const selector of ['.tracker button', '.stepper button']) {
      for (const property of ['width', 'height', 'min-height']) {
        const last = all
          .filter((d) => phone(d) && d.property === property)
          .filter((d) =>
            d.context
              .at(-1)!
              .split(',')
              .some((s) => s.trim() === selector),
          )
          .at(-1);
        won[`${selector} ${property}`] = last?.value ?? 'none';
      }
    }
    expect(won).toEqual({
      '.tracker button width': 'var(--tap-step)',
      '.tracker button height': 'var(--tap-step)',
      '.tracker button min-height': 'var(--tap-step)',
      '.stepper button width': 'var(--tap-step)',
      '.stepper button height': 'var(--tap-step)',
      '.stepper button min-height': 'var(--tap-step)',
    });
  });
});

describe('panel CSS: one component set (AC12)', () => {
  it('styles .small once, in panel.css, for button, .button and .btn alike', () => {
    const small = all
      .filter((d) => /(?:^|[\s,(])(?:button|\.button|\.btn)\)?\.small\b/.test(d.context.at(-1)!))
      .filter((d) => !d.context[0]!.startsWith('@media'));
    expect([...new Set(small.map((d) => `${d.file} ${d.context.at(-1)}`))]).toEqual([
      'panel.css :is(button, .button, .btn).small',
    ]);
  });

  it('keeps details.more for the ⋯ menu only: the wizard folds with details.explain', () => {
    expect(
      all.filter((d) => d.file !== 'panel.css' && /details\.more/.test(d.context.join(' '))),
    ).toEqual([]);
    expect(read('../panel/wizarddom.js')).toContain("el('details', 'explain')");
  });

  it('has one focus ring for every control', () => {
    const ring = all.filter((d) => d.context.at(-1) === ':focus-visible');
    expect(ring.map((d) => `${d.property}: ${d.value}`)).toEqual([
      'outline: 2px solid var(--text)',
      'outline-offset: 2px',
    ]);
  });

  it('leaves the outline to the focus ring: no control replaces it with its own', () => {
    // A rule like `.die.pickable { outline: … }` is more specific than :focus-visible and hides
    // the ring on that control. The overlap box of the layout editor is a div, never focused.
    const own = all.filter(
      (d) =>
        d.property.startsWith('outline') &&
        d.context.at(-1) !== ':focus-visible' &&
        d.context.at(-1) !== '.cell-box.overlap',
    );
    expect(own.map(where)).toEqual([]);
  });
});

describe('Hunger pill (AC15)', () => {
  // The levels themselves are hungerLevel() in panel/ui.js (tests/panelUi.test.ts).
  it('has a look for each level, and no fixed colour for Hunger itself', () => {
    const hunger = all.filter((d) => d.context.at(-1)?.startsWith('.hunger'));
    const colour = (selector: string) =>
      hunger.find((d) => d.context.at(-1) === selector && d.property === 'color')?.value;
    expect(colour('.hunger')).toBe('var(--quiet)');
    expect(colour(".hunger[data-level='low']")).toBe('var(--blood-text)');
    expect(colour(".hunger[data-level='high']")).toBe('var(--on-accent)');
  });
});
