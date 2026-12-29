// Spending XP (Player Packet ch. 2, "Advancement", pp. 64-66). Pure rules, no I/O.
// The sheet saved by the wizard stays as it was made; purchases are a list on top of it, and
// applyAdvances() works out the sheet as it is now. The panel and the server run the same code.

import { MERITS_BY_ID, PATHS } from './alpha2/background.js';
import { CLAN_TRAITS, CLAN_TRAITS_BY_ID } from './alpha2/clans.js';
import {
  ATTRIBUTE_NAMES,
  ATTRIBUTES,
  RESOURCE_INFO,
  RESOURCE_KINDS,
  SKILL_INFO,
  SKILLS,
  type Attribute,
  type ResourceKind,
  type Skill,
} from './alpha2/core.js';
import {
  DISCIPLINE_NAMES,
  DISCIPLINES,
  POWERS,
  POWERS_BY_ID,
  type Discipline,
} from './alpha2/disciplines.js';
import { unmet, type Reason } from './alpha2/prereq.js';
import { TIER_RULES } from './alpha2/tiers.js';
import { MERITS } from './alpha2/background.js';
import {
  attributeDots,
  clanSet,
  resourceKey,
  resourceTotals,
  skillDots,
  specialtySlots,
  type SheetDraft,
} from './creation.js';
import { CLAN_INFO } from './alpha2/clans.js';

/** What a purchase adds; `power` on a Discipline is the free power its new dot brings. */
export type Advance =
  | { kind: 'attribute'; id: Attribute }
  | { kind: 'skill'; id: Skill }
  | { kind: 'specialty'; skill: Skill; name: string }
  | { kind: 'merit'; id: string }
  | { kind: 'trait'; id: string }
  | { kind: 'discipline'; id: Discipline; power?: string }
  | { kind: 'power'; id: string }
  /**
   * One rank of Humanity, or of the sheet's Path (see rankName): only with the Storyteller's
   * word, after a risky act true to the precepts, and no violations marked (p. 127).
   */
  | { kind: 'humanity' }
  /**
   * One dot of a Resource from the downtime action «Acquire Resources» (Player Packet p. 113,
   * #176): a Resource the sheet has, or a new one at its first dot. Never bought: Resources don't
   * rise with XP (p. 65), so parseAdvance() refuses it and only the Resources routes write it, at
   * 0 XP, in the same log, where the Storyteller can undo it like a purchase.
   */
  | { kind: 'resource'; resource: ResourceKind; detail: string };

/** The most letters of a new Resource's subject («Contact: Mechanic»). */
export const MAX_RESOURCE_DETAIL = 60;

/**
 * The advance that adds one dot to the Resource `key` (resourceKey), written with `detail` when
 * it is that key's subject as the player typed it; undefined when `key` names no Resource type.
 */
export function resourceAdvance(key: string, detail?: string): Advance | undefined {
  const at = key.indexOf(':');
  const kind = key.slice(0, at) as ResourceKind;
  if (at < 0 || !RESOURCE_KINDS.includes(kind)) return undefined;
  const subject = key.slice(at + 1);
  const typed = detail?.trim();
  return {
    kind: 'resource',
    resource: kind,
    detail: typed !== undefined && typed.toLowerCase() === subject ? typed : subject,
  };
}

/**
 * The key of a Resource the character may gain at its first dot, from a type and a subject as
 * typed: every type but Wealth needs a subject, as at creation. Undefined when it isn't one.
 */
export function newResourceKey(kind: unknown, detail: unknown): string | undefined {
  if (typeof kind !== 'string' || !RESOURCE_KINDS.includes(kind as ResourceKind)) return undefined;
  if (typeof detail !== 'string') return undefined;
  const subject = detail.trim();
  // eslint-disable-next-line no-control-regex
  if (subject.length > MAX_RESOURCE_DETAIL || /[\u0000-\u001f\u007f]/.test(subject)) {
    return undefined;
  }
  if (kind !== 'wealth' && !subject) return undefined;
  return resourceKey(kind as ResourceKind, subject);
}

/** XP costs of the Experience Costs table (p. 65). Every dot costs the same. */
export const XP_COSTS = {
  attribute: 20,
  skill: 10,
  specialty: 5,
  merit: 8,
  traitOwn: 10,
  traitOther: 15,
  disciplineOwn: 15,
  disciplineOther: 20,
  power: 8,
  humanity: 20,
} as const;

export const MAX_SPECIALTY_LENGTH = 40;

const dotsOf = <K extends string>(rec: Partial<Record<K, number>>, k: K) => rec[k] ?? 0;

/** Out-of-clan Disciplines and traits need Vitae from someone who has them: the Storyteller says. */
const needsStoryteller = (d: SheetDraft, a: Advance): boolean => {
  if (a.kind === 'discipline') return !clanSet(d).includes(a.id);
  if (a.kind === 'trait') return CLAN_TRAITS_BY_ID.get(a.id)?.clan !== d.clan;
  return false;
};

/**
 * Specialties a Skill is owed and has not written yet: one at 1, 3 and 5 dots, one more when two
 * lifepaths feed it (`specialtySlots`), less the ones on the sheet. «You gain a specialty at 1,
 * 3, and 5 dots in a Skill» (Player Packet p. 29; «automatically», p. 39) holds for dots bought
 * with XP too (#175, the product owner's reading), and for a sheet that left some blank at
 * creation. Each stays on its own Skill until it is chosen; only the «additional» ones cost XP.
 */
export function freeSpecialties(d: SheetDraft, skill: Skill): number {
  const written = (d.specialties[skill] ?? []).filter((s) => s.trim()).length;
  return Math.max(0, specialtySlots(d, skill) - written);
}

/** The XP a purchase costs on sheet `d` (Experience Costs, p. 65); 0 for a specialty owed. */
export function costOf(d: SheetDraft, a: Advance): number {
  switch (a.kind) {
    case 'attribute':
      return XP_COSTS.attribute;
    case 'skill':
      return XP_COSTS.skill;
    case 'specialty':
      return freeSpecialties(d, a.skill) > 0 ? 0 : XP_COSTS.specialty;
    case 'merit':
      return XP_COSTS.merit;
    case 'trait':
      return needsStoryteller(d, a) ? XP_COSTS.traitOther : XP_COSTS.traitOwn;
    case 'discipline':
      return needsStoryteller(d, a) ? XP_COSTS.disciplineOther : XP_COSTS.disciplineOwn;
    case 'power':
      return XP_COSTS.power;
    case 'humanity':
      return XP_COSTS.humanity;
    case 'resource':
      return 0;
  }
}

/** Purchases the Storyteller must approve: Humanity, and Disciplines or traits outside the clan. */
export const needsApproval = (d: SheetDraft, a: Advance): boolean =>
  a.kind === 'humanity' || needsStoryteller(d, a);

/** Why `a` can't be bought or even asked for: its reasons without the Storyteller's approval. */
export const blockers = (d: SheetDraft, a: Advance): Reason[] =>
  advanceReasons(d, a).filter((r) => r.kind !== 'storyteller');

const subject = (d: SheetDraft) => ({
  tier: d.tier,
  dots: d.disciplines,
  curse: d.clan ? CLAN_INFO[d.clan].curse : undefined,
});

/**
 * Powers of a Discipline the character can learn with `dots` dots in it: any it doesn't know yet,
 * «of a dot rank equal to your dots in that Discipline or lower» (Player Packet p. 64). The same
 * limit holds for the free power a new dot brings («one power of that dot rank or lower», p. 65:
 * pass the dots after the purchase) and for an additional power bought with XP (the dots now).
 * Creation's one power per dot (p. 44, `ranksFit`) is not a limit here: «You can have more powers
 * than you have dots in a Discipline» (p. 148).
 */
export function learnablePowers(d: SheetDraft, disc: Discipline, dots: number): string[] {
  return POWERS.filter(
    (p) => p.discipline === disc && !d.powers.includes(p.id) && p.rank <= dots,
  ).map((p) => p.id);
}

/**
 * Why `a` can't be bought on sheet `d` (the sheet as it is now); empty when it can.
 * `storyteller` means the rules ask for the Storyteller's word (not handled yet: the panel
 * keeps those closed).
 */
export function advanceReasons(d: SheetDraft, a: Advance): Reason[] {
  // In play, Attributes and Skills share the tier's maximum (creation caps Skills lower).
  const max = TIER_RULES[d.tier].maxDots;
  switch (a.kind) {
    case 'attribute':
      return ATTRIBUTES.includes(a.id) && attributeDots(d, a.id) < max ? [] : [{ kind: 'budget' }];
    case 'skill':
      return SKILLS.includes(a.id) && skillDots(d, a.id) < max ? [] : [{ kind: 'budget' }];
    case 'specialty': {
      const name = a.name.trim();
      const known = (d.specialties[a.skill] ?? []).map((s) => s.toLowerCase());
      return SKILLS.includes(a.skill) &&
        skillDots(d, a.skill) >= 1 &&
        name.length > 0 &&
        name.length <= MAX_SPECIALTY_LENGTH &&
        !known.includes(name.toLowerCase())
        ? []
        : [{ kind: 'budget' }];
    }
    case 'merit': {
      const merit = MERITS_BY_ID.get(a.id);
      if (!merit) return [{ kind: 'incomplete' }];
      if (d.merits.includes(a.id)) return [{ kind: 'taken' }];
      return unmet(merit.prereq, subject(d));
    }
    case 'trait': {
      const trait = CLAN_TRAITS_BY_ID.get(a.id);
      if (!trait) return [{ kind: 'incomplete' }];
      if (d.clanTraits.includes(a.id)) return [{ kind: 'taken' }];
      const reasons = unmet(trait.prereq, subject(d));
      return needsStoryteller(d, a) ? [...reasons, { kind: 'storyteller' }] : reasons;
    }
    case 'discipline': {
      if (!DISCIPLINES.includes(a.id)) return [{ kind: 'incomplete' }];
      const dots = dotsOf(d.disciplines, a.id);
      if (dots >= TIER_RULES[d.tier].maxDiscipline) return [{ kind: 'budget' }];
      // The new dot brings one power of that rank or lower; required when one is on offer.
      const offer = learnablePowers(d, a.id, dots + 1);
      const reasons: Reason[] =
        a.power === undefined
          ? offer.length
            ? [{ kind: 'incomplete' }]
            : []
          : offer.includes(a.power)
            ? []
            : [{ kind: 'rank', rank: dots + 1, dots: dots + 1 }];
      return needsStoryteller(d, a) ? [...reasons, { kind: 'storyteller' }] : reasons;
    }
    case 'humanity':
      return [{ kind: 'storyteller' }];
    case 'resource':
      // No Resource above the tier's maximum (p. 22), also when the log is replayed.
      return RESOURCE_KINDS.includes(a.resource) &&
        (resourceTotals(d).get(resourceKey(a.resource, a.detail)) ?? 0) < max
        ? []
        : [{ kind: 'budget' }];
    case 'power': {
      const power = POWERS_BY_ID.get(a.id);
      if (!power) return [{ kind: 'incomplete' }];
      const dots = dotsOf(d.disciplines, power.discipline);
      if (d.powers.includes(a.id)) return [{ kind: 'taken' }];
      // Only «from a Discipline you know» (p. 64): with no dots, no rank fits. Not 'incomplete',
      // which the shop reads as «one more choice to make» and would list.
      return learnablePowers(d, power.discipline, dots).includes(a.id)
        ? []
        : [{ kind: 'rank', rank: power.rank, dots }];
    }
  }
}

/**
 * Whether the purchase at `index` can be undone without breaking a later one (a power bought
 * on a Discipline dot, a Skill dot behind a specialty). Replays the rest from the creation sheet:
 * a later purchase must still be allowed, and must not cost more than it did with this one in
 * place, which is how a Skill dot keeps the free specialty it brought (#175).
 */
export function canUndo(base: SheetDraft, advances: readonly Advance[], index: number): boolean {
  let sheet = base;
  let withIt = base;
  for (const [i, a] of advances.entries()) {
    if (i !== index) {
      if (blockers(sheet, a).length) return false;
      if (i > index && costOf(sheet, a) > costOf(withIt, a)) return false;
      sheet = applyAdvance(sheet, a);
    }
    withIt = applyAdvance(withIt, a);
  }
  return true;
}

/** The sheet with one purchase added. Does not check the rules: see advanceReasons(). */
export function applyAdvance(d: SheetDraft, a: Advance): SheetDraft {
  const next: SheetDraft = {
    ...d,
    attributes: { ...d.attributes },
    extraSkills: { ...d.extraSkills },
    extraResources: [...d.extraResources],
    specialties: { ...d.specialties },
    disciplines: { ...d.disciplines },
    powers: [...d.powers],
    clanTraits: [...d.clanTraits],
    merits: [...d.merits],
  };
  switch (a.kind) {
    case 'attribute':
      next.attributes[a.id] = attributeDots(d, a.id) + 1;
      break;
    case 'skill':
      next.extraSkills[a.id] = dotsOf(d.extraSkills, a.id) + 1;
      break;
    case 'specialty':
      next.specialties[a.skill] = [...(d.specialties[a.skill] ?? []), a.name.trim()];
      break;
    case 'merit':
      next.merits.push(a.id);
      break;
    case 'trait':
      next.clanTraits.push(a.id);
      break;
    case 'discipline':
      next.disciplines[a.id] = dotsOf(d.disciplines, a.id) + 1;
      if (a.power) next.powers.push(a.power);
      break;
    case 'power':
      next.powers.push(a.id);
      break;
    case 'humanity':
      // Humanity (or the Path) lives on the tracker, not on the sheet.
      break;
    case 'resource':
      // One more dot on that Resource: resourceTotals() sums the picks of one type and subject.
      next.extraResources.push({ kind: a.resource, detail: a.detail, dots: 1 });
      break;
  }
  return next;
}

/** The sheet as it is now: the one from creation plus every purchase, in order. */
export const applyAdvances = (d: SheetDraft, advances: readonly Advance[]): SheetDraft =>
  advances.reduce(applyAdvance, d);

/**
 * The name of the character's one moral rank: the sheet's Path when it follows one, else
 * Humanity. The Humanity rules apply to Paths (Player Packet p. 125) and a character keeps one
 * rank on one tracker (p. 128), so a `humanity` purchase raises the Path (#162). Path names stay
 * English in every language (D-04). An id the packet doesn't know reads as Humanity, like the
 * «Tracciati» card.
 */
export const rankName = (d: Pick<SheetDraft, 'path'>): string =>
  PATHS.find((p) => p.id === d.path)?.name ?? 'Humanity';

/** What an XP request asks for, as the Storyteller reads it before answering (#138). */
export interface RequestSubject {
  /** The trait's name: a game term, English in every language (D-04). */
  trait: string;
  /** The dots or rank now and after the purchase; absent for what is bought once. */
  from?: number;
  to?: number;
  /** The power a new Discipline dot brings with it. */
  power?: string;
  /** Out of the clan: the reason a Discipline or a clan trait waits for the Storyteller. */
  outOfClan: boolean;
}

/**
 * The trait a request raises on sheet `d` (the sheet as it is now), from and to, like the
 * sheet's own shop. `humanity` is the character's rank: Humanity (or the Path) lives on the
 * trackers.
 */
export function requestSubject(d: SheetDraft, a: Advance, humanity: number): RequestSubject {
  const outOfClan = needsStoryteller(d, a);
  const step = (from: number) => ({ from, to: from + 1 });
  switch (a.kind) {
    case 'humanity':
      return { trait: rankName(d), ...step(humanity), outOfClan };
    case 'discipline': {
      const power = a.power === undefined ? undefined : POWERS_BY_ID.get(a.power)?.name;
      return {
        trait: DISCIPLINE_NAMES[a.id] ?? a.id,
        ...step(dotsOf(d.disciplines, a.id)),
        ...(power ? { power } : {}),
        outOfClan,
      };
    }
    case 'attribute':
      return { trait: ATTRIBUTE_NAMES[a.id] ?? a.id, ...step(attributeDots(d, a.id)), outOfClan };
    case 'skill':
      return { trait: SKILL_INFO[a.id]?.name ?? a.id, ...step(skillDots(d, a.id)), outOfClan };
    case 'specialty':
      return { trait: `${SKILL_INFO[a.skill]?.name ?? a.skill}: ${a.name}`, outOfClan };
    case 'merit':
      return { trait: MERITS_BY_ID.get(a.id)?.name ?? a.id, outOfClan };
    case 'trait':
      return { trait: CLAN_TRAITS_BY_ID.get(a.id)?.name ?? a.id, outOfClan };
    case 'power':
      return { trait: POWERS_BY_ID.get(a.id)?.name ?? a.id, outOfClan };
    case 'resource': {
      const name = RESOURCE_INFO[a.resource]?.name ?? a.resource;
      const from = resourceTotals(d).get(resourceKey(a.resource, a.detail)) ?? 0;
      return { trait: a.detail ? `${name}: ${a.detail}` : name, ...step(from), outOfClan };
    }
  }
}

/** Every non-specialty purchase on offer, with its cost and what is in the way. */
export function advanceOptions(
  d: SheetDraft,
): { advance: Advance; cost: number; reasons: Reason[] }[] {
  const candidates: Advance[] = [
    ...ATTRIBUTES.map((id): Advance => ({ kind: 'attribute', id })),
    ...SKILLS.map((id): Advance => ({ kind: 'skill', id })),
    ...MERITS.map((m): Advance => ({ kind: 'merit', id: m.id })),
    ...CLAN_TRAITS.map((t): Advance => ({ kind: 'trait', id: t.id })),
    ...DISCIPLINES.map((id): Advance => ({ kind: 'discipline', id })),
    ...POWERS.map((p): Advance => ({ kind: 'power', id: p.id })),
    { kind: 'humanity' },
  ];
  return candidates.map((advance) => ({
    advance,
    cost: costOf(d, advance),
    reasons: advanceReasons(d, advance),
  }));
}

/**
 * Parses a purchase from untrusted JSON; undefined when it isn't one. A `resource` advance is not
 * a purchase and is refused here: only «Acquire Resources» writes it (#176).
 */
export function parseAdvance(v: unknown): Advance | undefined {
  if (typeof v !== 'object' || v === null) return undefined;
  const o = v as Record<string, unknown>;
  const str = (x: unknown) => (typeof x === 'string' ? x : undefined);
  switch (o.kind) {
    case 'attribute':
      return ATTRIBUTES.includes(o.id as Attribute)
        ? { kind: 'attribute', id: o.id as Attribute }
        : undefined;
    case 'skill':
      return SKILLS.includes(o.id as Skill) ? { kind: 'skill', id: o.id as Skill } : undefined;
    case 'specialty': {
      const name = str(o.name)?.trim();
      return SKILLS.includes(o.skill as Skill) && name
        ? { kind: 'specialty', skill: o.skill as Skill, name: name.slice(0, MAX_SPECIALTY_LENGTH) }
        : undefined;
    }
    case 'merit':
      return typeof o.id === 'string' && MERITS_BY_ID.has(o.id)
        ? { kind: 'merit', id: o.id }
        : undefined;
    case 'trait':
      return typeof o.id === 'string' && CLAN_TRAITS_BY_ID.has(o.id)
        ? { kind: 'trait', id: o.id }
        : undefined;
    case 'discipline': {
      if (!DISCIPLINES.includes(o.id as Discipline)) return undefined;
      const power = str(o.power);
      if (power !== undefined && !POWERS_BY_ID.has(power)) return undefined;
      return power === undefined
        ? { kind: 'discipline', id: o.id as Discipline }
        : { kind: 'discipline', id: o.id as Discipline, power };
    }
    case 'humanity':
      return { kind: 'humanity' };
    case 'power':
      return typeof o.id === 'string' && POWERS_BY_ID.has(o.id)
        ? { kind: 'power', id: o.id }
        : undefined;
  }
  return undefined;
}
