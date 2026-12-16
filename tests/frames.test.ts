import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';
import { newCharacter } from '../src/game/character.js';
import {
  cleanFrameName,
  FRAME_PRESETS,
  FRAME_THEMES,
  FrameLooks,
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

/** The OAuth code names who logs in: `ok` is the Storyteller 111, `p` the player 222. */
const fakeDiscord: typeof fetch = async (input, init) => {
  const url = String(input);
  if (url.endsWith('/oauth2/token')) {
    const code = new URLSearchParams(String(init?.body)).get('code');
    return Response.json({ access_token: code === 'p' ? 'at-p' : 'at' });
  }
  if (url.endsWith('/users/@me')) {
    const player = new Headers(init?.headers).get('authorization') === 'Bearer at-p';
    return Response.json(
      player ? { id: '222', username: 'bea' } : { id: '111', username: 'andrea' },
    );
  }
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

/** Logs in (as user 111, or 222 with code `p`) and returns a sender for panel changes. */
async function panel(code = 'ok') {
  const start = await fetch(`${base}/login`, { redirect: 'manual' });
  const stateCookie = start.headers.get('set-cookie')!.split(';')[0]!;
  const state = new URL(start.headers.get('location')!).searchParams.get('state')!;
  const back = await fetch(`${base}/callback?code=${code}&state=${state}`, {
    redirect: 'manual',
    headers: { cookie: stateCookie },
  });
  const cookie = back.headers.getSetCookie().find((c) => c.startsWith('elder_session='))!;
  const session = cookie.split(';')[0]!;
  const me = (await (await fetch(`${base}/api/me`, { headers: { cookie: session } })).json()) as {
    csrf: string;
  };
  const send = (
    method: string,
    path: string,
    body?: unknown,
    { csrf = me.csrf, origin = PUBLIC }: { csrf?: string; origin?: string } = {},
  ) =>
    fetch(base + path, {
      method,
      headers: {
        cookie: session,
        'content-type': 'application/json',
        'x-csrf-token': csrf,
        origin,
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

/** The fields of #126 and the values they draw today's look with (AC11). */
const NEW_DEFAULTS = {
  nameFont: 'fell',
  nameSize: 3,
  plate: 'clan',
  longName: 'cut',
  ornament: 'theme',
  ornamentSize: 3,
  texture: 'none',
};

describe('frame themes of #126', () => {
  it('are 18 ready ones, in the picker order: today, clan, sects, moods', () => {
    expect(FRAME_THEMES).toEqual([
      'passe',
      'elysium',
      'reliq',
      'filo',
      'neon',
      'vitae',
      'gotico',
      'corte',
      'bestiale',
      'occulto',
      'camarilla',
      'anarch',
      'sabbat',
      'barocco',
      'industriale',
      'pergamena',
      'vetrata',
      'noir',
    ]);
    for (const t of FRAME_THEMES) expect(FRAME_PRESETS[t].theme).toBe(t);
  });

  it('keep today’s six as they were, with the new fields at their defaults (AC2, AC11)', () => {
    // Today's presets, written out as they were before #126.
    const before = {
      corners: 'round',
      radius: 4,
      band: 'solid',
      name: 'left',
      symbol: 'plate',
      symbolColor: 'clan',
      portrait: 'round',
      portraitSize: 3,
      colorFrom: 'clan',
      colors: ['#c0262d'],
      accent: 'solid',
      line: 2,
      glow: 0,
      motion: 'none',
      speed: 3,
      reactions: true,
    };
    expect(FRAME_PRESETS.passe).toEqual({ ...before, ...NEW_DEFAULTS, theme: 'passe' });
    expect(FRAME_PRESETS.reliq).toEqual({
      ...before,
      ...NEW_DEFAULTS,
      theme: 'reliq',
      corners: 'chamfer',
      radius: 6,
      name: 'center',
      symbol: 'shield',
      portrait: 'octagon',
      colorFrom: 'custom',
      colors: ['#b8c0c8', '#5a626c'],
      accent: 'gradient',
      line: 3,
    });
    for (const t of ['elysium', 'filo', 'neon', 'vitae'] as const) {
      expect(FRAME_PRESETS[t]).toMatchObject(NEW_DEFAULTS);
    }
  });

  it('give the new themes the choices of the design (HANDOFF.md, the 18-theme table)', () => {
    expect(FRAME_PRESETS.gotico).toMatchObject({
      corners: 'notch',
      radius: 5,
      name: 'center',
      symbol: 'plate',
      symbolColor: 'white',
      portrait: 'octagon',
      colors: ['#cdd6f2', '#4a3f7a'],
      nameFont: 'pirata',
      nameSize: 4,
      longName: 'fit',
      texture: 'stone',
      ornament: 'theme',
    });
    expect(FRAME_PRESETS.occulto).toMatchObject({
      band: 'glass',
      glow: 2,
      motion: 'breathe',
      speed: 2,
      nameFont: 'cormorant',
    });
    expect(FRAME_PRESETS.anarch).toMatchObject({ plate: 'player', accent: 'solid', line: 3 });
    expect(FRAME_PRESETS.barocco).toMatchObject({ ornamentSize: 4, texture: 'damask' });
    expect(FRAME_PRESETS.vetrata).toMatchObject({ ornamentSize: 4, band: 'glass', line: 3 });
    expect(FRAME_PRESETS.noir).toMatchObject({ symbol: 'none', line: 1, nameSize: 5 });
    expect(FRAME_PRESETS.pergamena).toMatchObject({ texture: 'parchment', radius: 4 });
    // Long names shrink on all twelve new themes (decision 6); today's six cut them.
    const fresh = FRAME_THEMES.slice(6);
    expect(fresh).toHaveLength(12);
    for (const t of fresh) expect(FRAME_PRESETS[t].longName).toBe('fit');
    for (const t of FRAME_THEMES.slice(0, 6)) expect(FRAME_PRESETS[t].longName).toBe('cut');
  });

  it('take the new fields from the input and keep them through a save', () => {
    const look = parseFrameLook({
      theme: 'passe',
      nameFont: 'cinzel',
      nameSize: 5,
      plate: 'player',
      longName: 'wrap',
      ornament: 'acanthus',
      ornamentSize: 1,
      texture: 'leather',
    })!;
    expect(look).toEqual({
      ...FRAME_PRESETS.passe,
      nameFont: 'cinzel',
      nameSize: 5,
      plate: 'player',
      longName: 'wrap',
      ornament: 'acanthus',
      ornamentSize: 1,
      texture: 'leather',
    });
    const saved = store.frames.save('111', { name: 'Mio', look });
    if (typeof saved !== 'object') throw new Error('setup');
    expect(store.frames.lookOf('111', `saved:${saved.id}`)).toEqual(look);
  });

  // AC12: one refusal per new field, a value outside its list (or a wrong type).
  it.each([
    ['nameFont', 'comic-sans'],
    ['nameFont', 3],
    ['nameSize', 0],
    ['nameSize', 6],
    ['nameSize', 2.5],
    ['nameSize', '3'],
    ['plate', 'sect'],
    ['plate', ''],
    ['longName', 'scroll'],
    ['ornament', 'skulls'],
    ['ornament', null],
    ['ornamentSize', 0],
    ['ornamentSize', 6],
    ['texture', 'velvet'],
    ['texture', true],
  ])('refuse %s = %j (AC12)', (field, value) => {
    expect(parseFrameLook({ theme: 'gotico', [field]: value })).toBeUndefined();
  });

  it('open a theme saved before #126 with the look it had (AC11)', () => {
    // A row as the code before #126 wrote it: only the old fields.
    const old = {
      theme: 'elysium',
      corners: 'notch',
      radius: 5,
      band: 'solid',
      name: 'center',
      symbol: 'medal',
      symbolColor: 'gold',
      portrait: 'round',
      portraitSize: 4,
      colorFrom: 'custom',
      colors: ['#112233', '#445566'],
      accent: 'gradient',
      line: 2,
      glow: 1,
      motion: 'rotate',
      speed: 3,
      reactions: false,
    };
    const db = new Database(':memory:');
    db.exec(`CREATE TABLE frame_themes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL, name TEXT NOT NULL, look TEXT NOT NULL,
      position INTEGER NOT NULL DEFAULT 0,
      UNIQUE (user_id, name))`);
    db.prepare('INSERT INTO frame_themes (user_id, name, look, position) VALUES (?, ?, ?, 1)').run(
      '111',
      'Vecchio',
      JSON.stringify(old),
    );
    const frames = new FrameLooks(db);
    const [theme] = frames.saved('111');
    expect(theme!.look).toEqual({ ...old, ...NEW_DEFAULTS });
    db.close();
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

  it('pick the new ready themes from the Stream Deck by the same addresses (AC13)', async () => {
    const key = store.overlayKeys.create('111');
    const deck = (query: string) =>
      fetch(`${base}/api/overlay/frames?${query}`, {
        method: 'POST',
        headers: { 'x-elder-token': key },
      });
    // By the name the panel shows, any case, or by the id.
    for (const [name, id] of [
      ['Gotico', 'gotico'],
      ['corte', 'corte'],
      ['BESTIALE', 'bestiale'],
      ['Occulto', 'occulto'],
      ['Camarilla', 'camarilla'],
      ['Anarch', 'anarch'],
      ['Sabbat', 'sabbat'],
      ['Barocco', 'barocco'],
      ['Industriale', 'industriale'],
      ['Pergamena', 'pergamena'],
      ['Vetrata', 'vetrata'],
      ['Noir', 'noir'],
      ['noir', 'noir'],
    ] as const) {
      expect((await deck(`tema=${encodeURIComponent(name)}`)).status).toBe(200);
      expect(store.frames.onAir('111')).toBe(id);
    }
    // «Next theme» goes through the 18 in the picker's order, then back to the first.
    store.frames.use('111', 'vitae');
    expect((await deck('step=1')).status).toBe(200);
    expect(store.frames.onAir('111')).toBe('gotico');
    store.frames.use('111', 'noir');
    expect((await deck('step=1')).status).toBe(200);
    expect(store.frames.onAir('111')).toBe('passe');
    // The new themes go through the same key check: none, or with an Origin, is refused (P-07).
    const none = await fetch(`${base}/api/overlay/frames?tema=Gotico`, { method: 'POST' });
    expect(none.status).toBe(401);
    const withOrigin = await fetch(`${base}/api/overlay/frames?tema=Gotico`, {
      method: 'POST',
      headers: { 'x-elder-token': key, origin: PUBLIC },
    });
    expect(withOrigin.status).toBe(403);
    expect(store.frames.onAir('111')).toBe('passe');
  });

  // P-02: only the Chronicle's Storyteller saves frames, as before #126; the new fields change
  // nothing about who may.
  it('refuse a player, a change without CSRF or from another site, and another’s theme', async () => {
    chronicle();
    const look = { ...FRAME_PRESETS.gotico, ornament: 'ankh', texture: 'metal' };
    const player = await panel('p');
    for (const [path, body] of [
      ['/api/stage/frame-themes', { name: 'Mio', look }],
      ['/api/stage/frame', { theme: 'gotico' }],
    ] as const) {
      expect((await player.send('POST', path, body)).status).toBe(403);
    }
    expect(store.frames.saved('222')).toEqual([]);
    const st = await panel();
    const noCsrf = await st.send(
      'POST',
      '/api/stage/frame-themes',
      { name: 'Mio', look },
      {
        csrf: 'wrong',
      },
    );
    expect(noCsrf.status).toBe(403);
    const elsewhere = await st.send(
      'POST',
      '/api/stage/frame',
      { theme: 'gotico' },
      { origin: 'https://evil.example' },
    );
    expect(elsewhere.status).toBe(403);
    expect(store.frames.saved('111')).toEqual([]);
    expect(store.frames.onAir('111')).toBe('passe');
    // A saved theme of another Storyteller cannot be changed, used or given to a character.
    const theirs = store.frames.save('333', { name: 'Loro', look: FRAME_PRESETS.noir });
    if (typeof theirs !== 'object') throw new Error('setup');
    const edit = await st.send('POST', '/api/stage/frame-themes', {
      id: theirs.id,
      name: 'Rubato',
      look,
    });
    expect(edit.status).toBe(404);
    expect(store.frames.saved('333')[0]!.look).toEqual(FRAME_PRESETS.noir);
    expect(
      (await st.send('POST', '/api/stage/frame', { theme: `saved:${theirs.id}` })).status,
    ).toBe(404);
    // The same body with the new fields goes through for the Storyteller.
    const okRes = await st.send('POST', '/api/stage/frame-themes', {
      name: 'Mio',
      look,
      use: true,
    });
    expect(okRes.status).toBe(200);
    expect(overlayView(store, '111').stage.frame).toMatchObject({
      ornament: 'ankh',
      texture: 'metal',
    });
  });
});

describe('player names on the scene (#126 AC5, AC6, P-09)', () => {
  const names: Record<string, string> = { '222': 'Bea', '111': 'Andrea il Narratore' };
  const lookup = (_guild: string, user: string) => names[user];

  it('are sent only for a frame whose look shows the player', () => {
    const ch = chronicle();
    const a = character('222', 'Lucrezia');
    const b = character('333', 'Marco');
    store.campaign.join(ch.id, a.id);
    store.campaign.join(ch.id, b.id);
    // The table's theme shows the clan: no player's name reaches the scene.
    let view = overlayView(store, '111', { names: lookup });
    expect(view.characters.map((c) => c.player)).toEqual([null, null]);
    expect(view.chronicle!.storyteller).toBeNull();
    expect(JSON.stringify(view)).not.toContain('Bea');
    // A theme with «Nome e giocatore» on the table: the names Discord gave, the Storyteller's
    // own on their frame (decision 7); an unknown player gets none (AC6).
    store.frames.use('111', 'anarch');
    view = overlayView(store, '111', { names: lookup });
    expect(view.characters.map((c) => c.player)).toEqual(['Bea', null]);
    expect(view.chronicle!.storyteller).toBe('Andrea il Narratore');
    // A character's own theme decides for their frame alone.
    store.frames.use('111', 'passe');
    store.frames.setCharacter(b.id, { theme: 'noir' });
    names['333'] = 'Marco P.';
    view = overlayView(store, '111', { names: lookup });
    expect(view.characters.map((c) => c.player)).toEqual([null, 'Marco P.']);
    expect(view.chronicle!.storyteller).toBeNull();
    // Without a lookup (the overlay program's own API) no name is ever sent.
    store.frames.use('111', 'anarch');
    view = overlayView(store, '111');
    expect(view.characters.map((c) => c.player)).toEqual([null, null]);
    expect(view.chronicle!.storyteller).toBeNull();
  });
});

// The Cornici tab's preview shows a draft with «Nome e giocatore» before it goes on air, so the
// panel gets the names of the players of the Chronicle on air (#126 PR 2, question 1). Only the
// Storyteller who runs it gets them (P-02); OBS still gets a name only for a look on air (P-09).
describe('player names for the Cornici preview (#126, P-02, P-09)', () => {
  let named: Server;
  let namedBase: string;
  const names: Record<string, string> = { '222': 'Bea', '111': 'Andrea il Narratore' };

  beforeEach(async () => {
    const handle = createPanelHandler({
      store,
      publicUrl: PUBLIC,
      clientId: '42',
      clientSecret: 'shh',
      fetchFn: fakeDiscord,
      guildsOf: async () => [{ id: 'g', name: 'Tavolo' }],
      memberName: async (_guild, id) => names[id],
    });
    named = createServer((req, res) => void handle(req, res));
    await new Promise<void>((resolve) => named.listen(0, '127.0.0.1', resolve));
    namedBase = `http://127.0.0.1:${(named.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    await new Promise((resolve) => named.close(resolve));
  });

  interface FramesMe {
    overlay: {
      frames: {
        characters: { name: string; scene: string; player: string | null }[];
        storyteller: string | null;
      };
    } | null;
  }

  async function meAs(code: string): Promise<{ body: FramesMe; text: string }> {
    const start = await fetch(`${namedBase}/login`, { redirect: 'manual' });
    const stateCookie = start.headers.get('set-cookie')!.split(';')[0]!;
    const state = new URL(start.headers.get('location')!).searchParams.get('state')!;
    const back = await fetch(`${namedBase}/callback?code=${code}&state=${state}`, {
      redirect: 'manual',
      headers: { cookie: stateCookie },
    });
    const cookie = back.headers.getSetCookie().find((c) => c.startsWith('elder_session='))!;
    const res = await fetch(`${namedBase}/api/me`, { headers: { cookie: cookie.split(';')[0]! } });
    const text = await res.text();
    return { body: JSON.parse(text) as FramesMe, text };
  }

  it('give the Storyteller the names of the players on air, and their own', async () => {
    const ch = chronicle();
    for (const [owner, name] of [
      ['222', 'Lucrezia'],
      ['333', 'Marco'],
      ['111', 'Ottavio'],
    ] as const) {
      store.campaign.join(ch.id, character(owner, name).id);
    }
    const { body } = await meAs('ok');
    const frames = body.overlay!.frames;
    // 333 is not known to Discord: no name, as on the scene (AC6).
    expect(frames.characters.map((c) => [c.scene, c.player])).toEqual([
      ['lucrezia', 'Bea'],
      ['marco', null],
      ['ottavio', 'Andrea il Narratore'],
    ]);
    // `scene` is the id the scene gives the character's frame ('pg:<id>' in frame.js).
    const ids = overlayView(store, '111').characters.map((c) => c.id);
    expect(frames.characters.map((c) => c.scene)).toEqual(ids);
    expect(frames.storyteller).toBe('Andrea il Narratore');
    // The scene itself is unchanged: the table's theme shows the clan, so no name reaches OBS.
    const view = overlayView(store, '111', { names: (_g, id) => names[id] });
    expect(view.characters.map((c) => c.player)).toEqual([null, null, null]);
    expect(view.chronicle!.storyteller).toBeNull();
  });

  it('give a player, or a Storyteller of another Chronicle, none of them', async () => {
    const ch = chronicle();
    store.campaign.join(ch.id, character('222', 'Lucrezia').id);
    // The player 222 runs no Chronicle: no Scena OBS, so no frames and no names.
    const player = await meAs('p');
    expect(player.body.overlay).toBeNull();
    expect(player.text).not.toContain('Andrea il Narratore');
    // 222 runs a Chronicle of their own, on air: they see their own table, not 111's players.
    const theirs = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '222',
      name: 'Altra notte',
      sect: 'camarilla',
    });
    if (typeof theirs !== 'object') throw new Error('setup');
    store.campaign.setLive(theirs.id);
    const other = await meAs('p');
    expect(other.body.overlay!.frames.characters).toEqual([]);
    expect(other.text).not.toContain('Andrea il Narratore');
  });
});
