# Code Standards

One codebase (see `architecture.md`). These rules apply to every change, by a person
or an agent.

## General

- Keep modules single-purpose along the boundaries in `architecture.md`: rules in
  `src/game/`/`src/dice/`, storage in `src/state/`, Discord in `src/commands/` and
  `src/interactions/`, HTTP in `src/web/`. A rule computed inside a command handler or
  a route belongs in `src/game/`.
- Fix root causes, not symptoms: a missing permission check is added where the rule
  lives (`src/auth/` for Discord, the route's own check for the panel), not patched in
  the UI.
- Every invariant in `architecture.md` is a hard constraint. A change that needs to
  break one changes the invariant first, with the product owner's approval.
- No new runtime dependency without a reason in the PR; the panel and the OBS pages
  load nothing from a CDN but Google Fonts.

## Comments and documentation

- Every exported function, class and type, and every non-obvious constant, has a
  `/** ... */` comment that says what the signature can't: the rule it enforces, why,
  what it refuses. "Gets a character" adds nothing; "undefined when the user may not
  see it (P-01)" does.
- Cite the source: the playtest page for a game rule (`Player Packet p. 12`), a
  requirement ID (`P-06`, `FR-R3`), an invariant (`Invariant 3`).
- Comments are in English and in prose; no `@param`/`@returns` templates.
- A change that makes a comment wrong fixes it in the same commit.

## TypeScript

- `strict` everywhere (`tsconfig.json`; the overlay program has its own
  `overlay/tsconfig.json`). No `any`; narrow unknown input with a type guard (the
  `isCamId`, `isScreenKind`, `isColor` pattern).
- ES modules with `.js` in relative imports.
- Validate every outside input at the edge before it reaches a rule or the database:
  request bodies (`parseObject`, then field by field), query strings, Discord options,
  uploaded files (size, first bytes), ids against a strict regex.
- Prettier (`.prettierrc.json`: single quotes, trailing commas, width 100) and ESLint
  (`typescript-eslint` recommended). `npm run format` fixes formatting.

## Discord

- Replies that only the user should see are ephemeral; nothing mentions anyone
  (Invariant 7).
- Custom ids go through `src/ui/customId.ts`; a button checks the clicker's rights
  again, never trusts that only the right person can see it.
- Every user-facing string is a key in `src/i18n/en.ts` with the same key in `it`,
  `es`, `fr`, `de`; `tests/i18n.test.ts` fails on a missing key or different
  `{placeholders}`. Game terms stay English (D-04, `i18n-glossary.md`).
- After changing a command's options or descriptions, register the commands again
  (`npm run deploy-commands:dev`, then production).

## Panel (`panel/`)

- Plain browser modules, no build. Build the DOM with `el()` and `textContent`; never
  `innerHTML` with anything a user typed.
- Strings in `panel/text.js` → `TEXT` (Italian and English), looked up with `tr()`;
  a new string goes in both.
- The home's code lives by area in classic scripts (`architecture.md` → System Boundaries): a
  Personaggi change goes in `personaggi.js`, a Scena OBS tab in its own file, shared helpers in
  `shared.js`. They share one global scope: a top-level name is declared once across the page's
  scripts, and only `start.js` acts at load (`tests/panelScripts.test.ts`). A new script is named
  in lowercase letters only (`pageVersions` in `src/web/server.ts` reads `/[a-z]+.js`) and goes in
  `panel/index.html` (before `start.js`), in `STATIC_FILES` and in the lists of
  `tests/panel.test.ts` and `tests/panelScripts.test.ts`. Keep each under 1,500 lines (`TEXT` may
  grow past it).
- The creation wizard and the roll bar are ES modules by area (#136, `architecture.md`): each
  imports what it uses with `./x.js` (never the page's entry, which would load a second copy), and
  only the entry acts when it loads. A new module is named in lowercase letters only and goes in
  `STATIC_FILES` and in the list of `tests/panel.test.ts`; keep each under 1,500 lines (a texts
  catalogue may grow past it). An imported module needs no `?v=` of its own (its address carries
  the start's version); a change to an entry raises its number in the page.
- Fetches send `credentials: 'same-origin'` and `X-CSRF-Token` on changes.
- Styles use the variables in `panel/panel.css` (`ui-context.md`), not new colours.
- A panel file is loaded as `/<file>?v=N`, with the same `N` in every page that loads it
  (`tests/panel.test.ts` checks it). Browsers keep a versioned file for a year: a change to a file
  raises its `N` in every `panel/*.html` in the same commit, or users keep the old one.

## OBS pages (`overlay/static/`)

- Same files on the bot and on Elder Overlay: every address is relative.
- No `innerHTML`, no string-built CSS from user data; colours checked as `#rrggbb`.
- When an overlay file (`common.js`, `icons.js`, `framekit.js`, `frames.js`, `frame.js`,
  `overlay.css`) changes, raise its `?v=` in `frame.html` and in every page that names it
  (`panel/index.html`, `scheda.html`, `tira.html`, `rolldom.js`), in the same commit: browsers keep
  it for a year at that number (#137), and `tests/panel.test.ts` fails when two pages name it at
  different numbers. `frames.js` names `overlay.css` too (the preview). `tests/overlayVersions.test.ts`
  keeps each file's content hash next to its number (`tests/fixtures/overlay-versions.json`): it
  fails when a file changes and its number does not, and asks for the new number and hash.

## Storage

- A new table or column follows `architecture.md` → Storage Model: additive, with a
  default, and a test that opens the old shape.
- Store only what is needed; hash what only needs checking, encrypt what must be used
  again (`secretBox`).

## Testing

- Vitest, `npm test`. New behaviour comes with a test; a bug fix starts with a failing
  one.
- Rules: unit tests in `tests/<area>.test.ts` against `src/game/`/`src/dice/`, with the
  playtest example when there is one.
- Panel and OBS routes: `tests/panel.test.ts` style, real HTTP on a random port, fake
  Discord, in-memory `Store`. Test the permission rule (who is refused, with which
  status), not only the happy path; name the `P-` ID in a comment.
- Before a PR: `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`,
  `npm run build`, the same steps as CI.

## Branches, commits and pull requests

- Branch `ticket/<issue>-<slug>` from an up-to-date `origin/main`; one ticket per
  branch. (Cloud sessions use the branch name their session gives them.)
- Commit messages in English, imperative, a short subject (`Roll bar: ...`,
  `Overlay: ...`), the why in the body.
- Pull requests go into `main`, with `Closes #<issue>` in the body so GitHub closes the
  ticket on merge, and follow `.github/pull_request_template.md`.
- Only the product owner merges. A merge doesn't deploy: they deploy on the VPS.
