import { describe, expect, it } from 'vitest';
import { frenzyDifficulty, selfControlPool } from '../src/game/frenzy.js';

describe('the Self-Control pool (#173)', () => {
  const base = { composure: 3, resolve: 3, willpower: 4 };

  it('is Composure + Resolve when nothing is in the way', () => {
    const pool = selfControlPool(base);
    expect(pool.dice).toBe(6);
    expect(pool.impairment).toBe(0);
    expect(pool.parts.map((p) => p.label)).toEqual(['Composure', 'Resolve']);
  });

  // Player Packet pp. 104-105: at 0 Willpower the Social and Mental Attributes are Impaired,
  // −2 dice each; Composure is Social, Resolve is Mental.
  it('loses 4 dice at 0 Willpower', () => {
    const pool = selfControlPool({ ...base, willpower: 0 });
    expect(pool.dice).toBe(2);
    expect(pool.impaired).toEqual(['composure', 'resolve']);
    expect(pool.impairment).toBe(4);
  });

  it("loses 2 dice per Attribute the Storyteller's Impairment hits, each one once", () => {
    expect(selfControlPool({ ...base, impairments: ['social'] }).dice).toBe(4);
    expect(selfControlPool({ ...base, impairments: ['mental'] }).dice).toBe(4);
    expect(selfControlPool({ ...base, impairments: ['resolve'] }).impaired).toEqual(['resolve']);
    expect(selfControlPool({ ...base, impairments: ['social', 'composure'] }).dice).toBe(4);
    expect(selfControlPool({ ...base, impairments: ['physical', 'strength'] }).dice).toBe(6);
    // On top of 0 Willpower it is still one Impairment per Attribute.
    expect(selfControlPool({ ...base, willpower: 0, impairments: ['social'] }).dice).toBe(2);
  });

  it('adds an active Blood Surge on Composure or Resolve, not one on another trait', () => {
    const pool = selfControlPool({
      ...base,
      surges: { 'attr:composure': 2, 'attr:strength': 1, 'disc:potence': 1 },
    });
    expect(pool.dice).toBe(8);
    expect(pool.parts[0]).toEqual({ label: 'Composure', dots: 3, surge: 2 });
  });

  it('never goes below no dice (the test then fails by itself, p. 105)', () => {
    expect(selfControlPool({ composure: 1, resolve: 2, willpower: 0 }).dice).toBe(0);
  });
});

describe('the Difficulty of a Self-Control test (#173)', () => {
  it("takes the Storyteller's number first, then the Hunger dice of a hunger frenzy", () => {
    expect(frenzyDifficulty({ type: 'rage', given: 2, hunger: 3 })).toEqual({
      difficulty: 2,
      curse: 0,
    });
    expect(frenzyDifficulty({ type: 'hunger', given: null, hunger: 3 })).toEqual({
      difficulty: 3,
      curse: 0,
    });
    expect(frenzyDifficulty({ type: 'hunger', given: 4, hunger: 3 })).toMatchObject({
      difficulty: 4,
    });
    expect(frenzyDifficulty({ type: 'hunger', given: null, hunger: 0 })).toBe('no-hunger');
    expect(frenzyDifficulty({ type: 'rage', given: null, hunger: 3 })).toBe('needed');
    expect(frenzyDifficulty({ type: 'fear', given: null, hunger: 3, tier: 'elder' })).toBe(
      'needed',
    );
  });

  // Player Packet p. 147: a clan frenzy is Difficulty 3 + generation modifier.
  it('works out a clan frenzy from the tier, unless the Storyteller gives a number', () => {
    const clan = (tier: 'neonate' | 'ancilla' | 'elder' | 'ghoul', given: number | null = null) =>
      frenzyDifficulty({ type: 'clan', given, hunger: 0, clan: 'toreador', tier });
    expect(clan('neonate')).toEqual({ difficulty: 4, curse: 0 });
    expect(clan('ancilla')).toEqual({ difficulty: 5, curse: 0 });
    expect(clan('elder')).toEqual({ difficulty: 6, curse: 0 });
    expect(clan('elder', 2)).toEqual({ difficulty: 2, curse: 0 });
    // No character: nothing to work it out from.
    expect(frenzyDifficulty({ type: 'clan', given: null, hunger: 0 })).toBe('needed');
  });

  // Player Packet p. 70, Boiling Passion: «the Difficulty increases by an amount equal to your
  // generation modifier», on every frenzy a Brujah resists.
  it('adds the generation modifier for a Brujah, to any frenzy and any Difficulty', () => {
    const brujah = (
      type: 'hunger' | 'rage' | 'fear' | 'clan',
      tier: 'duskborn' | 'neonate' | 'ancilla' | 'elder',
      given: number | null,
    ) => frenzyDifficulty({ type, given, hunger: 2, clan: 'brujah', tier });
    expect(brujah('rage', 'neonate', 2)).toEqual({ difficulty: 3, curse: 1 });
    expect(brujah('fear', 'ancilla', 3)).toEqual({ difficulty: 5, curse: 2 });
    expect(brujah('hunger', 'elder', null)).toEqual({ difficulty: 5, curse: 3 });
    // A clan frenzy: 3 + generation modifier, and the curse on top.
    expect(brujah('clan', 'ancilla', null)).toEqual({ difficulty: 7, curse: 2 });
    // A Duskborn of Brujah blood has the curse too (#173, Q1).
    expect(brujah('rage', 'duskborn', 2)).toEqual({ difficulty: 3, curse: 1 });
    // Other clans, and a roll with no character, are untouched.
    expect(
      frenzyDifficulty({ type: 'rage', given: 2, hunger: 0, clan: 'gangrel', tier: 'elder' }),
    ).toEqual({ difficulty: 2, curse: 0 });
  });
});
