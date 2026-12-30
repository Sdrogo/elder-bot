# Progress Tracker

What is built, what is moving and what is waiting. The Developer adds one or two lines
per merged ticket; the Product Owner keeps "In progress" and "Open questions" true.

## Built (up to 2026-12-15)

Summarised from the git history (PRs up to #117); details are in the README and in
`requirements.md`.

- **Rolls**: standard, Power and Self-Control tests from a number or the sheet; Willpower,
  optimal reroll, Beast's Bargain, Try again, Taking Half; contested, prolonged (with
  Willpower) and frenzy tests; Blood Surge (Duskborn without limit); dice emojis.
- **Characters and Chronicles**: tracker-only and full sheets; the creation wizard
  (hides options the character can never take); XP and advancement; Storyteller
  approvals; invitations; table channel (`/elder table`); Impairment; Masquerade
  Tracker; handing over; five bot languages.
- **Panel**: Discord login; characters, sheet with roll bar (tap traits, power picks,
  Blood Surge box), Tira page with live roll history; Chronicles; Ex Libris page (inside Scena OBS);
  Spotify link.
- **OBS**: scene, frames, roll box, music; layouts and the layout editor; transitions;
  frame themes with animated accents and tracker reactions; portraits; Starting and
  Pause screens; Ex Libris cards; Stream Deck calls; Elder Overlay program.
- **Security** (PR #117, 2026-12-15): key without webcams (`elr_`) for the roll box, the
  music and the panel's preview; "Nuovi indirizzi" renews the webcam ids and closes
  open streams; a full stream list makes the oldest give way; VDO.Ninja iframe
  sandboxed; no list of Chronicles on the OBS stream.
- **Studio** (this change): `context/`, role agents in `.claude/agents/`, issue and PR
  templates, labels, Claude review workflows, `npm run dev:panel`.

## In progress

Tickets in flight are the open issues with a `status:` label.

- #119 (panel on a phone, one look): steps 1–4 merged; step 5 (Scena OBS and Ex Libris), the
  last, in review. When it merges #119 is done. Left for later tickets, across the five steps:
  - the wizard's long «Dettagli» explanations in English;
  - the wizard's «Concetto», «Ambizione» and «Cronaca» fields: #140 (no «Cronaca», FR-C5);
  - on the sheet: the «Tracciati» card with − / +, the shorter history entries, «= N dadi» with
    one trait picked (the server counts only a whole pool);
  - Scena OBS: the «Mostra la cornice del Narratore» switch of scena-impostazioni (no such setting
    on the server) (the OBS fonts loaded only when Scena OBS opens: done in #125).
- #125 (faster first load, loader, `app.js` split): PR 1 (AC1–AC7, #127) merged; PR 2 (AC8–AC10)
  splits `panel/app.js` into classic scripts by area (`text.js`, `shared.js`, `personaggi.js`,
  `narratore.js`, `scena.js`, `inonda.js`, `impostazioni.js`, `cornici.js`, `start.js`, and
  `login.js` for the login page), in review; #125 is done when it merges. Left for later tickets:
  - splitting `panel/wizard.js` (about 2,900 lines) and `panel/roll.js` (about 2,000): #136;
  - after deploy, the product owner measures `GET /api/me` in production again (AC5).

- #126 (frame themes and options), in 3 PRs. PR 1 (the frames on the OBS scene), merged: 18
  ready themes, the new look fields with additive defaults, the spacing rule G on every theme,
  ornaments on all four corners, textures, name font/size/plate/long names, the label fit, the
  players' names on the scene only with «Nome e giocatore» (long names measured in fractional px,
  so a shrunk name never ends in «…» above 70%; a rail too narrow for its values even with
  the icons alone shrinks the values to 65% at most; the aggravated damage «✕N» is never cut,
  «/max» and then the values give way first; Palco with 5 players fits whole, Barocco
  with 6 and most themes with 7-8 players do not, an open question in the PR). PR 2 (the Cornici tab), merged: the themes in
  groups that open and close with real-size thumbnails, the name, ornament and texture options as
  tiles and sizes, − and + steppers, the 10-theme limit in the panel, the players' names in the
  preview of a draft (the panel only). PR 3, in review: the roll box, Document and music box
  in the theme (texture strip, smaller ornaments, words kept clear of them; AC18), FR-O3 and the
  user docs (AC17). The four layout leftovers are #134.

- #143 (an older draft save arriving late overwrote a newer one), in review: each save carries
  `{ page, n }`; the server ignores a page's own save with a number no higher than the stored one.

- #140 (the character's details), in review: Concetto, Ambizione and the packet's Character
  Details (p. 56) at the wizard's last step, all optional, kept in the draft and sheet JSON, shown
  under the name on the sheet and changed from «Modifica scheda»; no «Cronaca» field, nothing on OBS.

- #138 («Da approvare» in Narratore), in review: the Chronicle's waiting sheet choices and XP
  requests in a card under its header, Approva / Rifiuta through the sheet's routes; a sheet choice
  is answered once (409 `answered`). Also fixes the home not loading since #141 (Baneful and
  Violations steppers).

- #136 (`wizard.js` and `roll.js` split by area), in review: ES modules by area (`wizard*.js`,
  `roll*.js`, `logout.js`), moved as they were; the imported modules kept for good at the start's
  version, so a second visit costs the same requests as before.

## Next

Waiting for the product owner's first tickets.

## Open questions

- **OQ-01**, **OQ-02** in `requirements.md` → Open questions (webcam id rotation per
  session, VDO.Ninja password).
- `requirements.md` v0.1 was written from the code and README: the product owner reads
  it and marks what is wrong before the first ticket cites it.
- The Claude review workflows need the `CLAUDE_CODE_OAUTH_TOKEN` repository secret
  (run `claude setup-token`, or install the Claude GitHub App with `/install-github-app`
  in Claude Code).

## Log

Newest first. One line per merged ticket: date, issue, PR, what changed, context files
touched.

- 2026-12-30 — #167 — Personaggi and Narratore say the Path's name in place of «Humanity» for a
  character who follows one, as the sheet does: `characterView` carries `rank` (the Path's English
  name, absent on Humanity), used for the tile, its spoken label, − and + and the toast; nothing
  added to the OBS view — `architecture.md`, `ui-context.md`, `docs/GUIDE.md`.
- 2026-12-29 — #170 — the mockups leave the repository: `design/` keeps the two `HANDOFF.md` and
  `design/126-cornici/tools/` (48 MB → about 0.5 MB), each spec links the mockups as they were at
  commit `a0a13c0`, `.gitignore` refuses `design/**/*.png` and `*.html`; from now on the Designer
  publishes mockups as a private artifact — `ui-context.md`, `studio-workflow.md`, the agents'
  files.
- 2026-12-29 — #176 — «Acquire Resources» (Player Packet p. 113) also raises a Resource by one dot
  or gives a new one at 1 dot, with the Storyteller's word and one downtime action, up to the
  tier's maximum; a lost dot still comes back first (#158). The new dot is a 0 XP entry of the XP
  log (advance `resource`), `resource_requests` gains `detail`; «Acquire Resources…» on the sheet
  — `architecture.md`, `ui-context.md`, `i18n-glossary.md`, `docs/GUIDE.md`.
- 2026-12-29 — #175 — the specialty a Skill is owed at 1, 3 and 5 dots costs 0 XP after creation
  too (Player Packet pp. 29, 39; the product owner's reading): the XP shop has a «Specialty
  gratuita» line and the XP tab lists the Skills still owed one; additional ones stay at 5 XP; a
  Skill dot can't be refunded while its free specialty is on the sheet (`freeSpecialties`,
  `canUndo`). XP already spent on one is not given back.

- 2026-12-29 — #173 — the frenzy roll (`/elder frenzy` and the panel) counts Composure + Resolve
  as the character stands (Impairment, Blood Surge), adds a Brujah's generation modifier to the
  Difficulty, works out a clan frenzy's 3 + generation modifier, and offers the Willpower reroll
  (no Beast's Bargain, no Try again). Rules in `src/game/frenzy.ts`. Needs `deploy-commands`
  (one option's description) — `requirements.md` (FR-R6, approved by the product owner).

- 2026-12-29 — #172 — an additional Discipline power can be bought with XP: any power of a known
  Discipline at a rank up to its dots (Player Packet pp. 64, 148); creation's one power per dot no
  longer closes the shop (`learnablePowers`).

- 2026-12-29 — #174 — an NPC's roll with no successes is a Painful Failure (Storyteller Packet
  p. 41), on `/elder roll npc:true`, the Storyteller's free roll and in a Contest; still no Hunger,
  Willpower, Beast's Bargain or Try again — `docs/GUIDE.md`.

- 2026-12-18 — #168 — on a computer, In onda's «Documento Ex Libris» card is the whole Ex Libris
  browser (variant B), shared with the Ex Libris page through `panel/exbrowse.js`; linking stays on
  that page; the home's CSP takes Ex Libris images; `dev:panel` has a fake Ex Libris
  (`scripts/fake-exlibris.ts`) — `architecture.md`, `ui-context.md`, `i18n-glossary.md`.

- 2026-12-18 — #134 — OBS touch-ups: on Vetrata a name borrows the clan's spare room (no more
  «LUCRE…»); a Document's name shrinks to 70% before the subtitle drops; the music strip hides
  its left ornaments behind a cover; a music box at a bottom corner narrows to end 0.6 cqw before the
  default roll box while it shows a roll or a Document (no raise) — `ui-context.md`. A failed read
  of the pages naming the `?v=` numbers falls back to `no-cache`; a test ties each overlay file's
  hash to its number.
- 2026-12-18 — #135 — the OBS scene draws again only the frames whose data changed (pure rule
  `sceneChanges` in `common.js`, tested) and dresses each frame once per drawing: a one-frame change
  at 1440p with 6 frames went from a median 31-52 ms to 7-9 ms, a full redraw from 34-42 to
  19-25 ms; same pictures on the 18 themes — `architecture.md`, `ui-context.md`.
- 2026-12-18 — #137 — `/overlay/static/*` files are kept for a year at the `?v=` that `frame.html`
  names (`no-cache` at any other); the panel's pages name the same numbers (tested); `frame.html`
  stays `no-cache` — `architecture.md`, `code-standards.md`.
- 2026-12-17 — #161 — a page's first load (home, Scheda, Tira, Crea) tells «Il bot non risponde»
  (request failed, 15 s without an answer, 5xx) from the bot's refusal (another 4xx) and from the
  page's own error («Errore nella pagina…», logged to the console), each with «Riprova»; Tira no
  longer sends a 503 to the login — `ui-context.md`.

- 2026-12-17 — #164 — a Resource with every dot lost has no «0/0» row: it waits under «Resources
  perse» below the rows, with today's «Acquire Resources» line and buttons (#158), and comes back as
  a «1/1» row — `ui-context.md`, `i18n-glossary.md`, `docs/GUIDE.md`.

- 2026-12-17 — #163 — the wizard's Disciplines step says, on the Sire's Discipline at the starting
  limit, that the free dot is one of those dots, not one more (`disciplineRoom().sireAtLimit`); the
  tag reads «pallino del Sire» — `i18n-glossary.md`.

- 2026-12-17 — #162 — a character on a Path raises the Path with XP, not «Humanity»: `rankName`
  in `advancement.ts` names the one rank (pp. 125, 127, 128) in the shop, the history, the waiting
  line and the Storyteller's «Da approvare» row; still stored as `humanity` — `ui-context.md`.

- 2026-12-17 — #158 — a Resource dot lost for good comes back through «Acquire Resources» (p. 113):
  the owner asks in an open Downtime, the Storyteller approves (one action, the dot back) or refuses,
  or gives it back from the sheet; a waiting request lapses with the Downtime («scaduta»); new table
  `resource_requests` — `architecture.md`, `ui-context.md`, `i18n-glossary.md`, `docs/GUIDE.md`.

- 2026-12-17 — #157 — the panel's and the overlay's own files, `/game/*.js` and `/healthz` leave the
  120 a minute per address for their own `static:<ip>` limit of 1,200 (`isSharedFile`), so a few
  reloads on one Wi-Fi no longer get 429; NFR-03 reworded (approved) — `architecture.md`.

- 2026-12-17 — #152 — Resources on the sheet: − spends a dot (struck, with «Annulla» in the toast),
  - recovers it with a Recover Resources action in a Downtime the Storyteller opens in Narratore
    (2 actions by default), «Perdi…» loses one for good (Storyteller only); new tables
    `character_resources`, `chronicle_downtimes`, `downtime_actions` — `architecture.md`, `ui-context.md`.

- 2026-12-17 — #154 — roll summaries on the sheet and Tira (result, other tests, history) are the
  plain OBS roll box: `obsBox()` with overlay.css in a shadow root, no frame theme, no new served
  file; the OBS scene is unchanged — `ui-context.md`.

- 2026-12-17 — #153 — the roll bar's other tests are three visible buttons (Contrapposto, Frenzy,
  Prolonged Task) under Opzioni and Lancia; no more «⋯» (save, empty and the history moved to the
  end of Opzioni) — `ui-context.md`, `i18n-glossary.md`.

- 2026-12-17 — #141 — the sheet's «Tracciati» card with − and + replaces its read-only boxes
  (Hunger stays the pill); the tracker tile moved from `personaggi.js` to `panel/ui.js`, shared
  with Personaggi and Narratore — `ui-context.md`.

- 2026-12-16 — #142, #144 — the roll bar keeps its last options and turns «Lancia» back on
  when roll-options fails (error toast with «Riprova» on Scheda and Tira); the sire's Discipline
  starts with its dot already given, in or out of clan, and the dot moves with it (Player Packet
  pp. 26, 36; `sire-dot-missing` is gone).

- 2026-12-16 — Studio process — lanes S/M/L in the ticket, time limits and chosen cases for
  each check, questions before the code, small findings fixed by the main session, one fix
  round — `studio-workflow.md`, `ai-workflow-rules.md`, the role files, the ticket and PR
  templates.

- 2026-12-16 — #125 part 1/2 — `/api/me` asks Discord at once (cap 8), shows cached names and
  channels at once and refreshes them in the background, waits at most 1.5 s; decisions still read
  Discord fresh; versioned panel files cached for a year; the home's loader and «Riprova»;
  `boot.js` asks the data early; Google Fonts only on Scena OBS; `DEV_DISCORD_DELAY_MS` for
  `dev:panel` — `architecture.md`, `ui-context.md`, `code-standards.md`.

- 2026-12-16 — #119 step 5/5 — Scena OBS and Ex Libris: six tabs, 3 × 2 on a phone, with arrow
  keys (AC6, AC16); a tap chooses a layout, a frame theme or a Document and «Metti in onda» puts it
  on air; the live preview is `/overlay/scena` with the no-webcam key, kept across redraws and
  updated by `postMessage`; settings save at once with an inline status; the Stream Deck key, its
  keys and the OBS addresses all in Indirizzi (AC18); Ex Libris inside Scena OBS (nav, back link,
  «Documento Ex Libris» on In onda), toasts (`panel/toast.js`), `lang`, a real key field (AC21);
  `#notice` gone from both pages; `/api/stage/onair` and `/api/me` tell the Document on air —
  `ui-context.md`, `i18n-glossary.md`, `architecture.md`. Closes #119. After QA: a busy control
  keeps a second tap and the focus (`UI.holdBusy`, no `pointer-events: none`); the Document on air
  offers no «Metti in onda»; 40 px layer names and «Apri Ex Libris».

- 2026-12-16 — #119 step 4/5 — the creation wizard: sticky step header with points and «Passi»
  sheet, sticky action bar, no panel nav on a phone; pills and a sticky summary above 760 px; save
  states with «Riprova ora», keepalive saves and a save on `pagehide` (AC11); the last step's one
  create action; Lifepath Resources fit at 375 px; English short descriptions (`en` in
  `src/game/alpha2`) and singular/plural in the issue lines — `ui-context.md`. After QA: «Vai»
  lands on the control that adds what is missing (`UI.issueAim`), the save state is a status.

- 2026-12-15 — #119 step 3/5 — Scheda and Tira: the roll bar as a peek above the nav on a phone
  (result on top with the focus, options upward, neutral hint, Surge cost and Hunger in the pool,
  steps already taken on Discord shown as done) and docked with the live history above 760 px;
  Attribute and Skill tiles; Tira's «Cronologia» button and `lang`. `roll-options` takes
  `surge_bonus` and returns `surge` and `pool.code`; the Willpower step returns `elsewhere` —
  `ui-context.md`, `architecture.md`.
  After QA: the focus ring shows on a die to pick, the focus stays put after a Surge chip, a
  tile, Try again and its «Annulla»; a tap outside closes Opzioni; Try again with the same pool
  can't be sent.

- 2026-12-15 — #119 step 2/5 — trackers always on the card and as tiles in Narratore (one
  component), one-card redraw with pending and rollback, toasts, ⋯ menus and confirmations as
  sheets, Narratore only for Storytellers; fixed Impairment from the panel (its route answered 404)
  — `ui-context.md`, `architecture.md`. After QA: − and + 44 px on a phone (a later rule shrank
  them to 36), «salvo…» on Impairment, the toast above a bottom sheet moves to the top.

- 2026-12-15 — #119 step 1/5 — panel tokens and one component set, no hand-written colours
  outside `:root` (`tests/panelCss.test.ts`), 40 px targets and bottom nav up to 760 px,
  Hunger pill by level — `ui-context.md`.

- 2026-12-15 — Taking Half: `take_half` option on `/elder roll` and a switch in the panel's roll
  bar (the engine already had it). README, guide and overlay README checked against the code.
  Needs `deploy-commands` after deploy.

- 2026-12-15 — PR #117 — OBS overlay hardening (P-06) — `requirements.md`,
  `architecture.md` written after it.
