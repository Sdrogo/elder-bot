import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';

const read = (file) => readFileSync(join(import.meta.dirname, file), 'utf8');

/** The classic scripts a panel page loads from panel/ (`<script src="/x.js?v=N" defer>`). */
const scriptsOf = (page) =>
  [...read(`panel/${page}`).matchAll(/<script src="\/([a-z]+\.js)\?v=\d+" defer><\/script>/g)].map(
    (m) => `panel/${m[1]}`,
  );

/** The names a script declares at its top level, at the start of a line (Prettier's layout). */
const topLevel = (file) =>
  [...read(file).matchAll(/^(?:async\s+)?(?:function\*?|const|let|var|class)\s+([\w$]+)/gm)].map(
    (m) => m[1],
  );

/**
 * The classic scripts of the home and of the login page (#125) share one global scope per page:
 * what one declares at the top, the others use. Each is linted as a script that knows the top-level
 * names of its page's scripts; tests/panelScripts.test.ts checks that none is declared twice and
 * each is used.
 */
const home = scriptsOf('index.html');
const login = scriptsOf('login.html');
const page = (files, scripts) => ({
  files,
  languageOptions: {
    sourceType: 'script',
    globals: Object.fromEntries(scripts.flatMap(topLevel).map((name) => [name, 'writable'])),
  },
  rules: {
    // A top-level name is for the page's other scripts too.
    '@typescript-eslint/no-unused-vars': ['error', { vars: 'local' }],
    'no-redeclare': ['error', { builtinGlobals: false }],
    // `me` is declared in shared.js and given its value in start.js.
    'no-unassigned-vars': 'off',
  },
});

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'data'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  page(home, home),
  page(
    login.filter((file) => !home.includes(file)),
    login,
  ),
);
