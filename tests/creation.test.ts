import { brujah } from './fixtures/sheets.js';
import { describe, expect, it } from 'vitest';
import { LIFEPATHS, MERITS, SIRES } from '../src/game/alpha2/background.js';
import { ALPHA2_CLANS, CLAN_INFO, CLAN_TRAITS } from '../src/game/alpha2/clans.js';
import { DISCIPLINES, POWERS } from '../src/game/alpha2/disciplines.js';
import { unmet } from '../src/game/alpha2/prereq.js';
import { TIER_RULES } from '../src/game/alpha2/tiers.js';
import { parseDraft } from '../src/game/draft.js';
import {
  clanOptions,
  coterieHavenDots,
  lifepathOf,
  clanTraitOptions,
  disciplineRoom,
  emptyDraft,
  evaluate,
  lifepathOptions,
  meritOptions,
  moveSireDot,
  withSireDot,
  powerOptions,
  ranksFit,
  resourceLabels,
  resourceTotals,
  specialtySlots,
  trackerValues,
  type SheetDraft,
} from '../src/game/creation.js';

const codes = (d: SheetDraft, severity?: string) =>
  evaluate(d)
    .issues.filter((i) => !severity || i.severity === severity)
    .map((i) => i.code);

describe('catalogue', () => {
  it('has 8 powers per Discipline (3/3/2 by rank), none for Blood Sorcery and Necromancy', () => {
    for (const disc of DISCIPLINES) {
      const ranks = POWERS.filter((p) => p.discipline === disc).map((p) => p.rank);
      if (disc === 'bloodsorcery' || disc === 'necromancy') expect(ranks).toEqual([]);
      else expect([1, 2, 3].map((r) => ranks.filter((x) => x === r).length)).toEqual([3, 3, 2]);
    }
    expect(new Set(POWERS.map((p) => p.id)).size).toBe(POWERS.length);
  });

  it('has five Neonate and three Ancilla traits for each of the 8 complete clans', () => {
    const complete = ALPHA2_CLANS.filter((c) => CLAN_INFO[c].complete);
    expect(complete).toEqual([
      'brujah',
      'gangrel',
      'lasombra',
      'ministry',
      'nosferatu',
      'toreador',
      'tzimisce',
      'ventrue',
    ]);
    for (const clan of complete) {
      const tiers = CLAN_TRAITS.filter((t) => t.clan === clan).map((t) => t.prereq.minTier);
      expect(tiers.filter((t) => t === 'neonate')).toHaveLength(5);
      expect(tiers.filter((t) => t === 'ancilla')).toHaveLength(3);
    }
    expect(new Set(CLAN_TRAITS.map((t) => t.id)).size).toBe(CLAN_TRAITS.length);
  });

  it('gives every lifepath 5 Skills and 3 Resources, and every sire three Disciplines', () => {
    expect(LIFEPATHS).toHaveLength(32);
    for (const lp of LIFEPATHS) {
      expect(lp.skills).toHaveLength(5);
      expect(lp.resources).toHaveLength(3);
    }
    for (const s of SIRES) expect(s.disciplines).toHaveLength(s.id === 'brood-child' ? 0 : 3);
    expect(SIRES.find((s) => s.id === 'feral')?.disciplines).toEqual([
      'animalism',
      'celerity',
      'potence',
    ]);
    expect(MERITS).toHaveLength(23);
  });

  it('matches the Dot Distribution table', () => {
    expect(TIER_RULES.neonate).toMatchObject({
      lifepaths: 2,
      attributes: [7, 5, 3],
      clanDisciplineDots: 3,
      powers: 4,
      merits: 1,
      clanTraits: 2,
      extraSkills: 8,
      extraResources: 3,
    });
    expect(TIER_RULES.elder).toMatchObject({
      lifepaths: 4,
      attributes: [9, 7, 5],
      clanDisciplineDots: 7,
      extraDisciplineDots: 2,
      powers: 10,
    });
  });
});

describe('evaluate', () => {
  it('accepts a complete neonate built by the rules', () => {
    const ev = evaluate(brujah());
    expect(ev.issues.filter((i) => i.severity !== 'hint')).toEqual([]);
    expect(ev.complete).toBe(true);
    expect(ev.derived).toEqual({
      generationModifier: 1,
      health: 8,
      vitae: 10,
      willpower: 5,
      humanity: 6,
    });
    expect(trackerValues(brujah())).toEqual({
      tier: 'neonate',
      stamina: 3,
      composure: 3,
      resolve: 2,
      humanity: 6,
    });
  });

  it('lists what is still to do on an empty draft', () => {
    const todo = codes(emptyDraft('neonate'), 'todo');
    expect(todo).toEqual(
      expect.arrayContaining([
        'clan-missing',
        'sire-missing',
        'lifepaths-missing',
        'priority-missing',
        'name-missing',
        'flaws-missing',
      ]),
    );
    expect(evaluate(emptyDraft('neonate')).complete).toBe(false);
  });

  it('refuses incomplete clans and asks Tzimisce for its third Discipline', () => {
    expect(codes({ ...brujah(), clan: 'tremere' })).toContain('clan-incomplete');
    expect(codes({ ...brujah(), clan: 'tzimisce' })).toContain('clan-choice-missing');
  });

  it('keeps sire Disciplines to the sire’s list', () => {
    expect(codes({ ...brujah(), sireDiscipline: 'auspex' })).toContain(
      'sire-discipline-not-allowed',
    );
  });

  it('keeps lifepaths within the tier', () => {
    const d = brujah();
    d.lifepaths[1] = {
      id: 'sheriff',
      skills: { awareness: 2, investigation: 2, survival: 1 },
      resources: [1, 1, 1],
    };
    expect(codes(d)).toContain('lifepath-tier');
    expect(lifepathOptions(emptyDraft('neonate')).filter((o) => o.available)).toHaveLength(26);
    expect(lifepathOptions(emptyDraft('ancilla')).filter((o) => o.available)).toHaveLength(32);
  });

  it('puts lifepath dots only in that lifepath’s Skills, at most 5', () => {
    const d = brujah();
    d.lifepaths[0]!.skills = { athletics: 2, fighting: 2, subterfuge: 1, knowledge: 1 };
    expect(codes(d)).toEqual(
      expect.arrayContaining(['skill-not-in-lifepath', 'lifepath-skills-over']),
    );
  });

  it('caps Skills at 3 for neonates', () => {
    const d = brujah();
    d.extraSkills = { athletics: 2, persuasion: 3, sabotage: 2, survival: 1 };
    expect(evaluate(d).issues).toContainEqual(
      expect.objectContaining({ code: 'skill-max', target: 'athletics', value: 4, limit: 3 }),
    );
  });

  it('spends Attribute dots by priority, on top of the free dot', () => {
    const d = { ...brujah(), attributePriority: ['mental', 'social', 'physical'] as const };
    expect(codes(d)).toEqual(expect.arrayContaining(['attributes-over', 'attributes-left']));
    expect(codes({ ...brujah(), attributes: { ...brujah().attributes, strength: 6 } })).toContain(
      'attribute-max',
    );
  });

  it('lets only ancillae and elders buy Disciplines outside the clan', () => {
    const neonate = {
      ...brujah(),
      disciplines: { celerity: 1, potence: 1, presence: 1, auspex: 1 },
      powers: ['rapid-reflexes', 'bull-rush', 'awe', 'analyze'],
    };
    expect(codes(neonate)).toContain('out-of-clan');
    const ancilla = { ...neonate, tier: 'ancilla' as const };
    expect(codes(ancilla)).not.toContain('out-of-clan');
    expect(evaluate(ancilla).pools.outOfClan).toEqual({ spent: 1, budget: 1 });
  });

  it('caps a Discipline at the starting limit', () => {
    const d = { ...brujah(), disciplines: { potence: 4, presence: 1 } };
    expect(codes(d)).toContain('discipline-max');
  });

  it('checks powers against the dots of their Discipline', () => {
    expect(ranksFit([1, 1, 3], 3)).toBe(true);
    expect(ranksFit([1, 2, 2], 3)).toBe(true);
    expect(ranksFit([2, 2, 2], 3)).toBe(false);
    expect(ranksFit([2], 1)).toBe(false);
    expect(ranksFit([2], 2)).toBe(true);
    const d = { ...brujah(), powers: ['rapid-reflexes', 'bone-breaker', 'earthshock', 'awe'] };
    expect(codes(d)).toContain('powers-rank');
  });

  it('enforces trait and merit prerequisites', () => {
    const d = {
      ...brujah(),
      clanTraits: ['spark-of-rage', 'combat-reflexes'],
      merits: ['prowess'],
    };
    d.disciplines = { celerity: 2, potence: 1, presence: 1 };
    d.powers = ['rapid-reflexes', 'blink', 'bull-rush', 'awe'];
    const issues = evaluate(d)
      .issues.filter((i) => i.code === 'prereq')
      .map((i) => i.target);
    expect(issues).toEqual(['combat-reflexes', 'prowess']);
    expect(codes({ ...brujah(), clanTraits: ['obedience', 'wrestler'] })).toContain('other-clan');
  });

  it('allows one specialty more when two lifepaths feed the same Skill', () => {
    const d = brujah();
    d.lifepaths[1] = {
      id: 'conniver',
      skills: { awareness: 2, subterfuge: 2, sabotage: 1 },
      resources: [1, 1, 1],
    };
    expect(specialtySlots(d, 'subterfuge')).toBe(3);
    expect(specialtySlots(d, 'fighting')).toBe(1);
    expect(specialtySlots(d, 'medicine')).toBe(1);
    expect(specialtySlots(d, 'craft')).toBe(0);
  });

  it('lets a young neonate take one lifepath with 9 Skill and 5 Resource dots', () => {
    const d = { ...brujah(), young: true };
    d.lifepaths = [
      {
        id: 'criminal',
        skills: { athletics: 3, fighting: 3, subterfuge: 3 },
        resources: [2, 2, 1],
      },
    ];
    const ev = evaluate(d);
    expect(ev.pools.lifepathSkills).toEqual([{ spent: 9, budget: 9 }]);
    expect(ev.pools.lifepathResources).toEqual([{ spent: 5, budget: 5 }]);
    expect(codes(d)).not.toContain('lifepaths-missing');
    expect(codes({ ...d, tier: 'ancilla' })).toContain('young-not-allowed');
  });

  it('adds up the same Resource from two sources', () => {
    const d = brujah();
    const totals = resourceTotals(d);
    expect(totals.get('mask:')).toBe(2);
    d.extraResources = [{ kind: 'mask', detail: '', dots: 3 }];
    d.lifepaths[0]!.resources = [1, 1, 1];
    d.lifepaths[1]!.resources = [0, 0, 3];
    expect(codes(d)).toContain('resource-max');
  });

  it('names each Resource as the sheet writes it, by its key (#158)', () => {
    const d = brujah();
    d.extraResources = [{ kind: 'haven', detail: 'squat', dots: 1 }];
    const labels = resourceLabels(d);
    expect(labels.get('wealth:')).toBe('Wealth');
    expect(labels.get('contact:fence')).toBe('Contact: Fence');
    expect([...labels.keys()]).toEqual([...resourceTotals(d).keys()]);
  });

  it('raises a lifepath Resource with extra dots', () => {
    const d = brujah();
    const before = resourceTotals(d).get('mask:') ?? 0;
    d.extraResources = [{ kind: 'mask', detail: '', dots: 3 }];
    expect(resourceTotals(d).get('mask:')).toBe(before + 3);
    expect(codes(d)).not.toContain('extra-resources-left');
    expect(codes(d)).not.toContain('resource-detail-missing');
  });

  it('keeps the coterie haven apart from the character’s own Resources', () => {
    const d = brujah();
    d.extraResources = [{ kind: 'haven', detail: '', dots: 3, coterie: true }];
    expect(coterieHavenDots(d)).toBe(3);
    expect([...resourceTotals(d).keys()]).not.toContain('haven:');
    // A coterie haven needs no name, and still spends the extra dots.
    expect(codes(d)).not.toContain('resource-detail-missing');
    expect(codes(d)).not.toContain('extra-resources-left');
    // Only a Haven can be shared.
    const parsed = parseDraft({
      ...d,
      extraResources: [{ kind: 'vehicle', dots: 1, coterie: true }],
    });
    expect(parsed?.extraResources[0]?.coterie).toBeUndefined();
    expect(parseDraft(d)?.extraResources[0]?.coterie).toBe(true);
  });

  it('accepts a lifepath the player writes, with the Storyteller’s approval', () => {
    const d = brujah();
    d.lifepaths[1] = {
      id: 'custom-1',
      custom: {
        name: 'Gondoliere',
        description: 'Portavi turisti e segreti per i canali.',
        group: 'mortal',
        skills: ['awareness', 'investigation', 'athletics', 'persuasion', 'shooting'],
        resources: [{ kind: 'vehicle', detail: 'Gondola' }, { kind: 'contact' }, { kind: 'mask' }],
      },
      skills: { awareness: 2, investigation: 2, shooting: 1 },
      resources: [1, 1, 1],
    };
    const ev = evaluate(d);
    expect(ev.issues.filter((i) => i.severity !== 'hint')).toEqual([]);
    expect(ev.complete).toBe(true);
    expect(ev.approvals).toContainEqual({ code: 'custom-lifepath', target: 'Gondoliere' });
    expect(lifepathOf(d.lifepaths[1]!)?.skills.map((s) => s.skill)).toContain('shooting');

    // Four Skills, or a Skill outside the lifepath, are not enough.
    const short = structuredClone(d);
    short.lifepaths[1]!.custom!.skills.pop();
    expect(codes(short)).toContain('custom-lifepath-incomplete');
    expect(codes(short)).toContain('skill-not-in-lifepath');
    // A custom lifepath follows the tier rules like any other.
    const old = structuredClone(d);
    old.lifepaths[1]!.custom!.group = 'ancilla';
    expect(codes(old)).toContain('lifepath-tier');
  });

  it('cleans a custom lifepath from the browser', () => {
    const parsed = parseDraft({
      ...brujah(),
      lifepaths: [
        {
          id: 'custom-2',
          custom: {
            name: 'X'.repeat(200),
            group: 'elder',
            skills: ['awareness', 'awareness', 'flying', 'knowledge'],
            resources: [{ kind: 'castle' }, { kind: 'haven', detail: ' Cripta ' }],
          },
          skills: { awareness: 2, fighting: 3 },
          resources: [2, 9],
        },
        { id: 'not-a-lifepath', skills: {}, resources: [] },
      ],
    });
    expect(parsed?.lifepaths).toHaveLength(1);
    const pick = parsed!.lifepaths[0]!;
    expect(pick.custom).toEqual({
      name: 'X'.repeat(80),
      description: '',
      group: 'mortal',
      skills: ['awareness', 'knowledge'],
      resources: [{ kind: 'haven', detail: 'Cripta' }],
    });
    expect(pick.skills).toEqual({ awareness: 2 });
    expect(pick.resources).toEqual([2]);
  });

  it('flags choices that need the Storyteller', () => {
    const d = {
      ...brujah(),
      sire: 'brood-child',
      sireDiscipline: 'presence' as const,
      path: 'beast',
    };
    expect(evaluate(d).approvals.map((a) => a.code)).toEqual(['brood-child', 'path']);
    expect(codes(d)).toContain('broodmate-missing');
  });

  it('needs one flaw per generation modifier', () => {
    expect(codes({ ...brujah(), tier: 'elder', flaws: [] })).toContain('flaws-missing');
  });
});

describe('options', () => {
  it('opens only the eight complete clans', () => {
    expect(clanOptions().filter((o) => o.available)).toHaveLength(8);
    expect(clanOptions().find((o) => o.id === 'malkavian')?.reasons).toEqual([
      { kind: 'incomplete' },
    ]);
  });

  it('explains why a trait or merit is locked', () => {
    const d = { ...emptyDraft('neonate'), clan: 'ventrue' as const, disciplines: { presence: 1 } };
    const traits = Object.fromEntries(clanTraitOptions(d).map((o) => [o.id, o]));
    expect(traits['unwavering-devotion']!.available).toBe(true);
    expect(traits['obedience']!.reasons).toEqual([
      { kind: 'dots', anyOf: [{ discipline: 'dominate', dots: 1 }] },
    ]);
    expect(traits['commanding-leader']!.reasons[0]).toEqual({ kind: 'tier', min: 'ancilla' });
    expect(traits['rarefied-smell']!.available).toBe(true);
    const merits = Object.fromEntries(meritOptions(d).map((o) => [o.id, o]));
    expect(merits['enchanting-presence']!.reasons).toEqual([
      { kind: 'dots', anyOf: [{ discipline: 'presence', dots: 2 }] },
    ]);
    expect(unmet({ creatures: ['vampire'] }, { tier: 'duskborn', dots: {} })).toEqual([
      { kind: 'creature', allowed: ['vampire'] },
    ]);
  });

  it('locks merits once the budget is spent', () => {
    const locked = meritOptions(brujah()).filter((o) => o.reasons.some((r) => r.kind === 'budget'));
    expect(locked.length).toBeGreaterThan(0);
    expect(meritOptions(brujah()).find((o) => o.id === 'might')?.available).toBe(true);
  });

  it('offers powers up to the dots in the Discipline', () => {
    const d = { ...brujah(), powers: ['rapid-reflexes', 'awe'] };
    const potence = Object.fromEntries(powerOptions(d, 'potence').map((o) => [o.id, o]));
    expect(potence['bull-rush']!.available).toBe(true);
    expect(potence['bone-breaker']!.available).toBe(true);
    expect(potence['strike-true']!.reasons).toEqual([{ kind: 'rank', rank: 3, dots: 2 }]);
    const two = { ...d, powers: [...d.powers, 'bone-breaker'] };
    expect(
      Object.fromEntries(powerOptions(two, 'potence').map((o) => [o.id, o]))['earthshock']!.reasons,
    ).toEqual([{ kind: 'budget' }]);
  });

  it('shows how far each Discipline can still grow', () => {
    const d = { ...brujah(), disciplines: { presence: 1 } };
    const room = Object.fromEntries(disciplineRoom(d).map((r) => [r.discipline, r]));
    expect(room.potence).toMatchObject({ inClan: true, dots: 0, max: 3 });
    expect(room.presence).toMatchObject({ dots: 1, max: 3 });
    expect(room.auspex).toBeUndefined();
  });
});

// #144, Player Packet pp. 26 and 36: the sire's dot is already gained in Step 3, in or out of clan.
describe('the sire’s Discipline', () => {
  /** A neonate Brujah whose Cruel Sire gave Dominate, before the Disciplines step. */
  const cruel = (): SheetDraft => ({
    ...brujah(),
    sire: 'cruel',
    sireDiscipline: 'dominate',
    disciplines: {},
    powers: [],
  });
  const roomOf = (d: SheetDraft) =>
    Object.fromEntries(disciplineRoom(d).map((r) => [r.discipline, r]));

  it('starts with its dot out of clan: no + needed, its powers open, no clan dot spent', () => {
    const d = cruel();
    expect(codes(d)).not.toContain('sire-dot-missing');
    expect(roomOf(d).dominate).toMatchObject({ inClan: false, dots: 1, min: 1 });
    const ev = evaluate(d);
    expect(ev.pools.disciplines).toEqual({ spent: 0, budget: 3 });
    expect(ev.pools.outOfClan).toEqual({ spent: 0, budget: 0 });
    expect(ev.issues).toContainEqual(
      expect.objectContaining({ code: 'powers-missing', target: 'dominate', limit: 1 }),
    );
    const dominate = powerOptions(d, 'dominate').filter((o) => o.available);
    expect(dominate.length).toBe(3);
    // The player buys nothing out of clan as a neonate: the + stays off.
    expect(roomOf(d).dominate!.max).toBe(1);
  });

  it('starts with its dot in clan too, on top of the clan dots', () => {
    const d = { ...brujah(), disciplines: {}, powers: [] };
    expect(roomOf(d).presence).toMatchObject({ inClan: true, dots: 1, min: 1, max: 3 });
    expect(evaluate(d).pools.disciplines).toEqual({ spent: 0, budget: 3 });
    expect(codes(d)).not.toContain('sire-dot-missing');
  });

  it('gives no second free dot to a draft saved with the sire’s dot already added', () => {
    // The old shape: the player pressed + for the sire's dot, so it is stored.
    const old = { ...cruel(), disciplines: { dominate: 1 }, powers: ['apathy'] };
    for (const d of [old, parseDraft(JSON.parse(JSON.stringify(old)))!]) {
      expect(d.disciplines.dominate).toBe(1);
      expect(evaluate(d).pools.disciplines.spent).toBe(0);
      expect(roomOf(d).dominate).toMatchObject({ dots: 1, max: 1 });
    }
    // The finished fixture (Presence 1 from the Caring Sire) stays legal and the same.
    expect(codes(brujah(), 'error')).toEqual([]);
    expect(withSireDot(brujah()).disciplines).toEqual(brujah().disciplines);
  });

  it('gives the dot to a draft saved without it', () => {
    const saved = parseDraft(JSON.parse(JSON.stringify(cruel())))!;
    expect(saved.disciplines.dominate).toBe(1);
    expect(withSireDot(cruel()).disciplines).toEqual({ dominate: 1 });
    // No sire Discipline yet: nothing is given.
    expect(withSireDot({ ...cruel(), sireDiscipline: undefined }).disciplines).toEqual({});
  });

  it('moves the dot with the sire’s Discipline, keeping the dots the player bought', () => {
    const d = { ...withSireDot(cruel()), powers: ['apathy'] };
    // Dominate to Fortitude (Cruel Sire's list): Dominate had only the sire's dot and its power goes.
    const fortitude = moveSireDot(d, 'fortitude');
    expect(fortitude.sireDiscipline).toBe('fortitude');
    expect(fortitude.disciplines).toEqual({ fortitude: 1 });
    expect(fortitude.powers).toEqual([]);
    // An in-clan Discipline with a bought dot: the sire's dot comes on top, the bought one stays.
    const bought = { ...brujah(), sireDiscipline: 'potence' as const };
    bought.disciplines = { potence: 2, celerity: 1 };
    bought.powers = ['bull-rush', 'bone-breaker', 'rapid-reflexes'];
    const celerity = moveSireDot(bought, 'celerity');
    expect(celerity.disciplines).toEqual({ potence: 1, celerity: 2 });
    // Potence lost its free dot: the rank-2 power no longer fits and goes, the rank-1 stays.
    expect(celerity.powers).toEqual(['bull-rush', 'rapid-reflexes']);
    expect(evaluate(celerity).pools.disciplines.spent).toBe(
      evaluate(bought).pools.disciplines.spent,
    );
  });

  // #163: at the starting limit the free dot is one of the dots there, not an extra one.
  it('flags the sire’s Discipline at the starting limit, where the free dot is already counted', () => {
    // A neonate (limit 3) Ventrue, Caring Sire with Presence, 3 dots bought in Dominate.
    const caring: SheetDraft = {
      ...emptyDraft('neonate'),
      clan: 'ventrue',
      sire: 'caring',
      sireDiscipline: 'presence',
      disciplines: { dominate: 3, presence: 1 },
      powers: [],
    };
    const spentBefore = evaluate(caring).pools.disciplines.spent;
    expect(roomOf(caring).dominate!.sireAtLimit).toBe(false);
    expect(roomOf(caring).presence!.sireAtLimit).toBe(false);
    // Back on the Sire step: Cruel Sire, then Dominate, as the wizard does it.
    const cruelSire = { ...moveSireDot(caring, undefined), sire: 'cruel' };
    delete cruelSire.sireDiscipline;
    const onDominate = moveSireDot(cruelSire, 'dominate');
    expect(onDominate.disciplines.dominate).toBe(3);
    // One point comes back: the free dot took the place of a bought one (and Presence's went).
    expect(evaluate(onDominate).pools.disciplines.spent).toBe(spentBefore - 1);
    expect(roomOf(onDominate).dominate).toMatchObject({ dots: 3, sireAtLimit: true });
    // Moving the dot on to Fortitude turns the line off for Dominate.
    const onFortitude = moveSireDot(onDominate, 'fortitude');
    expect(roomOf(onFortitude).dominate!.sireAtLimit).toBe(false);
    expect(roomOf(onFortitude).fortitude!.sireAtLimit).toBe(false);
  });

  it('flags it at the limit of the tier, whichever way the player got there', () => {
    // + up to the limit on the sire's own Discipline, and − below it.
    const atThree = { ...brujah(), disciplines: { celerity: 1, potence: 2, presence: 3 } };
    expect(roomOf(atThree).presence!.sireAtLimit).toBe(true);
    expect(roomOf(atThree).potence!.sireAtLimit).toBe(false);
    expect(roomOf({ ...atThree, disciplines: { presence: 2 } }).presence!.sireAtLimit).toBe(false);
    // An Elder's limit is 6.
    const elder = { ...emptyDraft('elder'), clan: 'brujah' as const, sire: 'caring' };
    const five = { ...elder, sireDiscipline: 'presence' as const, disciplines: { presence: 5 } };
    expect(roomOf(five).presence!.sireAtLimit).toBe(false);
    expect(roomOf({ ...five, disciplines: { presence: 6 } }).presence!.sireAtLimit).toBe(true);
  });

  it('never goes past the starting limit when the dot moves onto a full Discipline', () => {
    const d = {
      ...brujah(),
      sireDiscipline: 'presence' as const,
      disciplines: { potence: 3, presence: 1 },
    };
    const moved = moveSireDot(d, 'potence');
    expect(moved.disciplines).toEqual({ potence: 3 });
    expect(codes(moved)).not.toContain('discipline-max');
  });

  it('takes the dot away when the sire no longer grants a Discipline, and does nothing for the same one', () => {
    const d = { ...withSireDot(cruel()), powers: ['apathy'] };
    const none = moveSireDot(d, undefined);
    expect(none.sireDiscipline).toBeUndefined();
    expect(none.disciplines).toEqual({});
    expect(none.powers).toEqual([]);
    expect(moveSireDot(d, 'dominate')).toEqual(d);
  });
});
