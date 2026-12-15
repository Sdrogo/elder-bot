# Project Overview

## What elder-bot is

A Discord bot and its web panel for playing **Vampire: The Masquerade 6e, Alpha 2.0
playtest** online, plus the OBS overlay that puts the table on stream. It rolls the
dice with the playtest's rules (Player Packet ch. 4 "Rules of the Night" and the
Storyteller Packet), keeps the characters and Chronicles, and shows the trackers
around each player's webcam in OBS.

It is run by one person (the product owner) for their own tables, on one VPS. It is
not a public bot: "Public Bot" is off in the Discord Developer Portal (README →
Sicurezza).

## Who uses it

| Person              | Where                   | What they do                                                                                                                                                                                                                                          |
| ------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Player**          | Discord, panel          | Rolls (`/elder roll`, `contest`, `prolonged`, `frenzy`), owns characters, builds a full sheet with the creation wizard, moves their trackers, opens their webcam link.                                                                                |
| **Storyteller**     | Discord, panel, OBS     | Runs Chronicles: picks the table channel and language, invites players, approves sheet choices and XP, the Masquerade Tracker, Impairment, Beast's Bargain; runs the OBS scene (layouts, frame themes, screens, music, Ex Libris cards, Stream Deck). |
| **Server admin**    | Discord                 | Anyone with _Manage Server_ counts as Storyteller on Discord, so a table is never stuck (README; `src/auth/`).                                                                                                                                        |
| **Stream audience** | Twitch/YouTube, via OBS | Sees the scene. Never logs in; everything they see is assumed public.                                                                                                                                                                                 |

## Parts

1. **Discord bot** (`src/index.ts`, `src/commands/`, `src/interactions/`): one `/elder`
   command with subcommands, buttons, selects and modals. Only the `Guilds` intent.
2. **Web panel** (`src/web/server.ts`, `panel/`): Discord login (scope `identify`),
   characters, the creation wizard, the sheet with its roll bar, Chronicles, the OBS
   scene editor, Spotify and Ex Libris links, roll history.
3. **OBS pages** (`overlay/static/`, served at `/overlay/*` by the bot): the whole
   scene, single frames, the roll box and the music block, opened by OBS Browser
   Sources with a view key in the address.
4. **Elder Overlay** (`overlay/`): an optional program on the streamer's PC
   (127.0.0.1) that serves the same pages, standalone or linked to the bot.
5. **Game engine** (`src/game/`, `src/dice/`): the playtest's rules as pure
   functions; the panel runs the same modules in the browser.

## Goals

- Rules first: what the bot computes matches the Alpha 2.0 playtest text. When the
  playtest changes, the rules change in `src/game/` and their tests, with the packet
  cited.
- Fast at the table: a roll is one command or one tap, and every change shows on
  Discord, the panel and OBS within about a second.
- Safe to stream: nothing a viewer sees on stream gives access to anything, and a
  leaked OBS address can be revoked from the panel.
- Small to run: one container, SQLite, no open port on the VPS (Cloudflare Tunnel).

## Out of scope

- Other games or editions than the VtM 6e Alpha 2.0 playtest.
- Voice and video calls (voice stays on Discord, webcams go through VDO.Ninja).
- Hosting the bot for other people's servers as a public service.
- Shipping Paradox's clan and sect symbols: they stay out of git (`symbols/`).

## Where to read next

`context/requirements.md` (what it must do, with IDs), `context/architecture.md`
(how it is built, invariants), `context/progress-tracker.md` (what is done and what
is waiting).
