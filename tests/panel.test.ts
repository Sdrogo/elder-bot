import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  rmdirSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { newCharacter } from '../src/game/character.js';
import { emptyDraft, resourceTotals, type SheetDraft } from '../src/game/creation.js';
import { learnablePowers, rankName } from '../src/game/advancement.js';
import { totals } from '../src/game/xp.js';
import { MAX_DRAFTS } from '../src/state/drafts.js';
import { brujah } from './fixtures/sheets.js';
import { Store } from '../src/state/store.js';
import { createPanelHandler, overlayView, versionImports } from '../src/web/server.js';

const PUBLIC = 'https://elder.example.com';

let store: Store;
let server: Server;
let base: string;
let discordCalls: string[];

/** A fake Discord: any code is good unless it is "bad". */
const fakeDiscord: typeof fetch = async (input, init) => {
  const url = String(input);
  discordCalls.push(url);
  if (url.endsWith('/oauth2/token')) {
    const body = new URLSearchParams(String(init?.body));
    if (body.get('code') === 'bad') return new Response('{}', { status: 400 });
    expect(body.get('client_secret')).toBe('shh');
    expect(body.get('redirect_uri')).toBe(`${PUBLIC}/callback`);
    return Response.json({ access_token: 'at', token_type: 'Bearer' });
  }
  if (url.endsWith('/users/@me')) {
    return Response.json({ id: '111', username: 'andrea', global_name: 'Andrea' });
  }
  return new Response('', { status: 404 });
};

beforeEach(async () => {
  discordCalls = [];
  store = new Store(':memory:');
  const handle = createPanelHandler({
    store,
    publicUrl: PUBLIC,
    clientId: '42',
    clientSecret: 'shh',
    fetchFn: fakeDiscord,
    guildsOf: async () => [{ id: 'g', name: 'Tavolo' }],
    channelsOf: async () => [
      { id: '5551', name: '#tavolo' },
      { id: '5552', name: '#muto', blocked: 'bot-send' },
    ],
    // Everyone is on the server except user 404.
    memberName: async (_guild, id) => (id === '40404' ? undefined : `Utente ${id}`),
  });
  server = createServer((req, res) => void handle(req, res));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterEach(async () => {
  await new Promise((resolve) => server.close(resolve));
  store.close();
});

const get = (path: string, cookie = '') =>
  fetch(base + path, { redirect: 'manual', headers: cookie ? { cookie } : {} });

/** Runs the whole login and returns the session cookie. */
async function login(): Promise<string> {
  const start = await get('/login');
  const stateCookie = start.headers.get('set-cookie')!.split(';')[0]!;
  const state = new URL(start.headers.get('location')!).searchParams.get('state')!;
  const back = await get(`/callback?code=good&state=${state}`, stateCookie);
  const cookies = back.headers.getSetCookie();
  const session = cookies.find((c) => c.startsWith('elder_session='))!;
  return session.split(';')[0]!;
}

describe('web panel', () => {
  it('shows the login page with security headers to strangers', async () => {
    const res = await get('/');
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('/login');
    expect(res.headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect((await get('/api/me')).status).toBe(401);
  });

  it('sends the user to Discord asking only for identify', async () => {
    const res = await get('/login');
    expect(res.status).toBe(302);
    const to = new URL(res.headers.get('location')!);
    expect(to.origin).toBe('https://discord.com');
    expect(to.searchParams.get('scope')).toBe('identify');
    expect(to.searchParams.get('redirect_uri')).toBe(`${PUBLIC}/callback`);
    const cookie = res.headers.get('set-cookie')!;
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).toContain(`elder_oauth_state=${to.searchParams.get('state')}`);
  });

  it('refuses a callback whose state does not match', async () => {
    const res = await get('/callback?code=good&state=forged', 'elder_oauth_state=real');
    expect(res.headers.get('location')).toBe('/?login=failed');
    expect(discordCalls).toEqual([]);
  });

  it('refuses a code Discord rejects', async () => {
    const start = await get('/login');
    const stateCookie = start.headers.get('set-cookie')!.split(';')[0]!;
    const state = new URL(start.headers.get('location')!).searchParams.get('state')!;
    const res = await get(`/callback?code=bad&state=${state}`, stateCookie);
    expect(res.headers.get('location')).toBe('/?login=failed');
    expect(res.headers.getSetCookie().some((c) => c.startsWith('elder_session=x'))).toBe(false);
  });

  it('logs in and shows only the user own characters and Chronicles', async () => {
    const values = newCharacter({ tier: 'neonate', stamina: 3, composure: 4, resolve: 2 });
    const mine = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '111',
      name: 'Test',
      clan: 'malkavian',
      values: { ...values, vitae: 5 },
    });
    store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '222',
      name: 'Altro',
      clan: 'brujah',
      values,
    });
    const chronicle = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '111',
      name: 'Testament',
      sect: 'camarilla',
    });
    if (typeof mine !== 'object' || typeof chronicle !== 'object') throw new Error('setup');
    store.campaign.join(chronicle.id, mine.id);

    const cookie = await login();
    const page = await get('/', cookie);
    expect(await page.text()).toContain('id="characters"');

    const me = (await (await get('/api/me', cookie)).json()) as {
      user: { id: string; name: string };
      csrf: string;
      characters: { name: string; hunger: number; chronicle: string }[];
      chronicles: { name: string; characters: unknown[] }[];
    };
    expect(me.user).toEqual({ id: '111', name: 'Andrea' });
    expect(me.characters).toHaveLength(1);
    expect(me.characters[0]).toMatchObject({ name: 'Test', hunger: 3, chronicle: 'Testament' });
    expect(me.chronicles[0]).toMatchObject({ name: 'Testament' });
    expect(me.chronicles[0]!.characters).toHaveLength(1);
  });

  it('logs out only with the CSRF token and from the panel origin', async () => {
    const cookie = await login();
    const me = (await (await get('/api/me', cookie)).json()) as { csrf: string };
    const post = (headers: Record<string, string>) =>
      fetch(`${base}/logout`, { method: 'POST', headers: { cookie, ...headers } });

    expect((await post({})).status).toBe(403);
    expect((await post({ 'x-csrf-token': me.csrf, origin: 'https://evil.example' })).status).toBe(
      403,
    );
    expect((await post({ 'x-csrf-token': me.csrf, origin: PUBLIC })).status).toBe(204);
    expect((await get('/api/me', cookie)).status).toBe(401);
  });

  it('limits how often one address can try to log in', async () => {
    const statuses = [];
    for (let i = 0; i < 12; i++) statuses.push((await get('/login')).status);
    expect(statuses.slice(0, 10).every((s) => s === 302)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
  });

  it('serves only its own static files', async () => {
    expect((await get('/start.js')).headers.get('content-type')).toContain('javascript');
    expect((await get('/../package.json')).status).toBe(401);
    expect((await get('/%2e%2e/package.json')).status).toBe(401);
  });

  it('makes browsers check a panel file without a version again on every load', async () => {
    const first = await get('/start.js');
    expect(first.status).toBe(200);
    expect(first.headers.get('cache-control')).toBe('no-cache');
    const etag = first.headers.get('etag')!;
    const again = await fetch(base + '/start.js', { headers: { 'if-none-match': etag } });
    expect(again.status).toBe(304);
  });

  // #125, AC7: the address a page names (?v=) is one version of the file, so browsers keep it for
  // good; a new version is a new number, hence a new address.
  it('lets browsers keep a panel file for a year at the version the pages name', async () => {
    const index = readFileSync(new URL('../panel/index.html', import.meta.url), 'utf8');
    const named = (file: string) =>
      new RegExp(`"${file.replace('.', '\\.')}\\?v=(\\d+)"`).exec(index)![1]!;
    for (const file of ['/start.js', '/panel.css', '/ui.js']) {
      const path = `${file}?v=${named(file)}`;
      const res = await get(path);
      expect(res.status, path).toBe(200);
      expect(res.headers.get('cache-control'), path).toBe('public, max-age=31536000, immutable');
      expect(res.headers.get('set-cookie'), path).toBeNull();
    }
    // roll.js is named by its importers, at this start's version.
    const scheda = await (await get('/scheda.js')).text();
    const version = /'\.\/roll\.js\?v=([\w-]+)'/.exec(scheda)![1]!;
    expect((await get(`/roll.js?v=${version}`)).headers.get('cache-control')).toBe(
      'public, max-age=31536000, immutable',
    );
  });

  // Anyone can ask a number the next deploy will name: kept for a year, Cloudflare would serve
  // today's file under it after the deploy. Only the named number is kept; the rest is checked
  // again on every load.
  it('does not keep a panel file under a version the pages do not name', async () => {
    const index = readFileSync(new URL('../panel/index.html', import.meta.url), 'utf8');
    const start = Number(/"\/start\.js\?v=(\d+)"/.exec(index)![1]);
    const css = Number(/"\/panel\.css\?v=(\d+)"/.exec(index)![1]);
    const ui = Number(/"\/ui\.js\?v=(\d+)"/.exec(index)![1]);
    for (const path of [
      `/start.js?v=${start + 1}`,
      `/start.js?v=${start - 1}`,
      '/start.js?v=999',
      '/start.js?v=abc',
      '/start.js?v=',
      `/panel.css?v=${css + 1}`,
      // The version of another file, or the right one with something more.
      `/start.js?v=${ui}`,
      `/start.js?v=${start}&x=1`,
      `/start.js?v=${start}&v=${start}`,
      '/roll.js?v=old',
    ]) {
      const res = await get(path);
      expect(res.status, path).toBe(200);
      expect(res.headers.get('cache-control'), path).toBe('no-cache');
    }
    // The answer is still the file as it is now.
    expect(await (await get('/start.js?v=999')).text()).toBe(await (await get('/start.js')).text());
  });

  it('checks again a module whose imports carry the running bot version', async () => {
    const page = readFileSync(new URL('../panel/scheda.html', import.meta.url), 'utf8');
    const scheda = await get(`/scheda.js?v=${/"\/scheda\.js\?v=(\d+)"/.exec(page)![1]}`);
    expect(scheda.headers.get('cache-control')).toBe('no-cache');
    const version = /\/game\/creation\.js\?v=([\w-]+)/.exec(await scheda.text())![1]!;
    // Its engine modules: kept for good at this start's version only.
    const engine = await get(`/game/creation.js?v=${version}`);
    expect(engine.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
    for (const path of ['/game/creation.js', '/game/creation.js?v=old']) {
      expect((await get(path)).headers.get('cache-control'), path).toBe('no-cache');
    }
  });

  it('keeps user data and pages out of every cache, and OBS files as they were', async () => {
    const cookie = await login();
    for (const path of ['/api/me', '/', '/scheda?id=1', '/api/drafts']) {
      const res = await get(path, cookie);
      expect(res.headers.get('cache-control'), path).toBe('no-store');
    }
    expect((await get('/')).headers.get('cache-control')).toBe('no-store');
  });

  // #137: the OBS page names every overlay file at one version; the panel names the same ones.
  const overlayNamed = () => {
    const html = readFileSync(new URL('../overlay/static/frame.html', import.meta.url), 'utf8');
    const named = new Map<string, string>();
    for (const [, file, v] of html.matchAll(
      /(?:src|href)="static\/([a-z]+\.(?:js|css))\?v=(\d+)"/g,
    )) {
      named.set(file!, v!);
    }
    return named;
  };

  // #137, AC2: an overlay file at the version the pages name is kept for good, as the panel's own
  // files are; it still needs no view key and keeps the overlay's CSP (AC5).
  it('lets browsers keep an overlay file for a year at the version the pages name', async () => {
    const named = overlayNamed();
    expect([...named.keys()].sort()).toEqual([
      'common.js',
      'frame.js',
      'framekit.js',
      'frames.js',
      'icons.js',
      'overlay.css',
    ]);
    for (const [file, v] of named) {
      const path = `/overlay/static/${file}?v=${v}`;
      const res = await get(path);
      expect(res.status, path).toBe(200);
      expect(res.headers.get('cache-control'), path).toBe('public, max-age=31536000, immutable');
      expect(res.headers.get('content-security-policy'), path).toContain("frame-ancestors 'self'");
      expect(res.headers.get('set-cookie'), path).toBeNull();
    }
  });

  // Security review of PR #166 (low 2): a failed read of the pages that name the versions falls
  // back to "checked again on every load" for that request, and is read again on the next one,
  // instead of failing every file with a 500 until a restart.
  it('serves the files no-cache when the pages naming the versions cannot be read, then retries', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'elder-versions-'));
    const staticDir = join(tmp, 'panel');
    const overlayDir = join(tmp, 'overlay');
    mkdirSync(staticDir);
    mkdirSync(overlayDir);
    writeFileSync(join(staticDir, 'text.js'), 'export {};\n');
    writeFileSync(join(overlayDir, 'common.js'), "'use strict';\n");
    // A page that cannot be read (a folder where a file should be).
    mkdirSync(join(staticDir, 'broken.html'));
    mkdirSync(join(overlayDir, 'frame.html'));
    const handle = createPanelHandler({
      store,
      publicUrl: PUBLIC,
      clientId: '42',
      clientSecret: 'shh',
      fetchFn: fakeDiscord,
      staticDir,
      overlayDir,
    });
    const own = createServer((req, res) => void handle(req, res));
    await new Promise<void>((resolve) => own.listen(0, '127.0.0.1', resolve));
    const at = `http://127.0.0.1:${(own.address() as AddressInfo).port}`;
    try {
      for (let i = 0; i < 2; i++) {
        for (const path of ['/text.js?v=7', '/overlay/static/common.js?v=51']) {
          const res = await fetch(at + path);
          expect(res.status, `${path} #${i}`).toBe(200);
          expect(res.headers.get('cache-control'), `${path} #${i}`).toBe('no-cache');
        }
      }
      // The pages can be read again: the next request reads them and keeps the named versions.
      rmdirSync(join(staticDir, 'broken.html'));
      rmdirSync(join(overlayDir, 'frame.html'));
      writeFileSync(join(staticDir, 'index.html'), '<script src="/text.js?v=7" defer></script>');
      writeFileSync(
        join(overlayDir, 'frame.html'),
        '<script src="static/common.js?v=51"></script>',
      );
      for (const path of ['/text.js?v=7', '/overlay/static/common.js?v=51']) {
        const res = await fetch(at + path);
        expect(res.status, path).toBe(200);
        expect(res.headers.get('cache-control'), path).toBe('public, max-age=31536000, immutable');
      }
    } finally {
      await new Promise((resolve) => own.close(resolve));
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  // #137, AC2: any other number, a word, an extra parameter or none is checked again on every
  // load (one 304), so nobody stores today's file under a number a later deploy will name.
  it('checks an overlay file again at any version the pages do not name', async () => {
    const named = overlayNamed();
    const common = Number(named.get('common.js'));
    const paths = [
      '/overlay/static/common.js',
      `/overlay/static/common.js?v=${common + 1}`,
      `/overlay/static/common.js?v=${common - 1}`,
      '/overlay/static/common.js?v=abc',
      '/overlay/static/common.js?v=',
      `/overlay/static/common.js?v=${common}&x=1`,
      `/overlay/static/common.js?v=${common}&v=${common}`,
      // The version of another file.
      `/overlay/static/common.js?v=${named.get('frame.js')}`,
    ];
    for (const [file, v] of named) {
      paths.push(`/overlay/static/${file}`, `/overlay/static/${file}?v=${Number(v) + 1}`);
    }
    for (const path of paths) {
      const res = await get(path);
      expect(res.status, path).toBe(200);
      expect(res.headers.get('cache-control'), path).toBe('no-cache');
      expect(res.headers.get('content-security-policy'), path).toContain("frame-ancestors 'self'");
      const again = await fetch(base + path, {
        headers: { 'if-none-match': res.headers.get('etag')! },
      });
      expect(again.status, path).toBe(304);
    }
    // A file not in the list is not found, whatever its version; the OBS page itself is never kept.
    for (const path of ['/overlay/static/dock.js?v=1', '/overlay/static/frame.html?v=1']) {
      expect((await get(path)).status, path).toBe(404);
    }
  });

  // #137, AC1: the panel's pages load overlay files too (the dice, the frames' themes, the roll
  // box's stylesheet): each names them at the version the OBS page names, or one page would keep
  // an old file for a year.
  it('names every overlay file at the version the OBS page names, in every page', () => {
    const named = overlayNamed();
    const dir = new URL('../panel/', import.meta.url);
    let seen = 0;
    for (const page of readdirSync(dir).filter((f) => /\.(html|js)$/.test(f))) {
      const text = readFileSync(new URL(page, dir), 'utf8');
      for (const [, file, v] of text.matchAll(
        /\/overlay\/static\/([a-z]+\.(?:js|css))\?v=(\d+)/g,
      )) {
        expect(v, `${page}: ${file}`).toBe(named.get(file!));
        seen++;
      }
    }
    // index.html (4), scheda.html (2), tira.html (2), rolldom.js (1).
    expect(seen).toBeGreaterThanOrEqual(9);
  });

  // Every page names the version of each panel file it loads, the same number everywhere: with
  // files kept for good, a page left on an old number would run an old file.
  it('names one version of every panel file in every page', async () => {
    const dir = new URL('../panel/', import.meta.url);
    const pages = readdirSync(dir).filter((f) => f.endsWith('.html'));
    expect(pages.length).toBeGreaterThanOrEqual(6);
    const versions = new Map<string, Set<string>>();
    for (const page of pages) {
      const html = readFileSync(new URL(page, dir), 'utf8');
      for (const [, ref] of html.matchAll(/(?:src|href)="(\/[^"]*)"/g)) {
        const [file, query] = ref!.split('?') as [string, string | undefined];
        if (!/\.(js|css)$/.test(file)) continue;
        const v = new URLSearchParams(query ?? '').get('v');
        expect(v, `${page}: ${ref}`).toMatch(/^\d+$/);
        versions.set(file, (versions.get(file) ?? new Set()).add(v!));
        expect((await get(file)).status, `${page}: ${file}`).toBe(200);
      }
    }
    expect(versions.size).toBeGreaterThanOrEqual(10);
    for (const [file, seen] of versions) expect([...seen], file).toHaveLength(1);
  });

  // #125, AC10: the home's code split by area (AC8) is ten files in the fixed list, each with its
  // type and the cache rule of AC7; the old app.js and any file not in the list are not found.
  it('serves every file of the split panel code with its type and the cache rule', async () => {
    const dir = new URL('../panel/', import.meta.url);
    const named = new Map<string, string>();
    for (const page of ['index.html', 'login.html']) {
      const html = readFileSync(new URL(page, dir), 'utf8');
      for (const [, file, v] of html.matchAll(/<script src="(\/[a-z]+\.js)\?v=(\d+)" defer>/g)) {
        named.set(file!, v!);
      }
    }
    const split = [
      '/text.js',
      '/shared.js',
      '/personaggi.js',
      '/narratore.js',
      '/scena.js',
      '/inonda.js',
      '/impostazioni.js',
      '/cornici.js',
      '/start.js',
      '/login.js',
    ];
    for (const file of split) {
      const v = named.get(file);
      expect(v, file).toMatch(/^\d+$/);
      const kept = await get(`${file}?v=${v}`);
      expect(kept.status, file).toBe(200);
      expect(kept.headers.get('content-type'), file).toBe('text/javascript; charset=utf-8');
      expect(kept.headers.get('x-content-type-options'), file).toBe('nosniff');
      expect(kept.headers.get('cache-control'), file).toBe('public, max-age=31536000, immutable');
      expect(await kept.text(), file).toBe(readFileSync(new URL(file.slice(1), dir), 'utf8'));
      const plain = await get(file);
      expect(plain.headers.get('cache-control'), file).toBe('no-cache');
      expect(plain.headers.get('etag'), file).toBeTruthy();
      expect((await get(`${file}?v=${Number(v) + 1}`)).headers.get('cache-control'), file).toBe(
        'no-cache',
      );
    }
    const cookie = await login();
    for (const path of ['/app.js', '/app.js?v=79', '/home.js', '/text.js.map', '/panel/text.js']) {
      expect((await get(path)).status, path).not.toBe(200);
      expect((await get(path, cookie)).status, path).toBe(404);
    }
  });

  // #136, AC6: the ES modules split by area are asked by their importers at this start's version
  // (versionImports), and kept for good only there, even when they import others: the address
  // names this start, and their imports carry the same version. The entry a page names is checked
  // again on every load, as before.
  it('serves every module of the split wizard and roll bar with its type and the cache rule', async () => {
    const dir = new URL('../panel/', import.meta.url);
    const split = [
      '/wizardtext.js',
      '/wizarddom.js',
      '/wizardstate.js',
      '/wizardsteps.js',
      '/logout.js',
      '/roll.js',
      '/rolltext.js',
      '/rolldom.js',
      '/rollother.js',
      '/sheetres.js',
    ];
    // Every module the pages reach from their entries, read through the server, and the version
    // their importers name.
    const reached = new Map<string, string>();
    const walk = async (code: string) => {
      for (const [, file, v] of code.matchAll(/from '\.\/([a-z]+\.js)\?v=([\w-]+)'/g)) {
        if (reached.has(`/${file}`)) continue;
        reached.set(`/${file}`, v!);
        await walk(await (await get(`/${file}?v=${v}`)).text());
      }
    };
    for (const entry of ['/wizard.js', '/scheda.js', '/tira.js']) {
      const res = await get(entry);
      expect(res.headers.get('cache-control'), entry).toBe('no-cache');
      await walk(await res.text());
    }
    for (const file of split) {
      const v = reached.get(file);
      expect(v, `${file} is imported`).toBeTruthy();
      const kept = await get(`${file}?v=${v}`);
      expect(kept.status, file).toBe(200);
      expect(kept.headers.get('content-type'), file).toBe('text/javascript; charset=utf-8');
      expect(kept.headers.get('x-content-type-options'), file).toBe('nosniff');
      expect(kept.headers.get('cache-control'), file).toBe('public, max-age=31536000, immutable');
      expect(kept.headers.get('set-cookie'), file).toBeNull();
      const code = readFileSync(new URL(file.slice(1), dir), 'utf8');
      expect(await kept.text(), file).toBe(versionImports(code, v!));
      for (const other of ['', '?v=1', `?v=${v}x`, `?v=${v}&x=1`]) {
        const res = await get(`${file}${other}`);
        expect(res.status, `${file}${other}`).toBe(200);
        expect(res.headers.get('cache-control'), `${file}${other}`).toBe('no-cache');
        expect(res.headers.get('etag'), `${file}${other}`).toBeTruthy();
      }
    }
    // The entries a page names stay checked again at the page's number too.
    const crea = readFileSync(new URL('crea.html', dir), 'utf8');
    const named = /"\/wizard\.js\?v=(\d+)"/.exec(crea)![1]!;
    expect((await get(`/wizard.js?v=${named}`)).headers.get('cache-control')).toBe('no-cache');
    // A file not in the list is not found.
    const cookie = await login();
    for (const path of ['/wizardfoo.js', '/wizard/text.js', '/rollfoo.js', '/logout.js.map']) {
      expect((await get(path, cookie)).status, path).toBe(404);
    }
  });
});

/** Logs in as 111 and returns a sender of changes with the session's CSRF token. */
async function asUser() {
  const cookie = await login();
  const me = (await (await get('/api/me', cookie)).json()) as { csrf: string };
  return (method: string, path: string, body?: unknown, csrf = me.csrf) =>
    fetch(base + path, {
      method,
      headers: {
        cookie,
        'content-type': 'application/json',
        'x-csrf-token': csrf,
        origin: PUBLIC,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
}

describe('panel changes', () => {
  const sheet = { tier: 'neonate' as const, stamina: 3, composure: 4, resolve: 2 };

  it('creates a character on a server the user shares with the bot', async () => {
    const send = await asUser();
    const body = { guild: 'g', name: 'Lucia', clan: 'toreador', ...sheet };
    const res = await send('POST', '/api/characters', body);
    expect(res.status).toBe(200);
    const { character } = (await res.json()) as { character: { health: { max: number } } };
    expect(character.health.max).toBe(8);
    expect(store.campaign.charactersOwnedBy('111')).toHaveLength(1);

    expect((await send('POST', '/api/characters', body)).status).toBe(409);
    expect((await send('POST', '/api/characters', { ...body, guild: 'other' })).status).toBe(400);
    expect((await send('POST', '/api/characters', { ...body, stamina: 11 })).status).toBe(400);
    expect((await send('POST', '/api/characters', { ...body, clan: 'x' })).status).toBe(400);
  });

  it('moves trackers one step within the rules', async () => {
    const mine = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '111',
      name: 'Test',
      clan: 'malkavian',
      values: newCharacter(sheet),
    });
    if (typeof mine !== 'object') throw new Error('setup');
    const send = await asUser();
    const step = (track: string, delta: number) =>
      send('POST', `/api/characters/${mine.id}/track`, { track, delta });

    expect((await step('vitae', -3)).status).toBe(200);
    expect((await step('health', 1)).status).toBe(200);
    const after = store.campaign.getCharacter(mine.id)!;
    expect(after.values.vitae).toBe(7);
    expect(after.values.health).toBe(8);
    expect((await step('hunger', 1)).status).toBe(400);
    expect((await step('vitae', 1.5)).status).toBe(400);
  });

  it('refuses changes without the CSRF token or to other people characters', async () => {
    const theirs = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '222',
      name: 'Altro',
      clan: 'brujah',
      values: newCharacter(sheet),
    });
    if (typeof theirs !== 'object') throw new Error('setup');
    const send = await asUser();
    const path = `/api/characters/${theirs.id}/track`;
    expect((await send('POST', path, { track: 'vitae', delta: -1 })).status).toBe(404);
    expect((await send('DELETE', `/api/characters/${theirs.id}`)).status).toBe(404);
    const mine = await send('POST', '/api/characters', {
      guild: 'g',
      name: 'A',
      clan: 'ventrue',
      ...sheet,
    });
    const { character } = (await mine.json()) as { character: { id: number } };
    const forged = await send('POST', `/api/characters/${character.id}`, { name: 'B' }, 'wrong');
    expect(forged.status).toBe(403);
    expect(store.campaign.getCharacter(character.id)?.name).toBe('A');
  });

  it('lets the Storyteller change but not delete a player character', async () => {
    const theirs = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '222',
      name: 'Altro',
      clan: 'brujah',
      values: newCharacter(sheet),
    });
    const chronicle = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '111',
      name: 'Testament',
      sect: 'camarilla',
    });
    if (typeof theirs !== 'object' || typeof chronicle !== 'object') throw new Error('setup');
    store.campaign.join(chronicle.id, theirs.id);
    const send = await asUser();
    const res = await send('POST', `/api/characters/${theirs.id}/track`, {
      track: 'willpower',
      delta: -1,
    });
    expect(res.status).toBe(200);
    expect(store.campaign.getCharacter(theirs.id)?.values.willpower).toBe(5);
    expect((await send('DELETE', `/api/characters/${theirs.id}`)).status).toBe(403);
  });

  it('edits and deletes the user own character', async () => {
    const send = await asUser();
    const created = await send('POST', '/api/characters', {
      guild: 'g',
      name: 'Lucia',
      clan: 'toreador',
      ...sheet,
    });
    const { character } = (await created.json()) as { character: { id: number } };
    const edit = await send('POST', `/api/characters/${character.id}`, {
      name: 'Lucia Bianchi',
      tier: 'ancilla',
      stamina: 5,
    });
    expect(edit.status).toBe(200);
    const saved = store.campaign.getCharacter(character.id)!;
    expect(saved.name).toBe('Lucia Bianchi');
    expect(saved.values).toMatchObject({ tier: 'ancilla', stamina: 5 });
    expect((await send('DELETE', `/api/characters/${character.id}`)).status).toBe(204);
    expect(store.campaign.getCharacter(character.id)).toBeUndefined();
  });
});

describe('Storyteller controls', () => {
  async function setup() {
    const cookie = await login();
    const me = (await (await get('/api/me', cookie)).json()) as { csrf: string };
    const send = (path: string, body: unknown) =>
      fetch(base + path, {
        method: 'POST',
        headers: {
          cookie,
          'content-type': 'application/json',
          'x-csrf-token': me.csrf,
          origin: PUBLIC,
        },
        body: JSON.stringify(body),
      });
    const values = newCharacter({ tier: 'neonate', stamina: 3, composure: 4, resolve: 2 });
    const make = (ownerId: string, name: string) => {
      const c = store.campaign.createCharacter({
        guildId: 'g',
        ownerId,
        name,
        clan: 'brujah',
        values,
      });
      if (typeof c !== 'object') throw new Error('setup');
      return c;
    };
    return { send, make };
  }

  it('creates Chronicles and switches the one on air', async () => {
    const { send } = await setup();
    const create = (name: string) => send('/api/chronicles', { guild: 'g', name, sect: 'anarch' });
    expect((await create('Prima')).status).toBe(200);
    expect((await create('Seconda')).status).toBe(200);
    expect((await create('Prima')).status).toBe(409);
    const [first, second] = store.campaign.chroniclesRunBy('111');
    expect(store.campaign.liveChronicle('g', '111')?.id).toBe(first!.id);
    expect((await send(`/api/chronicles/${second!.id}/live`, {})).status).toBe(200);
    expect(store.campaign.liveChronicle('g', '111')?.id).toBe(second!.id);
    expect(
      (await send(`/api/chronicles/${second!.id}`, { name: 'Terza', sect: 'sabbat' })).status,
    ).toBe(200);
    expect(store.campaign.getChronicle(second!.id)).toMatchObject({
      name: 'Terza',
      sect: 'sabbat',
    });
  });

  it('moves the Masquerade within 0 and 10', async () => {
    const { send } = await setup();
    await send('/api/chronicles', { guild: 'g', name: 'Prima', sect: 'camarilla' });
    const [ch] = store.campaign.chroniclesRunBy('111');
    expect((await send(`/api/chronicles/${ch!.id}/masquerade`, { delta: 3 })).status).toBe(200);
    await send(`/api/chronicles/${ch!.id}/masquerade`, { delta: -5 });
    expect(store.campaign.getChronicle(ch!.id)?.masquerade).toBe(0);
    await send(`/api/chronicles/${ch!.id}/masquerade`, { delta: 10 });
    await send(`/api/chronicles/${ch!.id}/masquerade`, { delta: 1 });
    expect(store.campaign.getChronicle(ch!.id)?.masquerade).toBe(10);
  });

  it('reorders and removes characters only in the Storyteller own Chronicle', async () => {
    const { send, make } = await setup();
    await send('/api/chronicles', { guild: 'g', name: 'Prima', sect: 'camarilla' });
    const [ch] = store.campaign.chroniclesRunBy('111');
    const a = make('222', 'A');
    const b = make('333', 'B');
    store.campaign.join(ch!.id, a.id);
    store.campaign.join(ch!.id, b.id);
    const path = `/api/chronicles/${ch!.id}`;
    expect((await send(`${path}/move`, { character: b.id, delta: -1 })).status).toBe(200);
    expect(store.campaign.members(ch!.id).map((m) => m.name)).toEqual(['B', 'A']);
    expect((await send(`${path}/remove`, { character: a.id })).status).toBe(200);
    expect(store.campaign.members(ch!.id).map((m) => m.name)).toEqual(['B']);
    expect((await send(`${path}/remove`, { character: a.id })).status).toBe(400);

    const other = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '999',
      name: 'Altrui',
      sect: 'camarilla',
    });
    if (typeof other !== 'object') throw new Error('setup');
    expect((await send(`/api/chronicles/${other.id}/live`, {})).status).toBe(404);
    expect((await send(`/api/chronicles/${other.id}/masquerade`, { delta: 1 })).status).toBe(404);
  });
});

describe('sessions and hand-overs from the panel', () => {
  async function setup() {
    const cookie = await login();
    const me = (await (await get('/api/me', cookie)).json()) as { csrf: string };
    const send = (path: string, body?: unknown) =>
      fetch(base + path, {
        method: 'POST',
        headers: {
          cookie,
          'content-type': 'application/json',
          'x-csrf-token': me.csrf,
          origin: PUBLIC,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    await send('/api/chronicles', { guild: 'g', name: 'Roma', sect: 'camarilla' });
    const [ch] = store.campaign.chroniclesRunBy('111');
    return { cookie, send, ch: ch! };
  }

  it('plays a Chronicle in a channel, with its language, and frees it', async () => {
    const { cookie, send, ch } = await setup();
    const channels = await (await get('/api/guilds/g/channels', cookie)).json();
    expect(channels).toEqual({
      channels: [
        { id: '5551', name: '#tavolo' },
        { id: '5552', name: '#muto', blocked: 'bot-send' },
      ],
    });
    expect((await get('/api/guilds/other/channels', cookie)).status).toBe(404);

    const edit = (patch: object) =>
      send(`/api/chronicles/${ch.id}`, { name: 'Roma', sect: 'camarilla', ...patch });
    expect((await edit({ channel: '9999' })).status).toBe(400);
    expect((await edit({ channel: '5552' })).status).toBe(400);
    expect((await edit({ locale: 'xx' })).status).toBe(400);
    expect((await edit({ channel: '5551', locale: 'it' })).status).toBe(200);
    expect(store.getStoryteller('5551')).toBe('111');
    expect(store.getTableLocale('5551')).toBe('it');
    const view = (await (await get('/api/me', cookie)).json()) as {
      chronicles: { channel: string; channelName: string; locale: string }[];
    };
    expect(view.chronicles[0]).toMatchObject({
      channel: '5551',
      channelName: '#tavolo',
      locale: 'it',
    });

    expect((await edit({ channel: '', locale: '' })).status).toBe(200);
    expect(store.getStoryteller('5551')).toBeUndefined();
    expect(store.campaign.getChronicle(ch.id)?.locale).toBeUndefined();
  });

  it('ends a session, archives and hands over a Chronicle, with no body needed', async () => {
    const { send, ch } = await setup();
    await send(`/api/chronicles/${ch.id}`, { channel: '5551' });
    const task = { name: 'Hack', target: 5, maxTests: 3, testsDone: 1, successes: 2 };
    store.saveProlonged('5551', '222', task);
    expect((await send(`/api/chronicles/${ch.id}/end`)).status).toBe(200);
    expect(store.getProlonged('5551', '222')).toBeUndefined();
    expect((await send(`/api/chronicles/${ch.id}/live`)).status).toBe(200);

    expect((await send(`/api/chronicles/${ch.id}/transfer`, { to: '40404' })).status).toBe(400);
    expect((await send(`/api/chronicles/${ch.id}/transfer`, { to: '111' })).status).toBe(400);
    expect((await send(`/api/chronicles/${ch.id}/transfer`, { to: '22222' })).status).toBe(200);
    expect(store.getStoryteller('5551')).toBe('22222');
    expect(store.campaign.liveChronicle('g', '111')).toBeUndefined();
    // No longer theirs: no more changes.
    expect((await send(`/api/chronicles/${ch.id}/archive`)).status).toBe(404);

    await send('/api/chronicles', { guild: 'g', name: 'Napoli', sect: 'anarch' });
    const [napoli] = store.campaign.chroniclesRunBy('111');
    expect((await send(`/api/chronicles/${napoli!.id}/archive`)).status).toBe(200);
    expect(store.campaign.getChronicle(napoli!.id)?.archived).toBe(true);
  });

  it('lets only the owner give a character to someone on the server', async () => {
    const { cookie, send } = await setup();
    const values = newCharacter({ tier: 'neonate', stamina: 3, composure: 4, resolve: 2 });
    const make = (ownerId: string, name: string) => {
      const c = store.campaign.createCharacter({
        guildId: 'g',
        ownerId,
        name,
        clan: 'brujah',
        values,
      });
      if (typeof c !== 'object') throw new Error('setup');
      return c;
    };
    const mine = make('111', 'Lucrezia');
    const theirs = make('22222', 'Altro');
    const people = (await (await get('/api/guilds/g/people', cookie)).json()) as {
      people: { id: string; name: string }[];
    };
    expect(people.people).toEqual([{ id: '22222', name: 'Utente 22222' }]);

    expect((await send(`/api/characters/${theirs.id}/give`, { to: '111' })).status).toBe(404);
    expect((await send(`/api/characters/${mine.id}/give`, { to: '40404' })).status).toBe(400);
    expect((await send(`/api/characters/${mine.id}/give`, { to: '22222' })).status).toBe(204);
    expect(store.campaign.getCharacter(mine.id)?.ownerId).toBe('22222');
  });

  it('drops a given character from the old owner and names the player on Chronicle cards', async () => {
    const { cookie, send } = await setup();
    const values = newCharacter({ tier: 'neonate', stamina: 3, composure: 4, resolve: 2 });
    const c = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '111',
      name: 'Lucrezia',
      clan: 'toreador',
      values,
    });
    const ch = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '111',
      name: 'Venezia',
      sect: 'camarilla',
    });
    if (typeof c !== 'object' || typeof ch !== 'object') throw new Error('setup');
    store.campaign.join(ch.id, c.id);
    type Me = {
      characters: { name: string }[];
      chronicles: { name: string; characters: { name: string; player: string | null }[] }[];
    };
    const before = (await (await get('/api/me', cookie)).json()) as Me;
    expect(before.characters.map((x) => x.name)).toEqual(['Lucrezia']);
    const venezia = (m: Me) => m.chronicles.find((x) => x.name === 'Venezia')!;
    expect(venezia(before).characters[0]!.player).toBeNull();

    expect((await send(`/api/characters/${c.id}/give`, { to: '22222' })).status).toBe(204);
    const after = (await (await get('/api/me', cookie)).json()) as Me;
    expect(after.characters).toEqual([]);
    // Still at the Storyteller's table, now with the new player's name.
    expect(venezia(after).characters[0]!.player).toBe('Utente 22222');
  });
});

describe('overlay API', () => {
  const values = newCharacter({ tier: 'neonate', stamina: 3, composure: 4, resolve: 2 });

  /** A Storyteller (111) with a Chronicle on air and two players, and an overlay key. */
  async function setup() {
    const cookie = await login();
    const me = (await (await get('/api/me', cookie)).json()) as { csrf: string };
    const made = await fetch(`${base}/api/overlay-key`, {
      method: 'POST',
      headers: { cookie, 'x-csrf-token': me.csrf, origin: PUBLIC },
    });
    const { key } = (await made.json()) as { key: string };
    const ch = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '111',
      name: 'Testament',
      sect: 'anarch',
    });
    const other = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '111',
      name: 'Berlino',
      sect: 'camarilla',
    });
    if (typeof ch !== 'object' || typeof other !== 'object') throw new Error('setup');
    store.campaign.setLive(ch.id);
    for (const [owner, name] of [
      ['222', 'Lucrezia'],
      ['333', 'Lucrezia'],
    ] as const) {
      const c = store.campaign.createCharacter({
        guildId: 'g',
        ownerId: owner,
        name,
        clan: 'toreador',
        values,
      });
      if (typeof c !== 'object') throw new Error('setup');
      store.campaign.join(ch.id, c.id);
    }
    const call = (path: string, init: RequestInit = {}) =>
      fetch(base + path, {
        ...init,
        headers: {
          authorization: `Bearer ${key}`,
          'content-type': 'application/json',
          ...init.headers,
        },
      });
    return { key, ch, other, call, cookie, csrf: me.csrf };
  }

  it('gives the Chronicle on air in the overlay shape, with a 304 when unchanged', async () => {
    const { call } = await setup();
    const res = await call('/api/overlay');
    expect(res.status).toBe(200);
    const view = (await res.json()) as {
      chronicle: { slug: string; sect: string };
      chronicles: { slug: string; live: boolean }[];
      characters: { id: string; health: { max: number }; hunger: number }[];
    };
    expect(view.chronicle).toMatchObject({ slug: 'testament', sect: 'anarch' });
    expect(view.chronicles.map((c) => c.slug).sort()).toEqual(['berlino', 'testament']);
    expect(view.characters.map((c) => c.id)).toEqual(['lucrezia', 'lucrezia-2']);
    expect(view.characters[0]).toMatchObject({ health: { max: 8 }, hunger: 0 });
    const again = await call('/api/overlay', {
      headers: { 'if-none-match': res.headers.get('etag')! },
    });
    expect(again.status).toBe(304);
  });

  it('moves trackers and switches the Chronicle on air for the Stream Deck', async () => {
    const { call, ch, other } = await setup();
    const post = (path: string, body: unknown) =>
      call(path, { method: 'POST', body: JSON.stringify(body) });
    const vitae = await post('/api/overlay/adjust', {
      pg: 'lucrezia-2',
      track: 'vitae',
      delta: -4,
    });
    expect(await vitae.json()).toEqual({ ok: true, value: 6 });
    expect(store.campaign.members(ch.id)[1]!.values.vitae).toBe(6);
    const masq = await post('/api/overlay/adjust', { track: 'masquerade', delta: 2 });
    expect(await masq.json()).toEqual({ ok: true, value: 2 });
    expect((await post('/api/overlay/adjust', { pg: 'x', track: 'vitae', delta: 1 })).status).toBe(
      404,
    );
    expect(
      (
        await post('/api/overlay/adjust', {
          pg: 'lucrezia',
          track: 'vitae',
          field: 'max',
          delta: 1,
        })
      ).status,
    ).toBe(400);
    expect((await post('/api/overlay/live', { chronicle: 'berlino' })).status).toBe(200);
    expect(store.campaign.liveChronicle('g', '111')?.id).toBe(other.id);
    // End of scene: the Stream Deck clears the Storyteller's Impairment of a Chronicle.
    const pc = store.campaign.members(ch.id)[0]!;
    store.campaign.setImpairments(pc.id, ['physical']);
    expect((await post('/api/overlay/scene-end', { chronicle: 'nope' })).status).toBe(404);
    expect(store.campaign.getImpairments(pc.id)).toEqual(['physical']);
    expect((await post('/api/overlay/scene-end', { chronicle: ch.slug })).status).toBe(200);
    expect(store.campaign.getImpairments(pc.id)).toEqual([]);
  });

  it('refuses a wrong or revoked key and any request from a web page', async () => {
    const { call, key, cookie, csrf } = await setup();
    const wrong = await fetch(`${base}/api/overlay`, {
      headers: { authorization: 'Bearer elk_nope' },
    });
    expect(wrong.status).toBe(401);
    expect(
      (await call('/api/overlay', { headers: { origin: 'https://evil.example' } })).status,
    ).toBe(403);
    expect(store.overlayKeys.userOf(key)).toBe('111');
    await fetch(`${base}/api/overlay-key`, {
      method: 'DELETE',
      headers: { cookie, 'x-csrf-token': csrf, origin: PUBLIC },
    });
    expect((await call('/api/overlay')).status).toBe(401);
  });
});

describe('web sessions', () => {
  it('expire after 30 days and keep only a hash of the token', async () => {
    const { default: Database } = await import('better-sqlite3');
    const { WebSessions } = await import('../src/state/sessions.js');
    const db = new Database(':memory:');
    let now = 1_000;
    const sessions = new WebSessions(db, () => now);
    const { token } = sessions.create('111', 'Andrea');
    expect(sessions.get(token)?.userId).toBe('111');
    const stored = db.prepare('SELECT token_hash FROM web_sessions').get() as {
      token_hash: string;
    };
    expect(stored.token_hash).not.toContain(token);
    now += 31 * 24 * 60 * 60 * 1000;
    expect(sessions.get(token)).toBeUndefined();
    db.close();
  });
});

describe('overlay pages for OBS', () => {
  it('need the view key and stream the Chronicle on air as it changes', async () => {
    const ch = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '111',
      name: 'Testament',
      sect: 'anarch',
    });
    const pc = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '222',
      name: 'Lucrezia',
      clan: 'toreador',
      values: newCharacter({ tier: 'neonate', stamina: 3, composure: 4, resolve: 2 }),
    });
    if (typeof ch !== 'object' || typeof pc !== 'object') throw new Error('setup');
    store.campaign.setLive(ch.id);
    store.campaign.join(ch.id, pc.id);
    const v = store.viewKeys.get('111');

    expect((await get('/overlay/scena')).status).toBe(401);
    expect((await get('/overlay/scena?v=elv_wrong')).status).toBe(401);
    const page = await get(`/overlay/scena?v=${v}`);
    expect(page.status).toBe(200);
    expect(page.headers.get('content-security-policy')).toContain('fonts.googleapis.com');
    expect(await page.text()).toContain('static/frame.js');
    expect((await get('/overlay/static/frame.js')).status).toBe(200);
    expect((await get('/overlay/static/../../package.json')).status).not.toBe(200);
    expect((await get(`/overlay/symbols/brujah.png?v=${v}`)).status).toBe(404);
    // The sheet's own route: only for logged-in users, only known keys, no file in the repo.
    expect((await get('/symbols/brujah.png')).status).toBe(401);
    const cookie = await login();
    expect((await get('/symbols/brujah.png', cookie)).status).toBe(404);
    expect((await get('/symbols/nope.png', cookie)).status).toBe(404);
    expect((await get('/symbols/..%2Fpackage.png', cookie)).status).toBe(404);

    const controller = new AbortController();
    const events = await fetch(`${base}/overlay/events?v=${v}`, { signal: controller.signal });
    const reader = events.body!.getReader();
    let seen = '';
    const next = async () => {
      let text = '';
      while (!/data: \{.*\n\n/.test(text)) {
        text += new TextDecoder().decode((await reader.read()).value);
      }
      seen += text;
      return JSON.parse(/data: (\{.*)/.exec(text)![1]!) as {
        characters: { id: string; vitae: { current: number } }[];
        chronicle: { masquerade: number };
      };
    };
    const first = await next();
    // The first event says which build of the overlay's files the server has.
    expect(seen).toMatch(/event: version\ndata: [\w-]{12}\n/);
    expect(first.characters[0]).toMatchObject({ id: 'lucrezia', vitae: { current: 10 } });
    store.campaign.setTrack(pc.id, 'vitae', 7, '222');
    const second = await next();
    expect(second.characters[0]!.vitae.current).toBe(7);
    controller.abort();

    store.viewKeys.renew('111');
    expect((await get(`/overlay/scena?v=${v}`)).status).toBe(401);
  });

  /** A Chronicle on air for Storyteller 111 with one character that has a webcam. */
  function sceneWithCam() {
    const ch = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '111',
      name: 'Testament',
      sect: 'anarch',
    });
    const pc = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '222',
      name: 'Lucrezia',
      clan: 'toreador',
      values: newCharacter({ tier: 'neonate', stamina: 3, composure: 4, resolve: 2 }),
    });
    if (typeof ch !== 'object' || typeof pc !== 'object') throw new Error('setup');
    store.campaign.setLive(ch.id);
    store.campaign.join(ch.id, pc.id);
    const cam = store.stage.renewCam(pc.id);
    const stCam = store.stage.renewStorytellerCam('111');
    return { pc, cam, stCam };
  }

  /** The first scene a stream sends, and a way to stop reading it. */
  async function firstView(v: string) {
    const controller = new AbortController();
    const res = await fetch(`${base}/overlay/events?v=${v}`, { signal: controller.signal });
    const reader = res.body!.getReader();
    let text = '';
    while (!/data: \{.*\n\n/.test(text))
      text += new TextDecoder().decode((await reader.read()).value);
    const view = JSON.parse(/data: (\{.*)/.exec(text)![1]!) as {
      stage: { cam: string | null };
      characters: { cam: string | null }[];
      chronicles?: unknown;
    };
    return { view, reader, stop: () => controller.abort() };
  }

  it('show the webcams only with the full view key, and never the list of Chronicles', async () => {
    const { cam, stCam } = sceneWithCam();
    const full = await firstView(store.viewKeys.get('111'));
    expect(full.view.characters[0]!.cam).toBe(cam);
    expect(full.view.stage.cam).toBe(stCam);
    expect(full.view.chronicles).toBeUndefined();
    full.stop();

    const noCams = store.viewKeys.noCams('111');
    expect(noCams).toMatch(/^elr_/);
    expect((await get(`/overlay/frame?pg=tiro&v=${noCams}`)).status).toBe(200);
    const light = await firstView(noCams);
    expect(light.view.characters[0]!.cam).toBeNull();
    expect(light.view.stage.cam).toBeNull();
    expect(JSON.stringify(light.view)).not.toContain(cam);
    light.stop();

    // The dock and the Stream Deck still get the Chronicles to put on air.
    const key = store.overlayKeys.create('111');
    const api = (await (
      await fetch(`${base}/api/overlay`, { headers: { 'x-elder-token': key } })
    ).json()) as { chronicles: unknown[] };
    expect(api.chronicles).toHaveLength(1);
  });

  it('renew the webcams and close the open streams with new addresses', async () => {
    const { pc, cam, stCam } = sceneWithCam();
    const v = store.viewKeys.get('111');
    const noCams = store.viewKeys.noCams('111');
    const open = await firstView(v);

    const cookie = await login();
    const me = (await (await get('/api/me', cookie)).json()) as {
      csrf: string;
      overlay: { noCamsKey: string };
    };
    expect(me.overlay.noCamsKey).toBe(noCams);
    const res = await fetch(`${base}/api/overlay-view-key`, {
      method: 'POST',
      headers: { cookie, 'x-csrf-token': me.csrf, origin: PUBLIC },
    });
    expect(res.status).toBe(200);

    expect(store.stage.camOf(pc.id)).not.toBe(cam);
    expect(store.stage.settings('111').cam).not.toBe(stCam);
    expect(store.viewKeys.access(v)).toBeUndefined();
    expect(store.viewKeys.access(noCams)).toBeUndefined();
    expect(store.viewKeys.access(store.viewKeys.noCams('111'))).toEqual({
      userId: '111',
      cams: false,
    });
    // The stream opened with the old key ends at once.
    let done = false;
    while (!done) done = (await open.reader.read().catch(() => ({ done: true }))).done;
    expect(done).toBe(true);
  });

  it('let a new OBS stream in when a key already has every stream open', async () => {
    sceneWithCam();
    const v = store.viewKeys.get('111');
    const streams = [];
    for (let i = 0; i < 16; i++) streams.push(await firstView(v));
    const newest = await firstView(v);
    expect(newest.view.characters).toHaveLength(1);
    // The oldest gave way.
    let done = false;
    while (!done) done = (await streams[0]!.reader.read().catch(() => ({ done: true }))).done;
    expect(done).toBe(true);
    for (const s of [...streams, newest]) s.stop();
  });

  it('take Stream Deck keys with the token in a header and the values in the address', async () => {
    const ch = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '111',
      name: 'Testament',
      sect: 'anarch',
    });
    if (typeof ch !== 'object') throw new Error('setup');
    store.campaign.setLive(ch.id);
    const key = store.overlayKeys.create('111');
    const res = await fetch(`${base}/api/overlay/adjust?track=masquerade&delta=2`, {
      method: 'POST',
      headers: { 'x-elder-token': key },
    });
    expect(await res.json()).toEqual({ ok: true, value: 2 });
  });
});

describe('character portraits', () => {
  const PNG = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.from('fake png body'),
  ]);

  it('are uploaded by the owner and shown on the overlay of the Chronicle on air', async () => {
    const ch = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '999',
      name: 'Testament',
      sect: 'anarch',
    });
    const pc = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '111',
      name: 'Lucrezia',
      clan: 'toreador',
      values: newCharacter({ tier: 'neonate', stamina: 3, composure: 4, resolve: 2 }),
    });
    const other = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '222',
      name: 'Altro',
      clan: 'brujah',
      values: newCharacter({ tier: 'neonate', stamina: 3, composure: 4, resolve: 2 }),
    });
    if (typeof ch !== 'object' || typeof pc !== 'object' || typeof other !== 'object') {
      throw new Error('setup');
    }
    store.campaign.setLive(ch.id);
    store.campaign.join(ch.id, pc.id);

    const cookie = await login();
    const me = (await (await get('/api/me', cookie)).json()) as { csrf: string };
    const put = (id: number, body: Buffer) =>
      fetch(`${base}/api/characters/${id}/portrait`, {
        method: 'PUT',
        headers: { cookie, 'x-csrf-token': me.csrf, origin: PUBLIC },
        body,
      });

    expect((await put(pc.id, Buffer.from('not an image'))).status).toBe(415);
    expect((await put(other.id, PNG)).status).toBe(404);
    const ok = await put(pc.id, PNG);
    expect(ok.status).toBe(200);
    const { portrait } = (await ok.json()) as { portrait: string };
    expect(portrait).toMatch(/^[\w-]{12}$/);

    const mine = await get(`/api/characters/${pc.id}/portrait`, cookie);
    expect(mine.headers.get('content-type')).toBe('image/png');
    expect(Buffer.from(await mine.arrayBuffer())).toEqual(PNG);
    expect((await get(`/api/characters/${other.id}/portrait`, cookie)).status).toBe(404);

    const v = store.viewKeys.get('999');
    expect((await get(`/overlay/portraits/lucrezia?v=${v}`)).status).toBe(200);
    expect((await get(`/overlay/portraits/altro?v=${v}`)).status).toBe(404);
    expect((await get('/overlay/portraits/lucrezia')).status).toBe(401);

    const del = await fetch(`${base}/api/characters/${pc.id}/portrait`, {
      method: 'DELETE',
      headers: { cookie, 'x-csrf-token': me.csrf, origin: PUBLIC },
    });
    expect(del.status).toBe(200);
    expect(store.stage.portraitTag(pc.id)).toBeUndefined();
  });

  it('keep a framing (16:9 cam and round avatar) without touching the image', async () => {
    const ch = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '999',
      name: 'Testament',
      sect: 'anarch',
    });
    const pc = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '111',
      name: 'Lucrezia',
      clan: 'toreador',
      values: newCharacter({ tier: 'neonate', stamina: 3, composure: 4, resolve: 2 }),
    });
    const other = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '222',
      name: 'Altro',
      clan: 'brujah',
      values: newCharacter({ tier: 'neonate', stamina: 3, composure: 4, resolve: 2 }),
    });
    if (typeof ch !== 'object' || typeof pc !== 'object' || typeof other !== 'object') {
      throw new Error('setup');
    }
    store.campaign.setLive(ch.id);
    store.campaign.join(ch.id, pc.id);
    const cookie = await login();
    const me = (await (await get('/api/me', cookie)).json()) as { csrf: string };
    const headers = { cookie, 'x-csrf-token': me.csrf, origin: PUBLIC };
    const frame = (id: number, body: unknown) =>
      fetch(`${base}/api/characters/${id}/portrait/crop`, {
        method: 'PUT',
        headers: { ...headers, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
    // A 3:4 picture: the cam part is 16:9 in pixels, the face part square.
    const crop = {
      cam: { x: 0.03, y: 0.08, w: 0.94, h: 0.39656 },
      face: { x: 0.33, y: 0.07, w: 0.62, h: 0.465 },
    };

    // No portrait yet: nothing to frame.
    expect((await frame(pc.id, crop)).status).toBe(404);
    await fetch(`${base}/api/characters/${pc.id}/portrait`, { method: 'PUT', headers, body: PNG });
    const image = store.stage.portrait(pc.id)!.image;

    expect((await frame(other.id, crop)).status).toBe(404);
    expect((await frame(pc.id, { cam: crop.cam })).status).toBe(400);
    expect((await frame(pc.id, { ...crop, cam: { x: 0.5, y: 0, w: 0.9, h: 0.4 } })).status).toBe(
      400,
    );
    expect((await frame(pc.id, { ...crop, face: { x: 0, y: 0, w: 0, h: 0 } })).status).toBe(400);
    expect((await frame(pc.id, crop)).status).toBe(200);

    expect(store.stage.portrait(pc.id)!.image).toEqual(image);
    expect(store.stage.portraitInfo(pc.id)!.crop).toEqual(crop);
    const listed = (await (await get('/api/me', cookie)).json()) as {
      characters: { id: number; portraitCrop: unknown }[];
    };
    expect(listed.characters.find((c) => c.id === pc.id)!.portraitCrop).toEqual(crop);
    expect(overlayView(store, '999').characters[0]!.portraitCrop).toEqual(crop);

    // The Storyteller of the Chronicle uploads and frames a player's portrait too.
    const mine = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '111',
      name: 'Roma',
      sect: 'camarilla',
    });
    if (typeof mine !== 'object') throw new Error('setup');
    store.campaign.join(mine.id, other.id);
    const up = await fetch(`${base}/api/characters/${other.id}/portrait`, {
      method: 'PUT',
      headers,
      body: PNG,
    });
    expect(up.status).toBe(200);
    expect((await frame(other.id, crop)).status).toBe(200);
    expect(store.stage.portraitInfo(other.id)!.crop).toEqual(crop);

    // null goes back to the automatic framing; a new image starts from it too.
    expect((await frame(pc.id, null)).status).toBe(200);
    expect(store.stage.portraitInfo(pc.id)!.crop).toBeNull();
    expect((await frame(pc.id, crop)).status).toBe(200);
    await fetch(`${base}/api/characters/${pc.id}/portrait`, { method: 'PUT', headers, body: PNG });
    expect(store.stage.portraitInfo(pc.id)!.crop).toBeNull();
  });
});

describe('overlay keys', () => {
  it('keep only a hash and replace the old key', async () => {
    const { default: Database } = await import('better-sqlite3');
    const { OverlayKeys } = await import('../src/state/overlayKeys.js');
    const db = new Database(':memory:');
    const keys = new OverlayKeys(db);
    const first = keys.create('111');
    const second = keys.create('111');
    expect(keys.userOf(first)).toBeUndefined();
    expect(keys.userOf(second)).toBe('111');
    const row = db.prepare('SELECT key_hash FROM overlay_keys').get() as { key_hash: string };
    expect(row.key_hash).not.toContain(second.slice(4));
    db.close();
  });
});

describe('character creation wizard', () => {
  it('serves its page to logged-in users and the rules engine as browser modules', async () => {
    expect((await get('/crea')).status).toBe(302);
    const cookie = await login();
    const page = await get('/crea', cookie);
    expect(page.status).toBe(200);
    expect(await page.text()).toContain('/wizard.js');
    const engine = await get('/game/creation.js');
    expect(engine.status).toBe(200);
    expect(engine.headers.get('content-type')).toContain('javascript');
    const code = await engine.text();
    expect(code).toMatch(/from '\.\/alpha2\/background\.js\?v=[a-z0-9]+'/);
    expect(code).not.toContain('interface SheetDraft');
    expect((await get('/game/alpha2/clans.js')).status).toBe(200);
    // Only the engine's own modules: not the server, not the sources, no way up the tree.
    for (const path of ['/game/draft.js', '/game/creation.ts', '/game/../web/server.js']) {
      expect((await get(path)).status).not.toBe(200);
    }
    expect((await get('/wizard.js')).status).toBe(200);
    // Engine imports carry the deploy's version, so no cache pairs new pages with old modules.
    const sheet = await (await get('/scheda.js')).text();
    expect(sheet).toMatch(/from '\/game\/alpha2\/details\.js\?v=[a-z0-9]+'/);
    expect(sheet).not.toMatch(/from '\/game\/[a-z0-9/]+\.js'/);
  });

  it('saves, lists, updates and deletes the user own drafts', async () => {
    const send = await asUser();
    const empty = await (await send('GET', '/api/drafts')).json();
    expect(empty).toEqual({ drafts: [] });

    const created = await send('POST', '/api/drafts', {
      data: {
        tier: 'neonate',
        name: 'Lucia',
        clan: 'brujah',
        sire: 'caring',
        lifepaths: [{ id: 'criminal', skills: { fighting: 3, knowledge: 2 }, resources: [1, 2] }],
        attributes: { strength: 3, wits: 99 },
        powers: ['awe', 'not-a-power'],
        evil: '<script>',
      },
    });
    expect(created.status).toBe(200);
    const { draft } = (await created.json()) as { draft: { id: number; data: SheetDraft } };
    // Unknown ids, Skills outside the lifepath and silly numbers are dropped, not kept.
    expect(draft.data.name).toBe('Lucia');
    expect(draft.data.attributes).toEqual({ strength: 3 });
    expect(draft.data.powers).toEqual(['awe']);
    expect(draft.data.lifepaths[0]!.skills).toEqual({ fighting: 3 });
    expect(draft.data.lifepaths[0]!.resources).toEqual([1, 2, 0]);
    expect(draft.data).not.toHaveProperty('evil');

    const updated = await send('POST', `/api/drafts/${draft.id}`, {
      data: { ...draft.data, clan: 'gangrel' },
    });
    expect(((await updated.json()) as { draft: { data: SheetDraft } }).draft.data.clan).toBe(
      'gangrel',
    );
    const list = (await (await send('GET', '/api/drafts')).json()) as { drafts: unknown[] };
    expect(list.drafts).toHaveLength(1);

    expect((await send('POST', '/api/drafts', { data: { tier: 'ghoul' } })).status).toBe(400);
    expect((await send('POST', '/api/drafts', { data: draft.data }, 'wrong')).status).toBe(403);

    expect((await send('DELETE', `/api/drafts/${draft.id}`)).status).toBe(204);
    expect((await send('GET', `/api/drafts/${draft.id}`)).status).toBe(404);
  });

  it('takes the save sent when the wizard page closes only with the CSRF token and the panel Origin', async () => {
    // The wizard sends the last change with fetch keepalive on pagehide (issue #119, AC11): the
    // same route, the same checks (Invariant 4), and still only the owner's own draft (P-01).
    const cookie = await login();
    const me = (await (await get('/api/me', cookie)).json()) as { csrf: string };
    const mine = store.drafts.create('111', { ...emptyDraft('neonate'), name: 'Prima' });
    const theirs = store.drafts.create('222', { ...emptyDraft('neonate'), name: 'Loro' });
    if (mine === 'limit' || theirs === 'limit') throw new Error('setup');
    const leave = (id: number, headers: Record<string, string>) =>
      fetch(`${base}/api/drafts/${id}`, {
        method: 'POST',
        keepalive: true,
        headers: { cookie, 'content-type': 'application/json', ...headers },
        body: JSON.stringify({ data: { ...emptyDraft('neonate'), name: 'Dopo' } }),
      });

    expect(
      (await leave(mine.id, { origin: 'https://evil.example', 'x-csrf-token': me.csrf })).status,
    ).toBe(403);
    expect((await leave(mine.id, { origin: PUBLIC })).status).toBe(403);
    expect((await leave(mine.id, { origin: PUBLIC, 'x-csrf-token': 'wrong' })).status).toBe(403);
    expect(store.drafts.get(mine.id, '111')?.data.name).toBe('Prima');

    expect((await leave(theirs.id, { origin: PUBLIC, 'x-csrf-token': me.csrf })).status).toBe(404);
    expect(store.drafts.get(theirs.id, '222')?.data.name).toBe('Loro');

    expect((await leave(mine.id, { origin: PUBLIC, 'x-csrf-token': me.csrf })).status).toBe(200);
    expect(store.drafts.get(mine.id, '111')?.data.name).toBe('Dopo');
  });

  describe('an older save arriving late (#143)', () => {
    const PAGE_A = 'pageAAAAAAAAAAAA';
    const PAGE_B = 'pageBBBBBBBBBBBB';
    const named = (name: string) => ({ ...emptyDraft('neonate'), name });
    type Answer = { draft: { id: number; data: SheetDraft }; stale?: boolean };

    it('ignores a save from the same page with a number no higher than the stored one', async () => {
      const send = await asUser();
      const created = await send('POST', '/api/drafts', {
        data: named('Uno'),
        save: { page: PAGE_A, n: 1 },
      });
      const { draft } = (await created.json()) as Answer;
      // Creating the draft stored its first number already.
      const again = await send('POST', `/api/drafts/${draft.id}`, {
        data: named('Ripetuta'),
        save: { page: PAGE_A, n: 1 },
      });
      expect(((await again.json()) as Answer).stale).toBe(true);
      // Save 3 (newer) reaches the server first, save 2 (older) after it.
      const newer = await send('POST', `/api/drafts/${draft.id}`, {
        data: named('Tre'),
        save: { page: PAGE_A, n: 3 },
      });
      expect(newer.status).toBe(200);
      expect(((await newer.json()) as Answer).stale).toBeUndefined();
      const older = await send('POST', `/api/drafts/${draft.id}`, {
        data: named('Due'),
        save: { page: PAGE_A, n: 2 },
      });
      // OK, so the page doesn't retry it, with the stored draft and stale.
      expect(older.status).toBe(200);
      const answer = (await older.json()) as Answer;
      expect(answer.stale).toBe(true);
      expect(answer.draft.data.name).toBe('Tre');
      // The same number again is no newer either.
      const same = await send('POST', `/api/drafts/${draft.id}`, {
        data: named('Altro'),
        save: { page: PAGE_A, n: 3 },
      });
      expect(((await same.json()) as Answer).stale).toBe(true);
      expect(store.drafts.get(draft.id, '111')?.data.name).toBe('Tre');
      // A higher number from the same page goes through.
      await send('POST', `/api/drafts/${draft.id}`, {
        data: named('Quattro'),
        save: { page: PAGE_A, n: 4 },
      });
      expect(store.drafts.get(draft.id, '111')?.data.name).toBe('Quattro');
    });

    it('keeps the latest save from another page, whatever its number', async () => {
      const send = await asUser();
      const created = await send('POST', '/api/drafts', {
        data: named('Telefono'),
        save: { page: PAGE_A, n: 50 },
      });
      const { draft } = (await created.json()) as Answer;
      // The PC opened the draft later: its counter starts again from a low number.
      const pc = await send('POST', `/api/drafts/${draft.id}`, {
        data: named('PC'),
        save: { page: PAGE_B, n: 1 },
      });
      expect(((await pc.json()) as Answer).stale).toBeUndefined();
      expect(store.drafts.get(draft.id, '111')?.data.name).toBe('PC');
      // Back on the phone: its next save wins, as today, even if lower than its old number.
      await send('POST', `/api/drafts/${draft.id}`, {
        data: named('Telefono 2'),
        save: { page: PAGE_A, n: 2 },
      });
      expect(store.drafts.get(draft.id, '111')?.data.name).toBe('Telefono 2');
      // And then the PC's own older save, arriving late, is ignored.
      await send('POST', `/api/drafts/${draft.id}`, {
        data: named('PC 3'),
        save: { page: PAGE_B, n: 3 },
      });
      const late = await send('POST', `/api/drafts/${draft.id}`, {
        data: named('PC 2'),
        save: { page: PAGE_B, n: 2 },
      });
      expect(((await late.json()) as Answer).stale).toBe(true);
      expect(store.drafts.get(draft.id, '111')?.data.name).toBe('PC 3');
    });

    it('takes a save without a number as today, and forgets the page after it', async () => {
      const send = await asUser();
      const created = await send('POST', '/api/drafts', {
        data: named('Uno'),
        save: { page: PAGE_A, n: 9 },
      });
      const { draft } = (await created.json()) as Answer;
      // A tab left open across the deploy sends no number: kept, as today.
      const old = await send('POST', `/api/drafts/${draft.id}`, { data: named('Vecchia pagina') });
      expect(old.status).toBe(200);
      expect(((await old.json()) as Answer).stale).toBeUndefined();
      expect(store.drafts.get(draft.id, '111')?.data.name).toBe('Vecchia pagina');
      // Then the stored page is gone: page A's low number is no longer compared with 9.
      await send('POST', `/api/drafts/${draft.id}`, {
        data: named('Di nuovo A'),
        save: { page: PAGE_A, n: 1 },
      });
      expect(store.drafts.get(draft.id, '111')?.data.name).toBe('Di nuovo A');
      // A draft made without a number (the sheet's «Modifica») takes any numbered save.
      const plain = await send('POST', '/api/drafts', { data: named('Senza') });
      const plainId = ((await plain.json()) as Answer).draft.id;
      await send('POST', `/api/drafts/${plainId}`, {
        data: named('Con numero'),
        save: { page: PAGE_A, n: 0 },
      });
      expect(store.drafts.get(plainId, '111')?.data.name).toBe('Con numero');
    });

    it('refuses a bad page or number with a 400 and writes nothing', async () => {
      const send = await asUser();
      const created = await send('POST', '/api/drafts', {
        data: named('Uno'),
        save: { page: PAGE_A, n: 1 },
      });
      const { draft } = (await created.json()) as Answer;
      const bad: unknown[] = [
        null,
        'pageAAAAAAAA',
        { page: PAGE_A },
        { n: 2 },
        { page: 'short', n: 2 },
        { page: 'x'.repeat(41), n: 2 },
        { page: 'page AAAAAAAAAA', n: 2 },
        { page: 'pageAAAA<script>', n: 2 },
        { page: 12345678, n: 2 },
        { page: PAGE_A, n: -1 },
        { page: PAGE_A, n: 2.5 },
        { page: PAGE_A, n: '2' },
        { page: PAGE_A, n: 2 ** 53 },
        { page: PAGE_A, n: Number.MAX_VALUE },
      ];
      for (const save of bad) {
        const res = await send('POST', `/api/drafts/${draft.id}`, { data: named('Male'), save });
        expect(res.status, JSON.stringify(save)).toBe(400);
        const fresh = await send('POST', '/api/drafts', { data: named('Nuova'), save });
        expect(fresh.status, JSON.stringify(save)).toBe(400);
      }
      expect(store.drafts.get(draft.id, '111')?.data.name).toBe('Uno');
      expect(store.drafts.ownedBy('111')).toHaveLength(1);
      // The limits themselves are fine: 8 and 40 characters, 0 and 2^53-1.
      for (const save of [
        { page: 'abcd_-89', n: 0 },
        { page: 'y'.repeat(40), n: Number.MAX_SAFE_INTEGER },
      ]) {
        const res = await send('POST', `/api/drafts/${draft.id}`, { data: named('Bene'), save });
        expect(res.status).toBe(200);
      }
    });

    it('still refuses another user draft, and no number helps', async () => {
      const theirs = store.drafts.create('222', named('Loro'));
      if (theirs === 'limit') throw new Error('setup');
      const send = await asUser();
      for (const save of [undefined, { page: PAGE_A, n: 0 }, { page: PAGE_A, n: 2 ** 53 - 1 }]) {
        const res = await send('POST', `/api/drafts/${theirs.id}`, { data: named('Mia'), save });
        expect(res.status).toBe(404);
        expect(await res.json()).toEqual({ error: 'not found' });
      }
      // Same with a number lower than theirs: still "not found", nothing about it in the answer.
      store.drafts.update(theirs.id, '222', named('Loro 2'), { page: PAGE_A, n: 10 });
      const res = await send('POST', `/api/drafts/${theirs.id}`, {
        data: named('Mia'),
        save: { page: PAGE_A, n: 1 },
      });
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ error: 'not found' });
      expect(store.drafts.get(theirs.id, '222')?.data.name).toBe('Loro 2');
      // And a wrong CSRF token is refused before any number is looked at.
      const mine = store.drafts.create('111', named('Mia'));
      if (mine === 'limit') throw new Error('setup');
      const forged = await send(
        'POST',
        `/api/drafts/${mine.id}`,
        { data: named('Falsa'), save: { page: PAGE_A, n: 1 } },
        'wrong',
      );
      expect(forged.status).toBe(403);
      expect(store.drafts.get(mine.id, '111')?.data.name).toBe('Mia');
    });
  });

  it('keeps other people drafts out of reach and caps how many one user keeps', async () => {
    const other = store.drafts.create('222', emptyDraft('elder'));
    if (other === 'limit') throw new Error('setup');
    const send = await asUser();
    expect((await send('GET', `/api/drafts/${other.id}`)).status).toBe(404);
    expect((await send('POST', `/api/drafts/${other.id}`, { data: other.data })).status).toBe(404);
    expect((await send('DELETE', `/api/drafts/${other.id}`)).status).toBe(404);
    expect(store.drafts.get(other.id, '222')).toBeDefined();

    for (let i = 0; i < MAX_DRAFTS; i++) {
      expect((await send('POST', '/api/drafts', { data: { tier: 'neonate' } })).status).toBe(200);
    }
    expect((await send('POST', '/api/drafts', { data: { tier: 'neonate' } })).status).toBe(409);
    const big = { tier: 'neonate', name: 'x'.repeat(20_000) };
    expect((await send('POST', '/api/drafts', { data: big })).status).toBe(413);
  });

  it('creates a character with a custom lifepath waiting for the Storyteller', async () => {
    const send = await asUser();
    const data = brujah();
    data.lifepaths[1] = {
      id: 'custom-1',
      custom: {
        name: 'Gondoliere',
        description: 'Canali e segreti.',
        group: 'mortal',
        skills: ['awareness', 'investigation', 'athletics', 'persuasion', 'shooting'],
        resources: [{ kind: 'vehicle', detail: 'Gondola' }, { kind: 'contact' }, { kind: 'mask' }],
      },
      skills: { awareness: 2, investigation: 2, shooting: 1 },
      resources: [1, 1, 1],
    };
    const saved = await send('POST', '/api/drafts', { data });
    const id = ((await saved.json()) as { draft: { id: number } }).draft.id;
    const res = await send('POST', `/api/drafts/${id}/create`, { guild: 'g' });
    expect(res.status).toBe(200);
    const { character } = (await res.json()) as { character: { id: number } };
    const sheet = store.campaign.getSheet(character.id)!;
    expect(sheet.approvals).toEqual([
      { code: 'custom-lifepath', target: 'Gondoliere', status: 'pending' },
    ]);
    expect(sheet.data).toMatchObject({ lifepaths: [{}, { custom: { name: 'Gondoliere' } }] });
  });

  it('creates a character with its full sheet from a complete draft, only once', async () => {
    const send = await asUser();
    const half = await send('POST', '/api/drafts', { data: { tier: 'neonate', name: 'Mezza' } });
    const halfId = ((await half.json()) as { draft: { id: number } }).draft.id;
    expect((await send('POST', `/api/drafts/${halfId}/create`, { guild: 'g' })).status).toBe(400);

    const saved = await send('POST', '/api/drafts', { data: brujah() });
    const id = ((await saved.json()) as { draft: { id: number } }).draft.id;
    expect((await send('POST', `/api/drafts/${id}/create`, { guild: 'other' })).status).toBe(400);
    expect((await send('POST', `/api/drafts/${id}/create`, { guild: 'g' }, 'wrong')).status).toBe(
      403,
    );
    const res = await send('POST', `/api/drafts/${id}/create`, { guild: 'g' });
    expect(res.status).toBe(200);
    const { character } = (await res.json()) as {
      character: { id: number; name: string; clanId: string; sheet: boolean };
    };
    expect(character).toMatchObject({ name: 'Nico', clanId: 'brujah', sheet: true });
    const stored = store.campaign.getCharacter(character.id)!;
    // Stamina 3, Composure 3 and Resolve 2 from the sheet drive the trackers.
    expect(stored.values).toMatchObject({ tier: 'neonate', stamina: 3, health: 8, willpower: 5 });
    expect(store.campaign.getSheet(character.id)?.data).toMatchObject({ sire: 'caring' });
    // The draft is gone, so the same sheet can't make a second character.
    expect((await send('POST', `/api/drafts/${id}/create`, { guild: 'g' })).status).toBe(404);

    // Deleting the character deletes its sheet too.
    expect((await send('DELETE', `/api/characters/${character.id}`)).status).toBe(204);
    expect(store.campaign.getSheet(character.id)).toBeUndefined();
  });

  it('completes a tracker-only character instead of making a new one', async () => {
    const old = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '111',
      name: 'Vecchio',
      clan: 'brujah',
      values: {
        ...newCharacter({ tier: 'neonate', stamina: 2, composure: 2, resolve: 2 }),
        vitae: 3,
      },
    });
    const theirs = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '222',
      name: 'Altrui',
      clan: 'brujah',
      values: newCharacter({ tier: 'neonate', stamina: 2, composure: 2, resolve: 2 }),
    });
    if (typeof old !== 'object' || typeof theirs !== 'object') throw new Error('setup');
    const send = await asUser();

    const stolen = await send('POST', '/api/drafts', {
      data: { ...brujah(), characterId: theirs.id },
    });
    const stolenId = ((await stolen.json()) as { draft: { id: number } }).draft.id;
    expect((await send('POST', `/api/drafts/${stolenId}/create`, {})).status).toBe(404);

    const saved = await send('POST', '/api/drafts', { data: { ...brujah(), characterId: old.id } });
    const id = ((await saved.json()) as { draft: { id: number } }).draft.id;
    const res = await send('POST', `/api/drafts/${id}/create`, {});
    expect(res.status).toBe(200);
    const after = store.campaign.getCharacter(old.id)!;
    expect(after.name).toBe('Nico');
    expect(after.hasSheet).toBe(true);
    // Attributes come from the sheet; the trackers in play are kept.
    expect(after.values).toMatchObject({ stamina: 3, vitae: 3 });
    expect(store.campaign.charactersOwnedBy('111')).toHaveLength(1);

    const again = await send('POST', '/api/drafts', { data: { ...brujah(), characterId: old.id } });
    const againId = ((await again.json()) as { draft: { id: number } }).draft.id;
    expect((await send('POST', `/api/drafts/${againId}/create`, {})).status).toBe(409);
  });

  describe('the character details (#140)', () => {
    const details = {
      concept: 'Pugile di strada che non sa perdere',
      ambition: 'Riprendersi la palestra del padre',
      apparentAge: 'Sui trenta',
      actualAge: '52 anni',
      nostalgicDecade: 'Gli anni Novanta',
      notes: 'Una cicatrice sul sopracciglio.\nFuma anche se non serve più.',
    };
    type SheetPayload = { sheet: { data: Record<string, unknown> } };

    it('saves them with the draft, cleaned, and refuses text over the limit', async () => {
      const send = await asUser();
      const saved = await send('POST', '/api/drafts', {
        data: { ...brujah(), ...details, concept: 'Pugile\u0000 di strada\u202e' },
      });
      expect(saved.status).toBe(200);
      const { draft } = (await saved.json()) as { draft: { id: number; data: SheetDraft } };
      expect(draft.data).toMatchObject({ ...details, concept: 'Pugile di strada' });
      // Read back as the wizard does after a reload.
      const read = (await (await send('GET', `/api/drafts/${draft.id}`)).json()) as {
        draft: { data: SheetDraft };
      };
      expect(read.draft.data).toMatchObject({ ...details, concept: 'Pugile di strada' });

      for (const [key, max] of [
        ['concept', 80],
        ['actualAge', 80],
        ['notes', 500],
      ] as const) {
        const over = await send('POST', `/api/drafts/${draft.id}`, {
          data: { ...draft.data, [key]: 'x'.repeat(max + 1) },
        });
        expect(over.status).toBe(400);
        expect(await over.json()).toEqual({ error: 'invalid', field: key });
        expect(
          (store.drafts.get(draft.id, '111')!.data as unknown as Record<string, unknown>)[key],
        ).not.toBe('x'.repeat(max + 1));
        const fit = { ...draft.data, [key]: 'x'.repeat(max) };
        expect((await send('POST', `/api/drafts/${draft.id}`, { data: fit })).status).toBe(200);
      }
      // A new draft over the limit is not made either.
      const before = store.drafts.ownedBy('111').length;
      const big = await send('POST', '/api/drafts', {
        data: { ...brujah(), ambition: 'y'.repeat(81) },
      });
      expect(big.status).toBe(400);
      expect(store.drafts.ownedBy('111')).toHaveLength(before);
    });

    it('puts them on the sheet made with «Crea», and an old sheet opens with them empty', async () => {
      const send = await asUser();
      const saved = await send('POST', '/api/drafts', { data: { ...brujah(), ...details } });
      const id = ((await saved.json()) as { draft: { id: number } }).draft.id;
      const made = await send('POST', `/api/drafts/${id}/create`, { guild: 'g' });
      expect(made.status).toBe(200);
      const { character } = (await made.json()) as { character: { id: number } };
      const sheet = (await (
        await send('GET', `/api/characters/${character.id}/sheet`)
      ).json()) as SheetPayload;
      expect(sheet.sheet.data).toMatchObject(details);

      // The old shape: a sheet stored before #140, without any of the keys.
      const old = store.campaign.createCharacter({
        guildId: 'g',
        ownerId: '111',
        name: 'Antico',
        clan: 'brujah',
        values: newCharacter({ tier: 'neonate', stamina: 3, composure: 3, resolve: 2 }),
        sheet: { data: JSON.parse(JSON.stringify({ ...brujah(), name: 'Antico' })), approvals: [] },
      });
      if (typeof old !== 'object') throw new Error('setup');
      const oldSheet = (await (
        await send('GET', `/api/characters/${old.id}/sheet`)
      ).json()) as SheetPayload;
      const opened = await send('POST', `/api/characters/${old.id}/edit`);
      expect(opened.status).toBe(200);
      const { draft } = (await opened.json()) as { draft: { data: Record<string, unknown> } };
      for (const key of Object.keys(details)) {
        expect(oldSheet.sheet.data).not.toHaveProperty(key);
        expect(draft.data).not.toHaveProperty(key);
      }
    });

    it('lets the owner and the Storyteller of its Chronicle change them from «Modifica», nobody else (P-01)', async () => {
      const send = await asUser();
      // Played by user 222: one in a Chronicle that 111 runs, one in a Chronicle run by 333.
      const make = (name: string, storytellerId: string) => {
        const c = store.campaign.createCharacter({
          guildId: 'g',
          ownerId: '222',
          name,
          clan: 'brujah',
          values: newCharacter({ tier: 'neonate', stamina: 3, composure: 3, resolve: 2 }),
          sheet: { data: { ...brujah(), name, ...details }, approvals: [] },
        });
        const ch = store.campaign.createChronicle({
          guildId: 'g',
          storytellerId,
          name: `Cronaca di ${name}`,
          sect: 'camarilla',
        });
        if (typeof c !== 'object' || typeof ch !== 'object') throw new Error('setup');
        store.campaign.join(ch.id, c.id);
        return c;
      };
      const told = make('Narrato', '111');
      const other = make('Altrui', '333');

      // The Storyteller: opens it, changes the Concept and empties the Ambition, saves.
      const opened = await send('POST', `/api/characters/${told.id}/edit`);
      expect(opened.status).toBe(200);
      const { draft } = (await opened.json()) as { draft: { id: number; data: SheetDraft } };
      expect(draft.data).toMatchObject(details);
      const changed: Record<string, unknown> = { ...draft.data, concept: 'Ex pugile' };
      delete changed.ambition;
      expect((await send('POST', `/api/drafts/${draft.id}`, { data: changed })).status).toBe(200);
      expect((await send('POST', `/api/drafts/${draft.id}/create`, {})).status).toBe(200);
      const after = store.campaign.getSheet(told.id)!.data as Record<string, unknown>;
      expect(after.concept).toBe('Ex pugile');
      expect(after).not.toHaveProperty('ambition');
      expect(after.notes).toBe(details.notes);

      // Anyone else: the sheet can't be opened, nor changed by a draft made by hand. The same
      // answer as for an id that doesn't exist, so ids can't be probed.
      expect((await send('POST', `/api/characters/${other.id}/edit`)).status).toBe(404);
      expect((await send('GET', `/api/characters/${other.id}/sheet`)).status).toBe(404);
      const forged = await send('POST', '/api/drafts', {
        data: {
          ...brujah(),
          name: 'Altrui',
          concept: 'Rubato',
          characterId: other.id,
          editing: true,
        },
      });
      const forgedId = ((await forged.json()) as { draft: { id: number } }).draft.id;
      expect((await send('POST', `/api/drafts/${forgedId}/create`, {})).status).toBe(404);
      expect(store.campaign.getSheet(other.id)!.data).toMatchObject(details);
    });
  });

  it('reopens a full sheet in the wizard and saves it as a whole, keeping trackers and approvals', async () => {
    const send = await asUser();
    const data = brujah();
    data.lifepaths[1] = {
      id: 'custom-1',
      custom: {
        name: 'Gondoliere',
        description: 'Canali e segreti.',
        group: 'mortal',
        skills: ['awareness', 'investigation', 'athletics', 'persuasion', 'shooting'],
        resources: [{ kind: 'vehicle', detail: 'Gondola' }, { kind: 'contact' }, { kind: 'mask' }],
      },
      skills: { awareness: 2, investigation: 2, shooting: 1 },
      resources: [1, 1, 1],
    };
    const saved = await send('POST', '/api/drafts', { data });
    const draftId = ((await saved.json()) as { draft: { id: number } }).draft.id;
    const made = await send('POST', `/api/drafts/${draftId}/create`, { guild: 'g' });
    const { character } = (await made.json()) as { character: { id: number } };
    const sheet = store.campaign.getSheet(character.id)!;
    store.campaign.setApprovals(character.id, [
      { ...(sheet.approvals[0] as object), status: 'approved' },
    ]);
    await send('POST', `/api/characters/${character.id}/track`, { track: 'vitae', delta: -2 });
    const vitae = store.campaign.getCharacter(character.id)!.values.vitae;

    // Someone who may not touch the character can't open its sheet for editing.
    const theirs = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '222',
      name: 'Altrui',
      clan: 'brujah',
      values: newCharacter({ tier: 'neonate', stamina: 3, composure: 3, resolve: 2 }),
      sheet: { data, approvals: [] },
    });
    if (typeof theirs !== 'object') throw new Error('setup');
    expect((await send('POST', `/api/characters/${theirs.id}/edit`)).status).toBe(404);
    expect(
      (await send('POST', `/api/characters/${character.id}/edit`, undefined, 'wrong')).status,
    ).toBe(403);

    const opened = await send('POST', `/api/characters/${character.id}/edit`);
    expect(opened.status).toBe(200);
    const { draft } = (await opened.json()) as {
      draft: { id: number; data: { characterId: number; editing: boolean; name: string } };
    };
    expect(draft.data).toMatchObject({ characterId: character.id, editing: true, name: 'Nico' });
    // Asking again goes back to the same draft.
    const again = (await (await send('POST', `/api/characters/${character.id}/edit`)).json()) as {
      draft: { id: number };
    };
    expect(again.draft.id).toBe(draft.id);

    const changed = { ...draft.data, name: 'Nico II' };
    await send('POST', `/api/drafts/${draft.id}`, { data: changed });
    expect((await send('POST', `/api/drafts/${draft.id}/create`, {})).status).toBe(200);
    const after = store.campaign.getCharacter(character.id)!;
    expect(after.name).toBe('Nico II');
    expect(after.values.vitae).toBe(vitae);
    const stored = store.campaign.getSheet(character.id)!;
    expect(stored.data).not.toHaveProperty('editing');
    expect(stored.approvals).toEqual([
      { code: 'custom-lifepath', target: 'Gondoliere', status: 'approved' },
    ]);
    expect(store.drafts.ownedBy('111')).toHaveLength(0);
  });

  it('lets the Storyteller award XP to some or all characters of a Chronicle', async () => {
    const send = await asUser();
    const make = (name: string) => {
      const c = store.campaign.createCharacter({
        guildId: 'g',
        ownerId: '111',
        name,
        clan: 'brujah',
        values: newCharacter({ tier: 'neonate', stamina: 3, composure: 3, resolve: 2 }),
        sheet: { data: brujah(), approvals: [] },
      });
      if (typeof c !== 'object') throw new Error('setup');
      return c;
    };
    const a = make('A');
    const b = make('B');
    const chronicle = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '111',
      name: 'Xp',
      sect: 'camarilla',
    });
    if (typeof chronicle !== 'object') throw new Error('setup');
    store.campaign.join(chronicle.id, a.id);
    store.campaign.join(chronicle.id, b.id);
    const path = `/api/chronicles/${chronicle.id}/xp`;

    expect((await send('POST', path, { characters: 'all', conditions: [] })).status).toBe(400);
    expect((await send('POST', path, { characters: 'all', conditions: ['x'] })).status).toBe(400);
    expect((await send('POST', path, { characters: [a.id], other: 5 })).status).toBe(400);
    expect((await send('POST', path, { characters: [999], conditions: ['loss'] })).status).toBe(
      400,
    );
    expect(
      (await send('POST', path, { characters: [a.id], conditions: ['loss'] }, 'wrong')).status,
    ).toBe(403);

    expect(
      (await send('POST', path, { characters: [a.id], conditions: ['loss', 'flaw', 'loss'] }))
        .status,
    ).toBe(200);
    // A free amount (Diablerie, downtime) goes to one character only.
    expect(
      (await send('POST', path, { characters: 'all', other: 10, note: 'Diablerie' })).status,
    ).toBe(400);
    expect(
      (await send('POST', path, { characters: [a.id, b.id], other: 10, note: 'Diablerie' })).status,
    ).toBe(400);
    expect(
      (await send('POST', path, { characters: [a.id], other: 10, note: 'Diablerie' })).status,
    ).toBe(200);
    // Each character its own session reasons, in one award.
    expect((await send('POST', path, { awards: [] })).status).toBe(400);
    expect(
      (await send('POST', path, { awards: [{ character: 999, conditions: ['loss'] }] })).status,
    ).toBe(400);
    expect(
      (
        await send('POST', path, {
          awards: [
            { character: a.id, conditions: ['loss'] },
            { character: a.id, conditions: ['flaw'] },
          ],
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await send('POST', path, {
          awards: [
            { character: a.id, conditions: ['ambition'] },
            { character: b.id, conditions: ['beast', 'survival', 'loss'] },
          ],
        })
      ).status,
    ).toBe(200);
    const sheet = (await (await send('GET', `/api/characters/${a.id}/sheet`)).json()) as {
      xp: {
        earned: number;
        balance: number;
        log: { amount: number; kind: string; note: string }[];
      };
    };
    expect(sheet.xp).toMatchObject({ earned: 13, balance: 13 });
    expect(sheet.xp.log.map((e) => e.kind)).toEqual(['session', 'other', 'session']);
    expect(sheet.xp.log[2]!.note).toBe('ambition');
    const other = (await (await send('GET', `/api/characters/${b.id}/sheet`)).json()) as {
      xp: { balance: number; log: { note: string }[] };
    };
    expect(other.xp.balance).toBe(3);
    expect(other.xp.log.map((e) => e.note)).toEqual(['beast,survival,loss']);
  });

  it('lets the owner spend XP on the sheet, once the Storyteller has awarded some', async () => {
    const send = await asUser();
    const made = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '111',
      name: 'Spesa',
      clan: 'brujah',
      values: newCharacter({ tier: 'neonate', stamina: 3, composure: 3, resolve: 2 }),
      sheet: { data: brujah(), approvals: [] },
    });
    const theirs = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '222',
      name: 'Altrui',
      clan: 'brujah',
      values: newCharacter({ tier: 'neonate', stamina: 3, composure: 3, resolve: 2 }),
      sheet: { data: brujah(), approvals: [] },
    });
    if (typeof made !== 'object' || typeof theirs !== 'object') throw new Error('setup');
    const path = `/api/characters/${made.id}/spend`;
    const skill = { advance: { kind: 'skill', id: 'persuasion' } };

    expect((await send('POST', path, skill)).status).toBe(409);
    store.campaign.addXp([[made.id, 30]], '111', 'other', 'test');
    expect((await send('POST', path, skill, 'wrong')).status).toBe(403);
    expect((await send('POST', path, { advance: { kind: 'skill', id: 'x' } })).status).toBe(400);
    expect(
      (await send('POST', path, { advance: { kind: 'discipline', id: 'auspex' } })).status,
    ).toBe(409);
    expect((await send('POST', `/api/characters/${theirs.id}/spend`, skill)).status).toBe(404);

    const res = await send('POST', path, skill);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      sheet: { data: { extraSkills: { persuasion: number } } };
      xp: { balance: number; log: { kind: string; amount: number }[] };
    };
    expect(body.sheet.data.extraSkills.persuasion).toBe(4);
    expect(body.xp.balance).toBe(20);
    expect(body.xp.log.at(-1)).toMatchObject({ kind: 'spend', amount: -10 });
    // The sheet kept in the store is still the one from creation.
    expect(store.campaign.getSheet(made.id)?.data).toMatchObject({
      extraSkills: { persuasion: 3 },
    });

    // An Attribute raises the tracker behind it: Stamina 3 → 4 makes Health 9.
    expect(
      (await send('POST', path, { advance: { kind: 'attribute', id: 'stamina' } })).status,
    ).toBe(200);
    expect(store.campaign.getCharacter(made.id)!.values.stamina).toBe(4);
    // Not enough left for a third purchase worth 20.
    expect((await send('POST', path, { advance: { kind: 'attribute', id: 'wits' } })).status).toBe(
      409,
    );
  });

  it('sends Humanity and out-of-clan purchases to the Storyteller, and lets them undo one', async () => {
    const send = await asUser();
    const made = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '111',
      name: 'Richiesta',
      clan: 'brujah',
      values: newCharacter({ tier: 'neonate', stamina: 3, composure: 3, resolve: 2 }),
      sheet: { data: brujah(), approvals: [] },
    });
    const chronicle = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '111',
      name: 'Approvazioni',
      sect: 'camarilla',
    });
    if (typeof made !== 'object' || typeof chronicle !== 'object') throw new Error('setup');
    store.campaign.join(chronicle.id, made.id);
    store.campaign.addXp([[made.id, 60]], '111', 'other', 'test');
    const base = `/api/characters/${made.id}`;
    type Payload = {
      xp: { balance: number; requests: { id: number }[]; log: { id: number; kind: string }[] };
    };

    // Humanity can't be bought directly, only asked for, once.
    const humanity = { advance: { kind: 'humanity' } };
    expect((await send('POST', `${base}/spend`, humanity)).status).toBe(409);
    // An ordinary purchase is not a request.
    expect(
      (await send('POST', `${base}/request`, { advance: { kind: 'skill', id: 'persuasion' } }))
        .status,
    ).toBe(409);
    const asked = (await (await send('POST', `${base}/request`, humanity)).json()) as Payload;
    expect(asked.xp.requests).toHaveLength(1);
    expect((await send('POST', `${base}/request`, humanity)).status).toBe(409);
    expect(store.campaign.getCharacter(made.id)!.values.humanity).toBe(6);

    const answered = await send('POST', `${base}/answer`, {
      request: asked.xp.requests[0]!.id,
      approved: true,
    });
    expect(answered.status).toBe(200);
    expect(store.campaign.getCharacter(made.id)!.values.humanity).toBe(7);
    const after = (await answered.json()) as Payload;
    expect(after.xp).toMatchObject({ balance: 40, requests: [] });

    // Violations on the tracker close the door.
    store.campaign.setTrack(made.id, 'violations', 1, '111');
    expect((await send('POST', `${base}/request`, humanity)).status).toBe(409);

    // An out-of-clan Discipline with its free power, refused once, then asked again and bought.
    const power = learnablePowers(brujah(), 'auspex', 1)[0]!;
    const auspex = { advance: { kind: 'discipline', id: 'auspex', power } };
    const second = (await (await send('POST', `${base}/request`, auspex)).json()) as Payload;
    const refused = await send('POST', `${base}/answer`, {
      request: second.xp.requests[0]!.id,
      approved: false,
    });
    expect(((await refused.json()) as Payload).xp).toMatchObject({ balance: 40, requests: [] });
    const third = (await (await send('POST', `${base}/request`, auspex)).json()) as Payload;
    await send('POST', `${base}/answer`, { request: third.xp.requests[0]!.id, approved: true });
    expect(store.campaign.getSheet(made.id)?.data).not.toHaveProperty('disciplines.auspex');
    const sheet = (await (await send('GET', `${base}/sheet`)).json()) as Payload & {
      sheet: { data: { disciplines: Record<string, number> } };
    };
    expect(sheet.sheet.data.disciplines.auspex).toBe(1);
    expect(sheet.xp.balance).toBe(20);

    // The Storyteller gives the XP of a purchase back; the Discipline goes away.
    const spend = sheet.xp.log.filter((e) => e.kind === 'spend').at(-1)!;
    expect((await send('POST', `${base}/refund`, { entry: 9999 })).status).toBe(404);
    const refunded = (await (
      await send('POST', `${base}/refund`, { entry: spend.id })
    ).json()) as Payload & {
      sheet: { data: { disciplines: Record<string, number> } };
    };
    expect(refunded.xp.balance).toBe(40);
    expect(refunded.sheet.data.disciplines.auspex).toBeUndefined();
    expect((await send('POST', `${base}/refund`, { entry: spend.id })).status).toBe(404);
  });

  // #175, Player Packet pp. 29 and 39: the specialty of a Skill's 1st, 3rd and 5th dot costs no XP.
  it('gives the specialty a Skill dot brings at 0 XP, and the next one at 5', async () => {
    const send = await asUser();
    // Athletics 2 with its one specialty written: nothing owed until the third dot.
    const made = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '111',
      name: 'Atleta',
      clan: 'brujah',
      values: newCharacter({ tier: 'neonate', stamina: 3, composure: 3, resolve: 2 }),
      sheet: { data: { ...brujah(), specialties: { athletics: ['Running'] } }, approvals: [] },
    });
    if (typeof made !== 'object') throw new Error('setup');
    const path = `/api/characters/${made.id}/spend`;
    const specialty = (name: string) => ({
      advance: { kind: 'specialty', skill: 'athletics', name },
    });
    type Body = {
      sheet: { data: { specialties: { athletics: string[] } } };
      xp: { balance: number; log: { kind: string; amount: number }[] };
    };
    // With no XP an additional specialty can't be bought.
    expect((await send('POST', path, specialty('Climbing'))).status).toBe(409);

    store.campaign.addXp([[made.id, 10]], '111', 'other', 'test');
    expect((await send('POST', path, { advance: { kind: 'skill', id: 'athletics' } })).status).toBe(
      200,
    );
    // The third dot took all the XP: its specialty is still there to take.
    const free = await send('POST', path, specialty('Climbing'));
    expect(free.status).toBe(200);
    const body = (await free.json()) as Body;
    expect(body.sheet.data.specialties.athletics).toEqual(['Running', 'Climbing']);
    expect(body.xp.balance).toBe(0);
    expect(body.xp.log.at(-1)).toMatchObject({ kind: 'spend', amount: 0 });
    // One per dot: the next is an additional specialty, 5 XP.
    expect((await send('POST', path, specialty('Swimming'))).status).toBe(409);
    store.campaign.addXp([[made.id, 5]], '111', 'other', 'test');
    const paid = (await (await send('POST', path, specialty('Swimming'))).json()) as Body;
    expect(paid.xp.balance).toBe(0);
    expect(paid.xp.log.at(-1)).toMatchObject({ kind: 'spend', amount: -5 });
  });

  it('keeps a Chronicle and its characters on the same tier of play', async () => {
    const send = await asUser();
    expect(
      (
        await send('POST', '/api/chronicles', {
          guild: 'g',
          name: 'Roma',
          sect: 'camarilla',
          tier: 'mortal',
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await send('POST', '/api/chronicles', {
          guild: 'g',
          name: 'Roma',
          sect: 'camarilla',
          tier: 'ancilla',
        })
      ).status,
    ).toBe(200);
    const rome = store.campaign.chroniclesRunBy('111')[0]!;
    expect(rome.tier).toBe('ancilla');
    const neonate = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '111',
      name: 'Giovane',
      clan: 'brujah',
      values: newCharacter({ tier: 'neonate', stamina: 2, composure: 2, resolve: 2 }),
    });
    const dusk = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '111',
      name: 'Crepuscolo',
      clan: 'brujah',
      values: newCharacter({ tier: 'duskborn', stamina: 2, composure: 2, resolve: 2 }),
    });
    if (typeof neonate !== 'object' || typeof dusk !== 'object') throw new Error('setup');
    expect(store.campaign.join(rome.id, neonate.id)).toBe('tier');

    // Back to "any tier", both join; a Neonate tier then fits both (Duskborn play as Neonates).
    expect((await send('POST', `/api/chronicles/${rome.id}`, { tier: '' })).status).toBe(200);
    expect(store.campaign.join(rome.id, neonate.id)).toBe('ok');
    expect(store.campaign.join(rome.id, dusk.id)).toBe('ok');
    const refused = await send('POST', `/api/chronicles/${rome.id}`, {
      name: 'Nuova',
      tier: 'elder',
    });
    expect(refused.status).toBe(409);
    expect(store.campaign.getChronicle(rome.id)).toMatchObject({ name: 'Roma' });
    expect((await send('POST', `/api/chronicles/${rome.id}`, { tier: 'neonate' })).status).toBe(
      200,
    );

    // A member can't move to another tier while the Chronicle has one.
    const moved = await send('POST', `/api/characters/${neonate.id}`, { tier: 'ancilla' });
    expect(moved.status).toBe(409);
    expect(((await moved.json()) as { error: string }).error).toBe('tier');
  });

  it('shows the full sheet to owner and Storyteller, and lets only the Storyteller approve', async () => {
    const send = await asUser();
    const saved = await send('POST', '/api/drafts', {
      data: {
        ...brujah(),
        sire: 'brood-child',
        sireDiscipline: 'presence',
        broodmate: 'Ada',
        path: 'honor',
      },
    });
    const draftId = ((await saved.json()) as { draft: { id: number } }).draft.id;
    const made = await send('POST', `/api/drafts/${draftId}/create`, { guild: 'g' });
    expect(made.status).toBe(200);
    const id = ((await made.json()) as { character: { id: number } }).character.id;

    const sheet = (await (await send('GET', `/api/characters/${id}/sheet`)).json()) as {
      character: { pending: number; portrait: string | null };
      sheet: { approvals: { code: string; status: string }[] };
      canApprove: boolean;
    };
    expect(sheet.character.pending).toBe(2);
    expect(sheet.character.portrait).toBeNull();
    // The overlay portrait shows on the sheet too: its tag comes with the character.
    store.stage.setPortrait(id, Buffer.from('png'), 'image/png');
    const withPortrait = (await (await send('GET', `/api/characters/${id}/sheet`)).json()) as {
      character: { portrait: string | null };
    };
    expect(withPortrait.character.portrait).toBe(store.stage.portraitTag(id));
    expect(sheet.sheet.approvals.map((a) => [a.code, a.status])).toEqual([
      ['brood-child', 'pending'],
      ['path', 'pending'],
    ]);
    // Not in a Chronicle: nobody can approve yet, not even the owner.
    expect(sheet.canApprove).toBe(false);
    expect(
      (await send('POST', `/api/characters/${id}/approval`, { index: 0, approved: true })).status,
    ).toBe(403);

    const ch = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '222',
      name: 'Altrui',
      sect: 'anarch',
    });
    if (typeof ch !== 'object') throw new Error('setup');
    expect(store.campaign.join(ch.id, id)).toBe('ok');
    // The owner still can't approve their own choices; the other Storyteller can.
    expect(
      (await send('POST', `/api/characters/${id}/approval`, { index: 0, approved: true })).status,
    ).toBe(403);
    const own = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '111',
      name: 'Mia',
      sect: 'anarch',
    });
    if (typeof own !== 'object') throw new Error('setup');
    store.campaign.leave(id);
    store.campaign.join(own.id, id);
    const ok = await send('POST', `/api/characters/${id}/approval`, { index: 1, approved: false });
    expect(ok.status).toBe(200);
    expect(store.campaign.getSheet(id)?.approvals).toMatchObject([
      { code: 'brood-child', status: 'pending' },
      { code: 'path', status: 'rejected' },
    ]);
    expect(
      (await send('POST', `/api/characters/${id}/approval`, { index: 5, approved: true })).status,
    ).toBe(400);

    // Someone else's character is not found.
    const theirs = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '222',
      name: 'Altro',
      clan: 'brujah',
      values: newCharacter({ tier: 'neonate', stamina: 2, composure: 2, resolve: 2 }),
      sheet: { data: brujah(), approvals: [] },
    });
    if (typeof theirs !== 'object') throw new Error('setup');
    expect((await send('GET', `/api/characters/${theirs.id}/sheet`)).status).toBe(404);
    expect((await get('/scheda')).status).toBe(302);
  });
});

describe('versionImports', () => {
  it('versions engine imports and leaves everything else alone', () => {
    const code = [
      "import { A } from '/game/alpha2/details.js';",
      'import { B } from "./core.js";',
      "export { C } from '../x/y.js';",
      "const m = import('/game/tiers.js');",
      "import '/game/side.js';",
      "const s = 'from /game/a.js';",
      "import { D } from 'https://cdn.example/lib.js';",
    ].join('\n');
    const out = versionImports(code, 'abc');
    expect(out).toContain("from '/game/alpha2/details.js?v=abc'");
    expect(out).toContain('from "./core.js?v=abc"');
    expect(out).toContain("from '../x/y.js?v=abc'");
    expect(out).toContain("import('/game/tiers.js?v=abc')");
    expect(out).toContain("import '/game/side.js?v=abc'");
    expect(out).toContain("'from /game/a.js'");
    expect(out).toContain("'https://cdn.example/lib.js'");
  });
});

/**
 * Issue #119, AC8: a tracker, the Masquerade or Impairment changes only its own card or row on
 * the panel, so each answer carries what that card shows, and the refusals stay as they are
 * (P-01 for a character, P-02/P-03 for the Storyteller's controls).
 */
describe('answers that let the panel update one card', () => {
  const values = newCharacter({ tier: 'neonate', stamina: 3, composure: 4, resolve: 2 });

  it('keeps the count of choices waiting for the Storyteller in a tracker answer', async () => {
    const mine = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '111',
      name: 'Bruno',
      clan: 'brujah',
      values,
      sheet: { data: brujah(), approvals: [{ code: 'brood-child', status: 'pending' }] },
    });
    if (typeof mine !== 'object') throw new Error('setup');
    const send = await asUser();
    const res = await send('POST', `/api/characters/${mine.id}/track`, {
      track: 'vitae',
      delta: -1,
    });
    expect(res.status).toBe(200);
    const { character } = (await res.json()) as {
      character: { pending: number; vitae: { current: number } };
    };
    expect(character.vitae.current).toBe(values.vitae - 1);
    // Before #119 this answer said 0, and the card lost its "da approvare" badge.
    expect(character.pending).toBe(1);
  });

  it('says on each own card whether its Chronicle is on air', async () => {
    const st = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '999',
      name: 'Notti',
      sect: 'camarilla',
    });
    const quiet = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '998',
      name: 'Altre',
      sect: 'camarilla',
    });
    if (typeof st !== 'object' || typeof quiet !== 'object') throw new Error('setup');
    store.campaign.setLive(st.id);
    for (const [name, chronicle] of [
      ['Bruno', st.id],
      ['Gaspare', quiet.id],
      ['Solo', undefined],
    ] as const) {
      const c = store.campaign.createCharacter({
        guildId: 'g',
        ownerId: '111',
        name,
        clan: 'brujah',
        values,
      });
      if (typeof c !== 'object') throw new Error('setup');
      if (chronicle !== undefined) store.campaign.join(chronicle, c.id);
    }
    const cookie = await login();
    const me = (await (await get('/api/me', cookie)).json()) as {
      characters: { name: string; chronicleLive: boolean }[];
    };
    const live = Object.fromEntries(me.characters.map((c) => [c.name, c.chronicleLive]));
    expect(live).toEqual({ Bruno: true, Gaspare: false, Solo: false });
  });

  it('answers the Masquerade with its new value, clamped, only to its Storyteller', async () => {
    const send = await asUser();
    await send('POST', '/api/chronicles', { guild: 'g', name: 'Prima', sect: 'camarilla' });
    const [ch] = store.campaign.chroniclesRunBy('111');
    const path = `/api/chronicles/${ch!.id}/masquerade`;
    const up = await send('POST', path, { delta: 2 });
    expect(await up.json()).toEqual({ ok: true, masquerade: 2 });
    const down = await send('POST', path, { delta: -5 });
    expect(await down.json()).toEqual({ ok: true, masquerade: 0 });

    // P-03: someone else's Chronicle is not found, and nothing changes.
    const other = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '999',
      name: 'Altrui',
      sect: 'camarilla',
    });
    if (typeof other !== 'object') throw new Error('setup');
    const refused = await send('POST', `/api/chronicles/${other.id}/masquerade`, { delta: 1 });
    expect(refused.status).toBe(404);
    expect(store.campaign.getChronicle(other.id)?.masquerade).toBe(0);
    // Invariant 4: without the CSRF token the change is refused.
    const noCsrf = await send('POST', path, { delta: 1 }, 'wrong');
    expect(noCsrf.status).toBe(403);
    expect(store.campaign.getChronicle(ch!.id)?.masquerade).toBe(0);
  });

  it('answers Impairment with the list now in force, only for a member of the Chronicle', async () => {
    const send = await asUser();
    await send('POST', '/api/chronicles', { guild: 'g', name: 'Prima', sect: 'camarilla' });
    const [ch] = store.campaign.chroniclesRunBy('111');
    const theirs = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '222',
      name: 'Marta',
      clan: 'ventrue',
      values,
    });
    const outside = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '333',
      name: 'Teo',
      clan: 'nosferatu',
      values,
    });
    if (typeof theirs !== 'object' || typeof outside !== 'object') throw new Error('setup');
    store.campaign.join(ch!.id, theirs.id);
    const path = `/api/chronicles/${ch!.id}/impair`;
    const res = await send('POST', path, { character: theirs.id, targets: ['mental', 'wits'] });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, impairments: ['mental', 'wits'] });
    const cleared = await send('POST', path, { character: theirs.id, targets: [] });
    expect(await cleared.json()).toEqual({ ok: true, impairments: [] });

    // P-03: a character outside the Chronicle is refused and keeps no Impairment.
    const refused = await send('POST', path, { character: outside.id, targets: ['mental'] });
    expect(refused.status).toBe(400);
    expect(store.campaign.getImpairments(outside.id)).toEqual([]);

    // P-02/P-03: another Storyteller's Chronicle is not found, even for one of its own members.
    const other = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '999',
      name: 'Altrui',
      sect: 'camarilla',
    });
    if (typeof other !== 'object') throw new Error('setup');
    store.campaign.join(other.id, outside.id);
    const theirs404 = await send('POST', `/api/chronicles/${other.id}/impair`, {
      character: outside.id,
      targets: ['mental'],
    });
    expect(theirs404.status).toBe(404);
    expect(store.campaign.getImpairments(outside.id)).toEqual([]);

    // Invariant 4: without the CSRF token nothing changes.
    const noCsrf = await send('POST', path, { character: theirs.id, targets: ['social'] }, 'x');
    expect(noCsrf.status).toBe(403);
    expect(store.campaign.getImpairments(theirs.id)).toEqual([]);
  });
});

// Issue #125, AC3 and AC4: /api/me asks Discord everything at once, shows what it already knows
// without waiting, and gives up on Discord after a fixed time.
describe('Discord lookups in /api/me', () => {
  const CALL_MS = 300;
  const GUILDS = ['g1', 'g2', 'g3'];
  const PLAYERS = ['20001', '20002', '20003', '20004'];
  let clock: number;
  let slow: Server;
  let slowBase: string;
  let calls: string[];
  /** Who is on which server, and each player's name: changed by a test to play Discord. */
  let onServer: Set<string>;
  let nameOf: Map<string, string>;
  let blocked: Set<string>;
  /** Player ids whose name Discord never sends. */
  let hanging: Set<string>;

  const call = async <T>(what: string, answer: () => T): Promise<T> => {
    calls.push(what);
    await new Promise((resolve) => setTimeout(resolve, CALL_MS));
    return answer();
  };

  async function start(discordWaitMs?: number) {
    const handle = createPanelHandler({
      store,
      publicUrl: PUBLIC,
      clientId: '42',
      clientSecret: 'shh',
      fetchFn: fakeDiscord,
      now: () => clock,
      ...(discordWaitMs === undefined ? {} : { discordWaitMs }),
      guildsOf: (userId) =>
        call(`guilds:${userId}`, () =>
          GUILDS.filter((g) => onServer.has(`${g}:${userId}`)).map((id) => ({
            id,
            name: `Server ${id}`,
          })),
        ),
      channelsOf: (guildId) =>
        call(`channels:${guildId}`, () => [
          {
            id: `${guildId}-ch`,
            name: `#tavolo-${guildId}`,
            ...(blocked.has(`${guildId}-ch`) ? { blocked: 'bot-send' as const } : {}),
          },
        ]),
      memberName: (guildId, userId) =>
        hanging.has(userId)
          ? new Promise<undefined>(() => undefined)
          : call(`name:${guildId}:${userId}`, () =>
              onServer.has(`${guildId}:${userId}`) ? nameOf.get(userId) : undefined,
            ),
    });
    slow = createServer((req, res) => void handle(req, res));
    await new Promise<void>((resolve) => slow.listen(0, '127.0.0.1', resolve));
    slowBase = `http://127.0.0.1:${(slow.address() as AddressInfo).port}`;
  }

  beforeEach(() => {
    clock = Date.UTC(2026, 11, 16, 12);
    calls = [];
    blocked = new Set();
    hanging = new Set();
    onServer = new Set([
      ...GUILDS.map((g) => `${g}:111`),
      'g1:20001',
      'g1:20002',
      'g2:20003',
      'g2:20004',
    ]);
    nameOf = new Map(PLAYERS.map((id) => [id, `Giocatore ${id}`]));
    // Two Chronicles of 111, on g1 and g2, each with two players' characters.
    const values = newCharacter({ tier: 'neonate', stamina: 3, composure: 3, resolve: 2 });
    for (const [guildId, name, players] of [
      ['g1', 'Roma', ['20001', '20002']],
      ['g2', 'Napoli', ['20003', '20004']],
    ] as const) {
      const chronicle = store.campaign.createChronicle({
        guildId,
        storytellerId: '111',
        name,
        sect: 'camarilla',
      });
      if (typeof chronicle !== 'object') throw new Error('setup');
      store.campaign.bindChannel(chronicle.id, `${guildId}-ch`);
      for (const ownerId of players) {
        const c = store.campaign.createCharacter({
          guildId,
          ownerId,
          name: `PG ${ownerId}`,
          clan: 'brujah',
          values,
        });
        if (typeof c !== 'object') throw new Error('setup');
        store.campaign.join(chronicle.id, c.id);
      }
    }
  });

  afterEach(async () => {
    if (slow) await new Promise((resolve) => slow.close(resolve));
  });

  async function loginSlow(): Promise<string> {
    const start = await fetch(`${slowBase}/login`, { redirect: 'manual' });
    const stateCookie = start.headers.get('set-cookie')!.split(';')[0]!;
    const state = new URL(start.headers.get('location')!).searchParams.get('state')!;
    const back = await fetch(`${slowBase}/callback?code=good&state=${state}`, {
      redirect: 'manual',
      headers: { cookie: stateCookie },
    });
    return back.headers
      .getSetCookie()
      .find((c) => c.startsWith('elder_session='))!
      .split(';')[0]!;
  }

  interface MeView {
    csrf: string;
    guilds: { id: string; name: string }[];
    chronicles: {
      id: number;
      channelName: string | null;
      characters: { name: string; player: string | null }[];
    }[];
  }

  /** GET /api/me with how long it took. */
  async function timedMe(cookie: string) {
    const t0 = performance.now();
    const res = await fetch(`${slowBase}/api/me`, { headers: { cookie } });
    const body = (await res.json()) as MeView;
    return { ms: performance.now() - t0, status: res.status, body };
  }

  const players = (me: MeView) =>
    me.chronicles
      .flatMap((ch) => ch.characters.map((c) => c.player))
      .sort((a, b) => (a ?? '').localeCompare(b ?? ''));

  it('asks Discord everything at once: a cold /api/me takes about one call, not their sum', async () => {
    await start();
    const cookie = await loginSlow();
    const { ms, status, body } = await timedMe(cookie);
    expect(status).toBe(200);
    // 1 call for the servers, 2 for the channels, 4 for the players: 7 × 300 ms one after another.
    expect(calls).toHaveLength(7);
    expect(ms).toBeGreaterThanOrEqual(CALL_MS - 20);
    expect(ms).toBeLessThan(2 * CALL_MS);
    expect(players(body)).toEqual(PLAYERS.map((id) => `Giocatore ${id}`));
    expect(body.chronicles.map((c) => c.channelName).sort()).toEqual(['#tavolo-g1', '#tavolo-g2']);
    expect(body.guilds.map((g) => g.id)).toEqual(GUILDS);
  });

  it('shows the last known names at once when they are stale, and refreshes them once', async () => {
    await start();
    const cookie = await loginSlow();
    await timedMe(cookie);
    calls = [];
    // Six minutes later a player changed their name on Discord.
    clock += 6 * 60_000;
    nameOf.set('20001', 'Nuovo nome');
    const [first, second] = await Promise.all([timedMe(cookie), timedMe(cookie)]);
    for (const answer of [first, second]) {
      expect(answer.ms).toBeLessThan(CALL_MS / 2);
      expect(players(answer.body)).toContain('Giocatore 20001');
    }
    // One refresh per lookup in the background, not one per request.
    await new Promise((resolve) => setTimeout(resolve, CALL_MS + 100));
    expect(calls).toHaveLength(7);
    const after = await timedMe(cookie);
    expect(after.ms).toBeLessThan(CALL_MS / 2);
    expect(players(after.body)).toContain('Nuovo nome');
    expect(calls).toHaveLength(7);
  });

  it('answers within its time limit without what Discord has not sent', async () => {
    await start(500);
    hanging.add('20003');
    const cookie = await loginSlow();
    const { ms, status, body } = await timedMe(cookie);
    expect(status).toBe(200);
    expect(ms).toBeLessThan(500 + CALL_MS);
    expect(ms).toBeGreaterThanOrEqual(480);
    // The player whose name never came shows no name, as when Discord fails; the rest is there.
    expect(players(body)).toEqual([null, 'Giocatore 20001', 'Giocatore 20002', 'Giocatore 20004']);
    expect(body.guilds.map((g) => g.id)).toEqual(GUILDS);
  });

  it('falls back to the known servers and channel ids when Discord is slower than the limit', async () => {
    await start(100);
    const cookie = await loginSlow();
    const { ms, body } = await timedMe(cookie);
    expect(ms).toBeLessThan(CALL_MS);
    // Only the servers of the user's own Chronicles, by id, and the channel ids: as when Discord fails.
    expect([...body.guilds].sort((a, b) => a.id.localeCompare(b.id))).toEqual([
      { id: 'g1', name: 'g1' },
      { id: 'g2', name: 'g2' },
    ]);
    expect(body.chronicles.map((c) => c.channelName).sort()).toEqual(['g1-ch', 'g2-ch']);
    expect(players(body)).toEqual([null, null, null, null]);
    // The reads go on: the next /api/me has them.
    await new Promise((resolve) => setTimeout(resolve, CALL_MS));
    expect(players((await timedMe(cookie)).body)).toEqual(PLAYERS.map((id) => `Giocatore ${id}`));
  });

  /** Logs in, lets /api/me fill the cache, and returns a sender of changes for 111. */
  async function warmSession() {
    await start();
    const cookie = await loginSlow();
    const me = (await timedMe(cookie)).body;
    const send = (method: string, path: string, body?: unknown) =>
      fetch(slowBase + path, {
        method,
        headers: {
          cookie,
          'content-type': 'application/json',
          'x-csrf-token': me.csrf,
          origin: PUBLIC,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    return { me, send };
  }

  /**
   * Six minutes after /api/me, so the cache holds a stale value that a `shown` read would return
   * at once. Each case below makes one decision and nothing else first, so no other fresh read
   * refreshes the cache for it (Invariant 1).
   */
  const later = (change: () => void) => {
    clock += 6 * 60_000;
    change();
  };
  const leaveG3 = () => onServer.delete('g3:111');

  it('creates a Chronicle only on a server Discord still shows, read fresh', async () => {
    const { send } = await warmSession();
    later(leaveG3);
    const res = await send('POST', '/api/chronicles', {
      guild: 'g3',
      name: 'Firenze',
      sect: 'anarch',
    });
    expect(res.status).toBe(400);
    expect(store.campaign.chroniclesRunBy('111')).toHaveLength(2);
  });

  it('creates a tracker character only on a server Discord still shows, read fresh', async () => {
    const { send } = await warmSession();
    later(leaveG3);
    const res = await send('POST', '/api/characters', {
      guild: 'g3',
      name: 'Nuovo',
      clan: 'brujah',
      tier: 'neonate',
      stamina: 3,
      composure: 3,
      resolve: 2,
    });
    expect(res.status).toBe(400);
    expect(store.campaign.charactersOwnedBy('111')).toHaveLength(0);
  });

  it('creates a character from a draft only on a server Discord still shows, read fresh', async () => {
    const { send } = await warmSession();
    const draft = store.drafts.create('111', brujah());
    if (draft === 'limit') throw new Error('setup');
    later(leaveG3);
    const res = await send('POST', `/api/drafts/${draft.id}/create`, { guild: 'g3' });
    expect(res.status).toBe(400);
    expect(store.campaign.charactersOwnedBy('111')).toHaveLength(0);
    expect(store.drafts.get(draft.id, '111')).toBeDefined();
  });

  it('lists the channels and people of a server only while Discord still shows it, read fresh', async () => {
    const { send } = await warmSession();
    later(leaveG3);
    expect((await send('GET', '/api/guilds/g3/channels')).status).toBe(404);
    expect((await send('GET', '/api/guilds/g3/people')).status).toBe(404);
  });

  it('binds a channel only where the bot may still post, read fresh', async () => {
    const { me, send } = await warmSession();
    const roma = me.chronicles.find((c) => c.channelName === '#tavolo-g1')!.id;
    store.campaign.bindChannel(roma, 'other');
    later(() => blocked.add('g1-ch'));
    expect((await send('POST', `/api/chronicles/${roma}`, { channel: 'g1-ch' })).status).toBe(400);
    expect(store.campaign.getChronicle(roma)?.channelId).toBe('other');
  });

  it('hands a character over only to someone still on the server, read fresh', async () => {
    const { send } = await warmSession();
    const mine = store.campaign.createCharacter({
      guildId: 'g1',
      ownerId: '111',
      name: 'Mio',
      clan: 'brujah',
      values: newCharacter({ tier: 'neonate', stamina: 3, composure: 3, resolve: 2 }),
    });
    if (typeof mine !== 'object') throw new Error('setup');
    later(() => onServer.delete('g1:20002'));
    const res = await send('POST', `/api/characters/${mine.id}/give`, { to: '20002' });
    expect(res.status).toBe(400);
    expect(store.campaign.getCharacter(mine.id)?.ownerId).toBe('111');
    // A player still on the server can receive it.
    expect((await send('POST', `/api/characters/${mine.id}/give`, { to: '20001' })).status).toBe(
      204,
    );
  });
});

/**
 * Issue #138: the «Da approvare» card in Narratore. /api/me gives each Chronicle the user runs
 * the list of what waits for their answer (FR-C3), only for its own characters (P-01, P-02);
 * only the Storyteller answers (P-03), through the sheet's own routes.
 */
describe('the «Da approvare» list', () => {
  const values = newCharacter({ tier: 'neonate', stamina: 3, composure: 3, resolve: 2 });
  const waiting = [
    { code: 'brood-child', target: 'Ada', status: 'pending' },
    { code: 'custom-lifepath', target: 'Gondoliere', status: 'approved' },
    { code: 'path', target: 'honor', status: 'pending' },
  ];
  type Me = {
    chronicles: { id: number; waiting?: Record<string, unknown>[] }[];
    characters: Record<string, unknown>[];
  };

  /** A Chronicle run by `storytellerId` with a character of `ownerId` waiting for answers. */
  function table(storytellerId: string, ownerId: string, name = 'Bruno') {
    const chronicle = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId,
      name: `Notti di ${name}`,
      sect: 'camarilla',
    });
    const c = store.campaign.createCharacter({
      guildId: 'g',
      ownerId,
      name,
      clan: 'brujah',
      values,
      sheet: { data: brujah(), approvals: structuredClone(waiting) },
    });
    if (typeof chronicle !== 'object' || typeof c !== 'object') throw new Error('setup');
    store.campaign.join(chronicle.id, c.id);
    store.campaign.addXp([[c.id, 60]], storytellerId, 'other', 'test');
    store.campaign.requestXp(c.id, { kind: 'humanity' }, 20);
    store.campaign.requestXp(c.id, { kind: 'discipline', id: 'auspex', power: 'analyze' }, 20);
    return { chronicle, character: c };
  }

  const meOf = async () => {
    const cookie = await login();
    return (await (await get('/api/me', cookie)).json()) as Me;
  };

  it('gives the Storyteller every waiting item of the Chronicle, with what the row says', async () => {
    const { chronicle, character } = table('111', '222');
    // A character without a sheet has nothing to approve; one elsewhere is not listed.
    const plain = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '333',
      name: 'Lucrezia',
      clan: 'toreador',
      values,
    });
    if (typeof plain !== 'object') throw new Error('setup');
    store.campaign.join(chronicle.id, plain.id);
    table('444', '555', 'Altrove');
    // Each Chronicle has its own card: Marta's items stay on hers.
    const other = table('111', '666', 'Marta');

    const me = await meOf();
    const ch = me.chronicles.find((x) => x.id === chronicle.id)!;
    const [humanity, auspex] = store.campaign.xpRequests(character.id);
    expect(ch.waiting).toEqual([
      {
        kind: 'sheet',
        character: character.id,
        index: 0,
        code: 'brood-child',
        target: 'Ada',
        name: 'Ada',
      },
      {
        kind: 'sheet',
        character: character.id,
        index: 2,
        code: 'path',
        target: 'honor',
        name: 'Path of Honor',
      },
      {
        kind: 'xp',
        character: character.id,
        request: humanity!.id,
        trait: 'Humanity',
        from: 6,
        to: 7,
        outOfClan: false,
        cost: 20,
      },
      {
        kind: 'xp',
        character: character.id,
        request: auspex!.id,
        trait: 'Auspex',
        from: 0,
        to: 1,
        power: 'Analyze',
        outOfClan: true,
        cost: 20,
      },
    ]);
    const marta = me.chronicles.find((x) => x.id === other.chronicle.id)!;
    expect(marta.waiting!.map((w) => w.character)).toEqual(Array(4).fill(other.character.id));
    expect(me.chronicles).toHaveLength(2);
  });

  it('gives a player and another Storyteller no list', async () => {
    // P-03: the player sees the badge on their own character, never the list.
    table('222', '111');
    // P-02: a Storyteller sees only their own Chronicle's list, here an empty one.
    const own = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: '111',
      name: 'Mia',
      sect: 'anarch',
    });
    if (typeof own !== 'object') throw new Error('setup');
    table('333', '444', 'Altrui');

    const me = await meOf();
    expect(me.chronicles.map((c) => [c.id, c.waiting])).toEqual([[own.id, []]]);
    expect(me.characters).toHaveLength(1);
    expect(me.characters[0]).toMatchObject({ name: 'Bruno', pending: 4 });
    expect(me.characters[0]).not.toHaveProperty('waiting');
  });

  it('still refuses the answers to anyone but the Storyteller', async () => {
    const send = await asUser();
    // The player who asked may see the sheet but not answer (403, P-03).
    const mine = table('222', '111');
    const [request] = store.campaign.xpRequests(mine.character.id);
    const sheetOf = `/api/characters/${mine.character.id}`;
    expect((await send('POST', `${sheetOf}/approval`, { index: 0, approved: true })).status).toBe(
      403,
    );
    expect(
      (await send('POST', `${sheetOf}/answer`, { request: request!.id, approved: true })).status,
    ).toBe(403);
    // Another Storyteller's character is not found (#140, #141: ids can't be probed).
    const theirs = table('333', '444', 'Altrui');
    const [other] = store.campaign.xpRequests(theirs.character.id);
    const theirsOf = `/api/characters/${theirs.character.id}`;
    expect((await send('POST', `${theirsOf}/approval`, { index: 0, approved: true })).status).toBe(
      404,
    );
    expect(
      (await send('POST', `${theirsOf}/answer`, { request: other!.id, approved: true })).status,
    ).toBe(404);
    // Nothing moved.
    for (const id of [mine.character.id, theirs.character.id]) {
      expect(store.campaign.getSheet(id)?.approvals).toEqual(waiting);
      expect(store.campaign.xpRequests(id)).toHaveLength(2);
      expect(totals(store.campaign.xpLog(id)).balance).toBe(60);
    }
  });

  it('answers each item once: a second answer is refused and buys nothing', async () => {
    const send = await asUser();
    const { character } = table('111', '222');
    const [humanity] = store.campaign.xpRequests(character.id);
    const sheetOf = `/api/characters/${character.id}`;
    const approve = { request: humanity!.id, approved: true };
    // Without the session's CSRF token neither answer goes through (P-05, Invariant 4).
    expect((await send('POST', `${sheetOf}/answer`, approve, 'wrong')).status).toBe(403);
    expect(
      (await send('POST', `${sheetOf}/approval`, { index: 0, approved: true }, 'wrong')).status,
    ).toBe(403);
    expect(store.campaign.xpRequests(character.id)).toHaveLength(2);
    expect(store.campaign.getSheet(character.id)?.approvals).toEqual(waiting);
    expect((await send('POST', `${sheetOf}/answer`, approve)).status).toBe(200);
    // Answered again, from the card or another tab: not found, and the XP go out once.
    const again = await send('POST', `${sheetOf}/answer`, approve);
    expect(again.status).toBe(404);
    expect(totals(store.campaign.xpLog(character.id)).balance).toBe(40);
    expect(store.campaign.getCharacter(character.id)!.values.humanity).toBe(7);

    // A sheet choice already answered keeps its first answer.
    const first = await send('POST', `${sheetOf}/approval`, {
      index: 0,
      approved: true,
      code: 'brood-child',
    });
    expect(first.status).toBe(200);
    const second = await send('POST', `${sheetOf}/approval`, {
      index: 0,
      approved: false,
      code: 'brood-child',
    });
    expect(second.status).toBe(409);
    expect(((await second.json()) as { error: string }).error).toBe('answered');
    // The list moved under the card (the sheet saved again): the index no longer matches.
    const stale = await send('POST', `${sheetOf}/approval`, {
      index: 2,
      approved: true,
      code: 'brood-child',
    });
    expect(stale.status).toBe(409);
    // Same index and code, but the choice behind it changed (QA of #151): refused too.
    const other = await send('POST', `${sheetOf}/approval`, {
      index: 2,
      approved: true,
      code: 'path',
      target: 'night',
    });
    expect(other.status).toBe(409);
    expect(store.campaign.getSheet(character.id)?.approvals).toEqual([
      { code: 'brood-child', target: 'Ada', status: 'approved' },
      { code: 'custom-lifepath', target: 'Gondoliere', status: 'approved' },
      { code: 'path', target: 'honor', status: 'pending' },
    ]);
    const me = (await (await send('GET', '/api/me')).json()) as Me;
    expect(me.chronicles[0]!.waiting!.map((w) => w.code ?? w.trait)).toEqual(['path', 'Auspex']);
  });

  it('buys nothing for an XP request the player withdrew', async () => {
    const send = await asUser();
    // The Storyteller's own character: they ask, withdraw, and the card's answer comes late.
    const { character } = table('111', '111');
    const [humanity] = store.campaign.xpRequests(character.id);
    const sheetOf = `/api/characters/${character.id}`;
    expect((await send('POST', `${sheetOf}/cancel`, { request: humanity!.id })).status).toBe(200);
    const late = await send('POST', `${sheetOf}/answer`, {
      request: humanity!.id,
      approved: true,
    });
    expect(late.status).toBe(404);
    expect(totals(store.campaign.xpLog(character.id)).balance).toBe(60);
    expect(store.campaign.getCharacter(character.id)!.values.humanity).toBe(6);
    const me = (await (await send('GET', '/api/me')).json()) as Me;
    expect(me.chronicles[0]!.waiting!.filter((w) => w.kind === 'xp')).toHaveLength(1);
  });
});

/**
 * Issue #162: a character on a Path raises the Path with XP, the one rank it has (Player Packet
 * pp. 125, 127, 128). The request keeps its kind and its limits; only its name follows the Path.
 * Permissions are those of every XP request: the owner asks (P-01), the Storyteller answers (P-03).
 */
describe('raising a Path with XP (#162)', () => {
  const values = newCharacter({ tier: 'neonate', stamina: 3, composure: 3, resolve: 2 });

  /** Bruno on Path of Honor, of `ownerId`, in a Chronicle run by `storytellerId`, with 60 XP. */
  function onPath(storytellerId: string, ownerId: string, name = 'Bruno') {
    const chronicle = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId,
      name: `Onore di ${name}`,
      sect: 'camarilla',
    });
    const c = store.campaign.createCharacter({
      guildId: 'g',
      ownerId,
      name,
      clan: 'brujah',
      values,
      sheet: { data: { ...brujah(), path: 'honor' }, approvals: [] },
    });
    if (typeof chronicle !== 'object' || typeof c !== 'object') throw new Error('setup');
    store.campaign.join(chronicle.id, c.id);
    store.campaign.addXp([[c.id, 60]], storytellerId, 'other', 'test');
    return c;
  }
  type Me = { chronicles: { waiting?: Record<string, unknown>[] }[] };
  const humanity = { advance: { kind: 'humanity' } };

  it("lists the request under the Path's name and raises the one rank on approval", async () => {
    const send = await asUser();
    // 111 runs the Chronicle and owns the character, so one session asks and answers.
    const c = onPath('111', '111');
    const base = `/api/characters/${c.id}`;
    expect((await send('POST', `${base}/request`, humanity)).status).toBe(200);
    const me = (await (await send('GET', '/api/me')).json()) as Me;
    const [request] = store.campaign.xpRequests(c.id);
    expect(me.chronicles[0]!.waiting).toEqual([
      {
        kind: 'xp',
        character: c.id,
        request: request!.id,
        trait: 'Path of Honor',
        from: 6,
        to: 7,
        outOfClan: false,
        cost: 20,
      },
    ]);
    const answered = await send('POST', `${base}/answer`, { request: request!.id, approved: true });
    expect(answered.status).toBe(200);
    expect(store.campaign.getCharacter(c.id)!.values.humanity).toBe(7);
    expect(totals(store.campaign.xpLog(c.id)).balance).toBe(40);
  });

  it('keeps the limits: never with a violation marked, never past 10', async () => {
    const send = await asUser();
    const c = onPath('111', '111');
    const base = `/api/characters/${c.id}`;
    store.campaign.setTrack(c.id, 'violations', 1, '111');
    expect((await send('POST', `${base}/request`, humanity)).status).toBe(409);
    store.campaign.setTrack(c.id, 'violations', 0, '111');
    store.campaign.setTrack(c.id, 'humanity', 10, '111');
    expect((await send('POST', `${base}/request`, humanity)).status).toBe(409);
    expect(store.campaign.xpRequests(c.id)).toHaveLength(0);
  });

  it('refuses another player (404) and the owner answering their own request (403)', async () => {
    const send = await asUser();
    // Another player's character in another Storyteller's Chronicle: not found (P-01).
    const theirs = onPath('333', '222');
    expect((await send('POST', `/api/characters/${theirs.id}/request`, humanity)).status).toBe(404);
    expect(store.campaign.xpRequests(theirs.id)).toHaveLength(0);
    // 111 owns this one but 333 runs its Chronicle: 111 asks, and can't answer (P-03).
    const mine = onPath('333', '111', 'Marta');
    const base = `/api/characters/${mine.id}`;
    expect((await send('POST', `${base}/request`, humanity)).status).toBe(200);
    const [request] = store.campaign.xpRequests(mine.id);
    const answer = { request: request!.id, approved: true };
    expect((await send('POST', `${base}/answer`, answer)).status).toBe(403);
    expect(store.campaign.getCharacter(mine.id)!.values.humanity).toBe(6);
    expect(store.campaign.xpRequests(mine.id)).toHaveLength(1);
  });

  // Issue #167: outside the sheet too (Personaggi and Narratore), the panel says the Path.
  it("sends the Path's name with the character, and nothing for one on Humanity (#167)", async () => {
    const send = await asUser();
    const c = onPath('111', '111');
    // Lucrezia has a sheet with no Path; Marco has no sheet at all.
    const plain = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '111',
      name: 'Lucrezia',
      clan: 'brujah',
      values,
      sheet: { data: brujah(), approvals: [] },
    });
    const bare = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '111',
      name: 'Marco',
      clan: 'toreador',
      values,
    });
    if (typeof plain !== 'object' || typeof bare !== 'object') throw new Error('setup');
    type Shown = { id: number; rank?: string; humanity: { rank: number } };
    const me = (await (await send('GET', '/api/me')).json()) as {
      characters: Shown[];
      chronicles: { characters: Shown[] }[];
    };
    const mine = (id: number) => me.characters.find((x) => x.id === id)!;
    // The same name the XP shop uses.
    expect(mine(c.id).rank).toBe(rankName({ path: 'honor' }));
    expect(mine(c.id).rank).toBe('Path of Honor');
    expect(mine(plain.id)).not.toHaveProperty('rank');
    expect(mine(bare.id)).not.toHaveProperty('rank');
    // The Storyteller's table carries it too.
    expect(me.chronicles[0]!.characters.find((x) => x.id === c.id)!.rank).toBe('Path of Honor');
    // The answer to a step keeps it, so the tile doesn't go back to «Humanity».
    const stepped = await send('POST', `/api/characters/${c.id}/track`, {
      track: 'humanity',
      delta: -1,
    });
    expect(stepped.status).toBe(200);
    const after = ((await stepped.json()) as { character: Shown }).character;
    expect(after.rank).toBe('Path of Honor');
    expect(after.humanity.rank).toBe(values.humanity - 1);
    const other = await send('POST', `/api/characters/${plain.id}/track`, {
      track: 'humanity',
      delta: -1,
    });
    expect(((await other.json()) as { character: Shown }).character).not.toHaveProperty('rank');
    // The sheet's own answer carries it too (the «Tracciati» card draws the same character).
    const sheetOf = async (id: number) =>
      (
        (await (await send('GET', `/api/characters/${id}/sheet`)).json()) as {
          character: Shown;
        }
      ).character;
    expect((await sheetOf(c.id)).rank).toBe('Path of Honor');
    expect(await sheetOf(plain.id)).not.toHaveProperty('rank');
    // So does the answer to a change made from the sheet.
    const spent = await send('POST', `/api/characters/${c.id}/resources/spend`, {
      resource: 'wealth:',
    });
    expect(spent.status).toBe(200);
    expect(((await spent.json()) as { character: Shown }).character.rank).toBe('Path of Honor');
    // A Path the packet doesn't know reads as Humanity, as on the sheet.
    const odd = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '111',
      name: 'Strano',
      clan: 'brujah',
      values,
      sheet: { data: { ...brujah(), path: 'nope' }, approvals: [] },
    });
    if (typeof odd !== 'object') throw new Error('setup');
    const again = (await (await send('GET', '/api/me')).json()) as typeof me;
    expect(again.characters.find((x) => x.id === odd.id)).not.toHaveProperty('rank');
  });

  it("sends the Path's name with a character just made from the wizard (#167)", async () => {
    const send = await asUser();
    const make = async (data: object) => {
      const saved = await send('POST', '/api/drafts', { data });
      const id = ((await saved.json()) as { draft: { id: number } }).draft.id;
      const res = await send('POST', `/api/drafts/${id}/create`, { guild: 'g' });
      expect(res.status).toBe(200);
      return ((await res.json()) as { character: { id: number; rank?: string } }).character;
    };
    const made = await make({ ...brujah(), name: 'Onorio', path: 'honor' });
    expect(made.rank).toBe('Path of Honor');
    expect(store.campaign.getSheet(made.id)!.data).toMatchObject({ path: 'honor' });
    expect(await make({ ...brujah(), name: 'Umano' })).not.toHaveProperty('rank');
  });

  it("keeps the Path's name off the OBS scene (#167, P-09)", () => {
    onPath('111', '111');
    const view = JSON.stringify(overlayView(store, '111'));
    expect(view).toContain('Bruno');
    expect(view).not.toMatch(/Path of Honor|"rank"/);
  });
});

describe('Resources on the sheet and Downtime (#152)', () => {
  const values = newCharacter({ tier: 'neonate', stamina: 3, composure: 3, resolve: 2 });
  type Sheet = {
    resources: {
      marks: { resource: string; spent: number; lost: number }[];
      downtime: { actions: number; used: number; left: number } | null;
    };
  };

  /** A Chronicle run by `storytellerId` with Bruno (the Brujah fixture) of `ownerId` in it. */
  function table(storytellerId: string, ownerId: string, name = 'Bruno') {
    const chronicle = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId,
      name: `Notti di ${name}`,
      sect: 'camarilla',
    });
    const c = store.campaign.createCharacter({
      guildId: 'g',
      ownerId,
      name,
      clan: 'brujah',
      values,
      sheet: { data: brujah(), approvals: [] },
    });
    if (typeof chronicle !== 'object' || typeof c !== 'object') throw new Error('setup');
    store.campaign.join(chronicle.id, c.id);
    return { chronicle, character: c, path: `/api/characters/${c.id}/resources` };
  }
  const marks = (id: number) => Object.fromEntries(store.resources.marksOf(id));

  it('opens an old sheet with nothing spent or lost and no Downtime', async () => {
    const send = await asUser();
    const { character } = table('222', '111');
    const res = await send('GET', `/api/characters/${character.id}/sheet`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as Sheet;
    // #158 adds the requests for a lost dot back: none on an old sheet.
    expect(body.resources).toEqual({ marks: [], downtime: null, requests: [] });
  });

  it('lets the owner spend an unspent dot and take it back once with the undo', async () => {
    const send = await asUser();
    const { character, path } = table('222', '111');
    const spend = await send('POST', `${path}/spend`, { resource: 'wealth:' });
    expect(spend.status).toBe(200);
    expect(((await spend.json()) as Sheet).resources.marks).toEqual([
      { resource: 'wealth:', spent: 1, lost: 0 },
    ]);
    expect((await send('POST', `${path}/spend`, { resource: 'wealth:' })).status).toBe(200);
    // Wealth has 2 dots: a third spend finds none left.
    const third = await send('POST', `${path}/spend`, { resource: 'wealth:' });
    expect(third.status).toBe(409);
    expect(((await third.json()) as { error: string }).error).toBe('none-left');
    expect((await send('POST', `${path}/undo`, { resource: 'wealth:' })).status).toBe(200);
    const again = await send('POST', `${path}/undo`, { resource: 'wealth:' });
    expect(again.status).toBe(409);
    expect(marks(character.id)).toEqual({ 'wealth:': { spent: 1, lost: 0 } });
    // A Resource the sheet doesn't have, or the coterie haven, is not spent.
    for (const resource of ['herd:', 'haven:', 'wealth', 7]) {
      expect((await send('POST', `${path}/spend`, { resource })).status).toBe(400);
    }
    expect(marks(character.id)).toEqual({ 'wealth:': { spent: 1, lost: 0 } });
  });

  it('spends one dot only when two taps arrive together', async () => {
    const send = await asUser();
    const { character, path } = table('222', '111');
    // Contacts: Fence has one dot.
    const answers = await Promise.all([
      send('POST', `${path}/spend`, { resource: 'contact:fence' }),
      send('POST', `${path}/spend`, { resource: 'contact:fence' }),
    ]);
    expect(answers.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(marks(character.id)).toEqual({ 'contact:fence': { spent: 1, lost: 0 } });
  });

  it("answers 404 on another person's character and changes nothing (P-01)", async () => {
    const send = await asUser();
    const { character, chronicle, path } = table('333', '444');
    store.resources.startDowntime(chronicle.id, 2);
    store.resources.spend(character.id, 'wealth:', 2);
    const before = marks(character.id);
    const tries: [string, unknown][] = [
      ['spend', { resource: 'wealth:' }],
      ['undo', { resource: 'wealth:' }],
      ['recover', { picks: [{ resource: 'wealth:', dots: 1 }] }],
      ['lose', { resource: 'wealth:', which: 'unspent' }],
    ];
    for (const [action, body] of tries) {
      expect((await send('POST', `${path}/${action}`, body)).status).toBe(404);
    }
    expect((await send('GET', `/api/characters/${character.id}/sheet`)).status).toBe(404);
    expect(marks(character.id)).toEqual(before);
    expect(store.resources.downtimeOf(character.id, chronicle.id)).toMatchObject({ used: 0 });
  });

  it('refuses a change without the CSRF token or from another Origin (Invariant 4)', async () => {
    const send = await asUser();
    const { character, path } = table('222', '111');
    expect((await send('POST', `${path}/spend`, { resource: 'wealth:' }, 'wrong')).status).toBe(
      403,
    );
    const cookie = await login();
    const me = (await (await get('/api/me', cookie)).json()) as { csrf: string };
    const foreign = await fetch(`${base}${path}/spend`, {
      method: 'POST',
      headers: {
        cookie,
        'content-type': 'application/json',
        'x-csrf-token': me.csrf,
        origin: 'https://evil.example.com',
      },
      body: JSON.stringify({ resource: 'wealth:' }),
    });
    expect(foreign.status).toBe(403);
    expect(marks(character.id)).toEqual({});
  });

  it('lets only the Storyteller lose a dot: the owner gets 403 (P-03)', async () => {
    const send = await asUser();
    const mine = table('222', '111');
    const owner = await send('POST', `${mine.path}/lose`, {
      resource: 'wealth:',
      which: 'unspent',
    });
    expect(owner.status).toBe(403);
    expect(marks(mine.character.id)).toEqual({});

    // The Storyteller of the Chronicle, on a player's character.
    const theirs = table('111', '222', 'Marta');
    const lose = (which: unknown) =>
      send('POST', `${theirs.path}/lose`, { resource: 'haven:squat', which });
    expect((await lose('spent')).status).toBe(409);
    expect((await lose('sideways')).status).toBe(400);
    expect((await send('POST', `${theirs.path}/spend`, { resource: 'haven:squat' })).status).toBe(
      200,
    );
    expect((await lose('spent')).status).toBe(200);
    const last = await lose('unspent');
    expect(last.status).toBe(200);
    expect(((await last.json()) as Sheet).resources.marks).toEqual([
      { resource: 'haven:squat', spent: 0, lost: 2 },
    ]);
    expect((await lose('unspent')).status).toBe(409);
  });

  it('opens a Downtime from Narratore, for the Storyteller only', async () => {
    const send = await asUser();
    const { chronicle } = table('111', '222');
    const other = table('333', '111', 'Altrove');
    const path = `/api/chronicles/${chronicle.id}`;
    // Another Storyteller's Chronicle, even with the user's character in it: not found (P-02).
    expect((await send('POST', `/api/chronicles/${other.chronicle.id}/downtime`, {})).status).toBe(
      404,
    );
    expect((await send('POST', `/api/chronicles/${other.chronicle.id}/downtime-end`)).status).toBe(
      404,
    );
    expect(store.resources.openDowntime(other.chronicle.id)).toBeUndefined();
    for (const actions of [0, 11, 1.5, '2']) {
      expect((await send('POST', `${path}/downtime`, { actions })).status).toBe(400);
    }
    expect((await send('POST', `${path}/downtime`, {}, 'wrong')).status).toBe(403);
    // No number: the packet's 2.
    expect((await send('POST', `${path}/downtime`, {})).status).toBe(200);
    expect(store.resources.openDowntime(chronicle.id)).toMatchObject({ actions: 2 });
    expect((await send('POST', `${path}/downtime`, { actions: 3 })).status).toBe(409);
    type Me = { chronicles: { id: number; downtime: { actions: number } | null }[] };
    const me = (await (await send('GET', '/api/me')).json()) as Me;
    expect(me.chronicles.find((c) => c.id === chronicle.id)!.downtime).toMatchObject({
      actions: 2,
    });
    expect((await send('POST', `${path}/downtime-end`)).status).toBe(200);
    expect((await send('POST', `${path}/downtime-end`)).status).toBe(409);
    expect((await send('POST', `${path}/downtime`, { actions: 1 })).status).toBe(200);
    expect(store.resources.openDowntime(chronicle.id)).toMatchObject({ actions: 1 });
    // Archiving the Chronicle ends its Downtime: no recovery is left open that nobody can close.
    expect((await send('POST', `${path}/archive`)).status).toBe(200);
    expect(store.resources.openDowntime(chronicle.id)).toBeUndefined();
  });

  it('recovers with one action, in either shape, and refuses without one', async () => {
    const send = await asUser();
    const { character, chronicle, path } = table('222', '111');
    for (const resource of ['haven:squat', 'haven:squat', 'wealth:', 'mask:']) {
      store.resources.spend(character.id, resource, 2);
    }
    const recover = (picks: unknown) => send('POST', `${path}/recover`, { picks });
    // Outside a Downtime: refused (AC4).
    const closed = await recover([{ resource: 'wealth:', dots: 1 }]);
    expect(closed.status).toBe(409);
    expect(((await closed.json()) as { error: string }).error).toBe('no-downtime');
    store.resources.startDowntime(chronicle.id, 2);
    // A pick the rule refuses uses no action.
    expect((await recover([{ resource: 'wealth:', dots: 2 }])).status).toBe(409);
    expect(
      (
        await recover([
          { resource: 'haven:squat', dots: 2 },
          { resource: 'wealth:', dots: 1 },
        ])
      ).status,
    ).toBe(409);
    for (const bad of [undefined, 'x', [{ resource: 'wealth:' }], [{ resource: 1, dots: 1 }]]) {
      expect((await recover(bad)).status).toBe(400);
    }
    // Two dots in one Resource.
    const one = await recover([{ resource: 'haven:squat', dots: 2 }]);
    expect(one.status).toBe(200);
    expect(((await one.json()) as Sheet).resources.downtime).toEqual({
      actions: 2,
      used: 1,
      left: 1,
    });
    // One dot in each of two.
    const two = await recover([
      { resource: 'wealth:', dots: 1 },
      { resource: 'mask:', dots: 1 },
    ]);
    expect(two.status).toBe(200);
    expect(marks(character.id)).toMatchObject({
      'haven:squat': { spent: 0 },
      'wealth:': { spent: 0 },
      'mask:': { spent: 0 },
    });
    // Out of actions.
    store.resources.spend(character.id, 'wealth:', 2);
    const out = await recover([{ resource: 'wealth:', dots: 1 }]);
    expect(out.status).toBe(409);
    expect(((await out.json()) as { error: string }).error).toBe('no-actions');
    expect(marks(character.id)['wealth:']).toMatchObject({ spent: 1 });
  });

  it('lets the Storyteller spend and recover for a player, and uses an action once on two taps', async () => {
    const send = await asUser();
    const { character, chronicle, path } = table('111', '222');
    expect((await send('POST', `${path}/spend`, { resource: 'wealth:' })).status).toBe(200);
    expect((await send('POST', `${path}/spend`, { resource: 'mask:' })).status).toBe(200);
    store.resources.startDowntime(chronicle.id, 1);
    const picks = { picks: [{ resource: 'wealth:', dots: 1 }] };
    const answers = await Promise.all([
      send('POST', `${path}/recover`, picks),
      send('POST', `${path}/recover`, { picks: [{ resource: 'mask:', dots: 1 }] }),
    ]);
    expect(answers.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(store.resources.downtimeOf(character.id, chronicle.id)).toEqual({
      actions: 1,
      used: 1,
      left: 0,
    });
    const spent = Object.values(marks(character.id)).reduce((n, m) => n + m.spent, 0);
    expect(spent).toBe(1);
  });

  it('puts nothing about Resources on the OBS view (AC7, P-09)', async () => {
    const { character, chronicle } = table('111', '111');
    store.resources.spend(character.id, 'wealth:', 2);
    store.resources.startDowntime(chronicle.id, 2);
    const view = JSON.stringify(overlayView(store, '111'));
    expect(view).not.toMatch(/resource|downtime|wealth/i);
  });
});

// Issue #157: the per-address limit counted the panel's own files, so a few page loads from one
// shared Wi-Fi got 429. The known files that are the same for everyone have their own, higher
// limit (`static:<ip>`, 1,200 a minute); pages, the API, streams, keyed OBS pages and any unknown
// path still count against the 120 (NFR-03).
describe('limits per address (#157)', () => {
  let clock: number;
  let limited: Server;
  let limitedBase: string;
  const IP = '203.0.113.7';

  beforeEach(async () => {
    clock = Date.UTC(2026, 11, 17, 12, 0, 5);
    const handle = createPanelHandler({
      store,
      publicUrl: PUBLIC,
      clientId: '42',
      clientSecret: 'shh',
      fetchFn: fakeDiscord,
      now: () => clock,
      guildsOf: async () => [{ id: 'g', name: 'Tavolo' }],
    });
    limited = createServer((req, res) => void handle(req, res));
    await new Promise<void>((resolve) => limited.listen(0, '127.0.0.1', resolve));
    limitedBase = `http://127.0.0.1:${(limited.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    await new Promise((resolve) => limited.close(resolve));
  });

  const from = (path: string, cookie = '', ip = IP) =>
    fetch(limitedBase + path, {
      redirect: 'manual',
      headers: { 'cf-connecting-ip': ip, ...(cookie ? { cookie } : {}) },
    });

  async function loginFrom(ip = IP): Promise<string> {
    const start = await from('/login', '', ip);
    const stateCookie = start.headers.get('set-cookie')!.split(';')[0]!;
    const state = new URL(start.headers.get('location')!).searchParams.get('state')!;
    const back = await from(`/callback?code=good&state=${state}`, stateCookie, ip);
    return back.headers
      .getSetCookie()
      .find((c) => c.startsWith('elder_session='))!
      .split(';')[0]!;
  }

  const index = readFileSync(new URL('../panel/index.html', import.meta.url), 'utf8');
  const cssPath = `/panel.css?v=${/"\/panel\.css\?v=(\d+)"/.exec(index)![1]}`;

  it('does not count the panel files against the 120 (AC1, AC2)', async () => {
    const files = [cssPath, '/start.js', '/game/creation.js', '/overlay/static/common.js'];
    const statuses: number[] = [];
    for (let i = 0; i < 140; i++) statuses.push((await from(files[i % files.length]!)).status);
    statuses.push((await from('/healthz')).status);
    expect(statuses.filter((s) => s !== 200 && s !== 304)).toEqual([]);
    // The same address still opens Tira and the API.
    const cookie = await loginFrom();
    expect((await from('/tira', cookie)).status).toBe(200);
    expect((await from('/api/me', cookie)).status).toBe(200);
  });

  // The product owner's choice after PR #159: the sheet's clan and sect symbols are shared files
  // too, so ten Scheda and ten Tira reloads in a minute stay under the 120.
  it('leaves the known clan and sect symbols out of the 120', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 140; i++) {
      statuses.push((await from(['/symbols/brujah.png', '/symbols/camarilla.png'][i % 2]!)).status);
    }
    expect(statuses).not.toContain(429);
    expect((await from('/api/me')).status).toBe(401);
  });

  it('still limits the API at 120 a minute per address, and the window resets (AC3)', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 121; i++) statuses.push((await from('/api/me')).status);
    expect(statuses.slice(0, 120).every((s) => s === 401)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
    // Files are still served, another address is not touched, and a minute later it is open.
    expect((await from(cssPath)).status).toBe(200);
    expect((await from('/api/me', '', '198.51.100.9')).status).toBe(401);
    clock += 60_000;
    expect((await from('/api/me')).status).toBe(401);
  });

  it('keeps counting pages, streams and keyed OBS pages', async () => {
    const paths = ['/', '/api/roll-history/events', '/overlay/scena?v=elv_nope', '/symbols/x.png'];
    const statuses: number[] = [];
    for (let i = 0; i < 121; i++) statuses.push((await from(paths[i % paths.length]!)).status);
    expect(statuses.slice(0, 120)).not.toContain(429);
    expect(statuses.at(-1)).toBe(429);
  });

  it('counts a made-up file name against the 120 (AC5)', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 121; i++) {
      const path = ['/nope-', '/game/nope', '/overlay/static/nope'][i % 3]! + `${i}.js`;
      statuses.push((await from(path)).status);
    }
    expect(statuses.slice(0, 120)).not.toContain(429);
    expect(statuses.at(-1)).toBe(429);
  });

  it('counts a change to a file address against the 120', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 121; i++) {
      statuses.push(
        (
          await fetch(limitedBase + '/panel.css', {
            method: 'POST',
            headers: { 'cf-connecting-ip': IP },
          })
        ).status,
      );
    }
    expect(statuses.at(-1)).toBe(429);
  });

  it('limits the files at 1,200 a minute per address, apart from the API (Q3)', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 1201; i++) statuses.push((await from('/healthz')).status);
    expect(statuses.slice(0, 1200).every((s) => s === 200)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
    expect((await from(cssPath)).status).toBe(429);
    expect((await from('/api/me')).status).toBe(401);
    clock += 60_000;
    expect((await from(cssPath)).status).toBe(200);
  }, 30_000);

  it('still stops the 11th login in a minute (AC4)', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) statuses.push((await from('/login')).status);
    expect(statuses.slice(0, 10).every((s) => s === 302)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
  });
});

// Issue #158: a dot lost for good comes back through «Acquire Resources» (Player Packet p. 113):
// the owner asks in an open Downtime, the Storyteller approves (one action used) or refuses.
describe('Acquire Resources: a lost dot back (#158)', () => {
  const values = newCharacter({ tier: 'neonate', stamina: 3, composure: 3, resolve: 2 });
  type Request = { id: number; resource: string; status: string };
  type Sheet = {
    resources: {
      marks: { resource: string; spent: number; lost: number }[];
      downtime: { actions: number; used: number; left: number } | null;
      requests: Request[];
    };
  };

  /** A Chronicle of `storytellerId` with Bruno of `ownerId`: Wealth (2) has one dot lost. */
  function table(storytellerId: string, ownerId: string, downtime = true) {
    const chronicle = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId,
      name: 'Notti',
      sect: 'camarilla',
    });
    const c = store.campaign.createCharacter({
      guildId: 'g',
      ownerId,
      name: 'Bruno',
      clan: 'brujah',
      values,
      sheet: { data: brujah(), approvals: [] },
    });
    if (typeof chronicle !== 'object' || typeof c !== 'object') throw new Error('setup');
    store.campaign.join(chronicle.id, c.id);
    store.resources.lose(c.id, 'wealth:', 2, 'unspent');
    if (downtime) store.resources.startDowntime(chronicle.id, 2);
    return { chronicle, character: c, path: `/api/characters/${c.id}/resources` };
  }
  const marks = (id: number) => Object.fromEntries(store.resources.marksOf(id));
  const sheetOf = async (res: Response) => ((await res.json()) as Sheet).resources;
  const error = async (res: Response) => ((await res.json()) as { error: string }).error;

  it('opens a sheet with lost dots and no request as before (AC9)', async () => {
    const send = await asUser();
    const { character } = table('222', '111', false);
    const res = await send('GET', `/api/characters/${character.id}/sheet`);
    expect(res.status).toBe(200);
    expect(await sheetOf(res)).toEqual({
      marks: [{ resource: 'wealth:', spent: 0, lost: 1 }],
      downtime: null,
      requests: [],
    });
  });

  it('lets the owner ask once, withdraw, and not approve (AC2, AC7: 403)', async () => {
    const send = await asUser();
    const { character, chronicle, path } = table('222', '111');
    const asked = await send('POST', `${path}/ask`, { resource: 'wealth:' });
    expect(asked.status).toBe(200);
    const [request] = (await sheetOf(asked)).requests;
    expect(request).toMatchObject({ resource: 'wealth:', status: 'waiting' });
    const twice = await send('POST', `${path}/ask`, { resource: 'wealth:' });
    expect(twice.status).toBe(409);
    expect(await error(twice)).toBe('asked');
    // Only the Storyteller answers or gives the dot back: the owner gets 403, nothing changes.
    for (const [action, body] of [
      ['answer', { request: request!.id, approved: true }],
      ['acquire', { resource: 'wealth:' }],
    ] as const) {
      const res = await send('POST', `${path}/${action}`, body);
      expect(res.status, action).toBe(403);
    }
    expect(marks(character.id)).toEqual({ 'wealth:': { spent: 0, lost: 1 } });
    expect(store.resources.downtimeOf(character.id, chronicle.id)).toMatchObject({ used: 0 });
    const withdrawn = await send('POST', `${path}/withdraw`, { request: request!.id });
    expect(withdrawn.status).toBe(200);
    expect((await sheetOf(withdrawn)).requests).toEqual([]);
    expect((await send('POST', `${path}/withdraw`, { request: request!.id })).status).toBe(409);
  });

  it('refuses outside a Downtime, or with no action left (AC6)', async () => {
    const send = await asUser();
    const { character, chronicle, path } = table('222', '111', false);
    const none = await send('POST', `${path}/ask`, { resource: 'wealth:' });
    expect(none.status).toBe(409);
    expect(await error(none)).toBe('no-downtime');
    store.resources.startDowntime(chronicle.id, 1);
    store.resources.spend(character.id, 'mask:', 2);
    store.resources.recover(
      character.id,
      chronicle.id,
      [{ resource: 'mask:', dots: 1 }],
      new Map([['mask:', 2]]),
    );
    const noAction = await send('POST', `${path}/ask`, { resource: 'wealth:' });
    expect(await error(noAction)).toBe('no-actions');
    for (const resource of ['herd:', 'haven:', 7]) {
      expect((await send('POST', `${path}/ask`, { resource })).status).toBe(400);
    }
    expect(store.resources.requestsOf(character.id, chronicle.id)).toEqual([]);
  });

  it("answers 404 on another person's character and changes nothing (P-01)", async () => {
    const send = await asUser();
    const { character, chronicle, path } = table('333', '444');
    const asked = store.resources.ask(character.id, chronicle.id, 'wealth:', 2, '444', 5);
    if (typeof asked !== 'object') throw new Error('setup');
    for (const [action, body] of [
      ['ask', { resource: 'wealth:' }],
      ['withdraw', { request: asked.id }],
      ['answer', { request: asked.id, approved: true }],
      ['acquire', { resource: 'wealth:' }],
      // #176: one more dot, or a new Resource, is no more open to someone else.
      ['ask', { resource: 'haven:squat' }],
      ['ask', { kind: 'fame', detail: 'Local' }],
      ['acquire', { kind: 'fame', detail: 'Local' }],
    ] as const) {
      expect((await send('POST', `${path}/${action}`, body)).status, action).toBe(404);
    }
    expect(store.campaign.advancesOf(character.id)).toEqual([]);
    expect(marks(character.id)).toEqual({ 'wealth:': { spent: 0, lost: 1 } });
    expect(store.resources.requestsOf(character.id, chronicle.id)).toMatchObject([
      { status: 'waiting' },
    ]);
  });

  it('needs the CSRF token and the panel Origin (Invariant 4)', async () => {
    const send = await asUser();
    const { character, chronicle, path } = table('111', '222');
    expect((await send('POST', `${path}/ask`, { resource: 'wealth:' }, 'wrong')).status).toBe(403);
    expect((await send('POST', `${path}/acquire`, { resource: 'wealth:' }, 'wrong')).status).toBe(
      403,
    );
    const cookie = await login();
    const foreign = await fetch(`${base}${path}/acquire`, {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json', origin: 'https://evil.example' },
      body: JSON.stringify({ resource: 'wealth:' }),
    });
    expect(foreign.status).toBe(403);
    expect(marks(character.id)).toEqual({ 'wealth:': { spent: 0, lost: 1 } });
    expect(store.resources.requestsOf(character.id, chronicle.id)).toEqual([]);
  });

  it('lists the request in «Da approvare» and approves it once: the dot back, one action (AC3, AC4, AC7)', async () => {
    const send = await asUser();
    const { character, chronicle, path } = table('111', '222');
    const asked = store.resources.ask(character.id, chronicle.id, 'wealth:', 2, '222', 5);
    if (typeof asked !== 'object') throw new Error('setup');
    const me = (await (await send('GET', '/api/me')).json()) as {
      chronicles: { id: number; waiting: unknown[] }[];
    };
    expect(me.chronicles.find((c) => c.id === chronicle.id)!.waiting).toEqual([
      {
        kind: 'resource',
        character: character.id,
        request: asked.id,
        name: 'Wealth',
        from: 1,
        to: 2,
      },
    ]);
    const answers = await Promise.all([
      send('POST', `${path}/answer`, { request: asked.id, approved: true }),
      send('POST', `${path}/answer`, { request: asked.id, approved: true }),
    ]);
    expect(answers.map((r) => r.status).sort()).toEqual([200, 409]);
    const late = answers.find((r) => r.status === 409)!;
    expect(await error(late)).toBe('answered');
    expect(marks(character.id)).toEqual({ 'wealth:': { spent: 0, lost: 0 } });
    expect(store.resources.downtimeOf(character.id, chronicle.id)).toMatchObject({ used: 1 });
    // Nothing waits any more.
    const after = (await (await send('GET', '/api/me')).json()) as typeof me;
    expect(after.chronicles.find((c) => c.id === chronicle.id)!.waiting).toEqual([]);
  });

  it('refuses with nothing changed, gives a dot straight back, and lapses at the end (AC4, AC5)', async () => {
    const send = await asUser();
    const { character, chronicle, path } = table('111', '222');
    const first = store.resources.ask(character.id, chronicle.id, 'wealth:', 2, '222', 5);
    if (typeof first !== 'object') throw new Error('setup');
    const refused = await send('POST', `${path}/answer`, { request: first.id, approved: false });
    expect(refused.status).toBe(200);
    expect((await sheetOf(refused)).requests).toMatchObject([{ status: 'refused' }]);
    expect(marks(character.id)).toEqual({ 'wealth:': { spent: 0, lost: 1 } });
    expect(store.resources.downtimeOf(character.id, chronicle.id)).toMatchObject({ used: 0 });
    // The Storyteller gives it back from the sheet, with no request: one action.
    const given = await send('POST', `${path}/acquire`, { resource: 'wealth:' });
    expect(given.status).toBe(200);
    expect((await sheetOf(given)).downtime).toMatchObject({ used: 1, left: 1 });
    expect(marks(character.id)).toEqual({ 'wealth:': { spent: 0, lost: 0 } });
    // A request still waiting when the Downtime ends lapses, and can't be answered.
    store.resources.lose(character.id, 'wealth:', 2, 'unspent');
    const second = store.resources.ask(character.id, chronicle.id, 'wealth:', 2, '222', 5);
    if (typeof second !== 'object') throw new Error('setup');
    expect((await send('POST', `/api/chronicles/${chronicle.id}/downtime-end`, {})).status).toBe(
      200,
    );
    const sheet = await send('GET', `/api/characters/${character.id}/sheet`);
    expect((await sheetOf(sheet)).requests).toMatchObject([{ id: second.id, status: 'lapsed' }]);
    const late = await send('POST', `${path}/answer`, { request: second.id, approved: true });
    expect(late.status).toBe(409);
    expect(await error(late)).toBe('answered');
    expect(marks(character.id)).toEqual({ 'wealth:': { spent: 0, lost: 1 } });
  });

  it('puts nothing about the requests on the OBS view (AC10, P-09)', async () => {
    const { character, chronicle } = table('111', '111');
    store.resources.ask(character.id, chronicle.id, 'wealth:', 2, '111', 5);
    const view = JSON.stringify(overlayView(store, '111'));
    expect(view).not.toMatch(/resource|downtime|wealth|request/i);
  });

  // Issue #176: with no dot lost, «Acquire Resources» raises a Resource by 1, or gives a new one
  // at 1 dot (Player Packet p. 113), always with the Storyteller's word, up to the tier's maximum.
  type Full = Sheet & {
    sheet: { data: ReturnType<typeof brujah> };
    xp: { balance: number; log: { id: number; kind: string; amount: number; note: string }[] };
  };
  const dotsIn = (body: Full) => Object.fromEntries(resourceTotals(body.sheet.data));

  it('lets the owner ask for one more dot, never take it alone (#176)', async () => {
    const send = await asUser();
    const { character, chronicle, path } = table('222', '111');
    const asked = await send('POST', `${path}/ask`, { resource: 'haven:squat' });
    expect(asked.status).toBe(200);
    const body = (await asked.json()) as Full;
    expect(body.resources.requests).toMatchObject([{ resource: 'haven:squat', status: 'waiting' }]);
    // Asking writes nothing and uses no action.
    expect(dotsIn(body)['haven:squat']).toBe(2);
    expect(body.resources.downtime).toMatchObject({ used: 0 });
    const alone = await send('POST', `${path}/acquire`, { resource: 'haven:squat' });
    expect(alone.status).toBe(403);
    // Resources never rise with XP (p. 65): the shop refuses the entry.
    const bought = await send('POST', `/api/characters/${character.id}/spend`, {
      advance: { kind: 'resource', resource: 'haven', detail: 'Squat' },
    });
    expect(bought.status).toBe(400);
    expect(store.campaign.advancesOf(character.id)).toEqual([]);
    expect(store.resources.downtimeOf(character.id, chronicle.id)).toMatchObject({ used: 0 });
  });

  it('raises the Resource on approval: one dot, one action, 0 XP, and the undo (#176)', async () => {
    const send = await asUser();
    const { character, chronicle, path } = table('111', '222');
    store.campaign.addXp([[character.id, 10]], '111', 'other', 'test');
    const asked = store.resources.ask(character.id, chronicle.id, 'haven:squat', 2, '222', 5);
    if (typeof asked !== 'object') throw new Error('setup');
    const me = (await (await send('GET', '/api/me')).json()) as {
      chronicles: { id: number; waiting: object[] }[];
    };
    expect(me.chronicles.find((c) => c.id === chronicle.id)!.waiting).toEqual([
      {
        kind: 'resource',
        character: character.id,
        request: asked.id,
        name: 'Haven: Squat',
        from: 2,
        to: 3,
      },
    ]);
    const answers = await Promise.all([
      send('POST', `${path}/answer`, { request: asked.id, approved: true }),
      send('POST', `${path}/answer`, { request: asked.id, approved: true }),
    ]);
    expect(answers.map((r) => r.status).sort()).toEqual([200, 409]);
    const body = (await answers.find((r) => r.status === 200)!.json()) as Full;
    expect(dotsIn(body)['haven:squat']).toBe(3);
    expect(body.resources.downtime).toMatchObject({ used: 1, left: 1 });
    expect(body.xp.balance).toBe(10);
    const entry = body.xp.log.find((e) => e.kind === 'spend')!;
    expect(entry).toMatchObject({ amount: 0, note: 'resource:haven:Squat' });
    // The new dot is available at once, and is spent like the others (AC5).
    const spent = await send('POST', `${path}/spend`, { resource: 'haven:squat' });
    expect(spent.status).toBe(200);
    expect(marks(character.id)['haven:squat']).toEqual({ spent: 1, lost: 0 });
    // Wealth has a dot lost: that one comes back first, and the sheet's dots stay.
    const back = await send('POST', `${path}/acquire`, { resource: 'wealth:' });
    expect(back.status).toBe(200);
    const after = (await back.json()) as Full;
    expect(dotsIn(after)['wealth:']).toBe(2);
    expect(marks(character.id)['wealth:']).toEqual({ spent: 0, lost: 0 });
    expect(after.xp.log.filter((e) => e.kind === 'spend')).toHaveLength(1);
    // The Storyteller takes the new dot away again from the XP history.
    const undone = await send('POST', `/api/characters/${character.id}/refund`, {
      entry: entry.id,
    });
    expect(undone.status).toBe(200);
    const last = (await undone.json()) as Full;
    expect(dotsIn(last)['haven:squat']).toBe(2);
    expect(last.xp.balance).toBe(10);
  });

  it('gives a new Resource at 1 dot, named as typed (#176)', async () => {
    const send = await asUser();
    const { character, chronicle, path } = table('111', '222');
    for (const body of [
      { kind: 'nope', detail: 'x' },
      { kind: 'contact', detail: '   ' },
      { kind: 'contact' },
      { kind: 'contact', detail: 'x'.repeat(61) },
      { kind: 'contact', detail: 'a\nb' },
      { kind: 7, detail: 'x' },
    ]) {
      expect((await send('POST', `${path}/ask`, body)).status).toBe(400);
      expect((await send('POST', `${path}/acquire`, body)).status).toBe(400);
    }
    const asked = await send('POST', `${path}/ask`, { kind: 'contact', detail: ' Mechanic ' });
    expect(asked.status).toBe(200);
    const [request] = ((await asked.json()) as Full).resources.requests;
    expect(request).toMatchObject({
      resource: 'contact:mechanic',
      detail: 'Mechanic',
      status: 'waiting',
    });
    const me = (await (await send('GET', '/api/me')).json()) as {
      chronicles: { id: number; waiting: object[] }[];
    };
    expect(me.chronicles.find((c) => c.id === chronicle.id)!.waiting).toMatchObject([
      { kind: 'resource', name: 'Contact: Mechanic', from: 0, to: 1 },
    ]);
    const approved = await send('POST', `${path}/answer`, { request: request!.id, approved: true });
    expect(approved.status).toBe(200);
    const body = (await approved.json()) as Full;
    expect(dotsIn(body)['contact:mechanic']).toBe(1);
    expect(body.sheet.data.extraResources).toContainEqual({
      kind: 'contact',
      detail: 'Mechanic',
      dots: 1,
    });
    // Wealth needs no subject; the Storyteller gives Fame straight away, the last action.
    const given = await send('POST', `${path}/acquire`, { kind: 'fame', detail: 'Local hero' });
    expect(given.status).toBe(200);
    expect(dotsIn((await given.json()) as Full)['fame:local hero']).toBe(1);
    const none = await send('POST', `${path}/acquire`, { kind: 'wealth', detail: '' });
    expect(none.status).toBe(409);
    expect(await error(none)).toBe('no-actions');
    expect(store.campaign.advancesOf(character.id)).toHaveLength(2);
  });

  it("never raises a Resource above the tier's maximum (#176)", async () => {
    const send = await asUser();
    const { character, chronicle, path } = table('111', '222');
    // Bruno is a neonate: 5 dots at most. Haven: Squat goes from 2 to 5.
    for (let i = 0; i < 3; i++) {
      store.campaign.spendXp(
        character.id,
        '111',
        0,
        { kind: 'resource', resource: 'haven', detail: 'squat' },
        'resource:haven:squat',
      );
    }
    for (const action of ['ask', 'acquire']) {
      const res = await send('POST', `${path}/${action}`, { resource: 'haven:squat' });
      expect(res.status, action).toBe(409);
      expect(await error(res), action).toBe('at-max');
    }
    // A lost dot still comes back at the maximum: the dot was already the character's.
    store.resources.lose(character.id, 'haven:squat', 5, 'unspent');
    const back = await send('POST', `${path}/acquire`, { resource: 'haven:squat' });
    expect(back.status).toBe(200);
    expect(store.campaign.advancesOf(character.id)).toHaveLength(3);
    expect(store.resources.downtimeOf(character.id, chronicle.id)).toMatchObject({ used: 1 });
  });
});
