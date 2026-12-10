import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanPlaying, looksLikeClientId, newPkce } from '../src/spotify/client.js';
import { Store } from '../src/state/store.js';
import { createPanelHandler, overlayView } from '../src/web/server.js';

const PUBLIC = 'https://elder.example.com';
const CLIENT = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
const REFRESH = 'REFRESH-TOKEN-SECRET-VALUE';
const COVER = 'https://i.scdn.co/image/ab67616d00001e02' + 'a'.repeat(24);

let store: Store;
let server: Server;
let base: string;
let calls: { url: string; body: string; auth?: string }[];
let playing: () => Response;

const TRACK = {
  is_playing: true,
  progress_ms: 30_000,
  item: {
    id: 'trk1',
    name: 'Gymnopédie No. 1',
    duration_ms: 180_000,
    artists: [{ name: 'Erik Satie' }],
    album: {
      images: [
        { url: 'https://i.scdn.co/image/ab67616d0000b273' + 'b'.repeat(24), width: 640 },
        { url: COVER, width: 300 },
        { url: 'https://evil.example/x.png', width: 64 },
      ],
    },
  },
};
playing = () => Response.json(TRACK);

const fakeFetch: typeof fetch = async (input, init) => {
  const url = String(input);
  const body = typeof init?.body === 'string' ? init.body : '';
  const auth = (init?.headers as Record<string, string> | undefined)?.Authorization;
  if (url.endsWith('/oauth2/token'))
    return Response.json({ access_token: 'at', token_type: 'Bearer' });
  if (url.endsWith('/users/@me')) return Response.json({ id: '111', username: 'andrea' });
  calls.push({ url, body, auth });
  if (url === 'https://accounts.spotify.com/api/token') {
    return body.includes('authorization_code')
      ? Response.json({ access_token: 'acc-1', refresh_token: REFRESH, expires_in: 3600 })
      : Response.json({ access_token: 'acc-2', expires_in: 3600 });
  }
  if (url.startsWith('https://api.spotify.com/v1/me/player/currently-playing')) return playing();
  return new Response('', { status: 404 });
};

beforeEach(async () => {
  calls = [];
  playing = () => Response.json(TRACK);
  store = new Store(':memory:');
  const handle = createPanelHandler({
    store,
    publicUrl: PUBLIC,
    clientId: '42',
    clientSecret: 'shh',
    fetchFn: fakeFetch,
    spotifyFetch: fakeFetch,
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

async function asUser(storyteller = true) {
  const cookie = await login();
  if (storyteller) {
    store.campaign.createChronicle({
      guildId: 'g',
      name: 'Roma',
      storytellerId: '111',
      sect: 'camarilla',
    });
  }
  const me = (await (await fetch(base + '/api/me', { headers: { cookie } })).json()) as {
    csrf: string;
  };
  const send = (method: string, path: string, body?: unknown) =>
    fetch(base + path, {
      method,
      headers: {
        cookie,
        'content-type': 'application/json',
        'x-csrf-token': me.csrf,
        origin: PUBLIC,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      redirect: 'manual',
    });
  return { send, cookie };
}

/** Connects the account: Client ID, login, and the callback with the right state. */
async function connect() {
  const user = await asUser();
  await user.send('PUT', '/api/spotify', { clientId: CLIENT });
  const go = await fetch(base + '/spotify/connect', {
    headers: { cookie: user.cookie },
    redirect: 'manual',
  });
  const to = new URL(go.headers.get('location')!);
  const back = await fetch(
    `${base}/spotify/callback?code=abc&state=${to.searchParams.get('state')}`,
    { headers: { cookie: user.cookie }, redirect: 'manual' },
  );
  return { ...user, go, to, back };
}

describe('Spotify client', () => {
  it('checks a Client ID and makes a PKCE pair', () => {
    expect(looksLikeClientId(CLIENT)).toBe(true);
    for (const bad of ['', 'x'.repeat(32), CLIENT + 'a', 5, null]) {
      expect(looksLikeClientId(bad)).toBe(false);
    }
    const p = newPkce();
    expect(p.verifier.length).toBeGreaterThanOrEqual(43);
    expect(p.challenge).not.toBe(p.verifier);
  });

  it('keeps only text and a cover from Spotify’s own CDN', () => {
    const t = cleanPlaying(TRACK)!;
    expect(t).toMatchObject({
      id: 'trk1',
      title: 'Gymnopédie No. 1',
      artist: 'Erik Satie',
      cover: COVER,
      durationMs: 180_000,
      progressMs: 30_000,
      playing: true,
    });
    const bad = cleanPlaying({
      ...TRACK,
      item: {
        ...TRACK.item,
        album: { images: [{ url: 'https://evil.example/x.png', width: 640 }] },
      },
    })!;
    expect(bad.cover).toBeNull();
    expect(cleanPlaying({ is_playing: true, item: null })).toBeNull();
    // A podcast episode has a show, not artists.
    const ep = cleanPlaying({
      is_playing: true,
      progress_ms: 0,
      item: { id: 'e', name: 'Puntata', duration_ms: 1000, show: { name: 'Radio' }, images: [] },
    })!;
    expect(ep.artist).toBe('Radio');
  });
});

describe('Spotify on the panel', () => {
  it('is for Storytellers only', async () => {
    const { send } = await asUser(false);
    expect((await send('GET', '/api/spotify')).status).toBe(403);
    expect((await send('PUT', '/api/spotify', { clientId: CLIENT })).status).toBe(403);
  });

  it('needs a Client ID that looks like one, and the CSRF token', async () => {
    const { send, cookie } = await asUser();
    expect((await send('PUT', '/api/spotify', { clientId: 'nope' })).status).toBe(400);
    const noToken = await fetch(base + '/api/spotify', {
      method: 'PUT',
      headers: { cookie, 'content-type': 'application/json', origin: PUBLIC },
      body: JSON.stringify({ clientId: CLIENT }),
    });
    expect(noToken.status).toBe(403);
    const ok = await send('PUT', '/api/spotify', { clientId: CLIENT.toUpperCase() });
    expect(await ok.json()).toMatchObject({
      state: 'id',
      clientId: CLIENT,
      redirectUri: `${PUBLIC}/spotify/callback`,
    });
  });

  it('logs in with PKCE (no secret), keeps the token encrypted and never returns it', async () => {
    const { go, to, back, send } = await connect();
    expect(go.status).toBe(302);
    expect(to.origin + to.pathname).toBe('https://accounts.spotify.com/authorize');
    expect(to.searchParams.get('client_id')).toBe(CLIENT);
    expect(to.searchParams.get('scope')).toBe('user-read-currently-playing');
    expect(to.searchParams.get('code_challenge_method')).toBe('S256');
    expect(to.searchParams.get('redirect_uri')).toBe(`${PUBLIC}/spotify/callback`);
    expect(back.headers.get('location')).toBe('/?spotify=ok#scena');
    const exchange = calls.find((c) => c.body.includes('authorization_code'))!;
    expect(exchange.body).toContain(`client_id=${CLIENT}`);
    expect(exchange.body).toContain('code_verifier=');
    expect(exchange.body).not.toContain('client_secret');

    const state = await (await send('GET', '/api/spotify')).text();
    expect(state).not.toContain(REFRESH);
    expect(JSON.parse(state)).toMatchObject({ state: 'ok', clientId: CLIENT });
    expect(store.spotify.refreshOf('111')).toEqual({ clientId: CLIENT, refresh: REFRESH });
    // On disk it is encrypted.
    const raw = (
      store as unknown as { db: { prepare: (s: string) => { get: () => { refresh_enc: Buffer } } } }
    ).db
      .prepare('SELECT refresh_enc FROM spotify_links')
      .get().refresh_enc;
    expect(raw.toString('utf8')).not.toContain(REFRESH);
  });

  it('refuses a login with a wrong or reused state, or from another user', async () => {
    const user = await asUser();
    await user.send('PUT', '/api/spotify', { clientId: CLIENT });
    const go = await fetch(base + '/spotify/connect', {
      headers: { cookie: user.cookie },
      redirect: 'manual',
    });
    const state = new URL(go.headers.get('location')!).searchParams.get('state')!;
    const bad = await fetch(`${base}/spotify/callback?code=abc&state=wrong`, {
      headers: { cookie: user.cookie },
      redirect: 'manual',
    });
    expect(bad.headers.get('location')).toBe('/?spotify=failed#scena');
    const good = await fetch(`${base}/spotify/callback?code=abc&state=${state}`, {
      headers: { cookie: user.cookie },
      redirect: 'manual',
    });
    expect(good.headers.get('location')).toBe('/?spotify=ok#scena');
    const again = await fetch(`${base}/spotify/callback?code=abc&state=${state}`, {
      headers: { cookie: user.cookie },
      redirect: 'manual',
    });
    expect(again.headers.get('location')).toBe('/?spotify=failed#scena');
    // Not logged in: the panel's login first.
    expect((await fetch(`${base}/spotify/callback?code=a&state=${state}`)).status).toBe(401);
  });

  it('changes the look, rejects wrong values, and forgets everything on disconnect', async () => {
    const { send } = await connect();
    const res = await send('POST', '/api/spotify', {
      style: 'strip',
      position: 'tr',
      mode: 'change',
      progress: false,
      hideOnScreens: false,
    });
    expect(((await res.json()) as { settings: unknown }).settings).toEqual({
      style: 'strip',
      position: 'tr',
      mode: 'change',
      progress: false,
      hideOnScreens: false,
    });
    expect((await send('POST', '/api/spotify', { style: 'x' })).status).toBe(400);
    expect((await send('POST', '/api/spotify', { position: 'middle' })).status).toBe(400);
    expect((await send('POST', '/api/spotify', { progress: 'yes' })).status).toBe(400);
    const gone = await send('DELETE', '/api/spotify');
    expect(await gone.json()).toMatchObject({ state: 'none' });
    expect(store.spotify.refreshOf('111')).toBeUndefined();
    expect(overlayView(store, '111').music).toBeNull();
  });

  it('puts the playing track in the scene while an OBS stream is open', async () => {
    await connect();
    const v = store.viewKeys.get('111');
    expect(overlayView(store, '111').music).toEqual({
      settings: expect.objectContaining({ style: 'card', position: 'bl' }),
      track: null,
    });
    const controller = new AbortController();
    const events = await fetch(`${base}/overlay/events?v=${v}`, { signal: controller.signal });
    const reader = events.body!.getReader();
    let seen = '';
    const until = Date.now() + 5000;
    while (Date.now() < until && !seen.includes('Gymnop')) {
      seen += new TextDecoder().decode((await reader.read()).value);
    }
    controller.abort();
    expect(seen).toMatch(/event: time\ndata: \d+\n/);
    expect(seen).toContain('Gymnop');
    const view = overlayView(store, '111').music!;
    expect(view.track).toMatchObject({
      id: 'trk1',
      title: 'Gymnopédie No. 1',
      artist: 'Erik Satie',
      cover: COVER,
      durationMs: 180_000,
    });
    expect(view.track!.startedAt).toBeGreaterThan(Date.now() - 60_000);
    // The access token went in the header, the refresh token only to Spotify's token endpoint.
    const look = calls.find((c) => c.url.includes('currently-playing'))!;
    expect(look.auth).toBe('Bearer acc-2');
    expect(JSON.stringify(overlayView(store, '111'))).not.toContain(REFRESH);
  });

  it('marks the link invalid when Spotify keeps refusing the token', async () => {
    await connect();
    playing = () => new Response('{}', { status: 401 });
    const v = store.viewKeys.get('111');
    const controller = new AbortController();
    const events = await fetch(`${base}/overlay/events?v=${v}`, { signal: controller.signal });
    const reader = events.body!.getReader();
    const until = Date.now() + 6000;
    while (Date.now() < until && store.spotify.state('111').state === 'ok') {
      await Promise.race([reader.read(), new Promise((r) => setTimeout(r, 300))]);
    }
    controller.abort();
    expect(store.spotify.state('111').state).toBe('invalid');
    expect(overlayView(store, '111').music).toBeNull();
  });
});
