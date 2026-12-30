import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// A classic browser script (no import or export): it puts its helpers on globalThis.
import '../panel/ui.js';

/**
 * The panel's pure helpers (panel/ui.js, issue #119): the tracker pips and labels shared by the
 * Personaggi card and the Storyteller's table (AC4), the optimistic step (AC8), the table
 * channel shown with one "#" and the first/last limits of "Sposta prima / dopo" (AC21), and the
 * session XP sum on the award button.
 */

interface Tracked {
  health: { current: number; max: number; baneful: number };
  willpower: { current: number; max: number };
  vitae: { current: number; max: number };
  humanity: { rank: number; violations: number };
  hunger: number;
}
type Key = 'health' | 'willpower' | 'vitae' | 'humanity' | 'baneful' | 'violations';
interface Ui {
  pipStates(key: Key, c: Tracked): string[];
  trackerLabel(key: Key, c: Tracked, lang: 'it' | 'en'): string;
  stepped(c: Tracked, key: Key, delta: number): Tracked;
  channelLabel(name: string | null): { text: string; missing: boolean } | null;
  moveLimits(index: number, count: number): { first: boolean; last: boolean };
  sessionXp(picked: string[][]): { total: number; characters: number };
  fill(text: string, vars: Record<string, string | number>): string;
  hungerLevel(hunger: number): string;
  rollHint(state: {
    attribute: string | null;
    with: string | null;
    code?: string;
    picker?: boolean;
    retry?: { attribute: string | null; with: string | null } | null;
  }): string;
  rollSteps(roll: {
    actions: { willpower: boolean; failed: number; bargain: boolean; retry: boolean } | null;
    tone: string;
    dice: number;
    elsewhere?: string[];
  }): { step: string; primary?: boolean; count?: number; done?: boolean }[];
  TOAST_MS: number;
  COPIED_MS: number;
  RETRY_SAVE_MS: number;
  wizardStepState(state: { issues: { severity: string }[]; touched: boolean }): string;
  wizardTouched(step: string, d: Record<string, unknown>): boolean;
  wizardTally(
    step: string,
    pools: Record<string, unknown>,
    lifepaths: { chosen: number; wanted: number },
  ): { key: string; spent: number; budget: number; state: string }[];
  leaveSave(state: { save: string; saving: boolean; queued: boolean }): boolean;
  issueAim(issue: { code: string; target?: string }): { part?: string; pick: string }[];
  tabMove(key: string, at: number, count: number): number | null;
  stepValue(
    value: number,
    delta: number,
    range: { min: number; max: number; step: number },
  ): number;
  sameDocument(
    a: { name: string; subtitle: string | null } | null,
    b: { name: string; subtitle: string | null } | null,
  ): boolean;
  SAVED_MS: number;
  FIRST_LOAD_MS: number;
  firstFetch(asked: Promise<{ status: number }>, ms?: number): Promise<{ status: number }>;
  refused(response: { status: number }): Error;
  loadFailure(error: unknown): { kind: 'reach' | 'refused' | 'page'; status?: number };
  holdBusy(event: FakeClick): boolean;
  rollOptionsAfter(last: RollOptions | undefined, fresh: RollOptions | null): RollRefresh;
  rollButtonState(state: { busy: boolean; options: RollOptions | undefined; samePool: boolean }): {
    disabled: boolean;
    busy: boolean;
    why: string;
  };
}

interface RollOptions {
  enabled: boolean;
  table: boolean;
  pool?: { dice: number } | { issue: string };
}
interface RollRefresh {
  options: RollOptions | undefined;
  failed: boolean;
}

interface FakeClick {
  target: unknown;
  preventDefault(): void;
  stopImmediatePropagation(): void;
}

let ui: Ui;
beforeAll(() => {
  ui = (globalThis as unknown as { ELDER_UI: Ui }).ELDER_UI;
});

const bruno: Tracked = {
  health: { current: 6, max: 8, baneful: 1 },
  willpower: { current: 4, max: 5 },
  vitae: { current: 6, max: 10 },
  humanity: { rank: 7, violations: 1 },
  hunger: 2,
};

describe('tracker pips', () => {
  it('draws Health as the paper sheet does: unhurt, then empty, then baneful at the end', () => {
    expect(ui.pipStates('health', bruno)).toEqual(['on', 'on', 'on', 'on', 'on', 'on', '', 'bane']);
  });

  it('draws Humanity on ten boxes, with the Violations struck at the end', () => {
    expect(ui.pipStates('humanity', bruno)).toEqual([...Array(7).fill('on'), '', '', 'bane']);
  });

  it('draws Willpower and Vitae up to their maximum', () => {
    expect(ui.pipStates('willpower', bruno)).toEqual(['on', 'on', 'on', 'on', '']);
    expect(ui.pipStates('vitae', bruno).filter((p) => p === 'on')).toHaveLength(6);
    expect(ui.pipStates('vitae', bruno)).toHaveLength(10);
  });

  it('never draws a negative number of boxes when the values disagree', () => {
    const odd = { ...bruno, health: { current: 8, max: 8, baneful: 3 } };
    expect(ui.pipStates('health', odd)).toHaveLength(11);
    expect(ui.pipStates('health', odd).filter((p) => p === '')).toHaveLength(0);
  });
});

describe('tracker labels for screen readers', () => {
  it('reads value, maximum and baneful damage, in Italian and English', () => {
    expect(ui.trackerLabel('health', bruno, 'it')).toBe('Health 6 su 8, 1 baneful');
    expect(ui.trackerLabel('health', bruno, 'en')).toBe('Health 6 of 8, 1 baneful');
    expect(ui.trackerLabel('willpower', bruno, 'it')).toBe('Willpower 4 su 5');
  });

  it('reads Humanity with its Violations, singular and plural', () => {
    expect(ui.trackerLabel('humanity', bruno, 'it')).toBe('Humanity 7, 1 Violation');
    const two = { ...bruno, humanity: { rank: 6, violations: 2 } };
    expect(ui.trackerLabel('humanity', two, 'en')).toBe('Humanity 6, 2 Violations');
    const none = { ...bruno, humanity: { rank: 6, violations: 0 } };
    expect(ui.trackerLabel('humanity', none, 'en')).toBe('Humanity 6');
  });

  it('leaves out baneful damage when there is none', () => {
    const clean = { ...bruno, health: { current: 7, max: 7, baneful: 0 } };
    expect(ui.trackerLabel('health', clean, 'it')).toBe('Health 7 su 7');
  });
});

describe('an optimistic step', () => {
  it('moves only the tracker pressed, inside its limits, without touching the original', () => {
    const after = ui.stepped(bruno, 'vitae', -1);
    expect(after.vitae.current).toBe(5);
    expect(after.willpower).toEqual(bruno.willpower);
    expect(bruno.vitae.current).toBe(6);
    expect(ui.stepped(bruno, 'willpower', 3).willpower.current).toBe(5);
    expect(
      ui.stepped({ ...bruno, vitae: { current: 0, max: 10 } }, 'vitae', -1).vitae.current,
    ).toBe(0);
  });

  it('keeps Hunger as it is: it follows Vitae and only the server works it out (D-05)', () => {
    expect(ui.stepped(bruno, 'vitae', -3).hunger).toBe(2);
  });

  it('steps baneful damage and Violations in their own fields', () => {
    expect(ui.stepped(bruno, 'baneful', 1).health.baneful).toBe(2);
    expect(ui.stepped(bruno, 'violations', -1).humanity.violations).toBe(0);
    expect(ui.stepped(bruno, 'humanity', 5).humanity.rank).toBe(10);
  });
});

describe('the table channel', () => {
  it('shows a Discord name with a single "#" (it already carries one)', () => {
    expect(ui.channelLabel('#tavolo')).toEqual({ text: '#tavolo', missing: false });
    expect(ui.channelLabel('#gioco › scena 1')).toEqual({
      text: '#gioco › scena 1',
      missing: false,
    });
    expect(ui.channelLabel('tavolo')).toEqual({ text: '#tavolo', missing: false });
  });

  it('says the channel is missing when the server only knows its id', () => {
    expect(ui.channelLabel('300000000000000001')).toEqual({ text: '', missing: true });
    expect(ui.channelLabel(null)).toBeNull();
  });
});

describe('moving a character in the scene order', () => {
  it('knows the first and the last place', () => {
    expect(ui.moveLimits(0, 3)).toEqual({ first: true, last: false });
    expect(ui.moveLimits(2, 3)).toEqual({ first: false, last: true });
    expect(ui.moveLimits(1, 3)).toEqual({ first: false, last: false });
    expect(ui.moveLimits(0, 1)).toEqual({ first: true, last: true });
  });
});

describe('session XP on the award button', () => {
  it('adds one XP per reason, at most five a character, and counts who gets some', () => {
    expect(
      ui.sessionXp([
        ['ambition', 'flaw', 'loss'],
        [],
        ['beast', 'survival'],
        ['ambition', 'beast', 'flaw', 'loss', 'survival', 'extra'],
      ]),
    ).toEqual({ total: 10, characters: 3 });
    expect(ui.sessionXp([[], []])).toEqual({ total: 0, characters: 0 });
  });
});

describe('texts and timings', () => {
  it('fills every placeholder, also when one repeats', () => {
    expect(ui.fill('{name} a {to}, {name}', { name: 'Bruno', to: 'Teo' })).toBe(
      'Bruno a Teo, Bruno',
    );
    expect(ui.fill('{n} XP', { n: 7 })).toBe('7 XP');
  });

  it('keeps one constant for each timeout of the design (HANDOFF.md, point 10)', () => {
    expect(ui.TOAST_MS).toBe(4000);
    expect(ui.COPIED_MS).toBe(2000);
  });
});

describe('Hunger pill (AC15)', () => {
  it('is neutral at 0, low at 1–2 and high at 3–5, on every page', () => {
    expect([0, 1, 2, 3, 4, 5].map(ui.hungerLevel)).toEqual([
      '0',
      'low',
      'low',
      'high',
      'high',
      'high',
    ]);
  });
});

describe('the roll bar hint (AC19)', () => {
  const none = { attribute: null, with: null };
  it('starts with a help line, not an error, worded for the sheet or the Tira picker', () => {
    expect(ui.rollHint(none)).toBe('hint.start');
    expect(ui.rollHint({ ...none, picker: true })).toBe('hint.startPicker');
  });

  it('asks for the second trait after an Attribute, and for an Attribute after a Skill', () => {
    expect(ui.rollHint({ attribute: 'attr:strength', with: null, code: 'need-second' })).toBe(
      'hint.second',
    );
    expect(ui.rollHint({ attribute: null, with: 'skill:fighting', code: 'need-attribute' })).toBe(
      'hint.attribute',
    );
  });

  it('says nothing once the pool can be rolled, a power alone included', () => {
    expect(ui.rollHint({ attribute: 'attr:strength', with: 'skill:fighting' })).toBe('');
    expect(ui.rollHint({ attribute: null, with: 'power:bull-rush' })).toBe('');
  });

  it('words any other reason the pool cannot be rolled in the panel’s own text', () => {
    expect(
      ui.rollHint({ attribute: 'attr:strength', with: 'attr:strength', code: 'same-attribute' }),
    ).toBe('issue.same-attribute');
  });

  it('explains Try again, and says when the pool is the same as the first roll', () => {
    const retry = { attribute: 'attr:strength', with: 'skill:fighting' };
    expect(ui.rollHint({ ...none, retry })).toBe('hint.retry');
    expect(ui.rollHint({ attribute: 'attr:dexterity', with: 'skill:fighting', retry })).toBe(
      'hint.retry',
    );
    expect(ui.rollHint({ ...retry, retry })).toBe('hint.samePool');
  });
});

describe('the steps after a roll (open point 5)', () => {
  const all = { willpower: true, failed: 3, bargain: true, retry: true };
  it('makes the Willpower reroll the primary step only on a failure', () => {
    expect(ui.rollSteps({ actions: all, tone: 'fail', dice: 5 })).toEqual([
      { step: 'willpower', primary: true, count: 3 },
      { step: 'pick' },
      { step: 'retry' },
      { step: 'bargain' },
    ]);
    const win = { willpower: true, failed: 1, bargain: false, retry: false };
    expect(ui.rollSteps({ actions: win, tone: 'win', dice: 5 })).toEqual([
      { step: 'willpower', primary: false, count: 1 },
      { step: 'pick' },
    ]);
  });

  it('never offers more than three dice, and no one-tap reroll without a failed die', () => {
    const many = { ...all, failed: 6 };
    expect(ui.rollSteps({ actions: many, tone: 'bestial', dice: 8 })[0]).toEqual({
      step: 'willpower',
      primary: true,
      count: 3,
    });
    const allHit = { willpower: true, failed: 0, bargain: false, retry: false };
    expect(ui.rollSteps({ actions: allHit, tone: 'critical', dice: 4 })).toEqual([
      { step: 'pick' },
    ]);
  });

  it('after a Willpower reroll shows only what is left, and what Discord already took as done', () => {
    const after = { willpower: false, failed: 2, bargain: false, retry: false };
    expect(ui.rollSteps({ actions: after, tone: 'fail', dice: 5, elsewhere: ['retry'] })).toEqual([
      { step: 'retry', done: true },
    ]);
    expect(ui.rollSteps({ actions: null, tone: 'fail', dice: 5 })).toEqual([]);
  });
});

describe('creation wizard', () => {
  const todo = { severity: 'todo' };
  const hint = { severity: 'hint' };

  it('tells the three looks of a step apart: done, started with work left, not started', () => {
    expect(ui.wizardStepState({ issues: [], touched: true })).toBe('done');
    expect(ui.wizardStepState({ issues: [todo], touched: true })).toBe('started');
    expect(ui.wizardStepState({ issues: [{ severity: 'error' }], touched: true })).toBe('started');
    expect(ui.wizardStepState({ issues: [todo], touched: false })).toBe('todo');
    // A step with nothing to fix that nobody opened yet (Humanity on an empty draft) is not done.
    expect(ui.wizardStepState({ issues: [], touched: false })).toBe('todo');
    // A hint is advice, not work left.
    expect(ui.wizardStepState({ issues: [hint], touched: true })).toBe('done');
  });

  it('counts a step as touched only when the draft holds something for it', () => {
    const empty = {
      tier: 'neonate',
      lifepaths: [],
      attributes: {},
      extraSkills: {},
      specialties: {},
      disciplines: {},
      powers: [],
      clanTraits: [],
      merits: [],
      extraResources: [],
      flaws: [],
    };
    for (const step of ['clan', 'sire', 'lifepaths', 'attributes', 'skills', 'disciplines']) {
      expect(ui.wizardTouched(step, empty), step).toBe(false);
    }
    for (const step of ['traits', 'merits', 'humanity', 'resources', 'details']) {
      expect(ui.wizardTouched(step, empty), step).toBe(false);
    }
    expect(ui.wizardTouched('clan', { ...empty, clan: 'brujah' })).toBe(true);
    expect(ui.wizardTouched('sire', { ...empty, generation: 12 })).toBe(true);
    expect(ui.wizardTouched('attributes', { ...empty, attributePriority: ['mental'] })).toBe(true);
    expect(ui.wizardTouched('skills', { ...empty, extraSkills: { fighting: 1 } })).toBe(true);
    expect(ui.wizardTouched('humanity', { ...empty, path: 'path-of-caine' })).toBe(true);
    expect(ui.wizardTouched('details', { ...empty, name: 'Bruno' })).toBe(true);
    expect(ui.wizardTouched('resources', { ...empty, extraResources: [{ dots: 1 }] })).toBe(true);
  });

  const pool = (spent: number, budget: number) => ({ spent, budget });
  const pools = {
    attributes: { physical: pool(7, 7), social: pool(3, 5), mental: pool(4, 3) },
    lifepathSkills: [pool(5, 5), pool(2, 5)],
    lifepathResources: [pool(2, 3), pool(3, 3)],
    extraSkills: pool(3, 8),
    disciplines: pool(0, 3),
    outOfClan: pool(0, 0),
    powers: pool(1, 4),
    clanTraits: pool(2, 2),
    merits: pool(0, 1),
    extraResources: pool(0, 3),
    flaws: pool(2, 1),
  };

  it('puts the current step points in one line: what is left, full or over (AC7)', () => {
    expect(ui.wizardTally('lifepaths', pools, { chosen: 2, wanted: 2 })).toEqual([
      { key: 'tally.lifepaths', spent: 2, budget: 2, state: 'full' },
      { key: 'tally.skills', spent: 7, budget: 10, state: 'left' },
      { key: 'tally.resources', spent: 5, budget: 6, state: 'left' },
    ]);
    expect(ui.wizardTally('attributes', pools, { chosen: 2, wanted: 2 })).toEqual([
      { key: 'cat.physical', spent: 7, budget: 7, state: 'full' },
      { key: 'cat.social', spent: 3, budget: 5, state: 'left' },
      { key: 'cat.mental', spent: 4, budget: 3, state: 'over' },
    ]);
    expect(ui.wizardTally('skills', pools, { chosen: 2, wanted: 2 })).toEqual([
      { key: 'tally.extraSkills', spent: 3, budget: 8, state: 'left' },
    ]);
    // No out-of-clan dots for this tier: no counter for them.
    expect(
      ui.wizardTally('disciplines', pools, { chosen: 2, wanted: 2 }).map((t) => t.key),
    ).toEqual(['tally.disciplines', 'tally.powers']);
    // Flaws are a minimum: more than enough is still "full".
    expect(ui.wizardTally('details', pools, { chosen: 2, wanted: 2 })).toEqual([
      { key: 'tally.flaws', spent: 2, budget: 1, state: 'full' },
    ]);
    expect(ui.wizardTally('clan', pools, { chosen: 2, wanted: 2 })).toEqual([]);
  });

  it('shows only the lifepath count until a lifepath is chosen', () => {
    expect(
      ui.wizardTally(
        'lifepaths',
        { ...pools, lifepathSkills: [], lifepathResources: [] },
        {
          chosen: 0,
          wanted: 2,
        },
      ),
    ).toEqual([{ key: 'tally.lifepaths', spent: 0, budget: 2, state: 'left' }]);
  });

  it('sends the draft on leaving only when a change is not on the server yet (AC11)', () => {
    expect(ui.leaveSave({ save: 'saved', saving: false, queued: false })).toBe(false);
    expect(ui.leaveSave({ save: 'new', saving: false, queued: false })).toBe(false);
    expect(ui.leaveSave({ save: 'dirty', saving: false, queued: false })).toBe(true);
    expect(ui.leaveSave({ save: 'error', saving: false, queued: false })).toBe(true);
    // A save on its way already carries the last change, unless another one came after it.
    expect(ui.leaveSave({ save: 'saving', saving: true, queued: false })).toBe(false);
    expect(ui.leaveSave({ save: 'saving', saving: true, queued: true })).toBe(true);
  });

  it('aims «Vai» at the control that adds what is missing, never at a − or a switch (crea-passi)', () => {
    const aim = (code: string, target?: string) => ui.issueAim({ code, target });
    // Powers left: a power card, not the Discipline's − or +.
    expect(aim('powers-missing', 'potence')).toEqual([{ part: 'powers', pick: 'card' }]);
    expect(aim('powers-left')).toEqual([{ part: 'powers', pick: 'card' }]);
    // Cards to choose: the grid of choices, not the «Nascondi le opzioni» switch.
    expect(aim('clan-traits-left')).toEqual([{ part: 'choices', pick: 'card' }]);
    expect(aim('merits-left')).toEqual([{ part: 'choices', pick: 'card' }]);
    expect(aim('clan-missing')).toEqual([{ part: 'choices', pick: 'card' }]);
    expect(aim('sire-missing')).toEqual([{ part: 'choices', pick: 'card' }]);
    // The Sire's Discipline: its chips, not a Sire card.
    expect(aim('sire-discipline-missing')).toEqual([{ part: 'sire-discipline', pick: 'chip' }]);
    expect(aim('clan-choice-missing')).toEqual([{ part: 'clan-choice', pick: 'chip' }]);
    expect(aim('priority-missing')).toEqual([{ part: 'priority', pick: 'chip' }]);
    // Lifepaths left: an «Aggiungi» in the list, not a Skill + of a chosen lifepath.
    expect(aim('lifepaths-missing')).toEqual([{ part: 'lifepath-list', pick: 'first' }]);
    // Flaws left: the example list, not the name field.
    expect(aim('flaws-missing')).toEqual([{ part: 'flaws', pick: 'first' }]);
    expect(aim('name-missing')).toEqual([{ part: 'name', pick: 'first' }]);
    expect(aim('broodmate-missing')).toEqual([{ part: 'broodmate', pick: 'first' }]);
    // Words to write: the first empty box.
    expect(aim('resource-detail-missing', 'contact')).toEqual([{ pick: 'empty' }]);
    expect(aim('custom-lifepath-incomplete', 'custom-1')).toEqual([{ pick: 'empty' }]);
    // Points left: a +, inside the lifepath's own part when the points are a lifepath's.
    expect(aim('lifepath-skills-left', 'artist')).toEqual([{ part: 'skills', pick: 'plus' }]);
    expect(aim('lifepath-resources-left', 'artist')).toEqual([{ part: 'resources', pick: 'plus' }]);
    expect(aim('attributes-left', 'physical')).toEqual([{ pick: 'plus' }]);
    expect(aim('disciplines-left')).toEqual([{ pick: 'plus' }]);
    expect(aim('extra-resources-left')).toEqual([
      { pick: 'plus' },
      { part: 'resource-add', pick: 'first' },
    ]);
    // Too many: the − is the fix. A negative value: the +.
    expect(aim('disciplines-over')).toEqual([{ pick: 'minus' }]);
    expect(aim('skill-max', 'athletics')).toEqual([{ pick: 'minus' }]);
    expect(aim('negative', 'athletics')).toEqual([{ pick: 'plus' }]);
    // Anything else: no control, the step's heading or the item itself.
    expect(aim('lifepaths-too-many')).toEqual([]);
    expect(aim('power-repeated', 'potence-1')).toEqual([]);
  });
});

describe('Scena OBS and Ex Libris (step 5)', () => {
  it('moves along tabs with the arrow keys, Home and End, wrapping at the ends (AC16)', () => {
    expect(ui.tabMove('ArrowRight', 0, 6)).toBe(1);
    expect(ui.tabMove('ArrowDown', 2, 6)).toBe(3);
    expect(ui.tabMove('ArrowLeft', 0, 6)).toBe(5);
    expect(ui.tabMove('ArrowUp', 3, 6)).toBe(2);
    expect(ui.tabMove('ArrowRight', 5, 6)).toBe(0);
    expect(ui.tabMove('Home', 4, 6)).toBe(0);
    expect(ui.tabMove('End', 1, 6)).toBe(5);
    // Any other key is not the tablist's: the page keeps it.
    expect(ui.tabMove('Enter', 1, 6)).toBeNull();
    expect(ui.tabMove('a', 1, 6)).toBeNull();
  });

  it('steps a value by its step and keeps it in range (countdown minutes, durations)', () => {
    const minutes = { min: 0, max: 180, step: 5 };
    expect(ui.stepValue(10, 1, minutes)).toBe(15);
    expect(ui.stepValue(10, -1, minutes)).toBe(5);
    expect(ui.stepValue(0, -1, minutes)).toBe(0);
    expect(ui.stepValue(180, 1, minutes)).toBe(180);
    // A value off the step (a remembered 7 minutes) lands on the next step in that direction.
    expect(ui.stepValue(7, 1, minutes)).toBe(10);
    expect(ui.stepValue(7, -1, minutes)).toBe(5);
    // Tenths of a second without float noise: 1.2 s + 0.1 s is 1.3 s.
    const ms = { min: 200, max: 3000, step: 100 };
    expect(ui.stepValue(1200, 1, ms)).toBe(1300);
    expect(ui.stepValue(200, -1, ms)).toBe(200);
    expect(ui.stepValue(2950, 1, ms)).toBe(3000);
  });

  it('knows the Document on air in the list by its name and subtitle', () => {
    const on = { name: 'Lucrezia', subtitle: 'Principe di Roma' };
    expect(ui.sameDocument(on, { name: 'Lucrezia', subtitle: 'Principe di Roma' })).toBe(true);
    expect(ui.sameDocument(on, { name: 'Lucrezia', subtitle: null })).toBe(false);
    expect(ui.sameDocument({ name: 'A', subtitle: null }, { name: 'A', subtitle: null })).toBe(
      true,
    );
    expect(ui.sameDocument(null, on)).toBe(false);
    expect(ui.sameDocument(on, null)).toBe(false);
  });

  it('swallows a second tap on a busy control, and only there (AC8)', () => {
    // A stand-in for Element.closest: the control itself, or the busy one it sits in.
    const node = (busyAncestor: object | null) => ({
      closest: (selector: string) =>
        selector === ":is(button, a, .button, .btn)[aria-busy='true']" ? busyAncestor : null,
    });
    const click = (target: unknown) => {
      const seen: string[] = [];
      const event: FakeClick = {
        target,
        preventDefault: () => seen.push('prevent'),
        stopImmediatePropagation: () => seen.push('stop'),
      };
      return { held: ui.holdBusy(event), seen };
    };
    const busyButton = {};
    // On the busy button, or on the icon inside it: the click goes no further.
    expect(click(node(busyButton))).toEqual({ held: true, seen: ['prevent', 'stop'] });
    // Anything else, a text node without closest and no target at all, goes on as usual.
    expect(click(node(null))).toEqual({ held: false, seen: [] });
    expect(click({ nodeType: 3 })).toEqual({ held: false, seen: [] });
    expect(click(null)).toEqual({ held: false, seen: [] });
  });

  it('has one constant per timeout (handoff point 10)', () => {
    expect([ui.TOAST_MS, ui.SAVED_MS, ui.COPIED_MS]).toEqual([4000, 3000, 2000]);
  });
});

// #142: «Lancia» after a roll-options request that failed (a 429, a 5xx, no connection).
describe('the roll bar after a failed refresh', () => {
  const ready: RollOptions = { enabled: true, table: true, pool: { dice: 5 } };
  const next: RollOptions = { enabled: true, table: true, pool: { dice: 7 } };

  it('keeps the last options and says the refresh failed', () => {
    expect(ui.rollOptionsAfter(ready, null)).toEqual({ options: ready, failed: true });
    expect(ui.rollOptionsAfter(ready, next)).toEqual({ options: next, failed: false });
    // The very first load failed: there is nothing to keep.
    expect(ui.rollOptionsAfter(undefined, null)).toEqual({ options: undefined, failed: true });
  });

  it('turns «Lancia» back on with the kept options once the roll is over', () => {
    const kept = ui.rollOptionsAfter(ready, null).options;
    expect(ui.rollButtonState({ busy: false, options: kept, samePool: false })).toEqual({
      disabled: false,
      busy: false,
      why: '',
    });
    // While the roll is sent: off and busy.
    expect(ui.rollButtonState({ busy: true, options: kept, samePool: false })).toEqual({
      disabled: true,
      busy: true,
      why: '',
    });
  });

  it('leaves «Lancia» off, not busy, when no options ever came', () => {
    const first = ui.rollOptionsAfter(undefined, null).options;
    expect(ui.rollButtonState({ busy: false, options: first, samePool: false })).toEqual({
      disabled: true,
      busy: false,
      why: '',
    });
  });

  it('still refuses a pool with an issue, the same pool on Try again, and a closed bar', () => {
    const state = (options: RollOptions, samePool = false) =>
      ui.rollButtonState({ busy: false, options, samePool });
    expect(state({ ...ready, pool: { issue: 'no-attribute' } }).disabled).toBe(true);
    expect(state({ ...ready, pool: undefined }).disabled).toBe(true);
    expect(state(ready, true).disabled).toBe(true);
    expect(state({ ...ready, enabled: false })).toEqual({
      disabled: true,
      busy: false,
      why: 'unavailable',
    });
    expect(state({ ...ready, table: false })).toEqual({
      disabled: true,
      busy: false,
      why: 'noChronicle',
    });
  });
});

/**
 * The tracker tile (#141): the one part of ui.js that draws, shared by Personaggi, Narratore's
 * table and the sheet. A tiny stand-in for `document` is enough to read what it builds.
 */
describe('the tracker tile shared by Personaggi and the sheet', () => {
  interface FakeNode {
    tag: string;
    className: string;
    textContent: string;
    type?: string;
    disabled?: boolean;
    title?: string;
    dataset: Record<string, string>;
    attrs: Record<string, string>;
    children: (FakeNode | string)[];
    listeners: Record<string, () => void>;
    classList: { add(name: string): void };
    append(...nodes: (FakeNode | string)[]): void;
    setAttribute(name: string, value: string): void;
    addEventListener(name: string, fn: () => void): void;
  }
  const fakeDocument = {
    createElement(tag: string): FakeNode {
      const n: FakeNode = {
        tag,
        className: '',
        textContent: '',
        dataset: {},
        attrs: {},
        children: [],
        listeners: {},
        classList: { add: (name) => (n.className = `${n.className} ${name}`.trim()) },
        append: (...nodes) => n.children.push(...nodes),
        setAttribute: (name, value) => (n.attrs[name] = value),
        addEventListener: (name, fn) => (n.listeners[name] = fn),
      };
      return n;
    },
  };
  type Row = (
    c: Tracked & { name: string; editable: boolean },
    key: Key,
    opts: {
      lang: 'it' | 'en';
      words: { saving: string };
      named?: boolean;
      pending?: number;
      label?: string;
      onStep: (key: Key, delta: number) => void;
    },
  ) => FakeNode;
  const all = (n: FakeNode): FakeNode[] => [
    n,
    ...n.children.flatMap((x) => (typeof x === 'string' ? [] : all(x))),
  ];
  const buttons = (n: FakeNode) => all(n).filter((x) => x.tag === 'button');
  let row: Row;
  beforeAll(() => {
    (globalThis as unknown as { document: unknown }).document = fakeDocument;
    row = (ui as unknown as { trackerRow: Row }).trackerRow;
  });
  afterAll(() => {
    delete (globalThis as unknown as { document?: unknown }).document;
  });
  const lucrezia = { ...bruno, name: 'Lucrezia', editable: true };
  const base = { lang: 'en' as const, words: { saving: 'saving…' }, onStep: () => undefined };

  it('names the character and the tracker on − and + when asked (AC6)', () => {
    const b = buttons(row(lucrezia, 'health', { ...base, named: true }));
    expect(b.map((x) => x.attrs['aria-label'])).toEqual([
      'Lucrezia: Health −1',
      'Lucrezia: Health +1',
    ]);
    expect(buttons(row(lucrezia, 'vitae', base)).map((x) => x.attrs['aria-label'])).toEqual([
      'Vitae −1',
      'Vitae +1',
    ]);
  });

  it('sends the step pressed, with its tracker and its sign', () => {
    const steps: [Key, number][] = [];
    const b = buttons(
      row(lucrezia, 'willpower', { ...base, onStep: (k, d) => steps.push([k, d]) }),
    );
    b[1]!.listeners.click!();
    b[0]!.listeners.click!();
    expect(steps).toEqual([
      ['willpower', 1],
      ['willpower', -1],
    ]);
  });

  it('while a step is on its way: «saving…», its button busy, the other one off (AC3)', () => {
    const r = row(lucrezia, 'vitae', { ...base, pending: -1 });
    const [minus, plus] = buttons(r);
    expect(minus!.attrs['aria-busy']).toBe('true');
    expect(minus!.disabled).toBeUndefined();
    expect(plus!.disabled).toBe(true);
    expect(all(r).some((x) => x.className === 'saving' && x.textContent === 'saving…')).toBe(true);
    const idle = row(lucrezia, 'vitae', base);
    expect(all(idle).some((x) => x.className === 'saving')).toBe(false);
    expect(buttons(idle).some((x) => x.disabled || x.attrs['aria-busy'])).toBe(false);
  });

  it('turns − off at 0 and + off at the top, where a step would change nothing (#141)', () => {
    const state = (c: typeof lucrezia, key: Key) =>
      buttons(row(c, key, base)).map((x) => x.disabled === true);
    expect(state({ ...lucrezia, willpower: { current: 0, max: 5 } }, 'willpower')).toEqual([
      true,
      false,
    ]);
    expect(state({ ...lucrezia, health: { current: 8, max: 8, baneful: 0 } }, 'health')).toEqual([
      false,
      true,
    ]);
    expect(state({ ...lucrezia, humanity: { rank: 10, violations: 0 } }, 'humanity')).toEqual([
      false,
      true,
    ]);
    expect(state({ ...lucrezia, humanity: { rank: 0, violations: 0 } }, 'humanity')).toEqual([
      true,
      false,
    ]);
    expect(state(lucrezia, 'vitae')).toEqual([false, false]);
    // A step on its way keeps its own button busy, not off, even when it reached the end.
    const busy = buttons(
      row({ ...lucrezia, vitae: { current: 0, max: 10 } }, 'vitae', { ...base, pending: -1 }),
    );
    expect(busy[0]!.attrs['aria-busy']).toBe('true');
    expect(busy[0]!.disabled).toBeUndefined();
  });

  it('steps Baneful and Violations without breaking, off at their ends (the home failed to load)', () => {
    const step = (ui as unknown as { stepButton: (...a: unknown[]) => FakeNode }).stepButton;
    const opts = { onStep: () => undefined };
    const at = (c: typeof lucrezia, key: string, d: number) =>
      step(c, key, d, opts).disabled === true;
    expect(at(lucrezia, 'baneful', -1)).toBe(false);
    expect(at({ ...lucrezia, health: { current: 8, max: 8, baneful: 0 } }, 'baneful', -1)).toBe(
      true,
    );
    expect(at({ ...lucrezia, humanity: { rank: 7, violations: 3 } }, 'violations', 1)).toBe(false);
    expect(at({ ...lucrezia, humanity: { rank: 7, violations: 0 } }, 'violations', -1)).toBe(true);
    expect(at(lucrezia, 'anything-else', 1)).toBe(false);
  });

  it('draws no − and + for whoever may not change the character (AC4)', () => {
    const r = row({ ...lucrezia, editable: false }, 'health', base);
    expect(buttons(r)).toEqual([]);
    expect(r.className).toBe('tracker health readonly');
  });

  it('says the Path in place of Humanity, on the label, the group and the buttons', () => {
    const r = row(lucrezia, 'humanity', { ...base, named: true, label: 'Path of Night' });
    expect(r.attrs['aria-label']).toBe('Path of Night 7, 1 Violation');
    expect(all(r).find((x) => x.className === 't-label')!.textContent).toBe('Path of Night');
    expect(buttons(r)[0]!.attrs['aria-label']).toBe('Lucrezia: Path of Night −1');
  });

  // Issue #167: Personaggi and Narratore give no label; the name comes with the character.
  const onPath = { ...lucrezia, name: 'Bruno', rank: 'Path of Honor' };
  const label = (r: FakeNode) => all(r).find((x) => x.className === 't-label')!.textContent;

  it("takes the Path's name from the character when the page gives no label (#167)", () => {
    const r = row(onPath, 'humanity', base);
    expect(label(r)).toBe('Path of Honor');
    expect(r.attrs['aria-label']).toBe('Path of Honor 7, 1 Violation');
    expect(buttons(r).map((x) => x.attrs['aria-label'])).toEqual([
      'Path of Honor −1',
      'Path of Honor +1',
    ]);
    // On the Storyteller's table the buttons name the character too.
    const named = row(onPath, 'humanity', { ...base, named: true });
    expect(buttons(named).map((x) => x.attrs['aria-label'])).toEqual([
      'Bruno: Path of Honor −1',
      'Bruno: Path of Honor +1',
    ]);
    // Without Violations the group reads the name and the rank only.
    const clean = row({ ...onPath, humanity: { rank: 6, violations: 0 } }, 'humanity', base);
    expect(clean.attrs['aria-label']).toBe('Path of Honor 6');
  });

  it("keeps the other trackers' names for a character on a Path (#167)", () => {
    const health = row(onPath, 'health', base);
    expect(label(health)).toBe('Health');
    expect(health.attrs['aria-label']).toBe('Health 6 of 8, 1 baneful');
    expect(buttons(health)[0]!.attrs['aria-label']).toBe('Health −1');
    // The small Violations and Baneful steppers count something else: they keep their names.
    const step = (ui as unknown as { stepButton: (...a: unknown[]) => FakeNode }).stepButton;
    const opts = { onStep: () => undefined };
    expect(step(onPath, 'violations', 1, opts).attrs['aria-label']).toBe('Violations +1');
    expect(step(onPath, 'baneful', -1, opts).attrs['aria-label']).toBe('Baneful −1');
    expect(step(onPath, 'humanity', -1, opts).attrs['aria-label']).toBe('Path of Honor −1');
  });

  it('says «Humanity» for a character with no Path, as before (#167)', () => {
    for (const c of [lucrezia, { ...lucrezia, rank: undefined }, { ...lucrezia, rank: '' }]) {
      const r = row(c, 'humanity', base);
      expect(label(r)).toBe('Humanity');
      expect(r.attrs['aria-label']).toBe('Humanity 7, 1 Violation');
      expect(buttons(r).map((x) => x.attrs['aria-label'])).toEqual(['Humanity −1', 'Humanity +1']);
    }
  });

  it("lets the page's own label win over the character's (the sheet reads its Path)", () => {
    const r = row(onPath, 'humanity', { ...base, label: 'Path of Night' });
    expect(label(r)).toBe('Path of Night');
    expect(r.attrs['aria-label']).toBe('Path of Night 7, 1 Violation');
  });

  it('names the tracker for the message after a step (#167)', () => {
    const name = (ui as unknown as { trackName: (c: object, key: Key) => string }).trackName;
    expect(name(onPath, 'humanity')).toBe('Path of Honor');
    expect(name(onPath, 'vitae')).toBe('Vitae');
    expect(name(onPath, 'violations')).toBe('Violations');
    expect(name(lucrezia, 'humanity')).toBe('Humanity');
    // The words the pages fill: «Path of Honor di Bruno a 5».
    const words = { track: name(onPath, 'humanity'), name: onPath.name, value: 5 };
    expect(ui.fill('{track} di {name} a {value}', words)).toBe('Path of Honor di Bruno a 5');
  });
});

/**
 * Issue #161: a page's first load tells «the bot can't be reached» (the request failed, no answer
 * within 15 s, or 5xx) from «the bot said no» (another 4xx) and «the page broke» (anything thrown
 * later, a TypeError of the page's own code included), so the four pages say the same (AC9).
 */
describe('first-load failures (#161)', () => {
  /** What a first load throws, sorted, for a request that ends as `asked` and the page's own code. */
  async function sorted(
    asked: Promise<{ status: number }>,
    page?: (r: { status: number }) => void,
  ) {
    try {
      const response = await ui.firstFetch(asked, 20);
      if (response.status >= 400) throw ui.refused(response);
      page?.(response);
      return { kind: 'loaded' };
    } catch (error) {
      return ui.loadFailure(error);
    }
  }

  it('waits 15 seconds on a first load', () => {
    expect(ui.FIRST_LOAD_MS).toBe(15000);
  });

  it("calls a failed request, a late answer and a 5xx «can't reach the bot»", async () => {
    // fetch rejects with a TypeError when the network is down.
    expect(await sorted(Promise.reject(new TypeError('Failed to fetch')))).toEqual({
      kind: 'reach',
    });
    expect(await sorted(new Promise(() => undefined))).toEqual({ kind: 'reach' });
    for (const status of [500, 502, 503, 504]) {
      expect(await sorted(Promise.resolve({ status })), String(status)).toEqual({ kind: 'reach' });
    }
  });

  it('calls another 4xx «the bot answered no», with its status', async () => {
    expect(await sorted(Promise.resolve({ status: 429 }))).toEqual({
      kind: 'refused',
      status: 429,
    });
  });

  it('calls an error after a good answer «the page broke», a TypeError too', async () => {
    const broken = (r: { status: number }) => {
      // As in #141: reading a field of something the answer did not have.
      (r as unknown as { user: { name: string } }).user.name.trim();
    };
    expect(await sorted(Promise.resolve({ status: 200 }), broken)).toEqual({ kind: 'page' });
    expect(ui.loadFailure(new TypeError('x'))).toEqual({ kind: 'page' });
    expect(ui.loadFailure(new SyntaxError('Unexpected token <'))).toEqual({ kind: 'page' });
    expect(ui.loadFailure(undefined)).toEqual({ kind: 'page' });
    expect(await sorted(Promise.resolve({ status: 200 }))).toEqual({ kind: 'loaded' });
  });
});
