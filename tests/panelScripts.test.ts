import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The home's code split by area (#125, AC8, AC9): classic scripts that share one global scope per
// page, in the order the page loads them. What a page loads is read from the page itself.
const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');

/** The classic scripts a page loads, as paths in the repository, in order. */
function scriptsOf(page: string): string[] {
  return [...read(`panel/${page}`).matchAll(/<script src="\/([^"?]+\.js)\?v=\d+" defer>/g)].map(
    (m) => (m[1]!.startsWith('overlay/') ? m[1]! : `panel/${m[1]}`),
  );
}

/** The names a script declares at its top level (Prettier puts them at the start of a line). */
const topLevel = (code: string) =>
  [...code.matchAll(/^(?:async\s+)?(?:function\*?|const|let|var|class)\s+([\w$]+)/gm)].map(
    (m) => m[1]!,
  );

/**
 * The code without its comments, so that a name in a comment does not count as a use, and without
 * spreads, so that `...name` reads as a use and `x.name` does not.
 */
const withoutComments = (code: string) =>
  code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replaceAll('...', ' ');

const HOME = [
  'panel/text.js',
  'panel/shared.js',
  'panel/personaggi.js',
  'panel/narratore.js',
  'panel/scena.js',
  'panel/inonda.js',
  'panel/impostazioni.js',
  'panel/cornici.js',
  'panel/start.js',
];

describe('the panel code split by area', () => {
  it('loads the areas on the home, in order, after the shared scripts they use', () => {
    const scripts = scriptsOf('index.html');
    expect(scripts.slice(-HOME.length)).toEqual(HOME);
    // boot.js first (it asks /api/me early); ui.js and toast.js before the code that uses them.
    expect(scripts[0]).toBe('panel/boot.js');
    for (const used of ['panel/ui.js', 'panel/toast.js', 'overlay/static/common.js']) {
      expect(scripts.indexOf(used), used).toBeLessThan(scripts.indexOf('panel/text.js'));
    }
  });

  // #142: the roll bar on Scheda and Tira says in the toast when it couldn't refresh.
  it('loads ui.js and toast.js on the pages with the roll bar', () => {
    for (const page of ['scheda.html', 'tira.html']) {
      expect(scriptsOf(page), page).toEqual(
        expect.arrayContaining(['panel/ui.js', 'panel/toast.js']),
      );
    }
  });

  // AC9: the login page has only its words and its own lines.
  it('gives the login page only the words and the login code', () => {
    expect(scriptsOf('login.html')).toEqual(['panel/text.js', 'panel/login.js']);
    // translatePage() draws a data-icon with icon() from shared.js, which the login page lacks.
    expect(read('panel/login.html')).not.toContain('data-icon');
    expect(read('panel/login.html')).not.toMatch(/type="module"/);
  });

  // Two classic scripts declaring the same top-level let or const stop the second one at load.
  it('declares every top-level name once in the scripts of a page', () => {
    for (const page of ['index.html', 'login.html']) {
      const names = scriptsOf(page).flatMap((file) => topLevel(read(file)).map((n) => [n, file]));
      const seen = new Map<string, string>();
      for (const [name, file] of names) {
        expect(seen.get(name!), `${page}: ${name} in ${file}`).toBeUndefined();
        seen.set(name!, file!);
      }
      expect(seen.size, page).toBeGreaterThan(page === 'index.html' ? 150 : 3);
    }
  });

  // ESLint sees each script alone and leaves top-level names unchecked (eslint.config.js).
  it('uses every top-level name of a page somewhere in its scripts', () => {
    for (const page of ['index.html', 'login.html']) {
      const files = scriptsOf(page).filter((file) => file.startsWith('panel/'));
      const code = files.map((file) => withoutComments(read(file))).join('\n');
      for (const file of files) {
        for (const name of topLevel(read(file))) {
          const uses = code.match(
            new RegExp(`(?<![\\w$.])${name.replace('$', '\\$')}(?![\\w$])`, 'g'),
          );
          expect(uses?.length ?? 0, `${page}: ${name} (${file})`).toBeGreaterThan(1);
        }
      }
    }
  });

  // The order of what happens at start is the page's: only the last script acts when it loads.
  it('acts at load only in start.js and login.js', () => {
    for (const file of HOME.filter((f) => f !== 'panel/start.js')) {
      for (const line of read(file).split('\n')) {
        if (!line || /^[\s})\]]/.test(line)) continue;
        expect(line, file).toMatch(/^(\/\/|\/\*|(async )?function[ *]|const |let |`)/);
      }
    }
  });

  // #168, AC3: the Ex Libris page and In onda draw the Document browser from one script, never a
  // copy. It declares nothing at the top, so it can share the home's one global scope.
  it('draws the Ex Libris browser from one shared script on both pages', () => {
    for (const [page, own] of [
      ['index.html', 'panel/inonda.js'],
      ['exlibris.html', 'panel/exlibris.js'],
    ] as const) {
      const scripts = scriptsOf(page);
      expect(scripts, page).toContain('panel/exbrowse.js');
      expect(scripts.indexOf('panel/exbrowse.js'), page).toBeLessThan(scripts.indexOf(own));
      for (const marker of ['/api/exlibris/rooms', 'documentItem', 'drawPreview', 'askPut']) {
        expect(read(own), `${own}: ${marker}`).not.toContain(marker);
      }
    }
    const shared = read('panel/exbrowse.js');
    expect(topLevel(shared)).toEqual([]);
    expect(shared).toContain('function browse(');
    expect(shared.split('\n').length).toBeLessThanOrEqual(1500);
  });

  // AC8: a file small enough to review; the one with TEXT may grow past it.
  it('keeps every file of the split under 1,500 lines', () => {
    for (const file of [...HOME, 'panel/login.js']) {
      const lines = read(file).split('\n').length - 1;
      if (file !== 'panel/text.js') expect(lines, file).toBeLessThanOrEqual(1500);
      expect(lines, file).toBeGreaterThan(5);
    }
  });
});

// #136: the ES modules of the creation wizard and the roll bar, split by area. A page names one
// entry module; the rest it reaches through imports, read here from the files.
const ENTRIES: Record<string, string> = {
  'crea.html': 'panel/wizard.js',
  'scheda.html': 'panel/scheda.js',
  'tira.html': 'panel/tira.js',
};

/** Every panel module a page loads: its entry and what that imports, transitively. */
function modulesOf(page: string): string[] {
  const entry = ENTRIES[page]!;
  expect(read(`panel/${page}`)).toContain(`<script type="module" src="/${entry.slice(6)}?v=`);
  const seen = new Set<string>();
  const visit = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    for (const [, name] of read(file).matchAll(/^import [^;]*? from '\.\/([a-z]+\.js)';/gm)) {
      visit(`panel/${name}`);
    }
  };
  visit(entry);
  return [...seen];
}

const WIZARD = [
  'panel/wizard.js',
  'panel/wizardtext.js',
  'panel/wizarddom.js',
  'panel/wizardstate.js',
  'panel/wizardsteps.js',
];

const ROLL = ['panel/roll.js', 'panel/rolltext.js', 'panel/rolldom.js', 'panel/rollother.js'];

describe('the wizard and the roll bar split by area', () => {
  // AC5: the creation page doesn't load the roll bar, the sheet and Tira don't load the wizard.
  it('loads on each page only the modules it uses', () => {
    expect(modulesOf('crea.html').sort()).toEqual([...WIZARD, 'panel/logout.js'].sort());
    expect(modulesOf('tira.html').sort()).toEqual(
      [...ROLL, 'panel/tira.js', 'panel/logout.js', 'panel/history.js'].sort(),
    );
    for (const page of ['scheda.html', 'tira.html']) {
      const modules = modulesOf(page);
      expect(modules, page).toEqual(expect.arrayContaining([...ROLL, 'panel/logout.js']));
      expect(
        modules.filter((f) => f.startsWith('panel/wizard')),
        page,
      ).toEqual([]);
    }
  });

  // The modules import each other in a circle (the steps use the state, the state draws the
  // steps): a module that acted when it loads could meet a name not given yet. Only the entry acts.
  it('acts at load only in the entry module', () => {
    for (const file of [...WIZARD.slice(1), ...ROLL, 'panel/logout.js', 'panel/sheetres.js']) {
      for (const line of read(file).split('\n')) {
        if (!line || /^[\s})\]]/.test(line)) continue;
        expect(line, file).toMatch(
          /^(\/\/|\/\*|import |export (async )?function[ *]|export (const|let) |(async )?function[ *]|const |let |`)/,
        );
      }
    }
  });

  // AC1: no JavaScript file in panel/ over 1,500 lines; the home's TEXT may grow past it.
  it('keeps every JavaScript file in panel/ under 1,500 lines', () => {
    const files = readdirSync(new URL('panel/', root)).filter((f) => f.endsWith('.js'));
    expect(files).toEqual(expect.arrayContaining(['wizard.js', 'roll.js', 'rollother.js']));
    for (const file of files) {
      const lines = read(`panel/${file}`).split('\n').length - 1;
      if (file !== 'text.js') expect(lines, file).toBeLessThanOrEqual(1500);
      expect(lines, file).toBeGreaterThan(5);
    }
  });

  // ESLint sees each module alone: a name imported from a module that doesn't export it (left
  // behind by a move) only fails in the browser, and stops the whole page.
  it('imports from a panel module only what it exports', () => {
    const files = readdirSync(new URL('panel/', root)).filter((f) => f.endsWith('.js'));
    let checked = 0;
    for (const file of files) {
      const code = read(`panel/${file}`);
      for (const [, names, from] of code.matchAll(
        /^import \{([^}]*)\} from '\.\/([a-z]+\.js)';/gm,
      )) {
        const target = read(`panel/${from}`);
        for (const name of names!
          .split(',')
          .map((n) => n.trim())
          .filter(Boolean)) {
          const exported = new RegExp(
            `^export (?:async )?(?:function\\*?|const|let|class) ${name}\\b`,
            'm',
          );
          expect(target, `${file} imports ${name} from ${from}`).toMatch(exported);
          checked += 1;
        }
      }
    }
    expect(checked).toBeGreaterThan(40);
  });
});
