import { describe, expect, it } from 'vitest';
import {
  advanceOptions,
  advanceReasons,
  applyAdvances,
  blockers,
  canUndo,
  needsApproval,
  costOf,
  learnablePowers,
  parseAdvance,
  rankName,
  requestSubject,
} from '../src/game/advancement.js';
import { skillDots } from '../src/game/creation.js';
import { brujah } from './fixtures/sheets.js';

describe('advancement', () => {
  const d = brujah();

  it('prices every purchase with the Experience Costs table', () => {
    expect(costOf(d, { kind: 'attribute', id: 'wits' })).toBe(20);
    expect(costOf(d, { kind: 'skill', id: 'persuasion' })).toBe(10);
    expect(costOf(d, { kind: 'specialty', skill: 'persuasion', name: 'x' })).toBe(5);
    expect(costOf(d, { kind: 'merit', id: 'might' })).toBe(8);
    expect(costOf(d, { kind: 'discipline', id: 'potence' })).toBe(15);
    expect(costOf(d, { kind: 'discipline', id: 'auspex' })).toBe(20);
    expect(costOf(d, { kind: 'power', id: 'awe' })).toBe(8);
  });

  it('applies purchases on top of the creation sheet without touching it', () => {
    const after = applyAdvances(d, [
      { kind: 'attribute', id: 'wits' },
      { kind: 'skill', id: 'persuasion' },
      { kind: 'specialty', skill: 'persuasion', name: 'Haggling' },
    ]);
    expect(after.attributes.wits).toBe(3);
    expect(skillDots(after, 'persuasion')).toBe(skillDots(d, 'persuasion') + 1);
    expect(after.specialties.persuasion).toContain('Haggling');
    expect(d.attributes.wits).toBe(2);
  });

  it('keeps dots buying in order, to the tier maximum', () => {
    const maxed = { ...d, attributes: { ...d.attributes, strength: 5 } };
    expect(advanceReasons(maxed, { kind: 'attribute', id: 'strength' })).not.toEqual([]);
    expect(advanceReasons(d, { kind: 'attribute', id: 'strength' })).toEqual([]);
    const high = applyAdvances(d, [
      { kind: 'skill', id: 'persuasion' },
      { kind: 'skill', id: 'persuasion' },
    ]);
    expect(skillDots(high, 'persuasion')).toBe(5);
    expect(advanceReasons(high, { kind: 'skill', id: 'persuasion' })).not.toEqual([]);
    // An ancilla's Skills go up to 7 in play, past the creation cap.
    const ancilla = { ...high, tier: 'ancilla' as const };
    expect(advanceReasons(ancilla, { kind: 'skill', id: 'persuasion' })).toEqual([]);
  });

  it('gives a free power with a new Discipline dot and asks for it', () => {
    expect(advanceReasons(d, { kind: 'discipline', id: 'celerity' })).not.toEqual([]);
    const offer = learnablePowers(d, 'celerity', 2);
    expect(offer.length).toBeGreaterThan(0);
    const buy = { kind: 'discipline', id: 'celerity', power: offer[0]! } as const;
    expect(advanceReasons(d, buy)).toEqual([]);
    const after = applyAdvances(d, [buy]);
    expect(after.disciplines.celerity).toBe(2);
    expect(after.powers).toContain(offer[0]);
  });

  it('closes out-of-clan Disciplines (Storyteller) and what is already owned', () => {
    expect(advanceReasons(d, { kind: 'discipline', id: 'auspex' })).toContainEqual({
      kind: 'storyteller',
    });
    expect(advanceReasons(d, { kind: 'merit', id: 'might' })).toEqual([{ kind: 'taken' }]);
    expect(advanceReasons(d, { kind: 'power', id: 'awe' })).toEqual([{ kind: 'taken' }]);
    expect(advanceOptions(d).length).toBeGreaterThan(20);
  });

  it('parses only well-formed purchases', () => {
    expect(parseAdvance({ kind: 'skill', id: 'persuasion' })).toEqual({
      kind: 'skill',
      id: 'persuasion',
    });
    expect(parseAdvance({ kind: 'skill', id: 'nope' })).toBeUndefined();
    expect(parseAdvance({ kind: 'resource', id: 'x' })).toBeUndefined();
    expect(parseAdvance({ kind: 'specialty', skill: 'persuasion', name: '  ' })).toBeUndefined();
    expect(parseAdvance('x')).toBeUndefined();
  });

  it('asks the Storyteller for Humanity and out-of-clan Disciplines, not for the rest', () => {
    expect(needsApproval(d, { kind: 'humanity' })).toBe(true);
    expect(needsApproval(d, { kind: 'discipline', id: 'auspex' })).toBe(true);
    expect(needsApproval(d, { kind: 'discipline', id: 'celerity' })).toBe(false);
    expect(costOf(d, { kind: 'humanity' })).toBe(20);
    // Apart from the Storyteller's word, an out-of-clan Discipline is open.
    const offer = learnablePowers(d, 'auspex', 1);
    expect(blockers(d, { kind: 'discipline', id: 'auspex', power: offer[0]! })).toEqual([]);
  });

  it('refuses to undo a purchase that a later one stands on', () => {
    const offer = learnablePowers(d, 'celerity', 2);
    const first = { kind: 'discipline', id: 'celerity', power: offer[0]! } as const;
    const next = learnablePowers(applyAdvances(d, [first]), 'celerity', 2);
    const second = { kind: 'power', id: next[0]! } as const;
    expect(canUndo(d, [first, second], 1)).toBe(true);
    expect(canUndo(d, [first, second], 0)).toBe(false);
  });
});

describe('requestSubject (#138)', () => {
  const d = brujah();

  it('says what a request raises, from and to, as the Storyteller reads it', () => {
    expect(requestSubject(d, { kind: 'humanity' }, 6)).toEqual({
      trait: 'Humanity',
      from: 6,
      to: 7,
      outOfClan: false,
    });
    expect(requestSubject(d, { kind: 'discipline', id: 'auspex', power: 'analyze' }, 6)).toEqual({
      trait: 'Auspex',
      from: 0,
      to: 1,
      power: 'Analyze',
      outOfClan: true,
    });
    // An in-clan Discipline already has dots.
    expect(requestSubject(d, { kind: 'discipline', id: 'potence' }, 6)).toEqual({
      trait: 'Potence',
      from: 2,
      to: 3,
      outOfClan: false,
    });
    // A clan trait is bought once: no from and to.
    expect(requestSubject(d, { kind: 'trait', id: 'addictive-kiss' }, 6)).toEqual({
      trait: 'Addictive Kiss',
      outOfClan: true,
    });
  });
});

describe('a Path follower raises their Path, not Humanity (#162)', () => {
  // Player Packet p. 125: the Humanity rules apply to Paths; p. 127: +1 rank for 20 XP with the
  // Storyteller's word; p. 128: one rank on one tracker, never a second Humanity beside the Path.
  const onPath = { ...brujah(), path: 'honor' };

  it("names the request after the sheet's Path, from the rank to the rank +1", () => {
    expect(requestSubject(onPath, { kind: 'humanity' }, 6)).toEqual({
      trait: 'Path of Honor',
      from: 6,
      to: 7,
      outOfClan: false,
    });
  });

  it('keeps Humanity for a sheet with no Path, or a Path it does not know', () => {
    expect(requestSubject(brujah(), { kind: 'humanity' }, 6).trait).toBe('Humanity');
    expect(rankName(brujah())).toBe('Humanity');
    expect(rankName({ ...brujah(), path: 'nonsense' })).toBe('Humanity');
    expect(rankName(onPath)).toBe('Path of Honor');
  });

  it('keeps the same price, approval and stored kind for a Path', () => {
    expect(costOf(onPath, { kind: 'humanity' })).toBe(20);
    expect(needsApproval(onPath, { kind: 'humanity' })).toBe(true);
    expect(parseAdvance({ kind: 'humanity' })).toEqual({ kind: 'humanity' });
  });
});
