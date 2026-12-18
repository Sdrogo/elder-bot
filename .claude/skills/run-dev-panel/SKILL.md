---
name: run-dev-panel
description: Start elder-bot's web panel and OBS pages on this machine with sample data and a fake Discord login, log in as the Storyteller or a player, take screenshots, and stop it. Use before trying or showing a panel or OBS change in a browser. Never uses .env, the real bot or its database.
---

# Run the dev panel

`npm run dev:panel` (`scripts/dev-panel.ts`) starts the real panel handler from
`src/web/server.ts` with:

- an **in-memory database**, seeded at every start: Chronicle "Notti di Prova"
  (Camarilla, on air, bound to `#tavolo`) with two characters: Bruno, the
  player's neonate Brujah with a **full sheet** (the roll bar on `/scheda` and
  `/tira` works with him), and Lucrezia, the Storyteller's Toreador with
  trackers only;
- a **fake Discord**: no OAuth app, no network; two people, the Storyteller
  (`100000000000000001`, "Dev Narratore") and a player
  (`100000000000000002`, "Dev Giocatore");
- a **fake Ex Libris** (`scripts/fake-exlibris.ts`, #168): link with
  `exl_dev_collegata_0000000000` on `/exlibris` (three Rooms, 37 Documents in
  «Roma by Night»); `exl_dev_revocata_00000000000` links and is then refused
  (the «key no longer accepted» case); `exl_dev_lenta_00000000000000` makes the
  Documents time out. Thumbnails point at `files.exlibris.world`, which has no
  network here: the browser shows each Document's initial (a Playwright
  `context.route` can serve pictures for screenshots). The bot allows 100 Ex Libris calls
  a minute per Storyteller: a long script may hit «Troppi tentativi»;
- Spotify **offline** (it answers 503); panel rolls are printed
  in the terminal instead of being posted to Discord.

It reads no `.env` and never connects to Discord.

## Start

From the checkout you are testing (after `npm ci`):

```bash
npm run dev:panel > <scratchpad>/dev-panel.log 2>&1 &
```

Run it in the background (the Bash tool's `run_in_background`, or `&`) and
note the process id. `DEV_PANEL_PORT=9000` picks another port (default 8787).
`DEV_DISCORD_DELAY_MS=300` makes every fake Discord call take 300 ms (the bot is on three fake
servers), to see the loader and time `/api/me`; above 1500 `/api/me` answers without the names.
The log prints, within a few seconds:

```
Pannello di prova: http://127.0.0.1:8787
  Narratore: http://127.0.0.1:8787/dev-login?as=storyteller
  Giocatore: http://127.0.0.1:8787/dev-login?as=player
  Scena OBS: http://127.0.0.1:8787/overlay/scena?v=elv_...
  Tiri OBS:  http://127.0.0.1:8787/overlay/frame?pg=tiro&v=elr_...
```

## Log in and look

- Open `/dev-login?as=storyteller` or `/dev-login?as=player`: it runs the real
  login flow and lands on the panel with a session cookie. Use a separate
  browser context for each person.
- OBS pages: the addresses in the log; add `&webcam=0` to skip the VDO.Ninja
  iframes, which can't load without network.
- Changes made in the panel (as the Storyteller: "Nuovi indirizzi", layouts,
  screens) change the keys and data in memory; read the new addresses from the
  panel's "Indirizzi" tab.

A Playwright sketch (Chromium is preinstalled in cloud sessions):

```js
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('pageerror', (e) => console.log('page error', e.message));
  await page.goto('http://127.0.0.1:8787/dev-login?as=storyteller');
  await page.screenshot({ path: '<scratchpad>/storyteller.png' });
  await page.setViewportSize({ width: 375, height: 800 }); // phone
  await page.screenshot({ path: '<scratchpad>/storyteller-phone.png' });
  await browser.close();
})();
```

Save scripts and screenshots in your scratchpad, not in the repository.

## Stop

Stop the process you started, by its id (`kill <pid>`), or
`pkill -f "tsx scripts/dev-panel.ts"` if you started only that one. Data is
lost on stop, by design.

## What it can't show

- Discord itself (slash commands, buttons, embeds): covered by the tests; a try
  on the test server needs the product owner's `.env` and is theirs to run.
- VDO.Ninja webcams, real Spotify tracks and real Ex Libris Documents.
