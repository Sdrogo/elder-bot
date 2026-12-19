import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Store } from '../src/state/store.js';
import { createPanelHandler, overlayView } from '../src/web/server.js';

const PUBLIC = 'https://elder.example.com';
const API = 'https://api.exlibris.world';
const KEY = 'exl_' + 'b'.repeat(43);

let store: Store;
let server: Server;
let base: string;
let exlibrisCalls: { url: string; auth: string | undefined }[];
let exlibrisStatus: number;

const ROOM = '11111111-1111-4111-8111-111111111111';
const TAG = '22222222-2222-4222-8222-222222222222';
const DOC = '33333333-3333-4333-8333-333333333333';
const ROOMS = [
  {
    id: ROOM,
    name: 'Le notti di Roma',
    image_url: 'https://files.exlibris.world/r.webp?X-Amz-Signature=s',
    role: 'master',
  },
  { id: 'not-a-uuid', name: 'Rotta', image_url: null, role: 'player' },
  {
    id: '44444444-4444-4444-8444-444444444444',
    name: 'Altra',
    image_url: 'https://evil.example/x.png',
    role: 'player',
  },
];
const TAGS = [{ id: TAG, name: 'PNG', category: 'Tipo', main: true }];
const DOCUMENTS = {
  total: 2,
  items: [
    {
      id: DOC,
      room_id: ROOM,
      name: 'Lucrezia Borgia',
      subtitle: 'Principe di Roma',
      visibility: 'master',
      tags: TAGS,
      description: 'Testo semplice',
      description_truncated: false,
      played_by: null,
      images: [
        {
          id: DOC,
          url: 'https://files.exlibris.world/a.webp?X-Amz-Signature=s',
          is_favorite: true,
        },
        { id: DOC, url: 'https://evil.example/b.webp', is_favorite: false },
      ],
    },
    { id: 'bad', name: 'Senza uuid', visibility: 'room' },
    { id: DOC, room_id: ROOM, name: 'Visibilità strana', visibility: 'everyone' },
  ],
};

const fakeDiscord: typeof fetch = async (input) => {
  const url = String(input);
  if (url.endsWith('/oauth2/token'))
    return Response.json({ access_token: 'at', token_type: 'Bearer' });
  if (url.endsWith('/users/@me')) return Response.json({ id: '111', username: 'andrea' });
  return new Response('', { status: 404 });
};

const WEBP = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.alloc(4),
  Buffer.from('WEBPVP8 '),
  Buffer.alloc(20),
]);
let fileResponse: () => Response = () => new Response(WEBP, { status: 200 });

const fakeExLibris: typeof fetch = async (input, init) => {
  if (new URL(String(input)).hostname.startsWith('files')) {
    exlibrisCalls.push({
      url: String(input),
      auth: (init?.headers as Record<string, string>).Authorization,
    });
    return fileResponse();
  }
  exlibrisCalls.push({
    url: String(input),
    auth: (init?.headers as Record<string, string>).Authorization,
  });
  if (exlibrisStatus !== 200) return new Response('{}', { status: exlibrisStatus });
  const path = new URL(String(input)).pathname;
  if (path === '/bot/v1/rooms') return Response.json(ROOMS);
  if (path.endsWith('/tags')) return Response.json(TAGS);
  if (path.endsWith('/documents')) return Response.json(DOCUMENTS);
  if (path.includes('/documents/')) return Response.json(DOCUMENTS.items[0]);
  return Response.json({ id: 'acc-1', display_name: 'Andrea' });
};

beforeEach(async () => {
  exlibrisCalls = [];
  exlibrisStatus = 200;
  fileResponse = () => new Response(WEBP, { status: 200 });
  store = new Store(':memory:');
  const handle = createPanelHandler({
    store,
    publicUrl: PUBLIC,
    clientId: '42',
    clientSecret: 'shh',
    fetchFn: fakeDiscord,
    exlibrisFetch: fakeExLibris,
  });
  server = createServer((req, res) => void handle(req, res));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterEach(async () => {
  await new Promise((resolve) => server.close(resolve));
  store.close();
  vi.restoreAllMocks();
});

async function login(): Promise<string> {
  const start = await fetch(base + '/login', { redirect: 'manual' });
  const stateCookie = start.headers.get('set-cookie')!.split(';')[0]!;
  const state = new URL(start.headers.get('location')!).searchParams.get('state')!;
  const back = await fetch(`${base}/callback?code=good&state=${state}`, {
    redirect: 'manual',
    headers: { cookie: stateCookie },
  });
  return back.headers
    .getSetCookie()
    .find((c) => c.startsWith('elder_session='))!
    .split(';')[0]!;
}

/** Logs in as 111, optionally as the Storyteller of a Chronicle, and returns a sender. */
async function asUser(storyteller = true) {
  const cookie = await login();
  if (storyteller)
    store.campaign.createChronicle({
      guildId: 'g',
      name: 'Roma',
      storytellerId: '111',
      sect: 'camarilla',
    });
  const me = (await (await fetch(base + '/api/me', { headers: { cookie } })).json()) as {
    csrf: string;
  };
  return (method: string, path: string, body?: unknown, csrf = me.csrf) =>
    fetch(base + path, {
      method,
      headers: { cookie, 'content-type': 'application/json', 'x-csrf-token': csrf, origin: PUBLIC },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
}

describe('Ex Libris link on the panel', () => {
  it('serves the page only to logged-in users', async () => {
    const anon = await fetch(base + '/exlibris', { redirect: 'manual' });
    expect(anon.status).toBe(302);
    const cookie = await login();
    const page = await fetch(base + '/exlibris', { headers: { cookie } });
    expect(page.status).toBe(200);
    const html = await page.text();
    // The page's own script, the shared toast and helpers it needs (issue #119, AC9), and the
    // Document browser it shares with In onda (#168).
    for (const file of ['/exlibris.js', '/exbrowse.js', '/toast.js', '/ui.js']) {
      expect(html).toContain(file);
      expect((await fetch(base + file)).status).toBe(200);
    }
  });

  it('links the account after checking the key, and never returns the key', async () => {
    const send = await asUser();
    expect(await (await send('GET', '/api/exlibris')).json()).toEqual({ state: 'none' });
    const res = await send('PUT', '/api/exlibris/key', { key: `  ${KEY}\n` });
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).not.toContain(KEY);
    expect(JSON.parse(text)).toMatchObject({ state: 'ok', name: 'Andrea' });
    expect(exlibrisCalls).toEqual([{ url: `${API}/bot/v1/me`, auth: `Bearer ${KEY}` }]);
    const again = await (await send('GET', '/api/exlibris')).text();
    expect(again).not.toContain(KEY);
    expect(store.exlibris.keyOf('111', API)).toBe(KEY);
  });

  it('keeps nothing when Ex Libris refuses the key or is down', async () => {
    const send = await asUser();
    exlibrisStatus = 401;
    expect((await send('PUT', '/api/exlibris/key', { key: KEY })).status).toBe(422);
    exlibrisStatus = 500;
    expect((await send('PUT', '/api/exlibris/key', { key: KEY })).status).toBe(502);
    exlibrisStatus = 429;
    expect((await send('PUT', '/api/exlibris/key', { key: KEY })).status).toBe(429);
    expect((await (await send('GET', '/api/exlibris')).json()) as object).toEqual({
      state: 'none',
    });
  });

  it('refuses a key that does not look like one without calling Ex Libris', async () => {
    const send = await asUser();
    for (const key of ['', 'elk_' + 'a'.repeat(43), 'exl_short', 5]) {
      expect((await send('PUT', '/api/exlibris/key', { key })).status).toBe(400);
    }
    expect(exlibrisCalls).toHaveLength(0);
  });

  it('is for Storytellers, needs the CSRF token and the panel origin', async () => {
    const player = await asUser(false);
    expect((await player('GET', '/api/exlibris')).status).toBe(403);
    expect((await player('PUT', '/api/exlibris/key', { key: KEY })).status).toBe(403);
    expect(exlibrisCalls).toHaveLength(0);
    store.campaign.createChronicle({
      guildId: 'g',
      name: 'Roma',
      storytellerId: '111',
      sect: 'camarilla',
    });
    expect((await player('PUT', '/api/exlibris/key', { key: KEY }, 'wrong')).status).toBe(403);
    expect((await player('DELETE', '/api/exlibris/key', undefined, 'wrong')).status).toBe(403);
  });

  it('forgets the key on unlink and shows a refused key as invalid', async () => {
    const send = await asUser();
    await send('PUT', '/api/exlibris/key', { key: KEY });
    store.exlibris.markInvalid('111');
    expect(await (await send('GET', '/api/exlibris')).json()).toMatchObject({ state: 'invalid' });
    expect((await send('DELETE', '/api/exlibris/key')).status).toBe(204);
    expect(await (await send('GET', '/api/exlibris')).json()).toEqual({ state: 'none' });
    expect(store.exlibris.keyOf('111', API)).toBeUndefined();
  });

  it('does not log the key', async () => {
    const spies = [vi.spyOn(console, 'log'), vi.spyOn(console, 'error'), vi.spyOn(console, 'warn')];
    const send = await asUser();
    exlibrisStatus = 500;
    await send('PUT', '/api/exlibris/key', { key: KEY });
    exlibrisStatus = 200;
    await send('PUT', '/api/exlibris/key', { key: KEY });
    for (const spy of spies) expect(JSON.stringify(spy.mock.calls)).not.toContain(KEY);
  });

  describe('browsing', () => {
    const linked = async () => {
      const send = await asUser();
      await send('PUT', '/api/exlibris/key', { key: KEY });
      exlibrisCalls.length = 0;
      return send;
    };

    it('needs a linked account and a Storyteller', async () => {
      const player = await asUser(false);
      expect((await player('GET', '/api/exlibris/rooms')).status).toBe(403);
      const send = await asUser();
      expect((await send('GET', '/api/exlibris/rooms')).status).toBe(409);
    });

    it('lists the Rooms, drops odd ones and file links from other hosts, and caches a minute', async () => {
      const send = await linked();
      const body = (await (await send('GET', '/api/exlibris/rooms')).json()) as {
        rooms: { id: string; imageUrl: string | null }[];
        last: object;
      };
      expect(body.rooms.map((r) => r.id)).toEqual([ROOM, '44444444-4444-4444-8444-444444444444']);
      expect(body.rooms[0]!.imageUrl).toContain('files.exlibris.world');
      expect(body.rooms[1]!.imageUrl).toBeNull();
      await send('GET', '/api/exlibris/rooms');
      expect(exlibrisCalls).toHaveLength(1);
    });

    it('passes the search on to Ex Libris and cleans the Documents', async () => {
      const send = await linked();
      const res = await send(
        'GET',
        `/api/exlibris/rooms/${ROOM}/documents?q=%20luc%20&tag=${TAG}&limit=24&offset=48`,
      );
      expect(res.status).toBe(200);
      const body = (await res.json()) as {
        total: number;
        items: { name: string; images: { url: string }[]; visibility: string }[];
      };
      expect(exlibrisCalls[0]!.url).toBe(
        `${API}/bot/v1/rooms/${ROOM}/documents?limit=24&offset=48&q=luc&tag=${TAG}`,
      );
      expect(body.items.map((d) => d.name)).toEqual(['Lucrezia Borgia']);
      expect(body.items[0]!.visibility).toBe('master');
      expect(body.items[0]!.images.map((i) => i.url)).toEqual([
        'https://files.exlibris.world/a.webp?X-Amz-Signature=s',
      ]);
    });

    it('reads the Tags of a Room', async () => {
      const send = await linked();
      const body = (await (await send('GET', `/api/exlibris/rooms/${ROOM}/tags`)).json()) as {
        tags: { name: string }[];
      };
      expect(body.tags).toEqual([{ id: TAG, name: 'PNG', category: 'Tipo', main: true }]);
    });

    it('refuses bad ids and limits before calling Ex Libris', async () => {
      const send = await linked();
      for (const path of [
        '/api/exlibris/rooms/x/documents',
        '/api/exlibris/rooms/x/tags',
        `/api/exlibris/rooms/${ROOM}/documents?tag=x`,
        `/api/exlibris/rooms/${ROOM}/documents?limit=101`,
        `/api/exlibris/rooms/${ROOM}/documents?limit=0`,
        `/api/exlibris/rooms/${ROOM}/documents?offset=-1`,
        `/api/exlibris/rooms/${ROOM}/documents?q=${'a'.repeat(101)}`,
      ]) {
        expect((await send('GET', path)).status, path).toBe(400);
      }
      expect(exlibrisCalls).toHaveLength(0);
    });

    it('turns Ex Libris failures into answers the page understands', async () => {
      const send = await linked();
      exlibrisStatus = 404;
      expect((await send('GET', `/api/exlibris/rooms/${ROOM}/tags`)).status).toBe(404);
      exlibrisStatus = 429;
      expect((await send('GET', `/api/exlibris/rooms/${ROOM}/tags`)).status).toBe(429);
      exlibrisStatus = 500;
      expect((await send('GET', `/api/exlibris/rooms/${ROOM}/tags`)).status).toBe(502);
      exlibrisStatus = 401;
      expect((await send('GET', `/api/exlibris/rooms/${ROOM}/tags`)).status).toBe(409);
      expect(await (await send('GET', '/api/exlibris')).json()).toMatchObject({ state: 'invalid' });
      // Once refused, the bot stops sending the key.
      exlibrisCalls.length = 0;
      expect((await send('GET', '/api/exlibris/rooms')).status).toBe(409);
      expect(exlibrisCalls).toHaveLength(0);
    });

    it('remembers the Room of each Chronicle', async () => {
      const send = await linked();
      const slug = store.campaign.chroniclesRunBy('111')[0]!.slug;
      expect(
        (await send('POST', '/api/exlibris/room', { chronicle: slug, room_id: ROOM })).status,
      ).toBe(204);
      const body = (await (await send('GET', '/api/exlibris/rooms')).json()) as {
        last: Record<string, string>;
      };
      expect(body.last).toEqual({ [slug]: ROOM });
      expect(
        (await send('POST', '/api/exlibris/room', { chronicle: 'nope', room_id: ROOM })).status,
      ).toBe(400);
      expect(
        (await send('POST', '/api/exlibris/room', { chronicle: slug, room_id: 'x' })).status,
      ).toBe(400);
      expect(
        (await send('POST', '/api/exlibris/room', { chronicle: slug, room_id: ROOM }, 'wrong'))
          .status,
      ).toBe(403);
      // Unlinking forgets it.
      await send('DELETE', '/api/exlibris/key');
      expect(store.exlibris.rooms('111').size).toBe(0);
    });

    // #168, AC8: In onda shows the Document browser on the home, so the home (and only it, besides
    // the Ex Libris page) takes images from the two file hosts; nothing else in its policy changes.
    it('lets the Ex Libris page and the home, and only them, load images from the file hosts', async () => {
      const images =
        "img-src 'self' https://files.exlibris.world https://files-staging.exlibris.world;";
      const cookie = await login();
      const csp = async (path: string, withCookie = true) =>
        (await fetch(base + path, withCookie ? { headers: { cookie } } : {})).headers.get(
          'content-security-policy',
        )!;
      expect(await csp('/exlibris')).toContain(images);
      const home = await csp('/');
      const login_ = await csp('/', false);
      expect(home).toContain(images);
      // The same policy as every other panel page, but for the images.
      expect(login_).toContain("img-src 'self';");
      expect(home.replace(images, "img-src 'self';")).toBe(login_);
      expect(home.match(/exlibris/g)).toHaveLength(2);
      for (const path of ['/scheda', '/tira', '/crea', '/api/me', '/panel.css']) {
        expect(await csp(path), path).not.toContain('exlibris');
      }
    });
  });

  describe('on air', () => {
    const onAir = async () => {
      const send = await asUser();
      await send('PUT', '/api/exlibris/key', { key: KEY });
      const chronicle = store.campaign.chroniclesRunBy('111')[0]!;
      store.campaign.setLive(chronicle.id);
      exlibrisCalls.length = 0;
      return { send, chronicle };
    };
    const show = (send: Awaited<ReturnType<typeof asUser>>, chronicle: string, extra = {}) =>
      send('POST', '/api/exlibris/show', { chronicle, room_id: ROOM, document_id: DOC, ...extra });

    it('reads the Document again from Ex Libris, downloads the image once and puts it on air', async () => {
      const { send, chronicle } = await onAir();
      const res = await show(send, chronicle.slug);
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ ok: true, imageFailed: false });
      // One call with the key for the Document, one signed download with no key at all.
      expect(exlibrisCalls.map((c) => c.url)).toEqual([
        `${API}/bot/v1/rooms/${ROOM}/documents/${DOC}`,
        'https://files.exlibris.world/a.webp?X-Amz-Signature=s',
      ]);
      expect(exlibrisCalls[0]!.auth).toBe(`Bearer ${KEY}`);
      expect(exlibrisCalls[1]!.auth).toBeUndefined();
      const view = overlayView(store, '111');
      expect(view.document).toMatchObject({
        name: 'Lucrezia Borgia',
        subtitle: 'Principe di Roma',
        description: 'Testo semplice',
        playedBy: null,
        playedByLabel: 'Played by',
        visibility: 'master',
        visibilityLabel: 'Master only',
      });
      expect(view.document?.imageTag).toHaveLength(12);
      // The scene never gets the signed link.
      expect(JSON.stringify(view)).not.toMatch(/X-Amz|files\.exlibris/);
      const list = (await (await send('GET', '/api/exlibris/onair')).json()) as {
        onAir: Record<string, { name: string }>;
      };
      expect(list.onAir[chronicle.slug]!.name).toBe('Lucrezia Borgia');
    });

    it('tells Scena OBS which Document is on air, for its «Documento Ex Libris» block', async () => {
      const { send, chronicle } = await onAir();
      const onair = async () =>
        ((await (await send('GET', '/api/stage/onair')).json()) as { document: unknown }).document;
      const overlay = async () =>
        (
          (await (await send('GET', '/api/me')).json()) as {
            overlay: { document: unknown } | null;
          }
        ).overlay?.document;
      expect(await onair()).toBeNull();
      expect(await overlay()).toBeNull();
      await show(send, chronicle.slug);
      const doc = {
        name: 'Lucrezia Borgia',
        subtitle: 'Principe di Roma',
        chronicle: chronicle.slug,
      };
      expect(await onair()).toEqual(doc);
      expect(await overlay()).toEqual(doc);
      // A new roll takes it off: the poll of Scena OBS sees it go.
      store.stage.recordRoll(chronicle.id, {
        label: 'Test',
        sides: [],
        outcome: '',
        tone: 'neutral',
      });
      expect(await onair()).toBeNull();
    });

    it('never tells someone else which Document another Storyteller has on air (P-02)', async () => {
      const other = store.campaign.createChronicle({
        guildId: 'g',
        name: 'Altrove',
        storytellerId: '222',
        sect: 'anarch',
      });
      if (typeof other !== 'object') throw new Error('setup');
      store.campaign.setLive(other.id);
      store.stage.showDocument(other.id, {
        name: 'Segreto',
        subtitle: null,
        visibility: 'master',
        tags: [],
        description: '',
        playedBy: null,
      });
      const send = await asUser(false);
      const body = (await (await send('GET', '/api/stage/onair')).json()) as { document: unknown };
      expect(body.document).toBeNull();
      const me = (await (await send('GET', '/api/me')).json()) as { overlay: unknown };
      expect(me.overlay).toBeNull();
      expect(JSON.stringify(body)).not.toContain('Segreto');
    });

    it('says "Played by" in the language of the Chronicle', async () => {
      const { send, chronicle } = await onAir();
      store['db'].prepare('UPDATE chronicles SET locale = ? WHERE id = ?').run('it', chronicle.id);
      await show(send, chronicle.slug);
      expect(overlayView(store, '111').document).toMatchObject({
        playedByLabel: 'Giocato da',
        visibilityLabel: 'Solo Master',
      });
    });

    it('serves the image only with a view key, and only for the Chronicle on air', async () => {
      const { send, chronicle } = await onAir();
      await show(send, chronicle.slug);
      const v = store.viewKeys.get('111');
      const ok = await fetch(`${base}/overlay/document-image?v=${v}`);
      expect(ok.status).toBe(200);
      expect(ok.headers.get('content-type')).toBe('image/webp');
      expect(ok.headers.get('x-content-type-options')).toBe('nosniff');
      expect(Buffer.from(await ok.arrayBuffer()).equals(WEBP)).toBe(true);
      expect((await fetch(`${base}/overlay/document-image`)).status).toBe(401);
      expect((await fetch(`${base}/overlay/document-image?v=elv_nope`)).status).toBe(401);
      await send('DELETE', `/api/exlibris/show?chronicle=${chronicle.slug}`);
      expect((await fetch(`${base}/overlay/document-image?v=${v}`)).status).toBe(404);
    });

    it('goes on air without the image when it can not be downloaded', async () => {
      const { send, chronicle } = await onAir();
      fileResponse = () =>
        new Response('<html>', { status: 200, headers: { 'content-type': 'image/png' } });
      const res = await show(send, chronicle.slug);
      expect(await res.json()).toEqual({ ok: true, imageFailed: true });
      expect(overlayView(store, '111').document).toMatchObject({
        name: 'Lucrezia Borgia',
        imageTag: null,
      });
    });

    it('is taken off by a new roll, by the panel and by the Stream Deck', async () => {
      const { send, chronicle } = await onAir();
      const roll = { label: 'Test', sides: [], outcome: '', tone: 'neutral' as const };
      await show(send, chronicle.slug);
      store.stage.recordRoll(chronicle.id, roll);
      expect(overlayView(store, '111').document).toBeNull();
      expect(overlayView(store, '111').roll).toMatchObject({ label: 'Test' });

      await show(send, chronicle.slug);
      expect((await send('DELETE', `/api/exlibris/show?chronicle=${chronicle.slug}`)).status).toBe(
        204,
      );
      expect(overlayView(store, '111').document).toBeNull();

      await show(send, chronicle.slug);
      const key = store.overlayKeys.create('111');
      const hide = (headers: Record<string, string>) =>
        fetch(`${base}/api/overlay/document/hide`, { method: 'POST', headers });
      expect((await hide({})).status).toBe(401);
      expect((await hide({ 'x-elder-token': key, origin: PUBLIC })).status).toBe(403);
      const done = await hide({ 'x-elder-token': key });
      expect(await done.json()).toEqual({ ok: true, hidden: true });
      expect(overlayView(store, '111').document).toBeNull();
      expect(await (await hide({ 'x-elder-token': key })).json()).toEqual({
        ok: true,
        hidden: false,
      });
    });

    it('refuses what Ex Libris refuses, and made-up requests', async () => {
      const { send, chronicle } = await onAir();
      exlibrisStatus = 404;
      expect((await show(send, chronicle.slug)).status).toBe(404);
      exlibrisStatus = 200;
      expect((await show(send, 'nope')).status).toBe(400);
      expect((await show(send, chronicle.slug, { room_id: 'x' })).status).toBe(400);
      expect(
        (await show(send, chronicle.slug, { document_id: '55555555-5555-4555-8555-555555555555' }))
          .status,
      ).toBe(502);
      expect(
        (
          await send(
            'POST',
            '/api/exlibris/show',
            { chronicle: chronicle.slug, room_id: ROOM, document_id: DOC },
            'wrong',
          )
        ).status,
      ).toBe(403);
      expect(
        (await send('DELETE', `/api/exlibris/show?chronicle=${chronicle.slug}`, undefined, 'wrong'))
          .status,
      ).toBe(403);
      expect(overlayView(store, '111').document).toBeNull();
    });
  });
});
