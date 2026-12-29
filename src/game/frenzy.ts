// Resisting frenzy (Player Packet ch. 5, "Frenzy", pp. 144-147): the Self-Control test's pool and
// its Difficulty. Pure rules, no I/O: /elder frenzy and the panel read the character and call these.

import { ATTRIBUTE_NAMES, type Attribute } from './alpha2/core.js';
import { generationModifier, type Clan, type Tier } from './character.js';
import {
  IMPAIRMENT,
  impairedCategories,
  isImpaired,
  type ImpairKey,
  type SheetPool,
  type Surges,
} from './sheetPool.js';

export const FRENZY_TYPES = ['hunger', 'rage', 'fear', 'clan'] as const;
export type FrenzyType = (typeof FRENZY_TYPES)[number];

/** Frenzy types are game terms: the same in every language (D-04). */
export const FRENZY_NAMES: Record<FrenzyType, string> = {
  hunger: 'Hunger Frenzy',
  rage: 'Rage Frenzy',
  fear: 'Fear Frenzy',
  clan: 'Clan Frenzy',
};

/** A clan frenzy's Difficulty before the generation modifier (p. 147). */
export const CLAN_FRENZY_BASE = 3;

/** The Brujah curse (p. 70), a game term: the name of its note on the roll. */
export const BOILING_PASSION = 'Boiling Passion';

/** The two Attributes of the Self-Control test (p. 144). */
const SELF_CONTROL: readonly Attribute[] = ['composure', 'resolve'];

/**
 * COMPOSURE + RESOLVE as a character rolls it now, before the player's bonus and the Humanity
 * cap: an active Blood Surge on either adds its dots (p. 147), and each of the two that is
 * Impaired takes 2 dice away (p. 105). At 0 Willpower both are, Social and Mental (p. 104); the
 * Storyteller's Impairment on a group or on one Attribute counts once per Attribute.
 */
export function selfControlPool(input: {
  composure: number;
  resolve: number;
  willpower: number;
  surges?: Surges;
  impairments?: readonly ImpairKey[];
}): Pick<SheetPool, 'dice' | 'parts' | 'impairment' | 'impaired'> {
  const surges = input.surges ?? {};
  // Health at 0 Impairs the Physical Attributes only: neither of these two.
  const empty = impairedCategories({ health: 1, willpower: input.willpower });
  const parts = SELF_CONTROL.map((a) => ({
    label: ATTRIBUTE_NAMES[a],
    dots: a === 'composure' ? input.composure : input.resolve,
    ...(surges[`attr:${a}`] ? { surge: surges[`attr:${a}`] } : {}),
  }));
  const impaired = SELF_CONTROL.filter((a) => isImpaired(a, empty, input.impairments ?? []));
  const impairment = impaired.length * IMPAIRMENT;
  const raw = parts.reduce((n, p) => n + p.dots + (p.surge ?? 0), 0);
  return { dice: Math.max(0, raw - impairment), parts, impairment, impaired };
}

export interface FrenzyDifficulty {
  /** What the test is rolled against. */
  difficulty: number;
  /** Dice added by the Brujah curse, already in `difficulty`; 0 for everyone else. */
  curse: number;
}

/**
 * The Difficulty of a Self-Control test. The Storyteller's number wins; without one, a hunger
 * frenzy uses the Hunger dice (p. 145) and a clan frenzy 3 + the generation modifier of a known
 * tier (p. 147). Rage and fear always come from the Storyteller (their tables, p. 146).
 * A Brujah adds the generation modifier to whatever that is (Boiling Passion, p. 70: «When you
 * attempt to resist a frenzy, the Difficulty increases by an amount equal to your generation
 * modifier»), a Duskborn of Brujah blood included (#173, the product owner's answer).
 * 'no-hunger': a hunger frenzy with no Hunger dice and no number; 'needed': the Storyteller's.
 */
export function frenzyDifficulty(input: {
  type: FrenzyType;
  given: number | null;
  hunger: number;
  clan?: Clan;
  tier?: Tier;
}): FrenzyDifficulty | 'no-hunger' | 'needed' {
  const { type, given, hunger, clan, tier } = input;
  let base = given;
  if (base === null) {
    if (type === 'hunger') {
      if (hunger < 1) return 'no-hunger';
      base = hunger;
    } else if (type === 'clan' && tier) {
      base = CLAN_FRENZY_BASE + generationModifier(tier);
    } else return 'needed';
  }
  const curse = clan === 'brujah' && tier ? generationModifier(tier) : 0;
  return { difficulty: base + curse, curse };
}
