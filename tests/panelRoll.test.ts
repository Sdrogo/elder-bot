import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { newCharacter } from '../src/game/character.js';
import { claimRollStep, releaseRollStep } from '../src/interactions/rollButtons.js';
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
let edited: { channelId: string; messageId: string; message: unknown }[];
let faces: number[];
let rolls: number;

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
  edited = [];
  faces = [7];
  rolls = 0;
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
      return {
        url: `https://discord.com/channels/g/${channelId}/${posted.length}`,
        id: `m${posted.length}`,
      };
    },
    editRoll: async (channelId, messageId, message) => {
      edited.push({ channelId, messageId, message });
    },
    // Every die shows faces[] in turn (7 by default: one success each).
    roller: () => faces[rolls++ % faces.length]!,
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
    get: (path: string, signal?: AbortSignal) =>
      fetch(base + path, { headers: { cookie }, ...(signal ? { signal } : {}) }),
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

  it('rolls on the panel and the overlay even when the bot cannot post on Discord', async () => {
    const { character, chronicle } = setUp();
    const user = await asUser();
    const roll = {
      attribute: 'attr:strength',
      with: 'skill:fighting',
      surge: 'attr:strength',
      surge_bonus: '1',
    };
    postable = false;
    const res = await user.post(`/api/characters/${character.id}/roll`, roll);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      roll: unknown;
      link?: string;
      discord: string;
      token: string;
      actions: { bargain: boolean };
    };
    expect(body.discord).toBe('cannot-post');
    expect(body.link).toBeUndefined();
    expect(body.roll).toBeTruthy();
    // The Beast's Bargain is answered on the Discord message: without one, it is not offered.
    expect(body.actions.bargain).toBe(false);
    expect(posted).toHaveLength(0);
    expect(store.campaign.getCharacter(character.id)!.values.vitae).toBe(7);
    expect(store.stage.lastRoll(chronicle.id)).toBeTruthy();
    postable = true;
    const again = await user.post(`/api/characters/${character.id}/roll`, {
      attribute: 'attr:strength',
      with: 'skill:fighting',
    });
    expect(((await again.json()) as { discord: string }).discord).toBe('posted');
    expect(posted).toHaveLength(1);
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
      surgeInRoll: string[];
    };
    // The Surge box offers the roll's own Attribute first.
    expect(body.surgeInRoll).toEqual(['attr:dexterity']);
    expect(body.attributes.map((a) => a.value)).toContain('attr:dexterity');
    expect(body.second.map((a) => a.value)).toContain('skill:fighting');
    expect(body.table.channel).toBe(true);
    expect(body.pool).toEqual({ recipe: 'Dexterity 3 + Fighting 2 = 5', dice: 5 });
    for (const file of ['/roll.js', '/roll.css', '/tira.js', '/history.js']) {
      expect((await fetch(base + file)).status).toBe(200);
    }
    expect(body.enabled).toBe(true);
  });

  it('rolls without a table channel; refuses an invalid pool or a character of someone else', async () => {
    const { character, chronicle } = setUp({ channel: false });
    const user = await asUser();
    const noChannel = await user.post(`/api/characters/${character.id}/roll`, {
      attribute: 'attr:dexterity',
      with: 'skill:fighting',
    });
    expect(noChannel.status).toBe(200);
    expect(((await noChannel.json()) as { discord: string }).discord).toBe('no-channel');
    expect(posted).toHaveLength(0);
    expect(store.stage.lastRoll(chronicle.id)).toBeTruthy();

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

  it('takes half the pool on request: no dice, no steps, onto Discord and the overlay', async () => {
    const { character, chronicle } = setUp();
    const user = await asUser();
    const before = rolls;
    // Dexterity 3 + Fighting 2 = 5: Taking Half (Player Packet p. 94) is 3 successes.
    const res = await user.post(`/api/characters/${character.id}/roll`, {
      attribute: 'attr:dexterity',
      with: 'skill:fighting',
      difficulty: 3,
      take_half: true,
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      roll: { outcome: string; tone: string; sides: { successes: number; normal: number[] }[] };
      token?: string;
      actions?: unknown;
    };
    expect(body.roll.outcome).toBe('Taking Half');
    expect(body.roll.tone).toBe('win');
    expect(body.roll.sides[0]).toMatchObject({ successes: 3, normal: [] });
    // No dice were rolled, so nothing to reroll or bargain over.
    expect(rolls).toBe(before);
    expect(body.token).toBeUndefined();
    expect(JSON.stringify(posted[0]!.message.components)).not.toContain('Willpower');
    expect(store.stage.lastRoll(chronicle.id)?.outcome).toBe('Taking Half');

    const bad = await user.post(`/api/characters/${character.id}/roll`, {
      attribute: 'attr:dexterity',
      take_half: 'yes',
    });
    expect(bad.status).toBe(400);
    expect(((await bad.json()) as { field: string }).field).toBe('take_half');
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

  it('takes Willpower and Try again on the panel without a table channel', async () => {
    const { character } = setUp({ channel: false });
    const user = await asUser();
    store.campaign.setTrack(character.id, 'vitae', 8, '111');
    faces = [2];
    const first = await user.post(`/api/characters/${character.id}/roll`, {
      attribute: 'attr:dexterity',
      with: 'skill:fighting',
      difficulty: 3,
    });
    const roll = (await first.json()) as {
      token: string;
      actions: { willpower: boolean; bargain: boolean; retry: boolean };
    };
    expect(roll.actions).toMatchObject({ willpower: true, retry: true, bargain: false });
    const before = store.campaign.getCharacter(character.id)!.values.willpower;
    faces = [8];
    expect((await user.post(`/api/rolls/${roll.token}/willpower`, {})).status).toBe(200);
    expect(store.campaign.getCharacter(character.id)!.values.willpower).toBe(before - 1);
    // Once only, as on Discord.
    expect((await user.post(`/api/rolls/${roll.token}/willpower`, {})).status).toBe(409);
    expect(posted).toHaveLength(0);
    expect(edited).toHaveLength(0);

    // Both the roll and its Willpower reroll stay in the player's history.
    const history = (await (await user.get('/api/roll-history')).json()) as {
      rolls: { label: string; characterId: number; link: string | null }[];
    };
    expect(history.rolls).toHaveLength(2);
    expect(history.rolls[0]!.label).toContain('Willpower');
    expect(history.rolls[1]).toMatchObject({ characterId: character.id, link: null });
    const page = await user.get('/tira');
    expect(page.status).toBe(200);
    expect(await page.text()).toContain('tira.js');
    // The first history address leads to the Tira page.
    const old = await fetch(base + '/tiri?pg=3', { redirect: 'manual' });
    expect(old.headers.get('location')).toBe('/tira?pg=3');
  });

  it('streams each new roll of the user to the Tira page as it happens', async () => {
    const { character } = setUp({ channel: false });
    const user = await asUser();
    const controller = new AbortController();
    const stream = await user.get('/api/roll-history/events', controller.signal);
    expect(stream.headers.get('content-type')).toContain('text/event-stream');
    const reader = stream.body!.getReader();
    const decoder = new TextDecoder();
    let text = '';
    const next = async (until: string) => {
      while (!text.includes(until)) text += decoder.decode((await reader.read()).value);
    };
    await next('retry:');
    // Someone else's roll does not reach this user.
    store.stage.recordRoll(
      null,
      { label: 'Altro', sides: [], outcome: '', tone: 'neutral' },
      {
        userId: '222',
        guildId: 'g',
      },
    );
    await user.post(`/api/characters/${character.id}/roll`, {
      attribute: 'attr:dexterity',
      with: 'skill:fighting',
    });
    await next('\n\ndata: ');
    await next('}\n\n');
    const event = JSON.parse(text.split('data: ')[1]!.split('\n')[0]!) as {
      characterId: number;
      label: string;
      id: number;
    };
    expect(event.characterId).toBe(character.id);
    expect(text).not.toContain('Altro');
    controller.abort();
  });

  it('keeps the Discord link of a posted roll in the history, per character', async () => {
    const { character } = setUp();
    const user = await asUser();
    const res = await user.post(`/api/characters/${character.id}/roll`, {
      attribute: 'attr:dexterity',
      with: 'skill:fighting',
    });
    expect(res.status).toBe(200);
    const history = (await (
      await user.get(`/api/roll-history?character=${character.id}`)
    ).json()) as { rolls: { link: string | null }[] };
    expect(history.rolls[0]!.link).toMatch(/^https:\/\/discord\.com\/channels\//);
    const other = (await (await user.get('/api/roll-history?character=999999')).json()) as {
      rolls: unknown[];
    };
    expect(other.rolls).toHaveLength(0);
  });

  it('takes the Discord buttons’ steps on the panel: Willpower, Bargain, Try again', async () => {
    const { character, chronicle } = setUp();
    const user = await asUser();
    // Five failures: a plain failure against Difficulty 3, with Hunger 0 (full Vitae).
    store.campaign.setTrack(character.id, 'vitae', 8, '111');
    faces = [2];
    const first = await user.post(`/api/characters/${character.id}/roll`, {
      attribute: 'attr:dexterity',
      with: 'skill:fighting',
      difficulty: 3,
    });
    const roll = (await first.json()) as {
      token: string;
      actions: { willpower: boolean; failed: number; bargain: boolean; retry: boolean };
    };
    expect(roll.actions).toMatchObject({ willpower: true, failed: 3, retry: true });

    // Willpower: three failures rerolled, 1 Willpower spent, the Discord message edited.
    faces = [8];
    const before = store.campaign.getCharacter(character.id)!.values.willpower;
    const wp = await user.post(`/api/rolls/${roll.token}/willpower`, {});
    expect(wp.status).toBe(200);
    const wpBody = (await wp.json()) as {
      rerolled: [number, number][];
      actions: { willpower: boolean };
      roll: { sides: { successes: number }[] };
    };
    expect(wpBody.rerolled).toHaveLength(3);
    expect(wpBody.roll.sides[0]!.successes).toBe(3);
    expect(wpBody.actions.willpower).toBe(false);
    expect(store.campaign.getCharacter(character.id)!.values.willpower).toBe(before - 1);
    expect(edited[0]).toMatchObject({ channelId: 'table', messageId: 'm1' });
    expect(store.stage.lastRoll(chronicle.id)?.label).toContain('Willpower');
    // Once per roll, here or on Discord.
    expect((await user.post(`/api/rolls/${roll.token}/willpower`, {})).status).toBe(409);

    // A plain failure (one success, not none): Beast's Bargain is asked, the Storyteller
    // answers on Discord.
    faces = [7, 2, 2, 2, 2];
    rolls = 0;
    const second = (await (
      await user.post(`/api/characters/${character.id}/roll`, {
        attribute: 'attr:dexterity',
        with: 'skill:fighting',
        difficulty: 3,
      })
    ).json()) as { token: string };
    expect((await user.post(`/api/rolls/${second.token}/bargain`, {})).status).toBe(200);
    expect(JSON.stringify(edited.at(-1)!.message)).toContain('bargain-yes');

    // Try again: another pool, Difficulty +1, posted as a new message; the first loses its buttons.
    const third = (await (
      await user.post(`/api/characters/${character.id}/roll`, {
        attribute: 'attr:dexterity',
        with: 'skill:fighting',
        difficulty: 3,
      })
    ).json()) as { token: string };
    const same = await user.post(`/api/rolls/${third.token}/retry`, {
      attribute: 'attr:dexterity',
      with: 'skill:fighting',
    });
    expect(same.status).toBe(422);
    faces = [9];
    const retry = await user.post(`/api/rolls/${third.token}/retry`, {
      attribute: 'attr:strength',
      with: 'skill:fighting',
    });
    expect(retry.status).toBe(200);
    const retried = (await retry.json()) as {
      roll: { difficulty: number; label: string };
      actions: { retry: boolean; bargain: boolean };
    };
    expect(retried.roll.difficulty).toBe(4);
    expect(retried.roll.label).toContain('Try again');
    expect(retried.actions).toMatchObject({ retry: false, bargain: false });
    expect(edited.at(-1)!.message).toEqual({ components: [] });
    expect(posted.at(-1)!.message.embeds[0]!.toJSON().title).toContain('(Try again)');
    expect(
      (await user.post(`/api/rolls/${third.token}/retry`, { attribute: 'attr:wits' })).status,
    ).toBe(404);
  });

  it('ends a Blood Surge from the sheet and lists the running ones', async () => {
    const { character } = setUp();
    const user = await asUser();
    store.campaign.setSurges(character.id, { 'attr:strength': 1 });
    const options = (await (
      await user.get(`/api/characters/${character.id}/roll-options`)
    ).json()) as { activeSurges: string[] };
    expect(options.activeSurges).toEqual(['Strength +1']);
    expect((await user.post(`/api/characters/${character.id}/surge-end`, {})).status).toBe(204);
    expect(store.campaign.getSurges(character.id)).toEqual({});
  });

  it('spends Willpower on a prolonged test, recounting the task, once', async () => {
    const { character } = setUp();
    const user = await asUser();
    const base = `/api/characters/${character.id}`;
    store.campaign.setTrack(character.id, 'vitae', 8, '111');
    await user.post(`${base}/prolonged`, {
      action: 'start',
      name: 'Cassaforte',
      target: 3,
      tests: 3,
    });
    // No success: a painful failure, which ends the task.
    faces = [2];
    const first = (await (
      await user.post(`${base}/prolonged`, {
        action: 'roll',
        attribute: 'attr:dexterity',
        with: 'skill:fighting',
      })
    ).json()) as { status: string; willpower: { failed: number } | null };
    expect(first.status).toBe('failed');
    expect(first.willpower).toEqual({ failed: 3 });
    // The Discord message offers Willpower too.
    expect(JSON.stringify(posted.at(-1)!.message.components)).toContain('pl:wp:a:111:2222:2');

    // Willpower on three failures: three successes, the task is done after all.
    faces = [8];
    const before = store.campaign.getCharacter(character.id)!.values.willpower;
    const wp = await user.post(`${base}/prolonged`, { action: 'willpower' });
    expect(wp.status).toBe(200);
    const body = (await wp.json()) as {
      status: string;
      progress: { successes: number; testsDone: number };
      rerolled: unknown[];
    };
    expect(body).toMatchObject({ status: 'completed', progress: { successes: 3, testsDone: 1 } });
    expect(body.rerolled).toHaveLength(3);
    expect(store.campaign.getCharacter(character.id)!.values.willpower).toBe(before - 1);
    // The Discord message shows the reroll and loses its buttons.
    expect(edited.at(-1)).toMatchObject({ channelId: 'table', messageId: `m${posted.length}` });
    // Once per test.
    expect((await user.post(`${base}/prolonged`, { action: 'willpower' })).status).toBe(422);
  });

  it('keeps a prolonged task going when Willpower turns a painful failure into successes', async () => {
    const { character } = setUp({ channel: false });
    const user = await asUser();
    const base = `/api/characters/${character.id}`;
    store.campaign.setTrack(character.id, 'vitae', 8, '111');
    await user.post(`${base}/prolonged`, {
      action: 'start',
      name: 'Archivio',
      target: 10,
      tests: 3,
    });
    faces = [2];
    await user.post(`${base}/prolonged`, {
      action: 'roll',
      attribute: 'attr:dexterity',
      with: 'skill:fighting',
    });
    expect(((await (await user.get(`${base}/prolonged`)).json()) as { task: unknown }).task).toBe(
      null,
    );
    faces = [7];
    const wp = (await (
      await user.post(`${base}/prolonged`, { action: 'willpower', dice: [0] })
    ).json()) as { status: string; task: { successes: number; testsDone: number } };
    expect(wp.status).toBe('ongoing');
    expect(wp.task).toMatchObject({ successes: 1, testsDone: 1 });
    expect(
      ((await (await user.get(`${base}/prolonged`)).json()) as { task: { successes: number } }).task
        .successes,
    ).toBe(1);
  });

  it('rolls Frenzy, a prolonged task and a contest from "Altri tiri"', async () => {
    const { character, chronicle } = setUp();
    const rival = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: '222',
      name: 'Rivale',
      clan: 'brujah',
      values: newCharacter({ tier: 'neonate', stamina: 3, composure: 3, resolve: 2 }),
      sheet: { data: brujah(), approvals: [] },
    });
    if (typeof rival !== 'object') throw new Error('setup');
    store.campaign.join(chronicle.id, rival.id);
    const user = await asUser();
    const base = `/api/characters/${character.id}`;

    // Frenzy: Composure + Resolve, capped at Humanity; Willpower is its only step (#173).
    const frenzy = await user.post(`${base}/frenzy`, { type: 'rage', difficulty: 2 });
    expect(frenzy.status).toBe(200);
    const fr = (await frenzy.json()) as {
      roll: { label: string; difficulty: number };
      resisted: boolean;
      actions: Record<string, boolean | number>;
    };
    expect(fr.roll.label).toContain('Rage Frenzy');
    expect(fr.resisted).toBe(true);
    // Nico is a neonate Brujah: Boiling Passion adds the generation modifier (p. 70).
    expect(fr.roll.difficulty).toBe(3);
    expect(fr.actions).toMatchObject({ willpower: true, bargain: false, retry: false });
    const buttons = JSON.stringify(posted.at(-1)!.message.components);
    expect(buttons).toContain('Willpower');
    expect(buttons).not.toContain("Beast's Bargain");
    expect(buttons).not.toContain('Try again');
    expect((await user.post(`${base}/frenzy`, { type: 'rage' })).status).toBe(422);

    // Prolonged: start, roll the bar's pool, then the task is over.
    expect(((await (await user.get(`${base}/prolonged`)).json()) as { task: null }).task).toBe(
      null,
    );
    const start = await user.post(`${base}/prolonged`, {
      action: 'start',
      name: 'Cassaforte',
      target: 3,
      tests: 3,
    });
    expect(start.status).toBe(200);
    const rolled = await user.post(`${base}/prolonged`, {
      action: 'roll',
      attribute: 'attr:dexterity',
      with: 'skill:fighting',
    });
    expect(rolled.status).toBe(200);
    const pr = (await rolled.json()) as { status: string; progress: { successes: number } };
    expect(pr.status).toBe('completed');
    expect(pr.progress.successes).toBe(5);

    // Contest against another player's sheet, then against an NPC.
    const opponents = (await (
      await user.get(`${base}/opponents?character=${rival.id}&attribute=attr:strength`)
    ).json()) as { players: { id: number }[]; options: { second: { value: string }[] } };
    expect(opponents.players.map((p) => p.id)).toEqual([rival.id]);
    expect(opponents.options.second.length).toBeGreaterThan(0);
    const vsPlayer = await user.post(`${base}/contest`, {
      attribute: 'attr:strength',
      with: 'skill:fighting',
      opponent: { character: rival.id, attribute: 'attr:strength', with: 'skill:athletics' },
    });
    expect(vsPlayer.status).toBe(200);
    const cp = (await vsPlayer.json()) as { roll: { sides: { who: string }[] } };
    expect(cp.roll.sides.map((x) => x.who)).toEqual(['Nico', 'Rivale']);
    const vsNpc = await user.post(`${base}/contest`, {
      attribute: 'attr:strength',
      with: 'skill:fighting',
      opponent: { name: 'Sceriffo', dice: 2, attribute: 1 },
    });
    expect(vsNpc.status).toBe(200);
    expect(posted.at(-1)!.message.embeds[0]!.toJSON().title).toContain('Sceriffo');
  });
  // Issue #119, AC19: the first hint of the roll bar is the panel's own words, not the bot's.
  it('names what the pool still needs with a code the panel words itself', async () => {
    const { character } = setUp();
    const user = await asUser();
    const res = await user.get(
      `/api/characters/${character.id}/roll-options?attribute=attr:strength`,
    );
    const body = (await res.json()) as { pool: { issue: string; code: string } };
    expect(body.pool.code).toBe('need-second');
    expect(body.pool.issue).toBeTruthy();
    const same = (await (
      await user.get(
        `/api/characters/${character.id}/roll-options?attribute=attr:strength&with=attr:strength`,
      )
    ).json()) as { pool: { code?: string } };
    expect(same.pool.code).toBeDefined();
  });

  // Issue #119, AC19 and open point 4: the Surge goes into the pool shown, with its cost and the
  // Hunger it leaves (it spends Vitae before the roll, sheetRoll.ts), and nothing is spent yet.
  it('shows the pool, the Vitae and the Hunger of a Blood Surge before the roll', async () => {
    const { character } = setUp();
    const user = await asUser();
    const q = 'attribute=attr:strength&with=skill:fighting&surge=attr:strength';
    const one = (await (
      await user.get(`/api/characters/${character.id}/roll-options?${q}&surge_bonus=1`)
    ).json()) as {
      pool: { recipe: string; dice: number };
      hunger: number;
      surge: { dots: number; cost: number; vitae: number; hunger: number };
    };
    // Vitae 8 of 10: Hunger 1; one Vitae more spent is Hunger 2 (p. 103).
    expect(one.hunger).toBe(1);
    expect(one.surge).toEqual({ dots: 1, cost: 1, vitae: 7, hunger: 2 });
    expect(one.pool).toEqual({ recipe: 'Strength 4 (+1 Blood Surge) + Fighting 2 = 7', dice: 7 });
    // No bonus picked yet is +1, as the roll takes it.
    const plain = (await (
      await user.get(`/api/characters/${character.id}/roll-options?${q}`)
    ).json()) as { surge: { dots: number } };
    expect(plain.surge.dots).toBe(1);
    // A look is not a roll: the Vitae stay.
    expect(store.campaign.getCharacter(character.id)!.values.vitae).toBe(8);
    // More than the character can afford: no preview, the reason as a code, the pool without it.
    const tooMuch = (await (
      await user.get(`/api/characters/${character.id}/roll-options?${q}&surge_bonus=9`)
    ).json()) as { pool: { dice: number }; surge: { code: string } };
    expect(tooMuch.surge.code).toMatch(/^surge-/);
    expect(tooMuch.pool.dice).toBe(6);
    // P-01: someone else's character shows nothing.
    const other = setUp({ owner: '222' });
    expect((await user.get(`/api/characters/${other.character.id}/roll-options?${q}`)).status).toBe(
      404,
    );
  });

  // Issue #119, open point 5: after a Willpower reroll the panel shows only the steps the roll
  // still allows, and a step already taken on the Discord message reads as done there.
  it('says which steps were already taken on Discord after a Willpower reroll', async () => {
    const { character } = setUp();
    const user = await asUser();
    faces = [2];
    rolls = 0;
    const first = await user.post(`/api/characters/${character.id}/roll`, {
      attribute: 'attr:dexterity',
      with: 'skill:fighting',
      difficulty: 3,
    });
    const roll = (await first.json()) as { token: string; link: string };
    const messageId = `m${roll.link.split('/').at(-1)}`;
    // Keys are shared by every server in this file: start from a clean message.
    for (const step of ['willpower', 'retry', 'bargain']) releaseRollStep(messageId, step);
    // Try again pressed on the Discord message.
    claimRollStep(messageId, 'retry');
    faces = [2];
    const wp = await user.post(`/api/rolls/${roll.token}/willpower`, {});
    expect(wp.status).toBe(200);
    const body = (await wp.json()) as {
      actions: { willpower: boolean; retry: boolean; bargain: boolean };
      elsewhere: string[];
    };
    // Still a failure: Try again would be offered, but it was taken on Discord.
    expect(body.actions.willpower).toBe(false);
    expect(body.actions.retry).toBe(false);
    expect(body.elsewhere).toEqual(['retry']);
    // And the panel cannot take it again.
    const retry = await user.post(`/api/rolls/${roll.token}/retry`, {
      attribute: 'attr:strength',
      with: 'skill:fighting',
    });
    expect(retry.status).toBe(409);
    releaseRollStep(messageId, 'retry');
    releaseRollStep(messageId, 'willpower');
  });
});

// #173: the Self-Control test as the character stands now, and its Willpower step.
describe('frenzy from the panel (#173)', () => {
  const fields = (i = -1) =>
    Object.fromEntries(
      (posted.at(i)!.message.embeds[0]!.toJSON().fields ?? []).map((f) => [f.name, f.value]),
    );
  type Frenzy = {
    roll: { difficulty: number; sides: { normal: number[]; hunger: number[] }[] };
    resisted: boolean;
    token?: string;
    actions?: { willpower: boolean; failed: number; bargain: boolean; retry: boolean };
  };

  it('takes 4 dice away at 0 Willpower and offers no reroll', async () => {
    const { character } = setUp();
    store.campaign.setTrack(character.id, 'willpower', 0, '111');
    const user = await asUser();
    faces = [2];
    const res = await user.post(`/api/characters/${character.id}/frenzy`, {
      type: 'fear',
      difficulty: 1,
    });
    const body = (await res.json()) as Frenzy;
    // Composure 3 + Resolve 2 − 4 Impaired = 1 die (a Hunger die: Vitae 8 of 10).
    expect(body.roll.sides[0]!.normal.length + body.roll.sides[0]!.hunger.length).toBe(1);
    expect(body.resisted).toBe(false);
    expect(body.actions).toMatchObject({ willpower: false, bargain: false, retry: false });
    expect(fields().Pool).toBe('Composure 3 + Resolve 2 − 4 Impaired = 1');
    expect(fields().Impairment).toContain('Composure, Resolve');
    expect(JSON.stringify(posted.at(-1)!.message.components)).not.toContain('Willpower');
  });

  it("counts the Storyteller's Impairment and an active Blood Surge", async () => {
    const { character } = setUp();
    store.campaign.setImpairments(character.id, ['mental']);
    store.campaign.setSurges(character.id, { 'attr:composure': 2 });
    const user = await asUser();
    const res = await user.post(`/api/characters/${character.id}/frenzy`, {
      type: 'rage',
      difficulty: 2,
    });
    const body = (await res.json()) as Frenzy;
    // Composure 3 (+2) + Resolve 2 − 2 Impaired = 5 dice, under Humanity.
    expect(body.roll.sides[0]!.normal.length + body.roll.sides[0]!.hunger.length).toBe(5);
    expect(fields().Pool).toBe('Composure 3 (+2 Blood Surge) + Resolve 2 − 2 Impaired = 5');
  });

  it('fails by itself when the penalties leave no dice', async () => {
    const { character } = setUp();
    store.campaign.setTrack(character.id, 'willpower', 0, '111');
    const user = await asUser();
    const res = await user.post(`/api/characters/${character.id}/frenzy`, {
      type: 'rage',
      difficulty: 2,
      bonus: -1,
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as Frenzy;
    expect(body.resisted).toBe(false);
    expect(body.token).toBeUndefined();
    expect(fields()['Rage Frenzy']).toContain('suffers');
  });

  it('works out a clan frenzy from the tier, with the Brujah curse on top', async () => {
    const { character } = setUp();
    const user = await asUser();
    const auto = await user.post(`/api/characters/${character.id}/frenzy`, { type: 'clan' });
    // Neonate: 3 + 1, and Boiling Passion + 1.
    expect(((await auto.json()) as Frenzy).roll.difficulty).toBe(5);
    expect(fields()['Boiling Passion']).toBe(
      'Brujah curse: Difficulty 4 + generation modifier 1 = 5.',
    );
    // The Storyteller's number wins over 3 + generation modifier; the curse still applies.
    const typed = await user.post(`/api/characters/${character.id}/frenzy`, {
      type: 'clan',
      difficulty: 2,
    });
    expect(((await typed.json()) as Frenzy).roll.difficulty).toBe(3);
  });

  it('rerolls with Willpower once, and the outcome follows the new dice', async () => {
    const { character, chronicle } = setUp();
    store.campaign.setLive(chronicle.id);
    const user = await asUser();
    faces = [2];
    const res = await user.post(`/api/characters/${character.id}/frenzy`, {
      type: 'fear',
      difficulty: 2,
    });
    const body = (await res.json()) as Frenzy;
    expect(body.resisted).toBe(false);
    expect(body.actions).toMatchObject({
      willpower: true,
      failed: 3,
      bargain: false,
      retry: false,
    });
    expect(fields()['Fear Frenzy']).toContain('suffers');
    const before = store.campaign.getCharacter(character.id)!.values.willpower;

    faces = [9];
    const wp = await user.post(`/api/rolls/${body.token}/willpower`, {});
    expect(wp.status).toBe(200);
    const after = (await wp.json()) as Frenzy & { rerolled: number[][] };
    // Three normal dice rerolled: 3 successes against Difficulty 3 (2 + Boiling Passion).
    expect(after.rerolled).toHaveLength(3);
    expect(after.resisted).toBe(true);
    expect(after.actions).toMatchObject({ willpower: false, bargain: false, retry: false });
    expect(store.campaign.getCharacter(character.id)!.values.willpower).toBe(before - 1);
    // The Discord message says the new outcome and keeps the curse's note.
    const message = edited.at(-1)!.message as RollMessage;
    const now = Object.fromEntries(
      (message.embeds[0]!.toJSON().fields ?? []).map((f) => [f.name, f.value]),
    );
    expect(now['Fear Frenzy']).toContain('Resisted');
    expect(now['Boiling Passion']).toContain('= 3');
    expect(now.Willpower).toContain('1 Willpower spent');
    expect(message.components).toEqual([]);
    // Once per test.
    expect((await user.post(`/api/rolls/${body.token}/willpower`, {})).status).toBe(409);
  });

  // P-01: only the character's owner rolls its frenzy and takes its Willpower step.
  it("refuses another player's character and a token that is not a roll of theirs", async () => {
    const mine = setUp();
    const theirs = setUp({ owner: '222' });
    const user = await asUser();
    expect(
      (await user.post(`/api/characters/${theirs.character.id}/frenzy`, { type: 'clan' })).status,
    ).toBe(404);
    faces = [2];
    const res = await user.post(`/api/characters/${mine.character.id}/frenzy`, { type: 'clan' });
    const { token } = (await res.json()) as Frenzy;
    expect(token).toBeTruthy();
    expect((await user.post(`/api/rolls/${token}x/willpower`, {})).status).toBe(404);
  });
});
