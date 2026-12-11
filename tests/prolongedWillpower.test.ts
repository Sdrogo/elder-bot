import type { ButtonInteraction } from 'discord.js';
import { describe, expect, it } from 'vitest';
import { handleProlongedButton, prolongedRoll, prolongedStart } from '../src/commands/prolonged.js';
import { Store } from '../src/state/store.js';

// Willpower on a prolonged test from its Discord message: the task is counted again.

function button(customId: string, userId = '111') {
  const calls: { update?: unknown; reply?: { content: string } } = {};
  const interaction = {
    customId,
    channelId: 'table',
    guildId: 'g',
    locale: 'en-US',
    user: { id: userId, displayName: 'Marco' },
    isButton: () => true,
    isStringSelectMenu: () => false,
    update: async (message: unknown) => {
      calls.update = message;
    },
    reply: async (message: { content: string }) => {
      calls.reply = message;
    },
  };
  return { interaction: interaction as unknown as ButtonInteraction, calls };
}

describe('Willpower on a prolonged test, on Discord', () => {
  it('rerolls the failures of the last test, once, and recounts the task', async () => {
    const store = new Store(':memory:');
    prolongedStart(store, 'en', 'table', '111', 'Marco', { name: 'Safe', target: 5, tests: 3 });
    let faces = [2];
    let n = 0;
    const roller = () => faces[n++ % faces.length]!;
    const done = prolongedRoll(store, 'en', 'table', '111', 'Marco', {
      dice: 4,
      bonus: 0,
      hunger: 0,
      roller,
    });
    if ('refuse' in done) throw new Error(done.refuse);
    expect(done.status).toBe('failed');
    const ids = JSON.stringify(done.message.components);
    expect(ids).toContain('pl:wp:a:111:2222:-');

    const other = button('pl:wp:a:111:2222:-', '222');
    await handleProlongedButton(other.interaction, { store, roller });
    expect(other.calls.reply?.content).toBeTruthy();

    faces = [9];
    n = 0;
    const mine = button('pl:wp:a:111:2222:-');
    await handleProlongedButton(mine.interaction, { store, roller });
    expect(mine.calls.update).toBeTruthy();
    expect(store.getProlonged('table', '111')).toMatchObject({ successes: 3, testsDone: 1 });
    // The painful failure no longer ends the task; Willpower can't be spent on it twice.
    const again = button('pl:wp:a:111:2222:-');
    await handleProlongedButton(again.interaction, { store, roller });
    expect(again.calls.update).toBeUndefined();
    expect(again.calls.reply?.content).toBeTruthy();
    store.close();
  });
});
