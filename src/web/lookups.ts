// What the panel asks Discord about people, servers and channels, kept in memory.
//
// Two ways to read the same entry (issue #125, Invariant 1):
//   - `fresh` for a decision (creating a Chronicle or a character, choosing a channel, handing
//     over): a value read from Discord less than `ttlMs` ago, or a new read that is awaited.
//   - `shown` for display only (/api/me): the last known value at once, even past `ttlMs`, with
//     a refresh in the background; only the first read of a key waits for Discord.
// A stale value therefore never decides who may do what: it only fills in a name or a channel.

/** How many panel lookups go to Discord at once; discord.js queues the rest per route. */
export const DISCORD_CONCURRENCY = 8;

/**
 * Runs tasks with at most `limit` of them in flight; the others wait their turn, in order.
 * Discord counts requests per route and in all (50 a second), so a user with many players or
 * servers must not send them all in the same instant.
 */
export function concurrencyLimit(limit: number) {
  let active = 0;
  const waiting: (() => void)[] = [];
  return async function run<T>(task: () => Promise<T>): Promise<T> {
    if (active >= limit) await new Promise<void>((resolve) => waiting.push(resolve));
    active++;
    try {
      return await task();
    } finally {
      active--;
      waiting.shift()?.();
    }
  };
}

/** `fn` over every item with at most `limit` running at once; results in the items' order. */
export function mapLimit<T, R>(
  items: Iterable<T>,
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const run = concurrencyLimit(limit);
  return Promise.all([...items].map((item) => run(() => fn(item))));
}

interface LookupOptions<V> {
  /** How long a read counts as fresh for a decision. */
  ttlMs: number;
  /** Past this age an entry is not shown either: it is read again and awaited. */
  maxStaleMs: number;
  /** The most entries kept; the oldest goes first. */
  max: number;
  now: () => number;
  /** Reads one key from Discord; a rejection stores nothing and keeps the last known value. */
  load: (key: string) => Promise<V>;
}

/** A bounded in-memory cache of one kind of Discord lookup, with one read in flight per key. */
export class LookupCache<V> {
  private readonly entries = new Map<string, { at: number; value: V }>();
  private readonly reading = new Map<string, Promise<V>>();

  constructor(private readonly opts: LookupOptions<V>) {}

  /** One read per key at a time: a second caller joins the read already going. */
  private read(key: string): Promise<V> {
    const going = this.reading.get(key);
    if (going) return going;
    const read = this.opts
      .load(key)
      .then((value) => {
        this.entries.delete(key);
        if (this.entries.size >= this.opts.max) {
          const oldest = this.entries.keys().next();
          if (!oldest.done) this.entries.delete(oldest.value);
        }
        this.entries.set(key, { at: this.opts.now(), value });
        return value;
      })
      .finally(() => this.reading.delete(key));
    this.reading.set(key, read);
    return read;
  }

  /** For a decision: read less than `ttlMs` ago, or read now. Rejects when Discord fails. */
  fresh(key: string): Promise<V> {
    const entry = this.entries.get(key);
    if (entry && this.opts.now() - entry.at < this.opts.ttlMs) return Promise.resolve(entry.value);
    return this.read(key);
  }

  /**
   * For display only: the last known value at once, refreshed in the background when it is
   * older than `ttlMs`. Never use it to decide anything (Invariant 1).
   */
  shown(key: string): Promise<V> {
    const entry = this.entries.get(key);
    const age = entry ? this.opts.now() - entry.at : Infinity;
    if (!entry || age >= this.opts.maxStaleMs) return this.read(key);
    if (age >= this.opts.ttlMs) this.read(key).catch(() => undefined);
    return Promise.resolve(entry.value);
  }

  /**
   * For display that cannot wait (the OBS stream's view, built every second): the last known
   * value at once, or undefined; a key never read, or older than `ttlMs`, is read in the
   * background for the next call. Past `maxStaleMs` it gives undefined, as `shown` would not
   * show it. Never use it to decide anything (Invariant 1).
   */
  peek(key: string): V | undefined {
    const entry = this.entries.get(key);
    const age = entry ? this.opts.now() - entry.at : Infinity;
    if (age >= this.opts.ttlMs) this.read(key).catch(() => undefined);
    return entry && age < this.opts.maxStaleMs ? entry.value : undefined;
  }
}
