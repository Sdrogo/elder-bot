import type { ChatInputCommandInteraction } from 'discord.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { roll } from '../src/commands/roll.js';
import { Store } from '../src/state/store.js';

let store: Store;
beforeEach(() => {
  store = new Store(':memory:');
});
afterEach(() => store.close());

interface Reply {
  content?: string;
  embeds?: { toJSON(): { fields?: { name: string; value: string }[] } }[];
  components?: unknown[];
}

/** Runs /elder roll with these options; counts the dice the roller was asked for. */
async function run(options: Record<string, string | number | boolean | null>) {
  const replies: Reply[] = [];
  const interaction = {
    channelId: 'c1',
    guildId: null,
    locale: 'en-US',
    user: { id: 'u1', displayName: 'Ulfred' },
    options: {
      getString: (n: string) => options[n] ?? null,
      getInteger: (n: string) => options[n] ?? null,
      getBoolean: (n: string) => options[n] ?? null,
    },
    reply: async (r: Reply) => {
      replies.push(r);
    },
  } as unknown as ChatInputCommandInteraction;
  let rolled = 0;
  await roll.execute(interaction, {
    store,
    roller: () => {
      rolled += 1;
      return 7;
    },
  });
  const fields = replies[0]!.embeds?.[0]?.toJSON().fields ?? [];
  return { reply: replies[0]!, rolled, outcome: fields.find((f) => f.name === 'Outcome')?.value };
}

describe('/elder roll take_half', () => {
  it('takes half the pool, rounded up, without rolling (Player Packet p. 94)', async () => {
    const { reply, rolled, outcome } = await run({ dice: 7, difficulty: 3, take_half: true });
    expect(rolled).toBe(0);
    expect(outcome).toContain('Success');
    expect(outcome).toContain('4 successes');
    expect(outcome).toContain('Taking Half');
    // No dice, so no Willpower, Beast's Bargain or Try again.
    expect(reply.components).toEqual([]);
  });

  it('rolls as usual without it', async () => {
    const { rolled, outcome } = await run({ dice: 7, difficulty: 3 });
    expect(rolled).toBe(7);
    expect(outcome).not.toContain('Taking Half');
  });
});
