import { describe, expect, it } from 'vitest';
import {
  MAX_RESOURCE_DETAIL,
  advanceOptions,
  advanceReasons,
  applyAdvance,
  applyAdvances,
  blockers,
  canUndo,
  needsApproval,
  costOf,
  freeSpecialties,
  learnablePowers,
  newResourceKey,
  parseAdvance,
  rankName,
  requestSubject,
  resourceAdvance,
} from '../src/game/advancement.js';
import { SKILLS } from '../src/game/alpha2/core.js';
import { resourceLabels, resourceTotals, skillDots, specialtySlots } from '../src/game/creation.js';
import { brujah } from './fixtures/sheets.js';

describe('advancement', () => {
  const d = brujah();

  it('prices every purchase with the Experience Costs table', () => {
    expect(costOf(d, { kind: 'attribute', id: 'wits' })).toBe(20);
    expect(costOf(d, { kind: 'skill', id: 'persuasion' })).toBe(10);
    // An additional specialty: the two Persuasion is owed are written.
    const written = { ...d, specialties: { persuasion: ['a', 'b'] } };
    expect(costOf(written, { kind: 'specialty', skill: 'persuasion', name: 'x' })).toBe(5);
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
    // Celerity 1 → 2 with a rank 1 power for free, then a rank 2 power bought on that dot.
    const first = { kind: 'discipline', id: 'celerity', power: 'cats-grace' } as const;
    const next = learnablePowers(applyAdvances(d, [first]), 'celerity', 2);
    expect(next).toContain('blink');
    const second = { kind: 'power', id: 'blink' } as const;
    expect(blockers(applyAdvances(d, [first]), second)).toEqual([]);
    expect(canUndo(d, [first, second], 1)).toBe(true);
    expect(canUndo(d, [first, second], 0)).toBe(false);
  });

  // Player Packet p. 148: «You can have more powers than you have dots in a Discipline»;
  // p. 64: a power bought with XP is «from a Discipline you know and of a dot rank equal to your
  // dots in that Discipline or lower»; p. 65: additional powers cost XP (8).
  describe('an additional power bought with XP (#172)', () => {
    it('sells a power of a known Discipline at a rank up to its dots', () => {
      // The fixture has Potence 2 with two powers: one per dot, as creation leaves every sheet.
      expect(advanceReasons(d, { kind: 'power', id: 'imprint' })).toEqual([]);
      expect(advanceReasons(d, { kind: 'power', id: 'earthshock' })).toEqual([]);
      const after = applyAdvances(d, [{ kind: 'power', id: 'imprint' }]);
      expect(after.disciplines.potence).toBe(2);
      expect(
        after.powers.filter((id) => ['bull-rush', 'bone-breaker', 'imprint'].includes(id)),
      ).toHaveLength(3);
      // More powers than dots is no obstacle to the next one either.
      expect(advanceReasons(after, { kind: 'power', id: 'soaring-leap' })).toEqual([]);
    });

    it('refuses a rank above the dots, an unknown Discipline and a power already known', () => {
      expect(advanceReasons(d, { kind: 'power', id: 'strike-true' })).toEqual([
        { kind: 'rank', rank: 3, dots: 2 },
      ]);
      expect(advanceReasons(d, { kind: 'power', id: 'blink' })).toEqual([
        { kind: 'rank', rank: 2, dots: 1 },
      ]);
      // Auspex 0: not a Discipline the character knows.
      const auspex = learnablePowers(d, 'auspex', 1)[0]!;
      expect(advanceReasons(d, { kind: 'power', id: auspex })).toEqual([
        { kind: 'rank', rank: 1, dots: 0 },
      ]);
      expect(advanceReasons(d, { kind: 'power', id: 'bull-rush' })).toEqual([{ kind: 'taken' }]);
      expect(learnablePowers(d, 'potence', 2)).not.toContain('bull-rush');
    });

    it('lists the powers on sale in the shop, at 8 XP', () => {
      const onSale = advanceOptions(d).filter(
        (o) => o.advance.kind === 'power' && o.reasons.length === 0,
      );
      // Celerity 1 and Presence 1: two rank 1 powers each; Potence 2: two rank 1-2 powers each
      // … minus the four already known.
      expect(onSale.map((o) => (o.advance.kind === 'power' ? o.advance.id : '')).sort()).toEqual(
        [
          'cats-grace',
          'dread-gaze',
          'earthshock',
          'impassion',
          'imprint',
          'kinetic-disruption',
          'powerful-strike',
          'soaring-leap',
        ].sort(),
      );
      expect(onSale.every((o) => o.cost === 8)).toBe(true);
    });

    it('still gives the free power of a new dot once extra powers were bought', () => {
      // Potence 2 with four powers, then the third dot: its free power is rank 3 or lower (p. 65).
      const extra = applyAdvances(d, [
        { kind: 'power', id: 'imprint' },
        { kind: 'power', id: 'earthshock' },
      ]);
      expect(learnablePowers(extra, 'potence', 3)).toEqual(
        expect.arrayContaining(['soaring-leap', 'powerful-strike', 'strike-true', 'war-cry']),
      );
      const dot = { kind: 'discipline', id: 'potence', power: 'strike-true' } as const;
      expect(advanceReasons(extra, dot)).toEqual([]);
      // A rank 3 power is not the free power of a second dot.
      expect(
        advanceReasons(d, { kind: 'discipline', id: 'celerity', power: 'blurred-passage' }),
      ).toEqual([{ kind: 'rank', rank: 2, dots: 2 }]);
    });
  });
});

// Player Packet p. 29: «You gain a specialty at 1, 3, and 5 dots in a Skill. You can get
// additional specialties only through overlapping lifepaths or by spending XP»; p. 39: «At each
// odd number of dots in a Skill (1, 3, and 5), you can automatically acquire a specialty».
// The product owner's reading (#175): they are due after creation too, at no XP.
describe('the specialty a Skill dot brings (#175)', () => {
  // Every specialty the fixture is due already written, so only new dots open a free one.
  const full = (): ReturnType<typeof brujah> => {
    const d = brujah();
    const specialties = { ...d.specialties };
    for (const skill of SKILLS) {
      specialties[skill] = Array.from({ length: specialtySlots(d, skill) }, (_, i) => `S${i}`);
    }
    return { ...d, specialties };
  };
  const spec = (skill: (typeof SKILLS)[number], name = 'New') =>
    ({ kind: 'specialty', skill, name }) as const;
  const dot = (id: (typeof SKILLS)[number]) => ({ kind: 'skill', id }) as const;

  it('is free when a dot bought with XP brings the Skill to 1, 3 or 5', () => {
    const d = full();
    // Craft 0 → 1, Athletics 2 → 3, Persuasion 3 → 4 → 5.
    expect(skillDots(d, 'craft')).toBe(0);
    expect(skillDots(d, 'athletics')).toBe(2);
    expect(skillDots(d, 'persuasion')).toBe(3);
    for (const [skill, dots] of [
      ['craft', 1],
      ['athletics', 1],
      ['persuasion', 2],
    ] as const) {
      expect(freeSpecialties(d, skill)).toBe(0);
      const after = applyAdvances(
        d,
        Array.from({ length: dots }, () => dot(skill)),
      );
      expect(freeSpecialties(after, skill)).toBe(1);
      expect(costOf(after, spec(skill))).toBe(0);
      expect(advanceReasons(after, spec(skill))).toEqual([]);
      // Taken: the next one is an additional specialty, at 5 XP.
      const taken = applyAdvances(after, [spec(skill)]);
      expect(freeSpecialties(taken, skill)).toBe(0);
      expect(costOf(taken, spec(skill, 'Other'))).toBe(5);
    }
  });

  it('is not free at 2 or 4 dots, and stays on its own Skill', () => {
    const d = full();
    // Knowledge 1 → 2, Persuasion 3 → 4.
    for (const skill of ['knowledge', 'persuasion'] as const) {
      const after = applyAdvances(d, [dot(skill)]);
      expect(freeSpecialties(after, skill)).toBe(0);
      expect(costOf(after, spec(skill))).toBe(5);
    }
    // Athletics at 3 owes one: Fighting does not get it, and it waits until it is chosen.
    const after = applyAdvances(d, [dot('athletics')]);
    expect(costOf(after, spec('fighting'))).toBe(5);
    const later = applyAdvances(after, [{ kind: 'attribute', id: 'wits' }, dot('fighting')]);
    expect(freeSpecialties(later, 'athletics')).toBe(1);
    expect(freeSpecialties(later, 'fighting')).toBe(1);
  });

  it('lets a sheet that left its creation specialties blank write them at no XP', () => {
    // The fixture wrote none: Athletics 2 is owed the one of its first dot.
    const d = brujah();
    expect(freeSpecialties(d, 'athletics')).toBe(1);
    expect(costOf(d, spec('athletics'))).toBe(0);
    // Blank entries don't count as written.
    expect(freeSpecialties({ ...d, specialties: { athletics: ['  '] } }, 'athletics')).toBe(1);
    // No dots, nothing owed and nothing to buy.
    expect(freeSpecialties(d, 'craft')).toBe(0);
    expect(advanceReasons(d, spec('craft'))).not.toEqual([]);
  });

  it('refuses to undo the dot while its free specialty is on the sheet', () => {
    const d = full();
    const bought = [dot('athletics'), spec('athletics')];
    expect(canUndo(d, bought, 0)).toBe(false);
    // The specialty first, then the dot.
    expect(canUndo(d, bought, 1)).toBe(true);
    expect(canUndo(d, [dot('athletics')], 0)).toBe(true);
    // A dot that brought no specialty can go while a paid one stays.
    const paid = [dot('knowledge'), spec('knowledge')];
    expect(canUndo(d, paid, 0)).toBe(true);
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

// Issue #176: a dot from the downtime action «Acquire Resources» (Player Packet p. 113) is an
// entry on top of the sheet like a purchase, but never one the XP shop can make (p. 65).
describe('a Resource dot from Acquire Resources (#176)', () => {
  it('adds one dot to a Resource of the sheet, or a new one at 1 dot, for 0 XP', () => {
    const sheet = brujah();
    const more = resourceAdvance('haven:squat', 'Squat')!;
    expect(more).toEqual({ kind: 'resource', resource: 'haven', detail: 'Squat' });
    expect(costOf(sheet, more)).toBe(0);
    expect(resourceTotals(applyAdvance(sheet, more)).get('haven:squat')).toBe(3);
    const fresh = resourceAdvance('fame:local hero', 'Local Hero')!;
    const after = applyAdvances(sheet, [more, fresh]);
    expect(resourceTotals(after).get('fame:local hero')).toBe(1);
    expect(resourceLabels(after).get('fame:local hero')).toBe('Fame: Local Hero');
    // The sheet's own spelling stays when a dot is named by its key.
    const byKey = applyAdvance(sheet, resourceAdvance('haven:squat')!);
    expect(resourceLabels(byKey).get('haven:squat')).toBe('Haven: Squat');
    // The sheet from creation is not changed.
    expect(resourceTotals(sheet).get('haven:squat')).toBe(2);
    expect(resourceAdvance('nope:x')).toBeUndefined();
    expect(resourceAdvance('haven')).toBeUndefined();
  });

  it("stops at the tier's maximum, and is undone on its own", () => {
    const sheet = brujah();
    const dot = resourceAdvance('haven:squat')!;
    const three = [dot, dot, dot];
    expect(advanceReasons(applyAdvances(sheet, three), dot)).toEqual([{ kind: 'budget' }]);
    expect(advanceReasons(applyAdvances(sheet, [dot, dot]), dot)).toEqual([]);
    expect(canUndo(sheet, three, 0)).toBe(true);
  });

  it('is never a purchase: the XP shop does not offer or take it', () => {
    expect(parseAdvance({ kind: 'resource', resource: 'haven', detail: 'Squat' })).toBeUndefined();
    expect(advanceOptions(brujah()).some((o) => o.advance.kind === 'resource')).toBe(false);
  });

  it('names a new Resource: a known type, and a subject for every type but Wealth', () => {
    expect(newResourceKey('contact', ' Mechanic ')).toBe('contact:mechanic');
    expect(newResourceKey('wealth', '')).toBe('wealth:');
    expect(newResourceKey('contact', '  ')).toBeUndefined();
    expect(newResourceKey('contact', undefined)).toBeUndefined();
    expect(newResourceKey('nope', 'x')).toBeUndefined();
    expect(newResourceKey('contact', 'x'.repeat(MAX_RESOURCE_DETAIL + 1))).toBeUndefined();
    expect(newResourceKey('contact', 'a\tb')).toBeUndefined();
  });
});
