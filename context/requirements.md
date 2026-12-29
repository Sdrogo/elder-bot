# Requirements

**Version 0.1, 2026-12-15.** Written from the README, `docs/GUIDE.md` and the code as
they are on `main` today, so that tickets can cite IDs. It describes what is built,
not a wish list. The product owner reads it and corrects it; until then a line here
that disagrees with them is wrong, not the code.

This file is protected (`context/ai-workflow-rules.md`): it changes only when the
product owner approves the exact change. A gap goes to Open Questions below, or to
`progress-tracker.md` → Open Questions, never into code as a guess.

IDs: `D-` decision, `FR-` functional requirement, `P-` permission rule (who may see or
do what), `I-` integration, `NFR-` non-functional, `OQ-` open question. IDs are never
reused; a dropped one stays, struck through, with the date.

## 1. Decisions

- **D-01** Rules are the VtM 6e **Alpha 2.0 playtest** (Player Packet ch. 4, Storyteller
  Packet). A die of 6+ is a success, a 10 counts two; Difficulty is the number of
  successes needed; no successes is a Painful Failure; a 1 on a Hunger die on a failure
  is a Bestial Failure. No Quickening, Drama or NPC Level.
- **D-02** One command on Discord, `/elder`, with subcommands; command and option names
  stay in English, descriptions are translated.
- **D-03** A Discord **channel is a table**. The Storyteller binds a Chronicle to its
  table channel in the panel (or with `/elder table`); there the Chronicle's
  Storyteller, Masquerade Tracker and language apply, and rolls take Hunger from the
  characters.
- **D-04** Game terms stay in English in every language (Hunger, Willpower, Painful
  Failure, Bestial Failure, Critical Win, Beast's Bargain, Taking Half, Try again,
  Masquerade Tracker, Blood Surge, Impairment, ...).
- **D-05** Hunger is computed from the character's Vitae, never typed.
- **D-06** Everything that manages characters, Chronicles and sessions lives in the
  panel; Discord keeps rolling, the sheet's trackers and table actions.
- **D-07** State is one SQLite file on the data volume; the bot opens no port, and the
  panel is reached only through a Cloudflare Tunnel.
- **D-08** The bot never mentions anyone: text typed by players can't ping `@everyone`
  or a role (`allowedMentions: { parse: [] }`).
- **D-09** Paradox's clan and sect symbols are not in git; the VPS mounts them
  read-only in `symbols/`.

## 2. Functional requirements

### Rolls (Discord and panel)

- **FR-R1** Standard, Power and Self-Control tests: pool as a number or from the
  sheet (Attribute + Skill with specialty, Discipline, power, Attribute, lifepath),
  bonus, malus, Difficulty, reason, NPC roll.
- **FR-R2** After a roll: Willpower reroll (up to 3 normal dice, once per test), the
  optimal reroll, Beast's Bargain after a plain failure, Try again at Difficulty +1,
  Taking Half outside stress.
- **FR-R3** Blood Surge on sheet rolls, with its limits (Duskborn: no limit).
- **FR-R4** Contested tests (`contest`): more successes win; ties go to the higher
  Attribute, then to who started.
- **FR-R5** Prolonged tasks: 3/5/7/10 successes in 3/5/7 rolls; a Painful or Bestial
  Failure ends them; Willpower works on them; a button cancels them.
- **FR-R6** Frenzy: Composure + Resolve as the character stands (Impairment, Blood
  Surge), capped at Humanity; Difficulty: the Hunger dice for hunger frenzy, 3 +
  generation modifier for clan frenzy, plus the generation modifier for a Brujah;
  Willpower reroll, no Beast's Bargain or Try again.
- **FR-R7** Dice show as the bot's own emoji (sorted, Hunger on a second row), as
  numbers beyond 27 dice or before the emoji are loaded.
- **FR-R8** Rolls made on the panel post to the table channel when there is one, and
  work without it; every user has a history of their own rolls (`/tira`).

### Characters and Chronicles

- **FR-C1** A character is tracker-only or has a full sheet from the creation wizard
  (lifepaths, attributes, skills, Disciplines, powers, merits). The wizard runs the
  same engine as the server.
- **FR-C2** Trackers: Health (with baneful damage), Vitae, Willpower, Humanity and
  violations; + and − buttons on Discord and the panel.
- **FR-C3** XP: the Storyteller awards it; spending it follows the advancement rules;
  some sheet choices (Brood Child, a Path) wait for the Storyteller's approval.
- **FR-C4** A Chronicle has a name, sect, tier, language, table channel, an ordered
  list of characters, a Masquerade Tracker (0-10) and can be on air, archived or
  handed over.
- **FR-C5** Invitations: the Storyteller invites a player; the player picks the
  character with a button.
- **FR-C6** Impairment for the scene on a group of Attributes or one (−2 dice on sheet
  rolls). "Chiudi sessione" cancels the prolonged tasks open in the table channel and
  ends the Impairment; the end of a scene (panel or Stream Deck) clears Surges and
  Impairment.
- **FR-C7** Limits: 20 characters per user per server, 10 active Chronicles per
  Storyteller per server, 10 drafts per user.

### OBS scene

- **FR-O1** The whole scene at 1920×1080 or 2560×1440, single frames per character and
  for the Storyteller, the roll box alone and the music alone, all updated within
  about a second of a change.
- **FR-O2** Layouts: Grid, Stage, Sides, and up to 10 saved layouts from the editor;
  transitions (slide, cross, fade, black, none).
- **FR-O3** Frame themes (18 ready, grouped as today's, clan, sect and atmosphere; 10 own),
  each with its name font and size, plate text, corner ornaments and band texture; the roll
  box, Documents and the music box in the table's theme; each character's own theme and colour,
  portraits shown when a webcam is off, reactions to tracker changes.
- **FR-O4** Webcams through VDO.Ninja: a fixed link per character and for the
  Storyteller, video only.
- **FR-O5** Starting and Pause screens with a countdown and their own look and image.
- **FR-O6** Last roll of the Chronicle on air in the roll box; an Ex Libris Document
  card can take its place until the next roll.
- **FR-O7** Now playing from the Storyteller's Spotify.
- **FR-O8** Stream Deck calls for trackers, Chronicle on air, layout, screens, frame
  themes, scene end and hiding a Document.

### Languages

- **FR-L1** The bot answers in the user's Discord language among English, Italian,
  Spanish, French and German, English otherwise; a Chronicle's language overrides it
  in its table channel.
- **FR-L2** The panel speaks Italian or English, by the browser's language.

## 3. Permission rules

These are the rules a security review checks first. A change to one is a product
decision.

- **P-01** A **character** is changed (trackers, name, clan, sheet) by its owner, by the
  Storyteller of the Chronicle it plays in, and on Discord by a server admin. Deleting
  it or handing it over is the owner's alone.
- **P-02** A **Chronicle** is run by its Storyteller, and on Discord also by a server
  admin. In a channel without a Chronicle only server admins count as Storyteller.
- **P-03** Only the Storyteller changes the Masquerade Tracker, sets Impairment, grants
  or refuses a Beast's Bargain, awards XP and approves sheet choices.
- **P-04** A character's **webcam push link** is shown only to whoever may change the
  character (P-01). Handing a character over renews it.
- **P-05** A panel **session** belongs to one Discord user: cookie `HttpOnly`,
  `Secure`, `SameSite=Lax`, 30 days, stored as a hash. Every change needs the CSRF token
  and the panel's own Origin.
- **P-06** The **view key** (`elv_`) opens the OBS pages of its Storyteller's Chronicle
  on air, webcams included. The VDO.Ninja id that shows a webcam can also send one, so
  the view key is treated as a password. The key **without webcams** (`elr_`) opens the
  same pages without the webcam ids. "Nuovi indirizzi" renews both, every webcam id of
  the Storyteller's Chronicles and their own, and closes the streams opened with the
  old keys.
- **P-07** The **Stream Deck key** (`elk_`) is stored as a hash, shown once, revocable,
  sent only in a header, and refused on any request with an `Origin` header.
- **P-08** Ex Libris and Spotify credentials are stored encrypted, never shown again,
  never logged, never sent to a browser or OBS.
- **P-09** Anything on the OBS scene is public. Putting a non-public Ex Libris Document
  on air needs a second press.
- **P-10** Handing a character or a Chronicle over goes only to a member of the same
  Discord server the bot knows.

## 4. Integrations

- **I-01** Discord: bot gateway (`Guilds` intent only), application emojis, OAuth2 login
  with scope `identify`.
- **I-02** VDO.Ninja: one stream id per webcam, in iframes on the OBS pages.
- **I-03** Spotify Web API: each Storyteller's own app, PKCE, scope
  `user-read-currently-playing`, read every 4 s only while an OBS source is open.
- **I-04** Ex Libris bot API (`/bot/v1`): a Storyteller's key; Rooms and Documents; card
  images downloaded once from `files.exlibris.world` (or staging).
- **I-05** Cloudflare Tunnel: the only way in to the panel.
- **I-06** Google Fonts for the OBS pages and the panel's screen preview.

## 5. Non-functional

- **NFR-01** A change reaches OBS within about 1 s (1 s tick, Server-Sent Events).
- **NFR-02** Container limits: 256 MB memory, 100 processes, read-only file system but
  `/data`, no capabilities, rotated logs.
- **NFR-03** Rate limits: 120 requests a minute per address for the pages, the API and the
  streams (the panel's and the overlay's own files have a separate limit of 1,200), 120 changes
  a minute per user, 10 logins a minute per address.
- **NFR-04** Personal data is what `PRIVACY.md` lists; the terms are in `TERMS.md`.

## 6. Open questions

- **OQ-01** Rotating webcam ids at every "Chiudi sessione" would shorten the time a
  leaked id is usable, at the cost of a new link for every player each session. Not
  built (2026-12-15); the product owner decides.
- **OQ-02** VDO.Ninja `&password=` on push and view links: not built, because OBS
  needs the password too and it would make every player copy a new link. Revisit if
  the threat changes.
