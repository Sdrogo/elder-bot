import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { newCharacter } from '../src/game/character.js';
import {
  cleanFrameName,
  FRAME_PRESETS,
  MAX_FRAME_THEMES,
  parseFrameLook,
  parseFrameRef,
} from '../src/state/frames.js';
import { Store } from '../src/state/store.js';
import { createPanelHandler, overlayView } from '../src/web/server.js';

const PUBLIC = 'https://elder.example.com';

let store: Store;
let server: Server;
let base: string;

const fakeDiscord: typeof fetch = async (input) => {
  const url = String(input);
  if (url.endsWith('/oauth2/token')) return Response.json({ access_token: 'at' });
  if (url.endsWith('/users/@me')) return Response.json({ id: '111', username: 'andrea' });
  return new Response('', { status: 404 });
};

beforeEach(async () => {
  store = new Store(':memory:');
  const handle = createPanelHandler({
    store,
    publicUrl: PUBLIC,
    clientId: '42',
    clientSecret: 'shh',
    fetchFn: fakeDiscord,
    guildsOf: async () => [{ id: 'g', name: 'Tavolo' }],
  });
  server = createServer((req, res) => void handle(req, res));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterEach(async () => {
  await new Promise((resolve) => server.close(resolve));
  store.close();
});

const values = newCharacter({ tier: 'neonate', stamina: 3, composure: 4, resolve: 2 });

function character(ownerId: string, name: string) {
  const c = store.campaign.createCharacter({ guildId: 'g', ownerId, name, clan: 'brujah', values });
  if (typeof c !== 'object') throw new Error('setup');
  return c;
}

function chronicle(storytellerId = '111') {
  const ch = store.campaign.createChronicle({
    guildId: 'g',
    storytellerId,
    name: 'Testament',
    sect: 'anarch',
  });
  if (typeof ch !== 'object') throw new Error('setup');
  store.campaign.setLive(ch.id);
  return ch;
}

/** Logs in as user 111 and returns a sender for panel changes. */
async function panel() {
  const start = await fetch(`${base}/login`, { redirect: 'manual' });
  const stateCookie = start.headers.get('set-cookie')!.split(';')[0]!;
  const state = new URL(start.headers.get('location')!).searchParams.get('state')!;
  const back = await fetch(`${base}/callback?code=ok&state=${state}`, {
    redirect: 'manual',
    headers: { cookie: stateCookie },
  });
  const cookie = back.headers.getSetCookie().find((c) => c.startsWith('elder_session='))!;
  const session = cookie.split(';')[0]!;
  const me = (await (await fetch(`${base}/api/me`, { headers: { cookie: session } })).json()) as {
    csrf: string;
  };
  const send = (method: string, path: string, body?: unknown) =>
    fetch(base + path, {
      method,
      headers: {
        cookie: session,
        'content-type': 'application/json',
        'x-csrf-token': me.csrf,
        origin: PUBLIC,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  return { send };
}

describe('frame looks', () => {
  it('start from the theme preset and keep only valid fields', () => {
    const look = parseFrameLook({ theme: 'neon', radius: 2 })!;
    expect(look).toEqual({ ...FRAME_PRESETS.neon, radius: 2 });
    expect(parseFrameLook({ theme: 'neon', corners: 'wavy' })).toBeUndefined();
    expect(parseFrameLook({ radius: 11 })).toBeUndefined();
    expect(parseFrameLook({ portraitSize: 2.5 })).toBeUndefined();
    expect(parseFrameLook({ colors: [] })).toBeUndefined();
    expect(
      parseFrameLook({ colors: ['#aabbcc', '#aabbcc', '#aabbcc', '#aabbcc'] }),
    ).toBeUndefined();
    expect(parseFrameLook({ colors: ['red'] })).toBeUndefined();
    expect(parseFrameLook({ colors: ['#AABBCC'] })!.colors).toEqual(['#aabbcc']);
    expect(parseFrameLook({ theme: 'ugly' })).toBeUndefined();
    expect(parseFrameLook('neon')).toBeUndefined();
    // Movement off and reactions on unless chosen; old saved looks get the same.
    expect(FRAME_PRESETS.neon).toMatchObject({ motion: 'none', speed: 3, reactions: true });
    expect(parseFrameLook({ motion: 'comet', speed: 5, reactions: false })).toMatchObject({
      motion: 'comet',
      speed: 5,
      reactions: false,
    });
    expect(parseFrameLook({ motion: 'spin' })).toBeUndefined();
    expect(parseFrameLook({ speed: 6 })).toBeUndefined();
    expect(parseFrameLook({ reactions: 'yes' })).toBeUndefined();
  });

  it('name themes by id or saved:<n>, and clean the names', () => {
    expect(parseFrameRef('vitae')).toBe('vitae');
    expect(parseFrameRef('saved:4')).toBe('saved:4');
    expect(parseFrameRef('saved:0')).toBeUndefined();
    expect(parseFrameRef('saved:x')).toBeUndefined();
    expect(cleanFrameName('  Notte\u0007 rossa ')).toBe('Notte rossa');
    expect(cleanFrameName('')).toBeUndefined();
    expect(cleanFrameName('x'.repeat(41))).toBeUndefined();
  });

  it('are saved per Storyteller, with a limit and unique names', () => {
    const look = FRAME_PRESETS.filo;
    const a = store.frames.save('111', { name: 'Mio', look });
    if (typeof a !== 'object') throw new Error('setup');
    expect(store.frames.save('111', { name: 'MIO', look })).toBe('duplicate');
    expect(store.frames.save('222', { name: 'Mio', look })).not.toBe('duplicate');
    for (let i = 1; i < MAX_FRAME_THEMES; i++) store.frames.save('111', { name: `T${i}`, look });
    expect(store.frames.save('111', { name: 'Troppo', look })).toBe('limit');
    expect(store.frames.lookOf('222', `saved:${a.id}`)).toBeUndefined();
    expect(store.frames.use('222', `saved:${a.id}`)).toBe(false);

    // Deleting the theme on the table puts the default back.
    expect(store.frames.use('111', `saved:${a.id}`)).toBe(true);
    expect(store.frames.onAir('111')).toBe(`saved:${a.id}`);
    expect(store.frames.remove('111', a.id)).toBe(true);
    expect(store.frames.onAir('111')).toBe('passe');
  });
});

describe('frame themes on the panel', () => {
  it('go on the scene, saved or ready, and reach the overlay', async () => {
    chronicle();
    const { send } = await panel();
    expect(overlayView(store, '111').stage.frame).toEqual(FRAME_PRESETS.passe);
    expect((await send('POST', '/api/stage/frame', { theme: 'neon' })).status).toBe(200);
    expect(overlayView(store, '111').stage.frame).toEqual(FRAME_PRESETS.neon);
    expect((await send('POST', '/api/stage/frame', { theme: 'saved:99' })).status).toBe(404);
    expect((await send('POST', '/api/stage/frame', { theme: 'nope' })).status).toBe(400);

    const look = { ...FRAME_PRESETS.elysium, colors: ['#112233', '#445566'] };
    const res = await send('POST', '/api/stage/frame-themes', { name: 'Corte', look, use: true });
    expect(res.status).toBe(200);
    const { theme } = (await res.json()) as { theme: { id: number } };
    expect(store.frames.onAir('111')).toBe(`saved:${theme.id}`);
    expect(overlayView(store, '111').stage.frame.colors).toEqual(['#112233', '#445566']);
    const again = await send('POST', '/api/stage/frame-themes', { name: 'corte', look });
    expect(again.status).toBe(409);
    const bad = await send('POST', '/api/stage/frame-themes', {
      name: 'Rotto',
      look: { line: 9 },
    });
    expect(bad.status).toBe(400);
    expect((await send('DELETE', `/api/stage/frame-themes/${theme.id}`)).status).toBe(200);
    expect(store.frames.onAir('111')).toBe('passe');
  });

  it('give a character in the Storyteller’s Chronicle their own theme and colour', async () => {
    const ch = chronicle();
    const own = character('222', 'Lucrezia');
    const stranger = character('333', 'Marco');
    store.campaign.join(ch.id, own.id);
    const { send } = await panel();
    const set = (body: unknown) => send('POST', '/api/stage/frame-character', body);
    expect((await set({ id: stranger.id, color: '#ff0000' })).status).toBe(404);
    expect((await set({ id: own.id, color: 'rosso' })).status).toBe(400);
    expect((await set({ id: own.id, theme: 'saved:5' })).status).toBe(400);
    expect((await set({ id: own.id, theme: 'vitae', color: '#FF0000' })).status).toBe(200);
    const view = overlayView(store, '111').characters.find((c) => c.name === 'Lucrezia')!;
    expect(view.frame).toEqual({ look: FRAME_PRESETS.vitae, color: '#ff0000' });
    expect((await set({ id: own.id, theme: null, color: null })).status).toBe(200);
    expect(store.frames.character(own.id)).toEqual({ theme: null, color: null });
  });

  it('change from the Stream Deck by name or in turn', async () => {
    store.frames.save('111', { name: 'Notte', look: FRAME_PRESETS.filo });
    const key = store.overlayKeys.create('111');
    const deck = (query: string) =>
      fetch(`${base}/api/overlay/frames?${query}`, {
        method: 'POST',
        headers: { 'x-elder-token': key },
      });
    expect((await deck('tema=Reliquiario')).status).toBe(200);
    expect(store.frames.onAir('111')).toBe('reliq');
    expect((await deck('tema=notte')).status).toBe(200);
    expect(store.frames.onAir('111')).toMatch(/^saved:/);
    expect((await deck('step=1')).status).toBe(200);
    expect(store.frames.onAir('111')).toBe('passe');
    expect((await deck('step=-1')).status).toBe(200);
    expect(store.frames.onAir('111')).toMatch(/^saved:/);
    expect((await deck('tema=Nessuno')).status).toBe(404);
    expect((await deck('')).status).toBe(400);
  });
});
