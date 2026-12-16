import { describe, expect, it } from 'vitest';
import { LookupCache, concurrencyLimit, mapLimit } from '../src/web/lookups.js';

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A cache over a fake Discord whose answers the test sends by hand. */
function setup(max = 10) {
  let clock = 0;
  const pending: { key: string; resolve: (v: string) => void; reject: (e: Error) => void }[] = [];
  const cache = new LookupCache<string>({
    ttlMs: 100,
    maxStaleMs: 1000,
    max,
    now: () => clock,
    load: (key) => new Promise((resolve, reject) => pending.push({ key, resolve, reject })),
  });
  return {
    cache,
    pending,
    advance: (ms: number) => (clock += ms),
    answer: async (value: string) => {
      pending.shift()!.resolve(value);
      await tick();
    },
  };
}

describe('Discord lookup cache (#125)', () => {
  it('a decision reads again past the fresh time; display shows the old value meanwhile', async () => {
    const { cache, pending, advance, answer } = setup();
    const first = cache.shown('a');
    await answer('uno');
    expect(await first).toBe('uno');
    advance(150);
    // Display: at once, with one read started in the background.
    expect(await cache.shown('a')).toBe('uno');
    expect(pending).toHaveLength(1);
    // A decision joins that read and waits for it (Invariant 1).
    let decided: string | undefined;
    void cache.fresh('a').then((v) => (decided = v));
    await tick();
    expect(decided).toBeUndefined();
    expect(pending).toHaveLength(1);
    await answer('due');
    expect(decided).toBe('due');
    expect(await cache.fresh('a')).toBe('due');
    expect(pending).toHaveLength(0);
  });

  it('keeps the last known value when a refresh fails, and a decision sees the failure', async () => {
    const { cache, pending, advance, answer } = setup();
    const first = cache.shown('a');
    await answer('uno');
    await first;
    advance(150);
    expect(await cache.shown('a')).toBe('uno');
    pending.shift()!.reject(new Error('Discord down'));
    await tick();
    expect(await cache.shown('a')).toBe('uno');
    const decision = cache.fresh('a');
    pending.shift()!.reject(new Error('Discord down'));
    await expect(decision).rejects.toThrow('Discord down');
  });

  it('does not show a value older than the stale limit: it waits for Discord', async () => {
    const { cache, pending, advance, answer } = setup();
    const first = cache.shown('a');
    await answer('uno');
    await first;
    advance(1000);
    let shown: string | undefined;
    void cache.shown('a').then((v) => (shown = v));
    await tick();
    expect(shown).toBeUndefined();
    expect(pending).toHaveLength(1);
    await answer('due');
    expect(shown).toBe('due');
  });

  it('keeps at most `max` entries, dropping the oldest', async () => {
    const { cache, pending, answer } = setup(2);
    for (const key of ['a', 'b', 'c']) {
      const read = cache.shown(key);
      await answer(key);
      await read;
    }
    void cache.shown('b');
    void cache.shown('c');
    expect(pending).toHaveLength(0);
    void cache.shown('a');
    expect(pending.map((p) => p.key)).toEqual(['a']);
  });
});

describe('Discord lookup cache, peek (#126: names on the OBS scene)', () => {
  it('never waits: nothing before the first read, then the last known value', async () => {
    const { cache, pending, advance, answer } = setup();
    expect(cache.peek('a')).toBeUndefined();
    expect(pending.map((p) => p.key)).toEqual(['a']);
    // A second peek joins the read already going.
    expect(cache.peek('a')).toBeUndefined();
    expect(pending).toHaveLength(1);
    await answer('Bea');
    expect(cache.peek('a')).toBe('Bea');
    expect(pending).toHaveLength(0);
    // Older than the fresh time: still shown, read again in the background.
    advance(150);
    expect(cache.peek('a')).toBe('Bea');
    expect(pending).toHaveLength(1);
    await answer('Bea R.');
    expect(cache.peek('a')).toBe('Bea R.');
  });

  it('gives nothing past the stale limit, and keeps the old value when Discord fails', async () => {
    const { cache, pending, advance, answer } = setup();
    cache.peek('a');
    await answer('Bea');
    advance(150);
    cache.peek('a');
    pending.shift()!.reject(new Error('down'));
    await tick();
    expect(cache.peek('a')).toBe('Bea');
    advance(2000);
    expect(cache.peek('a')).toBeUndefined();
  });
});

describe('concurrency limit', () => {
  it('never runs more than the limit at once, and runs them all', async () => {
    let active = 0;
    let most = 0;
    const results = await mapLimit([1, 2, 3, 4, 5, 6, 7], 3, async (n) => {
      active++;
      most = Math.max(most, active);
      await new Promise((resolve) => setTimeout(resolve, 5));
      active--;
      return n * 10;
    });
    expect(most).toBe(3);
    expect(results).toEqual([10, 20, 30, 40, 50, 60, 70]);
  });

  it('frees its slot when a task fails', async () => {
    const run = concurrencyLimit(1);
    await expect(run(async () => Promise.reject(new Error('no')))).rejects.toThrow('no');
    expect(await run(async () => 'yes')).toBe('yes');
  });
});
