import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Store } from '../src/state/store.js';
import { createPanelHandler } from '../src/web/server.js';

const PUBLIC = 'https://elder.example.com';
const API = 'https://api.exlibris.world';
const KEY = 'exl_' + 'b'.repeat(43);

let store: Store;
let server: Server;
let base: string;
let exlibrisCalls: { url: string; auth: string | undefined }[];
let exlibrisStatus: number;

const fakeDiscord: typeof fetch = async (input) => {
  const url = String(input);
  if (url.endsWith('/oauth2/token'))
    return Response.json({ access_token: 'at', token_type: 'Bearer' });
  if (url.endsWith('/users/@me')) return Response.json({ id: '111', username: 'andrea' });
  return new Response('', { status: 404 });
};

const fakeExLibris: typeof fetch = async (input, init) => {
  exlibrisCalls.push({
    url: String(input),
    auth: (init?.headers as Record<string, string>).Authorization,
  });
  if (exlibrisStatus !== 200) return new Response('{}', { status: exlibrisStatus });
  return Response.json({ id: 'acc-1', display_name: 'Andrea' });
};

beforeEach(async () => {
  exlibrisCalls = [];
  exlibrisStatus = 200;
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
    expect(await page.text()).toContain('/exlibris.js');
    expect((await fetch(base + '/exlibris.js')).status).toBe(200);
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
});
