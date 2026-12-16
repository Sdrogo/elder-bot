import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { newCharacter } from '../src/game/character.js';
import { judge, type RollRequest } from '../src/game/roll.js';
import { labelOf, showRoll, shownTest } from '../src/game/shownRoll.js';
import Database from 'better-sqlite3';
import {
  camLinks,
  imageType,
  isCamId,
  parseLayoutItems,
  Stage,
  TRANSITION_HOLD,
  USER_ROLL_HISTORY,
  type SavedLayout,
} from '../src/state/stage.js';
import { Store } from '../src/state/store.js';
import { createPanelHandler, overlayView } from '../src/web/server.js';

const PUBLIC = 'https://elder.example.com';
const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(32, 1),
]);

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
  const send = (method: string, path: string, body?: unknown, type = 'application/json') =>
    fetch(base + path, {
      method,
      headers: { cookie: session, 'content-type': type, 'x-csrf-token': me.csrf, origin: PUBLIC },
      body: body === undefined ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body),
    });
  const meNow = async () =>
    (await (await fetch(`${base}/api/me`, { headers: { cookie: session } })).json()) as {
      characters: { id: number; cam: { push: string; view: string } | null }[];
      overlay: {
        stage: { resolution: string; layout: string; rollBox: boolean; background: string | null };
      } | null;
    };
  return { send, meNow };
}

describe('webcams', () => {
  it('make unguessable VDO.Ninja links without the microphone', () => {
    const cam = 'elder' + 'ab'.repeat(10);
    expect(isCamId(cam)).toBe(true);
    const links = camLinks(cam, 'Lucrezia Rossi');
    expect(links.push).toBe(
      `https://vdo.ninja/?push=${cam}&webcam&audiodevice=0&label=Lucrezia%20Rossi`,
    );
    expect(links.view).toContain(`view=${cam}`);
    expect(links.view).toContain('noaudio');
  });

  it('are made by the player for their character and shown in the overlay', async () => {
    const own = character('111', 'Lucrezia');
    const other = character('222', 'Marco');
    const { send, meNow } = await panel();
    expect((await send('POST', `/api/characters/${other.id}/cam`)).status).toBe(404);
    expect((await send('POST', `/api/characters/${own.id}/cam`)).status).toBe(200);
    const cam = (await meNow()).characters[0]!.cam!;
    expect(cam.push).toMatch(/^https:\/\/vdo\.ninja\/\?push=elder[0-9a-f]{20}&/);

    const ch = chronicle('333');
    store.campaign.join(ch.id, own.id);
    const id = store.stage.camOf(own.id)!;
    expect(overlayView(store, '333').characters[0]!.cam).toBe(id);

    // DELETE removes the webcam, never the character.
    expect((await send('DELETE', `/api/characters/${own.id}/cam`)).status).toBe(200);
    expect(store.campaign.getCharacter(own.id)).toBeDefined();
    expect(store.stage.camOf(own.id)).toBeUndefined();
  });
});

describe('scene settings', () => {
  it('are for Storytellers, checked, and reach the overlay', async () => {
    const { send, meNow } = await panel();
    expect((await send('POST', '/api/stage', { layout: 'sides' })).status).toBe(403);
    chronicle();
    expect((await send('POST', '/api/stage', { layout: 'circle' })).status).toBe(400);
    expect((await send('POST', '/api/stage', { resolution: '4k' })).status).toBe(400);
    const ok = await send('POST', '/api/stage', {
      layout: 'stage',
      resolution: '1440',
      rollBox: false,
    });
    expect(ok.status).toBe(200);
    expect((await meNow()).overlay!.stage).toMatchObject({
      layout: 'stage',
      resolution: '1440',
      rollBox: false,
    });
    expect(overlayView(store, '111').stage).toMatchObject({
      width: 2560,
      height: 1440,
      layout: 'stage',
    });
    expect((await send('POST', '/api/stage/cam')).status).toBe(200);
    expect(overlayView(store, '111').stage.cam).toMatch(/^elder/);
  });

  it('keep a background image that only the view key shows', async () => {
    chronicle();
    const { send, meNow } = await panel();
    const text = Buffer.from('<svg onload="alert(1)"></svg>');
    expect((await send('PUT', '/api/stage/background', text, 'image/png')).status).toBe(415);
    expect((await send('PUT', '/api/stage/background', PNG, 'image/png')).status).toBe(200);
    const tag = (await meNow()).overlay!.stage.background;
    expect(tag).toBeTruthy();
    expect((await fetch(`${base}/overlay/background`)).status).toBe(401);
    const v = store.viewKeys.get('111');
    const image = await fetch(`${base}/overlay/background?v=${v}&t=${tag}`);
    expect(image.status).toBe(200);
    expect(image.headers.get('content-type')).toBe('image/png');
    expect(Buffer.from(await image.arrayBuffer()).equals(PNG)).toBe(true);
    expect((await send('DELETE', '/api/stage/background')).status).toBe(200);
    expect((await fetch(`${base}/overlay/background?v=${v}`)).status).toBe(404);
  });

  it('refuse a background over 8 MB', async () => {
    chronicle();
    const { send } = await panel();
    const big = Buffer.concat([PNG, Buffer.alloc(8 * 1024 * 1024)]);
    expect((await send('PUT', '/api/stage/background', big, 'image/png')).status).toBe(413);
  });

  it('tells images from their first bytes', () => {
    expect(imageType(PNG)).toBe('image/png');
    expect(imageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(imageType(Buffer.from('RIFF\0\0\0\0WEBPVP8 '))).toBe('image/webp');
    expect(imageType(Buffer.from('GIF89a'))).toBeUndefined();
  });
});

describe('roll box', () => {
  const request: RollRequest = {
    channelId: 'c',
    userId: '222',
    dice: 5,
    difficulty: 3,
    modifier: 0,
    hunger: 2,
    takeHalf: false,
    retry: false,
  };

  it('shows the dice and the result in game terms', () => {
    const shown = shownTest('Lucrezia', 'Persuasion', judge(request, [10, 6, 3], [1, 2]));
    expect(shown).toMatchObject({
      label: 'Persuasion',
      difficulty: 3,
      sides: [{ who: 'Lucrezia', normal: [10, 6, 3], hunger: [1, 2], successes: 3 }],
      outcome: 'Critical Win',
      tone: 'critical',
    });
    const bestial = shownTest('Lucrezia', 'x', judge(request, [6, 3, 3], [1, 2]));
    expect(bestial).toMatchObject({ outcome: 'Bestial Failure', tone: 'bestial' });
    expect(labelOf('Andrea: Persuasion', 'Andrea')).toBe('Persuasion');
  });

  it('goes to the Chronicle on air where the roller has a character', () => {
    const ch = chronicle();
    const pc = character('222', 'Lucrezia');
    store.campaign.join(ch.id, pc.id);
    const where = { guildId: 'g', channelId: 'unbound', userId: '222', displayName: 'Marco' };
    showRoll(store, where, (who) => shownTest(who, 'Persuasion', judge(request, [6], [7])));
    expect(overlayView(store, '111').roll).toMatchObject({
      label: 'Persuasion',
      sides: [{ who: 'Lucrezia' }],
    });

    // The Storyteller rolling for an NPC: their own Chronicle on air, under their name.
    const st = { guildId: 'g', channelId: 'unbound', userId: '111', displayName: 'Andrea' };
    showRoll(store, st, (who) => shownTest(who, 'NPC', judge(request, [2], [])));
    expect(overlayView(store, '111').roll!.sides[0]!.who).toBe('Andrea');

    // Someone with no Chronicle on air: nothing kept.
    const stranger = { guildId: 'g', channelId: 'unbound', userId: '999', displayName: 'X' };
    showRoll(store, stranger, (who) => shownTest(who, 'Other', judge(request, [2], [])));
    expect(overlayView(store, '111').roll!.label).toBe('NPC');
  });
});

describe('the music block in a saved layout', () => {
  const base = {
    players: [{ x: 20, y: 0, w: 8, h: 6 }],
    storyteller: { x: 0, y: 0, w: 20, h: 13 },
    roll: { x: 28, y: 0, w: 4, h: 18 },
  };

  it('is optional, so layouts saved before it still load', () => {
    expect(parseLayoutItems(base)).toEqual(base);
    expect(parseLayoutItems({ ...base, music: { x: 0, y: 16, w: 9, h: 2 } })).toEqual({
      ...base,
      music: { x: 0, y: 16, w: 9, h: 2 },
    });
    expect(parseLayoutItems({ ...base, music: { x: 0, y: 16, w: 9, h: 2, hidden: true } })).toEqual(
      { ...base, music: { x: 0, y: 16, w: 9, h: 2, hidden: true } },
    );
  });

  it('must sit on the grid like every other box', () => {
    for (const music of [{ x: 30, y: 0, w: 4, h: 2 }, { x: 0, y: 0, w: 1, h: 2 }, 'x', null]) {
      expect(parseLayoutItems({ ...base, music })).toBeUndefined();
    }
  });
});

describe('saved layouts', () => {
  const items = {
    players: [
      { x: 20, y: 0, w: 8, h: 6 },
      { x: 20, y: 6, w: 8, h: 6, hidden: true },
    ],
    storyteller: { x: 0, y: 0, w: 20, h: 13 },
    roll: { x: 28, y: 0, w: 4, h: 18 },
  };

  it('are saved on the grid, put on the scene and reach the overlay', async () => {
    const ch = chronicle();
    store.campaign.join(ch.id, character('222', 'Lucrezia').id);
    const { send } = await panel();
    const bad = { ...items, roll: { x: 30, y: 0, w: 4, h: 18 } };
    expect((await send('POST', '/api/stage/layouts', { name: 'Fuori', items: bad })).status).toBe(
      400,
    );
    expect((await send('POST', '/api/stage/layouts', { name: '', items })).status).toBe(400);
    const res = await send('POST', '/api/stage/layouts', { name: 'Combattimento', items });
    expect(res.status).toBe(200);
    const { layout } = (await res.json()) as { layout: { id: number } };
    expect(
      (await send('POST', '/api/stage/layouts', { name: 'combattimento', items })).status,
    ).toBe(409);

    expect(overlayView(store, '111').stage.custom).toBeNull();
    expect((await send('POST', '/api/stage/layout', { id: layout.id })).status).toBe(200);
    expect(overlayView(store, '111').stage.custom).toEqual({ name: 'Combattimento', items });

    expect((await send('DELETE', `/api/stage/layouts/${layout.id}`)).status).toBe(200);
    expect(overlayView(store, '111').stage.custom).toBeNull();
  });

  it('are only for Storytellers and at most ten each', async () => {
    const { send } = await panel();
    expect((await send('POST', '/api/stage/layouts', { name: 'X', items })).status).toBe(403);
    chronicle();
    for (let i = 0; i < 10; i++) {
      expect((await send('POST', '/api/stage/layouts', { name: `L${i}`, items })).status).toBe(200);
    }
    expect((await send('POST', '/api/stage/layouts', { name: 'L10', items })).status).toBe(409);
  });

  it('switch from the Stream Deck by name, in turn, or back to automatic', async () => {
    chronicle();
    const a = store.stage.saveLayout('111', { name: 'Dialogo', items });
    const b = store.stage.saveLayout('111', { name: 'Combattimento', items });
    if (typeof a !== 'object' || typeof b !== 'object') throw new Error('setup');
    const key = store.overlayKeys.create('111');
    const deck = (query: string) =>
      fetch(`${base}/api/overlay/layout?${query}`, {
        method: 'POST',
        headers: { 'x-elder-token': key },
      });
    expect((await deck('name=COMBATTIMENTO')).status).toBe(200);
    expect(store.stage.settings('111').activeLayout).toBe(b.id);
    await deck('step=1');
    expect(store.stage.settings('111').activeLayout).toBe(a.id);
    await deck('step=-1');
    expect(store.stage.settings('111').activeLayout).toBe(b.id);
    await deck('auto=1');
    expect(store.stage.settings('111').activeLayout).toBeUndefined();
    expect((await deck('name=Nessuno')).status).toBe(404);
    expect((await deck('')).status).toBe(400);
    // The automatic layouts too: by id, or by the name the panel shows.
    await deck('name=Dialogo');
    expect((await deck('preset=stage')).status).toBe(200);
    expect(store.stage.settings('111')).toMatchObject({ layout: 'stage' });
    expect(store.stage.settings('111').activeLayout).toBeUndefined();
    expect((await deck('name=Ai%20lati')).status).toBe(200);
    expect(store.stage.settings('111').layout).toBe('sides');
    expect((await deck('preset=circle')).status).toBe(404);
  });

  it('can be put in order, and the Stream Deck steps through them in that order', async () => {
    chronicle();
    const { send } = await panel();
    const made = ['A', 'B', 'C'].map((name) => store.stage.saveLayout('111', { name, items }));
    const [a, b, c] = made.map((l) => {
      if (typeof l !== 'object') throw new Error('setup');
      return l;
    }) as [SavedLayout, SavedLayout, SavedLayout];
    const names = () => store.stage.layouts('111').map((l) => l.name);
    expect(names()).toEqual(['A', 'B', 'C']);
    expect((await send('POST', '/api/stage/order', { id: c.id, delta: -1 })).status).toBe(200);
    expect(names()).toEqual(['A', 'C', 'B']);
    expect((await send('POST', '/api/stage/order', { id: a.id, delta: 5 })).status).toBe(200);
    expect(names()).toEqual(['C', 'B', 'A']);
    expect((await send('POST', '/api/stage/order', { id: 999, delta: 1 })).status).toBe(404);
    expect((await send('POST', '/api/stage/order', { id: a.id, delta: 'x' })).status).toBe(400);
    // A new layout goes last.
    store.stage.saveLayout('111', { name: 'D', items });
    expect(names()).toEqual(['C', 'B', 'A', 'D']);

    const key = store.overlayKeys.create('111');
    const step = () =>
      fetch(`${base}/api/overlay/layout?step=1`, {
        method: 'POST',
        headers: { 'x-elder-token': key },
      });
    await step();
    expect(store.stage.settings('111').activeLayout).toBe(c.id);
    await step();
    expect(store.stage.settings('111').activeLayout).toBe(b.id);
  });

  it('tell the panel which layout is on the scene', async () => {
    chronicle();
    const { send } = await panel();
    const l = store.stage.saveLayout('111', { name: 'A', items });
    if (typeof l !== 'object') throw new Error('setup');
    const onAir = async () => (await send('GET', '/api/stage/onair')).json();
    expect(await onAir()).toEqual({ layout: 'grid', active: null, screen: null, document: null });
    store.stage.useLayout('111', l.id);
    expect(await onAir()).toEqual({ layout: 'grid', active: l.id, screen: null, document: null });
  });

  it('put a Starting or Pause screen with a countdown over the scene', async () => {
    chronicle();
    const { send } = await panel();
    const screen = (body: unknown) => send('POST', '/api/stage/screen', body);
    expect(store.stage.screen('111')).toBeUndefined();
    const before = Date.now();
    expect(
      (await screen({ kind: 'starting', minutes: 10, title: ' Stasera: Testament ' })).status,
    ).toBe(200);
    const up = store.stage.screen('111');
    expect(up?.kind).toBe('starting');
    expect(up?.title).toBe('Stasera: Testament');
    expect(up!.until! - before).toBeGreaterThanOrEqual(600_000);
    expect(up!.until! - Date.now()).toBeLessThanOrEqual(600_000);
    expect(overlayView(store, '111').screen?.kind).toBe('starting');
    const onAir = (await (await send('GET', '/api/stage/onair')).json()) as { screen: string };
    expect(onAir.screen).toBe('starting');
    expect((await screen({ add: 5 })).status).toBe(200);
    expect(store.stage.screen('111')!.until! - up!.until!).toBe(300_000);
    // No countdown, the screen's own words.
    expect((await screen({ kind: 'pause' })).status).toBe(200);
    expect(store.stage.screen('111')).toEqual({ kind: 'pause', until: null, title: null });
    expect((await screen({ kind: 'nope' })).status).toBe(400);
    expect((await screen({ kind: 'pause', minutes: 999 })).status).toBe(400);
    expect((await screen({ kind: 'pause', title: 'x'.repeat(61) })).status).toBe(400);
    expect((await screen({ kind: null })).status).toBe(200);
    expect(store.stage.screen('111')).toBeUndefined();
    expect((await screen({ add: 5 })).status).toBe(409);

    // The same from the Stream Deck, all in the address.
    const key = store.overlayKeys.create('111');
    const deck = (query: string) =>
      fetch(`${base}/api/overlay/screen?${query}`, {
        method: 'POST',
        headers: { 'x-elder-token': key },
      });
    expect((await deck('show=pause&min=5')).status).toBe(200);
    expect(store.stage.screen('111')?.kind).toBe('pause');
    expect((await deck('add=2.5')).status).toBe(200);
    expect((await deck('show=pause&min=abc')).status).toBe(400);
    expect((await deck('show=off')).status).toBe(200);
    expect(store.stage.screen('111')).toBeUndefined();
  });

  it('let the Storyteller style the screens and give each its own image', async () => {
    chronicle();
    const { send } = await panel();
    expect(store.stage.screenStyle('111').font).toBe('fell');
    const style = (body: unknown) => send('POST', '/api/stage/screen-style', body);
    expect(
      (await style({ font: 'cinzel', text: '#FFAA00', place: 'bottom-left', dim: 80 })).status,
    ).toBe(200);
    expect(store.stage.screenStyle('111')).toMatchObject({
      font: 'cinzel',
      text: '#ffaa00',
      place: 'bottom-left',
      dim: 80,
      accent: '#c9a45c',
    });
    // One field at a time keeps the others.
    expect((await style({ chronicle: false })).status).toBe(200);
    expect(store.stage.screenStyle('111')).toMatchObject({ font: 'cinzel', chronicle: false });
    // Bigger words, each line its own size, anywhere on the screen.
    const more = {
      place: 'free',
      x: 12,
      y: 80,
      align: 'left',
      size: 250,
      countSize: 400,
      gap: 250,
      countSpace: -50,
      tracking: 12,
    };
    expect((await style({ ...more, outline: 6, fit: 'contain', countFont: 'oswald' })).status).toBe(
      200,
    );
    expect(store.stage.screenStyle('111')).toMatchObject({ ...more, outline: 6, fit: 'contain' });
    for (const bad of [
      { font: 'comic' },
      { text: 'red' },
      { size: 500 },
      { place: 'middle' },
      { x: 101 },
      { align: 'justify' },
      { titleSize: 10 },
      { gap: 500 },
      { countSpace: -300 },
      { tracking: 1.5 },
    ]) {
      expect((await style(bad)).status).toBe(400);
    }
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
      'base64',
    );
    const put = await send('PUT', '/api/stage/screen-image-pause', png, 'image/png');
    expect(put.status).toBe(200);
    expect(store.stage.screenImageTags('111').pause).toBeTruthy();
    store.stage.showScreen('111', 'pause', 5, null);
    const view = overlayView(store, '111').screen;
    expect(view?.style.font).toBe('cinzel');
    expect(view?.image).toBe(store.stage.screenImageTags('111').pause);
    store.stage.showScreen('111', 'starting', 5, null);
    expect(overlayView(store, '111').screen?.image).toBeNull();
    expect((await send('DELETE', '/api/stage/screen-image-pause')).status).toBe(200);
    expect(store.stage.screenImageTags('111').pause).toBeUndefined();
  });

  it('hide the automatic layouts the Storyteller does not use', async () => {
    chronicle();
    const { send } = await panel();
    expect(store.stage.settings('111').hiddenPresets).toEqual([]);
    const hide = (list: unknown) => send('POST', '/api/stage', { hiddenPresets: list });
    expect((await hide(['sides', 'stage'])).status).toBe(200);
    // Kept in the list's own order, whatever order they came in.
    expect(store.stage.settings('111').hiddenPresets).toEqual(['stage', 'sides']);
    // Other settings leave them alone.
    store.stage.update('111', { rollBox: false });
    expect(store.stage.settings('111').hiddenPresets).toEqual(['stage', 'sides']);
    expect((await hide(['nope'])).status).toBe(400);
    expect((await hide('stage')).status).toBe(400);
    expect((await hide([])).status).toBe(200);
    expect(store.stage.settings('111').hiddenPresets).toEqual([]);
  });

  it('prefer a saved layout to an automatic one with the same name', async () => {
    chronicle();
    const mine = store.stage.saveLayout('111', { name: 'Palco', items });
    if (typeof mine !== 'object') throw new Error('setup');
    const key = store.overlayKeys.create('111');
    const res = await fetch(`${base}/api/overlay/layout?name=palco`, {
      method: 'POST',
      headers: { 'x-elder-token': key },
    });
    expect(res.status).toBe(200);
    expect(store.stage.settings('111').activeLayout).toBe(mine.id);
  });

  it('change with the transition set on the panel, or a one-off one from the Stream Deck', async () => {
    chronicle();
    const { send, meNow } = await panel();
    // Frames slide for 0.9 s unless the Storyteller says otherwise.
    expect(overlayView(store, '111').stage).toMatchObject({
      transition: 'slide',
      transitionMs: 900,
    });
    expect((await send('POST', '/api/stage', { transition: 'spin' })).status).toBe(400);
    for (const kind of ['cross', 'black']) {
      expect((await send('POST', '/api/stage', { transition: kind })).status).toBe(200);
      expect(store.stage.settings('111').transition).toBe(kind);
    }
    expect((await send('POST', '/api/stage', { transitionMs: 100 })).status).toBe(400);
    expect((await send('POST', '/api/stage', { transitionMs: 1.5 })).status).toBe(400);
    expect((await send('POST', '/api/stage', { transitionMs: 4000 })).status).toBe(400);
    const set = await send('POST', '/api/stage', { transition: 'fade', transitionMs: 1500 });
    expect(set.status).toBe(200);
    expect((await meNow()).overlay!.stage).toMatchObject({
      transition: 'fade',
      transitionMs: 1500,
    });

    const a = store.stage.saveLayout('111', { name: 'Dialogo', items });
    if (typeof a !== 'object') throw new Error('setup');
    const key = store.overlayKeys.create('111');
    const deck = (query: string) =>
      fetch(`${base}/api/overlay/layout?${query}`, {
        method: 'POST',
        headers: { 'x-elder-token': key },
      });
    expect((await deck('name=Dialogo&ms=50')).status).toBe(400);
    expect((await deck('name=Dialogo&ms=400')).status).toBe(200);
    expect(overlayView(store, '111').stage).toMatchObject({
      transition: 'fade',
      transitionMs: 400,
    });
    // ms=0: this change happens at once.
    expect((await deck('auto=1&ms=0')).status).toBe(200);
    expect(overlayView(store, '111').stage).toMatchObject({ transition: 'none', transitionMs: 0 });
    // The settings themselves never change.
    expect(store.stage.settings('111')).toMatchObject({ transition: 'fade', transitionMs: 1500 });
    // One key, its own kind: to black (with the usual duration), or a cross fade of 2 s.
    expect((await deck('auto=1&transition=black')).status).toBe(200);
    expect(overlayView(store, '111').stage).toMatchObject({
      transition: 'black',
      transitionMs: 1500,
    });
    expect((await deck('auto=1&transition=cross&ms=2000')).status).toBe(200);
    expect(overlayView(store, '111').stage).toMatchObject({
      transition: 'cross',
      transitionMs: 2000,
    });
    expect((await deck('auto=1&transition=wipe')).status).toBe(400);
  });

  it('forget a one-off transition after a few seconds', () => {
    let now = 1_000;
    const stage = new Stage(new Database(':memory:'), () => now);
    stage.update('111', { transition: 'slide', transitionMs: 900 });
    stage.holdTransition('111', 2000);
    expect(stage.transitionOf('111')).toEqual({ transition: 'slide', ms: 2000 });
    now += TRANSITION_HOLD + 1;
    expect(stage.transitionOf('111')).toEqual({ transition: 'slide', ms: 900 });
  });

  it('keep the last ten rolls of a Chronicle, newest first', () => {
    const ch = chronicle();
    for (let i = 0; i < 12; i++) {
      store.stage.recordRoll(ch.id, {
        label: `Tiro ${i}`,
        sides: [],
        outcome: '',
        tone: 'neutral',
      });
    }
    const rolls = store.stage.recentRolls(ch.id);
    expect(rolls).toHaveLength(10);
    expect(rolls[0]!.label).toBe('Tiro 11');
    expect(rolls[9]!.label).toBe('Tiro 2');
  });

  it('keep each user’s own rolls, with or without a Chronicle, in pages and per character', () => {
    const ch = chronicle();
    const roll = (label: string) => ({
      label,
      sides: [],
      outcome: '',
      tone: 'neutral' as const,
    });
    store.stage.recordRoll(ch.id, roll('In cronaca'), {
      userId: '111',
      guildId: 'g',
      characterId: null,
      link: 'https://discord.com/channels/g/c/1',
    });
    store.stage.recordRoll(null, roll('Fuori'), { userId: '111', guildId: 'g' });
    store.stage.recordRoll(null, roll('Altro utente'), { userId: '222', guildId: 'g' });
    // Without an owner, only the overlay keeps it.
    store.stage.recordRoll(ch.id, roll('Anonimo'));
    const mine = store.stage.userRolls('111');
    expect(mine.rolls.map((r) => r.label)).toEqual(['Fuori', 'In cronaca']);
    expect(mine.rolls[1]).toMatchObject({
      chronicle: ch.name,
      link: 'https://discord.com/channels/g/c/1',
    });
    expect(mine.more).toBe(false);
    const first = store.stage.userRolls('111', { limit: 1 });
    expect(first).toMatchObject({ more: true, rolls: [{ label: 'Fuori' }] });
    expect(
      store.stage.userRolls('111', { before: first.rolls[0]!.id }).rolls.map((r) => r.label),
    ).toEqual(['In cronaca']);
    expect(store.stage.recentRolls(ch.id).map((r) => r.label)).toEqual(['Anonimo', 'In cronaca']);
  });

  it('drop the oldest rolls past the user’s limit', () => {
    for (let i = 0; i < USER_ROLL_HISTORY + 5; i++) {
      store.stage.recordRoll(
        null,
        { label: `Tiro ${i}`, sides: [], outcome: '', tone: 'neutral' },
        { userId: '111', guildId: 'g' },
      );
    }
    const all = store.stage.userRolls('111', { limit: 1000 });
    expect(all.rolls).toHaveLength(USER_ROLL_HISTORY);
    expect(all.rolls.at(-1)!.label).toBe('Tiro 5');
  });
});

describe('Document on air', () => {
  it('is kept per Chronicle with its image, replaced by the next one and cleared by a roll', () => {
    const s = new Store(':memory:');
    const made = s.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '1',
      name: 'Roma',
      sect: 'camarilla',
    });
    if (typeof made !== 'object') throw new Error(made);
    const c = made;
    const card = {
      name: 'Lucrezia',
      subtitle: null,
      visibility: 'master',
      tags: [{ name: 'PNG', main: true }],
      description: 'Testo',
      playedBy: 'Marco',
    };
    s.stage.showDocument(c.id, card, { image: PNG, type: 'image/png' });
    const doc = s.stage.document(c.id)!;
    expect(doc).toMatchObject({ name: 'Lucrezia', playedBy: 'Marco' });
    expect(doc.visibility).toBe('master');
    expect(doc.imageTag).toHaveLength(12);
    expect(s.stage.documentImage(c.id)?.image.equals(PNG)).toBe(true);
    s.stage.showDocument(c.id, { ...card, name: 'Altro' });
    expect(s.stage.document(c.id)).toMatchObject({ name: 'Altro', imageTag: null });
    expect(s.stage.documentImage(c.id)).toBeUndefined();
    expect(s.stage.hideDocument(c.id)).toBe(true);
    expect(s.stage.hideDocument(c.id)).toBe(false);
    s.stage.showDocument(c.id, card);
    s.stage.recordRoll(c.id, { label: 'x', sides: [], outcome: '', tone: 'neutral' });
    expect(s.stage.document(c.id)).toBeUndefined();
    s.close();
  });
});
