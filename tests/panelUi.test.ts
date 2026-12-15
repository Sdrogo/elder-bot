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
