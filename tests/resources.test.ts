import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DOWNTIME_ACTIONS,
  actionsLeft,
  isDowntimeActions,
  loseDot,
  recoverDots,
  recoverProblem,
  resourceState,
  spendDot,
  unspendDot,
} from '../src/game/resources.js';

describe('Resources: spent and lost dots (Player Packet p. 53, p. 113)', () => {
  it('reads a Resource with nothing marked as all its dots available', () => {
    expect(resourceState(3)).toEqual({ rating: 3, spent: 0, lost: 0, available: 3 });
    expect(resourceState(3, { spent: 0, lost: 0 })).toEqual({
      rating: 3,
      spent: 0,
      lost: 0,
      available: 3,
    });
  });

  it('takes lost dots off the rating and spent ones off what is available', () => {
    expect(resourceState(4, { spent: 1, lost: 1 })).toEqual({
      rating: 3,
      spent: 1,
      lost: 1,
      available: 2,
    });
  });

  it('never reads more marks than the dots the sheet has now (the sheet was lowered)', () => {
    expect(resourceState(2, { spent: 5, lost: 1 })).toEqual({
      rating: 1,
      spent: 1,
      lost: 1,
      available: 0,
    });
    expect(resourceState(1, { spent: 1, lost: 3 })).toEqual({
      rating: 0,
      spent: 0,
      lost: 1,
      available: 0,
    });
    expect(resourceState(2, { spent: -1, lost: -2 })).toEqual({
      rating: 2,
      spent: 0,
      lost: 0,
      available: 2,
    });
  });

  it('spends only a dot that is not spent yet', () => {
    expect(spendDot(2, { spent: 0, lost: 0 })).toEqual({ spent: 1, lost: 0 });
    expect(spendDot(2, { spent: 1, lost: 0 })).toEqual({ spent: 2, lost: 0 });
    expect(spendDot(2, { spent: 2, lost: 0 })).toBe('none-left');
    // A lost dot can't be spent either.
    expect(spendDot(2, { spent: 1, lost: 1 })).toBe('none-left');
    expect(spendDot(0, { spent: 0, lost: 0 })).toBe('none-left');
  });

  it('gives back a spent dot on undo, and nothing when none is spent', () => {
    expect(unspendDot(3, { spent: 2, lost: 0 })).toEqual({ spent: 1, lost: 0 });
    expect(unspendDot(3, { spent: 0, lost: 1 })).toBe('none-spent');
  });

  it('loses a dot for good, spent or not, lowering the Resource by one', () => {
    // An available dot: one fewer available, the spent ones stay spent.
    expect(loseDot(3, { spent: 1, lost: 0 }, 'unspent')).toEqual({ spent: 1, lost: 1 });
    expect(resourceState(3, { spent: 1, lost: 1 })).toMatchObject({ rating: 2, available: 1 });
    // A spent dot: it goes away with its mark, what is available stays.
    expect(loseDot(3, { spent: 1, lost: 0 }, 'spent')).toEqual({ spent: 0, lost: 1 });
    expect(resourceState(3, { spent: 0, lost: 1 })).toMatchObject({ rating: 2, available: 2 });
    // Nothing of that kind to lose.
    expect(loseDot(3, { spent: 0, lost: 0 }, 'spent')).toBe('none');
    expect(loseDot(2, { spent: 2, lost: 0 }, 'unspent')).toBe('none');
    expect(loseDot(1, { spent: 0, lost: 1 }, 'unspent')).toBe('none');
  });

  it('marks a lost dot on top of dots the sheet no longer has as one more loss only', () => {
    // Stored marks above the sheet (it was lowered) are read as they count today.
    expect(loseDot(2, { spent: 4, lost: 0 }, 'spent')).toEqual({ spent: 1, lost: 1 });
  });
});

describe('Recover Resources (Player Packet p. 113)', () => {
  const spent = new Map([
    ['haven:squat', 2],
    ['wealth:', 1],
    ['mask:', 0],
  ]);
  const spentOf = (key: string) => spent.get(key) ?? 0;

  it('takes up to 2 spent dots in one Resource', () => {
    expect(recoverProblem([{ resource: 'haven:squat', dots: 2 }], spentOf)).toBeUndefined();
    expect(recoverProblem([{ resource: 'haven:squat', dots: 1 }], spentOf)).toBeUndefined();
    expect(recoverProblem([{ resource: 'haven:squat', dots: 3 }], spentOf)).toBe('shape');
  });

  it('or 1 spent dot in each of two different Resources', () => {
    const two = [
      { resource: 'haven:squat', dots: 1 },
      { resource: 'wealth:', dots: 1 },
    ];
    expect(recoverProblem(two, spentOf)).toBeUndefined();
    // Two dots in one and one in another is more than one action gives.
    expect(
      recoverProblem(
        [
          { resource: 'haven:squat', dots: 2 },
          { resource: 'wealth:', dots: 1 },
        ],
        spentOf,
      ),
    ).toBe('shape');
    // The same Resource twice is one Resource.
    expect(
      recoverProblem(
        [
          { resource: 'haven:squat', dots: 1 },
          { resource: 'haven:squat', dots: 1 },
        ],
        spentOf,
      ),
    ).toBe('shape');
    // Three Resources: no.
    expect(
      recoverProblem([...two, { resource: 'mask:', dots: 1 }], (k) => (k === 'mask:' ? 1 : 1)),
    ).toBe('shape');
  });

  it('gives back only dots that are spent', () => {
    expect(recoverProblem([{ resource: 'wealth:', dots: 2 }], spentOf)).toBe('not-spent');
    expect(recoverProblem([{ resource: 'mask:', dots: 1 }], spentOf)).toBe('not-spent');
    expect(recoverProblem([{ resource: 'nope:', dots: 1 }], spentOf)).toBe('not-spent');
  });

  it('refuses an empty pick or one of no dots', () => {
    expect(recoverProblem([], spentOf)).toBe('empty');
    expect(recoverProblem([{ resource: 'wealth:', dots: 0 }], spentOf)).toBe('shape');
    expect(recoverProblem([{ resource: 'wealth:', dots: 1.5 }], spentOf)).toBe('shape');
  });

  it('removes the recovered dots from the spent ones', () => {
    expect(recoverDots({ spent: 2, lost: 1 }, 2)).toEqual({ spent: 0, lost: 1 });
    expect(recoverDots({ spent: 1, lost: 0 }, 2)).toEqual({ spent: 0, lost: 0 });
  });
});

describe('Downtime actions (Player Packet p. 113)', () => {
  it('gives 2 actions by default, and the Storyteller may allow 1 or more', () => {
    expect(DEFAULT_DOWNTIME_ACTIONS).toBe(2);
    expect(isDowntimeActions(1)).toBe(true);
    expect(isDowntimeActions(2)).toBe(true);
    expect(isDowntimeActions(10)).toBe(true);
    expect(isDowntimeActions(0)).toBe(false);
    expect(isDowntimeActions(11)).toBe(false);
    expect(isDowntimeActions(2.5)).toBe(false);
    expect(isDowntimeActions('2')).toBe(false);
  });

  it('counts the actions left, never below zero', () => {
    expect(actionsLeft(2, 0)).toBe(2);
    expect(actionsLeft(2, 1)).toBe(1);
    expect(actionsLeft(2, 3)).toBe(0);
  });
});
