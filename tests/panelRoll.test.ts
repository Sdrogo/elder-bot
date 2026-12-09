import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { newCharacter } from '../src/game/character.js';
import { Store } from '../src/state/store.js';
import type { RollMessage } from '../src/ui/format.js';
import { createPanelHandler } from '../src/web/server.js';
import { brujah } from './fixtures/sheets.js';

// Rolls from the web panel: posted in the Chronicle's table channel, shown on the overlay.

const PUBLIC = 'https://elder.example.com';

let store: Store;
let server: Server;
let base: string;
let posted: { channelId: string; message: RollMessage }[];
let postable: boolean;

const fakeDiscord: typeof fetch = async (input) => {
  const url = String(input);
  if (url.endsWith('/oauth2/token'))
    return Response.json({ access_token: 'at', token_type: 'Bearer' });
  if (url.endsWith('/users/@me')) {
    return Response.json({ id: '111', username: 'andrea', global_name: 'Andrea' });
  }
  return new Response('', { status: 404 });
};

beforeEach(async () => {
  made = 0;
  posted = [];
  postable = true;
  store = new Store(':memory:');
  const handle = createPanelHandler({
    store,
    publicUrl: PUBLIC,
    clientId: '42',
    clientSecret: 'shh',
    fetchFn: fakeDiscord,
    guildsOf: async () => [{ id: 'g', name: 'Tavolo' }],
    memberName: async (_guild, id) => `Utente ${id}`,
    canPost: async () => postable,
    postRoll: async (channelId, message) => {
      posted.push({ channelId, message });
      return `https://discord.com/channels/g/${channelId}/1`;
    },
    // Every die shows a 7: one success each.
    roller: () => 7,
  });
  server = createServer((req, res) => void handle(req, res));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterEach(async () => {
  await new Promise((resolve) => server.close(resolve));
  store.close();
});

async function asUser() {
  const start = await fetch(base + '/login', { redirect: 'manual' });
  const stateCookie = start.headers.get('set-cookie')!.split(';')[0]!;
  const state = new URL(start.headers.get('location')!).searchParams.get('state')!;
  const back = await fetch(`${base}/callback?code=good&state=${state}`, {
    redirect: 'manual',
    headers: { cookie: stateCookie },
  });
  const cookie = back.headers
    .getSetCookie()
    .find((c) => c.startsWith('elder_session='))!
    .split(';')[0]!;
  const me = (await (await fetch(base + '/api/me', { headers: { cookie } })).json()) as {
    csrf: string;
  };
  return {
    get: (path: string) => fetch(base + path, { headers: { cookie } }),
    post: (path: string, body: unknown) =>
      fetch(base + path, {
        method: 'POST',
        headers: {
          cookie,
          'content-type': 'application/json',
          'x-csrf-token': me.csrf,
          origin: PUBLIC,
        },
        body: JSON.stringify(body),
      }),
  };
}

/** A Brujah with a full sheet owned by 111, in a Chronicle run by `storyteller`. */
let made = 0;
function setUp({ channel = true, storyteller = '999', owner = '111' } = {}) {
  made += 1;
  const c = store.campaign.createCharacter({
    guildId: 'g',
    ownerId: owner,
    name: made === 1 ? 'Nico' : `Nico ${made}`,
    clan: 'brujah',
    values: {
      ...newCharacter({ tier: 'neonate', stamina: 3, composure: 3, resolve: 2 }),
      vitae: 8,
    },
    sheet: { data: brujah(), approvals: [] },
  });
  const ch = store.campaign.createChronicle({
    guildId: 'g',
    storytellerId: storyteller,
    name: `Roma ${made}`,
    sect: 'camarilla',
  });
  if (typeof c !== 'object' || typeof ch !== 'object') throw new Error('setup');
  store.campaign.join(ch.id, c.id);
  if (channel) store.campaign.bindChannel(ch.id, made === 1 ? 'table' : `table${made}`);
  return { character: c, chronicle: ch };
}

describe('rolls from the panel', () => {
  it('rolls from the sheet into the table channel and onto the overlay', async () => {
    const { character, chronicle } = setUp();
    const user = await asUser();
    const res = await user.post(`/api/characters/${character.id}/roll`, {
      attribute: 'attr:dexterity',
      with: 'skill:fighting',
      difficulty: 3,
      reason: 'Colpo al volto',
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { roll: { label: string; tone: string }; link: string };
    expect(body.link).toContain('/table/');
    expect(body.roll.label).toBe('Colpo al volto');
    expect(body.roll.tone).toBe('win');
    expect(posted).toHaveLength(1);
    expect(posted[0]!.channelId).toBe('table');
    const embed = posted[0]!.message.embeds[0]!.toJSON();
    expect(embed.title).toBe('Nico: Colpo al volto');
    const fields = embed.fields!.map((f) => f.value).join('\n');
    expect(fields).toContain('Dexterity 3 + Fighting 2 = 5');
    // Willpower and the other buttons stay on the message, for the owner to press.
    expect(JSON.stringify(posted[0]!.message.components)).toContain('Willpower');
    expect(store.stage.lastRoll(chronicle.id)?.label).toBe('Colpo al volto');
  });

  it('spends Vitae on a Blood Surge, but only when the roll can be posted', async () => {
    const { character } = setUp();
    const user = await asUser();
    const roll = {
      attribute: 'attr:strength',
      with: 'skill:fighting',
      surge: 'attr:strength',
      surge_bonus: '1',
    };
    postable = false;
    expect((await user.post(`/api/characters/${character.id}/roll`, roll)).status).toBe(409);
    expect(store.campaign.getCharacter(character.id)!.values.vitae).toBe(8);
    postable = true;
    expect((await user.post(`/api/characters/${character.id}/roll`, roll)).status).toBe(200);
    expect(store.campaign.getCharacter(character.id)!.values.vitae).toBe(7);
  });

  it('lists the choices of the roll bar', async () => {
    const { character } = setUp();
    const user = await asUser();
    const res = await user.get(
      `/api/characters/${character.id}/roll-options?attribute=attr:dexterity&with=skill:fighting`,
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      attributes: { value: string }[];
      second: { value: string }[];
      table: { channel: boolean };
      enabled: boolean;
      pool: unknown;
    };
    expect(body.attributes.map((a) => a.value)).toContain('attr:dexterity');
    expect(body.second.map((a) => a.value)).toContain('skill:fighting');
    expect(body.table.channel).toBe(true);
    expect(body.pool).toEqual({ recipe: 'Dexterity 3 + Fighting 2 = 5', dice: 5 });
    expect((await fetch(base + '/roll.js')).status).toBe(200);
    expect(body.enabled).toBe(true);
  });

  it('refuses without a table channel, an invalid pool or a character of someone else', async () => {
    const { character } = setUp({ channel: false });
    const user = await asUser();
    const noChannel = await user.post(`/api/characters/${character.id}/roll`, {
      attribute: 'attr:dexterity',
      with: 'skill:fighting',
    });
    expect(noChannel.status).toBe(409);
    expect(((await noChannel.json()) as { message: string }).message).toContain('table channel');

    const other = setUp({ owner: '222' });
    expect(
      (await user.post(`/api/characters/${other.character.id}/roll`, { attribute: 'attr:wits' }))
        .status,
    ).toBe(404);

    const mine = setUp();
    const bad = await user.post(`/api/characters/${mine.character.id}/roll`, {
      attribute: 'attr:dexterity',
      with: 'attr:dexterity',
    });
    expect(bad.status).toBe(422);
    expect(
      (
        await user.post(`/api/characters/${mine.character.id}/roll`, {
          attribute: 'attr:dexterity',
          difficulty: 99,
        })
      ).status,
    ).toBe(400);
    expect(posted).toHaveLength(0);
  });

  it('lets the Storyteller roll free dice for an NPC, in their own Chronicle only', async () => {
    const { chronicle } = setUp({ storyteller: '111' });
    const user = await asUser();
    const res = await user.post(`/api/chronicles/${chronicle.id}/roll`, {
      dice: 4,
      npc: true,
      difficulty: 2,
      reason: 'Sceriffo',
    });
    expect(res.status).toBe(200);
    const embed = posted[0]!.message.embeds[0]!.toJSON();
    expect(embed.title).toBe('Utente 111: Sceriffo');
    // NPCs get no Willpower button.
    expect(JSON.stringify(posted[0]!.message.components)).not.toContain('Willpower');

    const other = setUp({ storyteller: '999' });
    expect(
      (await user.post(`/api/chronicles/${other.chronicle.id}/roll`, { dice: 4 })).status,
    ).toBe(404);
  });
});
