import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  ExLibrisClient,
  ExLibrisFailure,
  looksLikeKey,
  parseApiUrl,
} from '../src/exlibris/client.js';
import { SecretBox, loadSecretKey } from '../src/state/secretBox.js';
import { Store } from '../src/state/store.js';

const KEY = 'exl_' + 'a'.repeat(43);
const API = 'https://api.exlibris.world';

describe('SecretBox', () => {
  const box = new SecretBox(Buffer.alloc(32, 7));

  it('seals and opens, never keeping the text in clear', () => {
    const sealed = box.seal(KEY, 'u1');
    expect(sealed.toString('latin1')).not.toContain(KEY);
    expect(box.open(sealed, 'u1')).toBe(KEY);
  });

  it('refuses another owner, another key and damaged data', () => {
    const sealed = box.seal(KEY, 'u1');
    expect(box.open(sealed, 'u2')).toBeUndefined();
    expect(new SecretBox(Buffer.alloc(32, 8)).open(sealed, 'u1')).toBeUndefined();
    sealed[sealed.length - 1]! ^= 1;
    expect(box.open(sealed, 'u1')).toBeUndefined();
    expect(box.open(Buffer.alloc(3), 'u1')).toBeUndefined();
  });

  it('generates a key file once, readable only by the owner', () => {
    const dir = mkdtempSync(join(tmpdir(), 'elder-'));
    try {
      const db = join(dir, 'elder-bot.db');
      const first = loadSecretKey(db);
      expect(statSync(join(dir, 'secret.key')).mode & 0o077).toBe(0);
      expect(loadSecretKey(db).equals(first)).toBe(true);
      expect(readFileSync(join(dir, 'secret.key'), 'utf8').trim()).toHaveLength(64);
      expect(loadSecretKey(db, 'una frase lunga abbastanza').equals(first)).toBe(false);
      expect(() => loadSecretKey(db, 'corta')).toThrow();
    } finally {
      rmSync(dir, { recursive: true });
    }
  });
});

describe('Ex Libris links', () => {
  it('keeps the key encrypted and per API', () => {
    const store = new Store(':memory:');
    store.exlibris.link('u1', API, KEY, { id: 'a1', name: 'Andrea' });
    const raw = store['db'].prepare('SELECT * FROM exlibris_links').get() as Record<
      string,
      unknown
    >;
    expect(JSON.stringify(raw)).not.toContain(KEY);
    expect(store.exlibris.keyOf('u1', API)).toBe(KEY);
    expect(store.exlibris.state('u1', API)).toMatchObject({ state: 'ok', name: 'Andrea' });
    // Another API (staging): as if not linked, and the key is never handed over.
    expect(store.exlibris.state('u1', 'https://api-staging.exlibris.world').state).toBe('none');
    expect(store.exlibris.keyOf('u1', 'https://api-staging.exlibris.world')).toBeUndefined();
    // Another user has nothing.
    expect(store.exlibris.state('u2', API).state).toBe('none');
    store.exlibris.markInvalid('u1');
    expect(store.exlibris.state('u1', API).state).toBe('invalid');
    expect(store.exlibris.keyOf('u1', API)).toBeUndefined();
    store.exlibris.unlink('u1');
    expect(store.exlibris.state('u1', API).state).toBe('none');
    store.close();
  });
});

describe('Ex Libris client', () => {
  const reply = (status: number, body: unknown = {}, headers: Record<string, string> = {}) =>
    (async () => Response.json(body, { status, headers })) as typeof fetch;

  it('asks /bot/v1/me with the key as a Bearer token and no redirects', async () => {
    const fetchFn = vi.fn(reply(200, { id: 'a1', display_name: 'Andrea' }));
    const account = await new ExLibrisClient(API, fetchFn).me(KEY);
    expect(account).toEqual({ id: 'a1', name: 'Andrea' });
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(url).toBe(`${API}/bot/v1/me`);
    expect((init!.headers as Record<string, string>).Authorization).toBe(`Bearer ${KEY}`);
    expect(init!.redirect).toBe('manual');
    expect(init!.method).toBe('GET');
  });

  it('accepts an account with no display name', async () => {
    for (const display_name of [null, '', '   ']) {
      const account = await new ExLibrisClient(API, reply(200, { id: 'a1', display_name })).me(KEY);
      expect(account).toEqual({ id: 'a1', name: 'Account Ex Libris' });
    }
    const error = await new ExLibrisClient(API, reply(200, { id: 'a1', display_name: 5 }))
      .me(KEY)
      .catch((e) => e);
    expect((error as ExLibrisFailure).kind).toBe('unavailable');
  });

  it.each([
    [401, 'invalid_key'],
    [404, 'not_found'],
    [429, 'rate_limited'],
    [500, 'unavailable'],
    [302, 'unavailable'],
  ])('maps %i to %s', async (status, kind) => {
    const client = new ExLibrisClient(API, reply(status, {}, { 'retry-after': '7' }));
    const error = await client.me(KEY).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ExLibrisFailure);
    expect((error as ExLibrisFailure).kind).toBe(kind);
    if (kind === 'rate_limited') expect((error as ExLibrisFailure).retryAfter).toBe(7);
  });

  it('never lets the key into an error, even when the network fails', async () => {
    const failing = (async () => {
      throw new Error(`connect ECONNREFUSED Bearer ${KEY}`);
    }) as typeof fetch;
    const error = (await new ExLibrisClient(API, failing)
      .me(KEY)
      .catch((e: unknown) => e)) as ExLibrisFailure;
    expect(error.kind).toBe('unavailable');
    expect(String(error.stack) + error.message).not.toContain(KEY);
  });

  it('treats an unexpected answer as unavailable', async () => {
    const error = await new ExLibrisClient(API, reply(200, { nope: 1 })).me(KEY).catch((e) => e);
    expect((error as ExLibrisFailure).kind).toBe('unavailable');
  });

  it('recognises keys and API addresses', () => {
    expect(looksLikeKey(KEY)).toBe(true);
    expect(looksLikeKey('exl_short')).toBe(false);
    expect(looksLikeKey('elk_' + 'a'.repeat(43))).toBe(false);
    expect(looksLikeKey(`${KEY} \n`)).toBe(false);
    expect(parseApiUrl(undefined)).toBe(API);
    expect(parseApiUrl('https://api-staging.exlibris.world/')).toBe(
      'https://api-staging.exlibris.world',
    );
    expect(parseApiUrl('http://localhost:8000')).toBe('http://localhost:8000');
    expect(() => parseApiUrl('http://api.exlibris.world')).toThrow();
    expect(() => parseApiUrl('https://u:p@api.exlibris.world')).toThrow();
    expect(() => parseApiUrl('https://api.exlibris.world/bot')).toThrow();
  });
});
