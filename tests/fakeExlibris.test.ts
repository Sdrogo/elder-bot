import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ExLibrisClient, ExLibrisFailure } from '../src/exlibris/client.js';
import { cleanDocuments, cleanRooms, cleanTags } from '../src/exlibris/shapes.js';
import { FAKE_KEYS, fakeExLibris } from '../scripts/fake-exlibris.js';

// #168: the fake Ex Libris of `npm run dev:panel` answers what the real client asks, in shapes the
// panel keeps whole, with every case the browser draws; the real bot never loads it.
const client = new ExLibrisClient('https://api.exlibris.world', fakeExLibris);
const documents = async (room: string, query = '', key: string = FAKE_KEYS.ok) =>
  cleanDocuments(await client.get(`/rooms/${room}/documents?${query}`, key));

describe('the fake Ex Libris of dev:panel', () => {
  it('links only its own keys', async () => {
    expect((await client.me(FAKE_KEYS.ok)).name).toBe('morgana');
    expect((await client.me(FAKE_KEYS.revoked)).name).toBe('morgana');
    await expect(client.me(`exl_${'x'.repeat(30)}`)).rejects.toEqual(
      new ExLibrisFailure('invalid_key'),
    );
  });

  it('refuses the revoked key once linked, as Ex Libris does with a revoked key', async () => {
    await expect(client.get('/rooms', FAKE_KEYS.revoked)).rejects.toEqual(
      new ExLibrisFailure('invalid_key'),
    );
  });

  it('gives Rooms, Tags and Documents the panel keeps whole, with every case of the browser', async () => {
    const raw = (await client.get('/rooms', FAKE_KEYS.ok)) as unknown[];
    const rooms = cleanRooms(raw);
    expect(rooms).toHaveLength(raw.length);
    expect(rooms.length).toBeGreaterThanOrEqual(2);
    const [roma, , empty] = rooms;
    expect(cleanTags(await client.get(`/rooms/${roma!.id}/tags`, FAKE_KEYS.ok)).length).toBe(7);

    const first = await documents(roma!.id, 'limit=24&offset=0');
    expect(first.total).toBe(37);
    expect(first.items).toHaveLength(24);
    const rest = await documents(roma!.id, 'limit=24&offset=24');
    expect(rest.items).toHaveLength(13);
    const all = [...first.items, ...rest.items];
    expect(new Set(all.map((d) => d.id)).size).toBe(37);
    expect(all.some((d) => d.visibility === 'room')).toBe(true);
    expect(all.some((d) => d.visibility === 'master')).toBe(true);
    expect(all.some((d) => d.images.length === 0)).toBe(true);
    expect(Math.max(...all.map((d) => d.name.length))).toBeGreaterThan(80);

    expect((await documents(roma!.id, 'q=orsini')).total).toBe(2);
    expect((await documents(roma!.id, 'q=tremere')).total).toBe(0);
    expect((await documents(empty!.id)).total).toBe(0);
  });

  it('is never loaded by the bot itself', () => {
    for (const file of ['src/index.ts', 'src/web/server.ts']) {
      expect(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')).not.toContain(
        'fake-exlibris',
      );
    }
  });
});
