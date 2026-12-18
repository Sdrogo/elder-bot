// The web panel and the OBS pages on this machine, for trying a change in the browser: an
// in-memory database with sample data, a fake Discord login, a fake Ex Libris (fake-exlibris.ts)
// and no outside service. Nothing here reads .env or touches the bot's real database.
//
//   npm run dev:panel            -> http://127.0.0.1:8787
//   DEV_PANEL_PORT=9000 npm run dev:panel
//   DEV_DISCORD_DELAY_MS=300 npm run dev:panel   -> every fake Discord call takes 300 ms
//
// Log in at /dev-login?as=storyteller (the default) or /dev-login?as=player. The terminal
// prints the OBS addresses with their view keys.
import { createServer } from 'node:http';
import { newCharacter } from '../src/game/character.js';
import { Store } from '../src/state/store.js';
import { brujah } from '../tests/fixtures/sheets.js';
import { createPanelHandler } from '../src/web/server.js';
import { DISCORD_CONCURRENCY, mapLimit } from '../src/web/lookups.js';
import { FAKE_KEYS, fakeExLibris } from './fake-exlibris.js';

const port = Number(process.env.DEV_PANEL_PORT ?? 8787);
const base = `http://127.0.0.1:${port}`;

/** The two people of the sample table: a Storyteller and one player. */
const PEOPLE = {
  storyteller: { id: '100000000000000001', username: 'narratore', global_name: 'Dev Narratore' },
  player: { id: '100000000000000002', username: 'giocatore', global_name: 'Dev Giocatore' },
} as const;
type Who = keyof typeof PEOPLE;
const GUILD = { id: '200000000000000001', name: 'Tavolo di prova' };
const CHANNEL = { id: '300000000000000001', name: '#tavolo' };
/** The servers the bot is on: the sample table and two the sample people are not on. */
const BOT_GUILDS = [
  GUILD,
  { id: '200000000000000002', name: 'Altro server' },
  { id: '200000000000000003', name: 'Terzo server' },
];
/** DEV_DISCORD_DELAY_MS: how long each fake Discord call takes (0 by default). */
const DISCORD_DELAY_MS = Number(process.env.DEV_DISCORD_DELAY_MS ?? 0);
const discordCall = () => new Promise((resolve) => setTimeout(resolve, DISCORD_DELAY_MS));

/** A stand-in for Discord's OAuth: the code names who logs in. */
const fakeDiscord: typeof fetch = async (input, init) => {
  const url = String(input);
  if (url.endsWith('/oauth2/token')) {
    const code = new URLSearchParams(String(init?.body)).get('code') ?? '';
    const who = code.replace(/^dev-/, '');
    if (!(who in PEOPLE)) return new Response('{}', { status: 400 });
    return Response.json({ access_token: `at-${who}`, token_type: 'Bearer' });
  }
  if (url.endsWith('/users/@me')) {
    const auth = new Headers(init?.headers).get('authorization') ?? '';
    const who = auth.replace(/^Bearer at-/, '') as Who;
    return PEOPLE[who] ? Response.json(PEOPLE[who]) : new Response('{}', { status: 401 });
  }
  return new Response('', { status: 404 });
};

/** Spotify is never called from here; Ex Libris is the fake in fake-exlibris.ts (#168). */
const offline: typeof fetch = async () => new Response('offline in dev', { status: 503 });

const store = new Store(':memory:');
seed(store);

const handle = createPanelHandler({
  store,
  publicUrl: base,
  clientId: 'dev-client',
  clientSecret: 'dev-secret',
  fetchFn: fakeDiscord,
  exlibrisFetch: fakeExLibris,
  spotifyFetch: offline,
  // As src/index.ts does: one member lookup per server the bot is on, several at once.
  guildsOf: async (userId) => {
    const found = await mapLimit(BOT_GUILDS, DISCORD_CONCURRENCY, async (guild) => {
      await discordCall();
      return guild.id === GUILD.id && Object.values(PEOPLE).some((p) => p.id === userId);
    });
    return BOT_GUILDS.filter((_guild, i) => found[i]);
  },
  channelsOf: async () => (await discordCall(), [CHANNEL]),
  memberName: async (_guild, id) => (
    await discordCall(),
    Object.values(PEOPLE).find((p) => p.id === id)?.global_name ?? undefined
  ),
  canPost: async () => true,
  // Rolls from the panel are "posted" to the terminal instead of Discord.
  postRoll: async (channelId, message) => {
    const embed = message.embeds[0]?.toJSON();
    console.log(`[roll -> ${channelId}] ${embed?.title ?? ''} ${embed?.description ?? ''}`);
    return { url: `${base}/tira`, id: String(Date.now()) };
  },
  editRoll: async () => undefined,
});

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', base);
  if (req.method === 'GET' && url.pathname === '/dev-login') {
    void devLogin(url.searchParams.get('as'), res);
    return;
  }
  handle(req, res).catch((error) => {
    console.error('Errore del pannello:', error);
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Internal error');
  });
});

/**
 * Runs the real login: asks the panel for /login, keeps its state cookie and goes straight to
 * /callback with a code the fake Discord accepts, as Discord's redirect would.
 */
async function devLogin(as: string | null, res: import('node:http').ServerResponse) {
  const who: Who = as === 'player' ? 'player' : 'storyteller';
  const start = await fetch(`${base}/login`, { redirect: 'manual' });
  const stateCookie = start.headers.get('set-cookie') ?? '';
  const state = new URL(start.headers.get('location') ?? base).searchParams.get('state') ?? '';
  res.writeHead(302, {
    'Set-Cookie': stateCookie,
    Location: `/callback?code=dev-${who}&state=${encodeURIComponent(state)}`,
  });
  res.end();
}

server.listen(port, '127.0.0.1', () => {
  const st = PEOPLE.storyteller.id;
  const v = store.viewKeys.get(st);
  console.log(`Pannello di prova: ${base}`);
  console.log(`  Narratore: ${base}/dev-login?as=storyteller`);
  console.log(`  Giocatore: ${base}/dev-login?as=player`);
  console.log(`  Scena OBS: ${base}/overlay/scena?v=${v}`);
  console.log(`  Tiri OBS:  ${base}/overlay/frame?pg=tiro&v=${store.viewKeys.noCams(st)}`);
  console.log(`  Ex Libris finto, chiave che funziona: ${FAKE_KEYS.ok}`);
  console.log(`    chiave che poi viene rifiutata: ${FAKE_KEYS.revoked}`);
  console.log(`    chiave con Ex Libris lento: ${FAKE_KEYS.slow}`);
  console.log('Database in memoria: si azzera a ogni avvio. Ctrl+C per fermare.');
});

/** A Chronicle on air with two characters, one for each person. */
function seed(s: Store) {
  const { campaign } = s;
  const chronicle = campaign.createChronicle({
    guildId: GUILD.id,
    storytellerId: PEOPLE.storyteller.id,
    name: 'Notti di Prova',
    sect: 'camarilla',
  });
  if (typeof chronicle !== 'object') throw new Error(`seed: ${chronicle}`);
  campaign.bindChannel(chronicle.id, CHANNEL.id);
  const values = newCharacter({ tier: 'neonate', stamina: 3, composure: 3, resolve: 2 });
  // Bruno has a full sheet (the tests' neonate Brujah), so the roll bar works; Lucrezia
  // only has trackers.
  for (const [owner, name, clan, sheet] of [
    [PEOPLE.player.id, 'Bruno', 'brujah', true],
    [PEOPLE.storyteller.id, 'Lucrezia', 'toreador', false],
  ] as const) {
    const c = campaign.createCharacter({
      guildId: GUILD.id,
      ownerId: owner,
      name,
      clan,
      values,
      ...(sheet ? { sheet: { data: brujah(), approvals: [] } } : {}),
    });
    if (typeof c !== 'object') throw new Error(`seed: ${c}`);
    campaign.join(chronicle.id, c.id);
  }
  campaign.setLive(chronicle.id);
}
