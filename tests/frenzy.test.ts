import type { ChatInputCommandInteraction } from 'discord.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { frenzy } from '../src/commands/frenzy.js';
import { newCharacter, type Clan, type Tier } from '../src/game/character.js';
import { handleRollButton } from '../src/interactions/rollButtons.js';
import { Store } from '../src/state/store.js';

let store: Store;
beforeEach(() => {
  store = new Store(':memory:');
});
afterEach(() => store.close());

interface Reply {
  content?: string;
  embeds?: { toJSON(): { description?: string; fields?: { name: string; value: string }[] } }[];
  components?: unknown[];
}

async function run(options: Record<string, string | number | null>, dice: number[]) {
  const replies: Reply[] = [];
  const interaction = {
    channelId: 'c1',
    locale: 'en-US',
    user: { id: 'u1', displayName: 'Ulfred' },
    options: {
      getString: (n: string) => options[n] ?? null,
      getInteger: (n: string) => options[n] ?? null,
    },
    reply: async (r: Reply) => {
      replies.push(r);
    },
  } as unknown as ChatInputCommandInteraction;
  let i = 0;
  await frenzy.execute(interaction, { store, roller: () => dice[i++ % dice.length]! });
  return replies[0]!;
}

describe('/elder frenzy', () => {
  it('rolls no more dice than the Humanity rank', async () => {
    const r = await run({ type: 'rage', dice: 6, humanity: 4, difficulty: 2 }, [9]);
    const embed = r.embeds![0]!.toJSON();
    expect(embed.description).toContain('= **4** dice');
    expect(embed.fields?.find((f) => f.name === 'Humanity')?.value).toContain('Humanity 4');
    expect(embed.fields?.find((f) => f.name === 'Rage Frenzy')?.value).toContain('Resisted');
    // Typed numbers, no character: no curse, no Impairment (#173, AC9).
    expect(embed.description).toContain('Difficulty 2');
    expect(embed.fields?.map((f) => f.name)).not.toContain('Boiling Passion');
  });

  it('uses the Hunger dice as the Difficulty of a hunger frenzy', async () => {
    const r = await run({ type: 'hunger', dice: 5, humanity: 7, hunger: 3 }, [6, 2, 2]);
    const embed = r.embeds![0]!.toJSON();
    expect(embed.description).toContain('Difficulty 3');
    expect(embed.fields?.find((f) => f.name === 'Hunger Frenzy')?.value).toContain('suffers');
  });

  it('asks for a Difficulty when it cannot work one out', async () => {
    const r = await run({ type: 'clan', dice: 5, humanity: 7 }, [9]);
    expect(r.content).toContain('difficulty');
  });
});

// #173: the character at the table gives the pool as it stands now and the Difficulty.
describe('/elder frenzy with a character (#173)', () => {
  function character(clan: Clan, tier: Tier = 'neonate') {
    const c = store.campaign.createCharacter({
      guildId: 'g',
      ownerId: 'u1',
      name: 'Nico',
      clan,
      values: newCharacter({ tier, stamina: 2, composure: 3, resolve: 3 }),
    });
    const ch = store.campaign.createChronicle({
      guildId: 'g',
      storytellerId: 'st',
      name: 'Roma',
      sect: 'camarilla',
    });
    if (typeof c !== 'object' || typeof ch !== 'object') throw new Error('setup');
    store.campaign.join(ch.id, c.id);
    store.campaign.bindChannel(ch.id, 'c1');
    return c;
  }
  const read = (r: Reply) => {
    const embed = r.embeds![0]!.toJSON();
    return {
      description: embed.description ?? '',
      field: (name: string) => embed.fields?.find((f) => f.name === name)?.value,
      buttons: JSON.stringify(r.components),
    };
  };

  it("adds a Brujah's generation modifier to the Difficulty, and says so", async () => {
    character('brujah', 'ancilla');
    const r = read(await run({ type: 'rage', difficulty: 2 }, [9]));
    expect(r.description).toContain('Difficulty 4');
    expect(r.field('Boiling Passion')).toBe(
      'Brujah curse: Difficulty 2 + generation modifier 2 = 4.',
    );
  });

  it('leaves the other clans alone and works out a clan frenzy from the tier', async () => {
    character('toreador', 'elder');
    const rage = read(await run({ type: 'rage', difficulty: 2 }, [9]));
    expect(rage.description).toContain('Difficulty 2');
    expect(rage.field('Boiling Passion')).toBeUndefined();
    // Clan frenzy: 3 + generation modifier 3 (p. 147); a typed Difficulty wins.
    expect(read(await run({ type: 'clan' }, [9])).description).toContain('Difficulty 6');
    expect(read(await run({ type: 'clan', difficulty: 4 }, [9])).description).toContain(
      'Difficulty 4',
    );
  });

  it('rolls 4 dice fewer at 0 Willpower, before the Humanity cap, with no reroll', async () => {
    const c = character('toreador');
    store.campaign.setTrack(c.id, 'willpower', 0, 'u1');
    const r = read(await run({ type: 'fear', difficulty: 1 }, [9]));
    expect(r.description).toContain('= **2** dice');
    expect(r.field('Pool')).toBe('Composure 3 + Resolve 3 − 4 Impaired = 2');
    expect(r.field('Humanity')).toBeUndefined();
    expect(r.buttons).not.toContain('Willpower');
  });

  it("counts the Storyteller's Impairment once per Attribute, and a Blood Surge", async () => {
    const c = character('toreador');
    store.campaign.setImpairments(c.id, ['social', 'composure']);
    store.campaign.setSurges(c.id, { 'attr:resolve': 1 });
    const r = read(await run({ type: 'fear', difficulty: 1 }, [9]));
    expect(r.field('Pool')).toBe('Composure 3 + Resolve 3 (+1 Blood Surge) − 2 Impaired = 5');
    expect(r.description).toContain('= **5** dice');
  });

  it('offers Willpower only, and the reroll rewrites the outcome', async () => {
    const c = character('brujah');
    const first = await run({ type: 'rage', difficulty: 2 }, [2]);
    const r = read(first);
    expect(r.field('Rage Frenzy')).toContain('suffers');
    expect(r.buttons).toContain('Willpower');
    expect(r.buttons).not.toContain("Beast's Bargain");
    expect(r.buttons).not.toContain('Try again');

    // The one-click reroll of the failed dice, by the roller.
    const rows = first.components as { toJSON(): { components: { custom_id: string }[] } }[];
    const auto = rows[0]!.toJSON().components.find((b) => b.custom_id.includes(':wp-auto:'))!;
    const updates: Reply[] = [];
    const click = {
      customId: auto.custom_id,
      guildId: 'g',
      channelId: 'c1',
      locale: 'en-US',
      id: 'i1',
      user: { id: 'u1', displayName: 'Ulfred' },
      message: { id: 'm-frenzy', embeds: [first.embeds![0]!.toJSON()] },
      update: async (u: Reply) => {
        updates.push(u);
      },
      reply: async (u: Reply) => {
        updates.push(u);
      },
    };
    await handleRollButton(click as never, { store, roller: () => 9 });
    const after = read(updates[0]!);
    // 3 dice rerolled to 9: 3 successes against Difficulty 3 (2 + Boiling Passion).
    expect(after.field('Rage Frenzy')).toContain('Resisted');
    expect(after.field('Boiling Passion')).toContain('= 3');
    expect(after.field('Willpower')).toContain('1 Willpower spent');
    expect(after.buttons).toBe('[]');
    expect(store.campaign.getCharacter(c.id)!.values.willpower).toBe(c.values.willpower - 1);
  });
});
