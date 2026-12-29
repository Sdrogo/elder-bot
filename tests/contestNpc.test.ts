import { describe, expect, it } from 'vitest';
import { contestRoll, type ContestInput } from '../src/commands/contest.js';
import { Store } from '../src/state/store.js';

/** A contest of plain numbers: 2 dice for the Storyteller's side, 2 for the other. */
const input = (theirs: Partial<ContestInput['theirs']>, npcName: string | null): ContestInput => ({
  mine: { dice: 2, attribute: null, with: null, specialty: null, surge: null, surgeBonus: null },
  opponent: null,
  theirs: { dice: 2, attribute: null, with: null, specialty: null, hunger: null, ...theirs },
  reason: null,
  npcName,
});

function consequences(faces: number[], theirs: Partial<ContestInput['theirs']> = {}) {
  let i = 0;
  const rolled = contestRoll(
    { store: new Store(':memory:'), roller: () => faces[i++ % faces.length]! },
    'en',
    { guildId: 'g1', channelId: 'c1' },
    { id: 'u1', name: 'Narratore' },
    input(theirs, 'Sceriffo'),
  );
  if ('refuse' in rolled) throw new Error(rolled.refuse);
  return rolled.message.embeds[0]!.toJSON().fields?.find((f) => f.name === 'Consequences')?.value;
}

// Storyteller Packet p. 41 gives NPCs painful failures (#174); Bestial Failures need Hunger dice,
// which an NPC doesn't roll.
describe('a contest against an NPC (#174)', () => {
  it('notes the Painful Failure of an NPC with no successes', () => {
    // Mine: 8, 8. The NPC: 2, 3.
    expect(consequences([8, 8, 2, 3])).toBe('Sceriffo: **Painful Failure**');
  });

  it('notes nothing for an NPC that loses with successes', () => {
    // Mine: 8, 8. The NPC: 7, 1 (a normal die: no Bestial Failure).
    expect(consequences([8, 8, 7, 1])).toBeUndefined();
  });

  it('keeps both notes for a vampire opponent with Hunger dice', () => {
    // Mine: 8, 8. Theirs: a normal 3 and a Hunger 1.
    expect(consequences([8, 8, 3, 1], { hunger: 1 })).toBe(
      'Sceriffo: **Painful Failure**\nSceriffo: **Bestial Failure**',
    );
  });
});
