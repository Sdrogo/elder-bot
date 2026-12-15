import { beforeAll, describe, expect, it } from 'vitest';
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
