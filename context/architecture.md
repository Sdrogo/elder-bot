# Architecture Context

Current as of 2026-12-17 (`main` after PR #156, plus issues #157 and #158). Update it in the same change as
the code it describes (`context/ai-workflow-rules.md` → Keeping Docs in Sync).

## Stack

| Layer     | Technology                                         | Role                                                                                                          |
| --------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Runtime   | Node.js 22, TypeScript (strict, ES modules)        | One process: the Discord bot and, when configured, the web panel.                                             |
| Discord   | discord.js 14                                      | Gateway with the `Guilds` intent only; slash commands, buttons, selects, modals, application emojis.          |
| Storage   | SQLite through better-sqlite3 (WAL)                | Every piece of state, in one file on the `/data` volume.                                                      |
| Web       | `node:http`, no framework                          | Panel pages and JSON API, OBS pages, Server-Sent Events.                                                      |
| Panel UI  | Plain HTML, CSS and browser ES modules in `panel/` | No build step, no framework; the creation engine is the server's own `src/game` modules served as JavaScript. |
| OBS pages | Plain scripts in `overlay/static/`                 | The same files run on the bot (`/overlay/*`) and on Elder Overlay (127.0.0.1).                                |
| Tests     | Vitest                                             | `tests/*.test.ts`, the panel tested over real HTTP with a fake Discord.                                       |
| Deploy    | Docker Compose on one VPS, Cloudflare Tunnel       | No port published; manual `git pull && docker compose up -d --build`.                                         |

## System Boundaries

One repository, one codebase. Folders by concern; the rule of thumb is that game
rules never import Discord, HTTP or SQLite.

- `src/game/`, `src/dice/` — **the rules**, pure functions: dice and outcomes, pools,
  character values and limits, creation (`creation.ts`, `alpha2/*`), advancement and XP.
  Unit-tested without a database. The panel loads a fixed list of these modules
  (`GAME_MODULES` in `src/web/server.ts`, `resources.ts` among them since #152), so they must stay browser-safe: no Node
  imports.
- `src/state/` — **storage**: one class per area on the shared database (`Store` in
  `store.ts` wires `Campaign`, `WebSessions`, `OverlayKeys`, `ViewKeys`, `Stage`,
  `FrameLooks`, `ExLibrisLinks`, `SpotifyLinks`, `Drafts`, `ResourceLedger`). Each class creates its
  tables and runs its own additive migrations in its constructor.
- `src/auth/` — **who may do what on Discord** (`isStoryteller`, `runsChronicle`,
  `canEditCharacter`). The panel has its own checks next to each route in
  `src/web/server.ts`, which follow the same rules (`requirements.md` → P-01…P-10).
- `src/commands/`, `src/interactions/` — **Discord**: `/elder` subcommands and the
  component handlers. Custom ids are built and parsed in `src/ui/customId.ts`.
- `src/ui/` — Discord embeds, dice emojis and formatting.
- `src/i18n/` — the bot's message catalogs (`en` is the typed source; `it`, `es`, `fr`,
  `de`) and locale resolution.
- `src/web/` — the panel and OBS server (`server.ts`), Discord OAuth (`discord.ts`) and the cache
  of Discord lookups (`lookups.ts`, see Discord lookups below).
- `src/exlibris/`, `src/spotify/` — clients for the two outside APIs.
- `panel/` — the panel's pages, scripts and styles. `panel/ui.js` holds the pure helpers of the
  cards and the roll bar (tracker pips and labels, the optimistic step, the table channel's name,
  the Hunger level, the roll bar's hint and the steps after a roll, the tab keys and the stepper
  of Scena OBS), loaded by every page and tested in Node by `tests/panelUi.test.ts`.
  `panel/toast.js` is the one toast, shared by the home and Ex Libris. `panel/exbrowse.js` (#168)
  is the one Ex Libris Document browser, shared the same way by the Ex Libris page and In onda on a
  computer: a classic script that declares nothing at the top (it sets `window.ELDER_EXL`), loaded
  before `text.js` on the home; no copy of it lives in `exlibris.js` or `inonda.js`
  (`tests/panelScripts.test.ts`). `panel/boot.js`, loaded
  first by the home, asks `/api/me` and `/api/drafts` while the other scripts are still
  downloading and gives the loader its word; `start.js` takes each early answer once
  (`ELDER_BOOT.take`).
- **The home's code by area** (#125): classic `defer` scripts that share one global scope, run in
  the order `panel/index.html` names them; what one declares at the top, the others use, and only
  `start.js` acts when it loads. Not ES modules: their imports would be rewritten per start
  (`versionImports`) and lose the year-long cache. ESLint gives each script the top-level names of
  its page's scripts (`eslint.config.js`, read from the page); `tests/panelScripts.test.ts` checks
  the order, that no name is declared twice and each is used, and the 1,500-line limit.
  - `text.js` — `TEXT` in Italian and English, the reader's language, `tr()`, `translatePage()`.
    The login page loads only this and `login.js`.
  - `shared.js` — the DOM helpers (`el`, `button`, `icon`), `me` (what `/api/me` answered),
    `send`/`change`, the toast, `busy`, the copy field, focus marks, the sheets and their forms.
  - `personaggi.js` — the character cards and trackers (also in Narratore's table), the character
    form, the hand-over, the webcam link, the portrait and its cropper, the drafts.
  - `narratore.js` — the Impairment toggles, the Chronicle form, XP, Masquerade, the Chronicle's
    header, actions and menu, its «Da approvare» card (#138), the Storyteller's table.
  - `scena.js` — Scena OBS's shared controls and save state, the tabs, the preview, the OBS fonts
    (added only when Scena OBS opens) and the poll of `GET /api/stage/onair` every 2 s while it is
    open (layout, screen and the Ex Libris Document on air in the Storyteller's live Chronicle).
  - `inonda.js` — the tabs In onda and Editor: layouts and their thumbnails, screens and their
    look, transitions, the Ex Libris block, the layout editor. On a computer the Ex Libris block
    asks `GET /api/exlibris` once Scena OBS is open and holds the shared browser, made once and
    kept across redraws; on a phone it makes no Ex Libris call.
  - `impostazioni.js` — the tabs Impostazioni, Indirizzi and Musica: the scene's images and
    settings, the OBS and Stream Deck addresses, Spotify.
  - `cornici.js` — the tab Cornici: the frame themes, the theme editor, each character's theme.
  - `start.js` — the first load with its loader and «Riprova», `loadPanel`, the views
    (`showView`), the page's buttons; it starts the home.
  - `login.js` — the login page's start: its words and «Accesso non riuscito».
- **The creation wizard and the roll bar by area** (#136): ES modules, since they import the engine
  (`/game/*.js`). A page names one entry module; what it imports, the server versions per start
  (`versionImports`), so each imported module is asked at this start's version and kept for good
  there, and a second visit asks only the entry again. They import each other in a circle, so only
  the entry acts when it loads (`tests/panelScripts.test.ts`, with what each page loads and the
  1,500-line limit). A new module is named in lowercase letters only and goes in `STATIC_FILES`
  and in the list of `tests/panel.test.ts`.
  - `wizard.js` — the entry of `crea.html`: it starts the wizard.
  - `wizardtext.js` — the wizard's `TEXT` in Italian and English, `tr()`, the names of the issues,
    their targets and the reasons a choice is locked.
  - `wizarddom.js` — the wizard's DOM helpers: `el`, buttons, steppers, choice cards, the switch
    that hides what is locked, the step state icons.
  - `wizardstate.js` — the draft and its saving (keepalive saves, `saveOnLeave`), the head, the
    step pills and the phone's step list, the summary, the action bar, «Crea», the start.
  - `wizardsteps.js` — the twelve steps (`VIEWS`, Tipo to Dettagli) and their helpers: priorities,
    Discipline dots, custom lifepaths, specialties.
  - `logout.js` — «Esci» of the pages that are ES modules (wizard, sheet, Tira).
  - `sheetres.js` — the sheet's Resources (#152), imported by `scheda.js`: each Resource as a
    tracker tile (spent dots struck), spend and its undo, Recover Resources in a Downtime, «Perdi…»
    for the Storyteller, with their texts. It counts with `/game/resources.js`.
  - `roll.js` — the roll bar of Scheda and Tira (`createRollBar`): the picked traits, the pool, the
    options, the picker, the recent rolls, the result and its steps (Willpower, Try again, Beast's
    Bargain).
  - `rolltext.js` — the roll bar's `TEXT` in Italian and English.
  - `rolldom.js` — the roll bar's `el` and line icons, and the sheet's trait tiles and their die.
  - `rollother.js` — the other tests from ⋯: the contest, Frenzy, the prolonged roll and its
    Willpower step, drawn in the parts `createRollBar` hands over.
- `overlay/` — the OBS pages (`static/`) and the Elder Overlay program (`src/`, its
  own `tsconfig`, tested in `overlay/tests/`). `static/framekit.js` holds the frames' measures and
  drawings without the page (the spacing rule, the ornaments and textures as lists of elements,
  the label fit), loaded before `frames.js` and tested in Node by `tests/frameKit.test.ts`.
- `scripts/` — `build-dice.sh` (dice art) and `dev-panel.ts` (the panel on this
  machine with sample data, see the `run-dev-panel` skill).
- `context/` — this folder: specs and rules for people and agents, not shipped.

## Storage Model

One SQLite file (`DATABASE_PATH`, `/data/elder-bot.db` in Docker). Main tables by owner
class:

- `Campaign`: `characters`, `character_sheets`, `character_changes`, `character_xp`,
  `character_xp_requests`, `character_surges`, `character_impairments`, `chronicles`,
  `chronicle_members` (ordered), `active_characters`, `live_chronicle`.
- `Store` itself: `prolonged`, `prolonged_last`, `masquerade` (channel-scoped table
  state).
- `WebSessions`: `web_sessions` (hash of the session token only).
- `OverlayKeys`: `overlay_keys` (hash of the Stream Deck key only).
- `ViewKeys`: `overlay_view_keys` (`view_key`, `no_cams_key`, kept as they are so the
  panel can show the addresses again).
- `Stage`: `character_cams`, `stage_settings` (with the Storyteller's cam),
  `screen_looks`, `screen_images`, `character_portraits`, `chronicle_rolls`,
  `roll_history`, `user_rolls`, `stage_document`, `stage_layouts`.
- `FrameLooks`: `frame_themes`, `frame_settings`, `character_frames`.
- `ExLibrisLinks`: `exlibris_links` (key encrypted), `exlibris_rooms`.
- `SpotifyLinks`: `spotify_links` (refresh token encrypted).
- `Drafts`: `character_drafts` (with `save_page` and `save_n`, the last save's page id and
  number: a page's own older save arriving late is thrown away, #143).
- `ResourceLedger` (#152, `src/state/resources.ts`): `character_resources` (per character and
  Resource key, `resourceKey()` of `src/game/creation.ts`: `spent`, `lost`, and `spent_at` for the
  undo), `chronicle_downtimes` (one open per Chronicle: `actions`, `started_at`, `ended_at`) and
  `downtime_actions` (`used` per Downtime and character). Only the marks are stored: the dots stay
  the sheet's, and a sheet with no row reads as nothing spent or lost. Three new tables, each made
  on its own; no column of an older table changed. Every change runs in one transaction that reads
  the marks again; the counts are `src/game/resources.ts` (Player Packet p. 53, p. 113). Since
  #158, `resource_requests`, a fourth table on its own: one row per request for a lost dot back
  (character, Downtime, Resource, `asked_by`, `asked_at`, `status` `waiting` / `approved` /
  `refused` / `withdrawn`, `answered_by`, `answered_at`); a waiting one whose Downtime ended reads
  as lapsed, worked out on reading, not stored. Since #176 a request may also be for one more dot
  or for a Resource the sheet doesn't have: one new nullable column, `detail` (the new Resource's
  subject as typed), added when missing. The new dot itself is not stored here: it is an entry of
  `character_xp` at 0 XP with the advance `{kind: 'resource', resource, detail}`, applied on top of
  the sheet like a purchase (`applyAdvances`), written in the same transaction as the action.
- A draft (`character_drafts.data`) and a full sheet (`character_sheets.data`) are the wizard's
  `SheetDraft` as JSON. Since #140 it may carry the character's details (`concept`, `ambition`,
  `apparentAge`, `actualAge`, `nostalgicDecade`, `notes`; `CHARACTER_DETAILS` in
  `src/game/creation.ts`): optional keys, absent from older rows, so no column and no migration.
  The server strips control characters and refuses a save with one over its limit (80, the note 500) with `400 {error: 'invalid', field}`. They go to whoever may read the sheet (P-01), never to
  OBS or Discord.

Rules:

- **Migrations are additive and run at start-up**: `CREATE TABLE IF NOT EXISTS`, then
  `PRAGMA table_info` checks and `ALTER TABLE ... ADD COLUMN` with a default that
  keeps old rows valid. Never drop or rename a column that a running version reads; a
  test opens an old-shaped table and checks the new code reads it
  (`tests/overlayKeys.test.ts` is the pattern).
- **Images live in the database** (backgrounds up to 8 MB, portraits up to 2 MB, screen
  images, Ex Libris card images), recognised by their first bytes (PNG, JPEG, WebP),
  served with their own type and `nosniff`.
- **Secrets at rest**: AES-256-GCM (`src/state/secretBox.ts`) with the key in
  `secret.key` beside the database (0600) or `EXLIBRIS_SECRET`. Tokens and keys that
  only need checking are stored as SHA-256 hashes.

## Auth and Access Model

- **Discord**: the bot trusts Discord's interaction user. Storyteller rights come from
  the Chronicle bound to the channel, or _Manage Server_ (`src/auth/`).
- **Panel login**: Discord OAuth2 code flow, scope `identify`, state cookie checked in
  constant time, 10 logins a minute per address. The session is an `HttpOnly`,
  `Secure`, `SameSite=Lax` cookie for 30 days, stored as a hash.
- **Panel changes**: JSON body (4 KB, 16 KB for drafts), the `X-CSRF-Token` of the
  session, and the panel's own `Origin` (`trustedChange`). 120 changes a minute per
  user; 120 requests a minute per address (`cf-connecting-ip`, set by cloudflared) for the
  pages, every `/api/` call, each stream (re)connect, the OBS pages that need a key and any
  path the server doesn't know. The files it knows by name and sends the same to everyone
  (`isSharedFile`: `/healthz`, the panel's `STATIC_FILES`, the engine's `/game/*.js` in
  `GAME_MODULES`, the overlay's `/overlay/static/*` in `OVERLAY_FILES`, the sheet's known clan
  and sect symbols `/symbols/*.png`, GET only) count instead
  against their own limit, `static:<ip>`, 1,200 a minute (#157, NFR-03): one page load asks for
  20 to 30 of them, and players on one Wi-Fi share an address.
- **OBS pages**: `?v=` with a view key. `elv_` gives the whole scene with the VDO.Ninja
  webcam ids; `elr_` gives everything but the webcam ids (roll box, music, the panel's
  preview). Renewing ("Cambia tutti gli indirizzi…", formerly "Nuovi indirizzi") changes both keys, renews every webcam id of
  the Storyteller's Chronicles and theirs, and closes open streams.
- **Players' names on the scene** (#126): the stream's view carries a player's Discord name (and
  the Storyteller's own) only for a frame whose look shows it (`plate: 'player'`), read from the
  lookup cache without waiting (`LookupCache.peek`): unknown, it is left out, and a name not read
  yet comes with a later tick. The Stream Deck's `/api/overlay` never carries them.
- **A Path's name** (#167): every character the panel is sent (`characterView`: `/api/me`, the
  answer to a tracker step, the sheet, a character just made) carries `rank`, the English name of
  the Path its sheet follows (`PATHS`, the name `rankName()` gives), and no `rank` on Humanity,
  with no sheet or for a Path the packet doesn't know. Whoever gets the character can already open
  its sheet (P-01); `overlayView()` and the OBS stream never carry it (P-09).
- **What waits for the Storyteller** (#138): `/api/me` gives each Chronicle the user runs a
  `waiting` list (its characters' pending sheet choices and XP requests, with the trait, from and
  to and the cost from `requestSubject()` in `src/game/advancement.ts`); a player's own characters
  carry only the count (`pending`). The answers stay on the sheet's routes, Storyteller only (403
  for the owner, 404 for anyone who can't see the character): `…/approval {index, approved,
code?}` answers a choice once (409 `answered` when already answered or when `code` no longer
  matches), `…/answer {request, approved}` buys once (404 when answered or withdrawn).
- **Resources and Downtime** (#152): `POST /api/characters/:id/resources/spend|undo|recover`
  for the owner and the Storyteller of its Chronicle, `…/resources/lose {resource, which}` for the
  Storyteller only (403 for the owner); anyone who can't see the character gets 404 for all four.
  The undo takes back only the last spend of that Resource, within 30 s (`SPEND_UNDO_MS`), once.
  `recover {picks}` needs the Chronicle's open Downtime and an action left (409 `no-downtime`,
  `no-actions`). `POST /api/chronicles/:id/downtime {actions?}` (1–10, 2 by default) and
  `…/downtime-end` are the Storyteller's, like the Chronicle's other actions (404 for anyone else). Archiving the Chronicle ends its Downtime.
  Each route reads the character and its sheet again after the body (as `…/approval`, #151). The
  sheet's answer carries `resources {marks, downtime, requests}`; `/api/me` gives each Chronicle
  the user runs its open `downtime`. Nothing of it reaches `overlayView()` or the OBS stream (P-09).
- **«Acquire Resources»** (#158, #176, Player Packet p. 113; never XP, p. 65): one dot of a Resource
  for one downtime action, always with the Storyteller's word: a lost dot back, or with none lost
  one more dot, or a new Resource at 1 dot.
  `POST /api/characters/:id/resources/ask {resource}` (owner or Storyteller) asks for one dot in the
  Chronicle's open Downtime (409 `no-downtime`, `at-max`, `asked`, `no-actions`: no more requests
  waiting than actions left); `ask` and `acquire` also take `{kind, detail}` in place of
  `{resource}` for a Resource the sheet doesn't have (a type of `RESOURCE_KINDS`, a subject of at
  most 60 letters with no control characters, needed for every type but Wealth; 400 otherwise); `…/withdraw {request}` takes a waiting one back (409 `answered`);
  `…/answer {request, approved}` and `…/acquire {resource}` (the dot back with no request) are the
  Storyteller's only (403 for the owner); 404 for anyone who can't see the character. An approval
  or `acquire` uses one action and lowers `lost` by one, or with nothing lost writes one new dot
  (the 0 XP entry above; `parseAdvance` refuses that kind, so the XP routes can't write it), never
  above the tier's `maxDots` (409 `at-max`), in one transaction; an answer to a request no longer waiting in the open Downtime
  (answered, withdrawn, lapsed) is 409 `answered`. No undo of the action; the Storyteller takes a
  new dot away with `…/refund` on its entry, a lost one back with `…/lose`. A request still waiting when the
  Downtime ends reads `lapsed`. `/api/me`'s `waiting` adds `{kind: 'resource', request, name, from,
to}`, and the badge counts it.
- **Stream Deck and Elder Overlay**: `/api/overlay*` with the `elk_` key in
  `X-Elder-Token` or `Authorization: Bearer`; any request with an `Origin` header is
  refused, so no web page can use it.
- **Elder Overlay on the PC**: listens on 127.0.0.1 only, checks `Host` (no DNS
  rebinding) and `Origin`, and a token from `overlay/data/token.txt`.

## Discord lookups (issue #125)

The panel asks Discord three things it cannot store: the servers a user shares with the bot
(`guildsOf`, one member lookup per server the bot is on), a server's channels (`channelsOf`) and
a member's name (`memberName`). `src/web/lookups.ts` keeps each kind in a bounded in-memory
cache (1,000 or 5,000 entries, the oldest goes first) with one read in flight per key, and at
most `DISCORD_CONCURRENCY` (8) reads at once; `guildsOf` in `src/index.ts` runs its per-server
lookups with the same cap (discord.js queues requests of one route, e.g. member lookups on one
server, one after the other). Two ways to read:

- **`fresh`**, for a decision: creating a character or a Chronicle (`guildsFor`), choosing a
  Chronicle's channel (`channelsFor`), checking a hand-over's recipient (`nameOn`), and the
  `/api/guilds/:id/*` lists. A value read less than 5 minutes ago (`GUILDS_TTL_MS`), or a new
  read that is awaited (Invariant 1).
- **`shown`**, for display only: `/api/me`. The last known value at once (up to 24 hours old),
  refreshed in the background when older than 5 minutes; only a key never read waits. `/api/me`
  starts all its lookups together and waits for them at most `DISCORD_WAIT_MS` (1.5 s); what is
  missing then is left out, as when Discord fails (player names `null`, channel ids for names,
  only the servers of the user's own characters and Chronicles).

## Static files and caching

- Panel files (`STATIC_FILES` in `server.ts`) asked at the `?v=N` the pages name for them are
  sent with `Cache-Control: public, max-age=31536000, immutable` (browsers and Cloudflare keep
  them without asking); every page names each file with the same `?v=N` (`tests/panel.test.ts`),
  and a change to a file raises its number in every page. The server reads these numbers from
  `panel/*.html` once per start (`pageVersions`); a module imported by another (`roll.js`,
  `history.js`) is kept at the start's version its importers name (`namesThisVersion` accepts that
  version for any panel file: it changes at every start, so nobody can ask it before a deploy).
  The home's scripts by area are classic scripts named by the page, so a second visit asks none
  of them again (#125, AC10). Any other `?v=` (a future
  number, a word, an extra parameter) and no `?v=` get `no-cache` with an `ETag` (one 304): kept
  for a year, a number asked before a deploy would hold today's file under tomorrow's address.
- Exceptions, `no-cache` with an `ETag`: a module whose imports the server versions per start
  (`scheda.js`, `tira.js`, `wizard.js`: its imports carry the running bot's version), asked at the
  number its page names; the modules they import are kept for good at this start's version, even
  when they import others (#136): that address names the start, and so do their imports. Engine
  modules (`/game/*.js`) are kept for good only at the running start's version.
- OBS files (`OVERLAY_FILES`, under `/overlay/static/`) follow the panel's rule (#137): kept for a
  year at the `?v=N` that OBS's page `frame.html` names for them (`namesOverlayVersion`, read once
  per start; a failed read gives `no-cache` and is tried again on the next request, as for the
  panel's pages), `no-cache` with an `ETag` at any other `?v=` or none. The panel's pages and
  `rolldom.js` name them at the same numbers (`tests/panel.test.ts`). `frame.html` itself is never
  kept (it names the versions, as the panel's HTML pages do); OBS reloads the scene when the hash
  of these files changes (Live updates), then asks the new numbers. They still need no view key.
- Pages and `/api/*` stay `no-store`; nothing with user data goes to a shared cache. Cloudflare
  compresses; the server does not.

## Security headers

- Panel pages: CSP `default-src 'none'`, scripts and connections `'self'`, styles
  `'self'` + Google Fonts (added by `scena.js` only when Scena OBS opens, for its previews), `frame-src 'self'` (the scene preview), `frame-ancestors
'none'`, `form-action 'self' https://discord.com`; `Referrer-Policy: no-referrer`,
  `nosniff`, `COOP same-origin`, `Permissions-Policy` with camera, microphone and
  geolocation off.
- OBS pages: the same, plus `img-src https://i.scdn.co` (Spotify covers), `frame-src
https://vdo.ninja`, `frame-ancestors 'self'`. The VDO.Ninja iframe is sandboxed
  (`allow-scripts allow-same-origin`).
- Ex Libris page and the home (a logged-in `/`, for In onda's browser, #168): `img-src` adds the
  two Ex Libris file hosts for thumbnails, and nothing else changes; the login page, Scheda, Tira,
  Crea and the OBS pages keep `img-src 'self'` (`tests/exlibrisPanel.test.ts`).
- No HTML is built from strings on the OBS pages: elements are created with the DOM
  (`el()`), colours are checked against `#rrggbb`.

## Live updates

- OBS pages hold one Server-Sent Events stream (`/overlay/events`). Every second the
  server rebuilds each Storyteller's view and writes it only when it changed. At most
  16 streams per Storyteller and 64 in all; when full, the oldest gives way.
- The first event carries a hash of the overlay files: a page running older files
  reloads after a deploy.
- The scene draws again only the frames whose data changed (#135): `sceneChanges` in
  `overlay/static/common.js` (pure, `tests/sceneRedraw.test.ts`) compares the new state with the
  last one drawn. A character's frame for anything in its own entry, the Storyteller's for the
  Masquerade or their name, the roll box for the roll, the Document or the last rolls; every frame
  for the stage (size, layout, saved layout, the theme on the table, the Storyteller's webcam), the
  Chronicle or its sect, and a character joining, leaving or moving. A kept frame is never taken
  off the page (its animations go on); a new one takes its old one's place and is the only one
  dressed. A frame is dressed once per drawing: the size watcher skips the size it was just
  dressed at. The single-frame, roll and music pages still draw everything.
- Spotify is read every 4 s only for Storytellers with an open stream.

## Environments

- **Production**: one VPS, Docker Compose (`compose.yaml`): `elder-bot` (read-only
  root, only `/data` writable, no capabilities, `no-new-privileges`, 256 MB, 100
  processes, rotated logs) and `cloudflared` (profile `panel`). `.env` is `chmod 600`
  and never leaves the server.
- **Local**: `npm run dev` runs the real bot against a test Discord server with a local
  `.env`; `npm run dev:panel` runs only the panel and OBS pages, in memory, with a fake
  Discord login, a fake Ex Libris (`scripts/fake-exlibris.ts`, #168: three Rooms, 37 Documents,
  a key that works, one Ex Libris later refuses, one that is slow; the real bot never loads it)
  and no outside service. Agents use `dev:panel` and never a `.env`.
- There is no staging environment: `main` is what the product owner deploys.

## Continuous Integration

`.github/workflows/ci.yml` on every pull request and on pushes to `main`: `npm ci`,
`npm run typecheck` (bot and overlay), `npm run lint`, `npm run format:check`,
`npm test`, `npm run build`. Dependabot updates npm weekly, Actions and Docker
monthly. `claude-code-review.yml` reviews every non-draft pull request;
`claude.yml` answers `@claude` in comments (both need the `CLAUDE_CODE_OAUTH_TOKEN`
secret).

## Invariants

Hard rules on the code. A change that would break one first changes this list, with
the product owner's approval.

1. **Permission checks run before any change**, on Discord and on the panel, and
   follow `requirements.md` → P-01…P-10. A panel route that changes a character or a
   Chronicle checks who the session's user is against the owner or Storyteller first.
2. **Secrets never reach a browser, OBS or a log**: Discord token and client secret,
   session tokens, the Stream Deck key after it is shown once, Ex Libris keys, Spotify
   tokens. What only needs checking is stored hashed; what must be used again is
   stored encrypted.
3. **The OBS pages are public output**: they get only what the scene shows, through a
   view key, and never build HTML from strings. Webcam ids go only to the full view
   key.
4. **Every panel change carries the CSRF token and the panel's Origin**; every
   Stream Deck call carries its key in a header and no Origin.
5. **Game rules stay pure and browser-safe** in `src/game/` and `src/dice/`, cite the
   playtest page or rule they implement, and are the only place a rule is computed.
6. **Migrations are additive and backward compatible**; the database is never edited
   by hand.
7. **The bot never pings**: `allowedMentions` stays empty.

## Open items for this layer

- No end-to-end test of VDO.Ninja inside OBS (no network to it in CI): a change to
  the webcam iframe is checked by hand in OBS after deploy.
- The panel's own permission checks are spread across `src/web/server.ts` (about 3,900
  lines). Moving them next to `src/auth/` would give one place to review; not planned.
