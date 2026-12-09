import type Database from 'better-sqlite3';
import type { SecretBox } from './secretBox.js';

/** Where a Storyteller's Ex Libris account stands, as the panel shows it. */
export interface LinkState {
  /** none: not linked; ok: linked; invalid: Ex Libris refused the key, or it can't be read back. */
  state: 'none' | 'ok' | 'invalid';
  name?: string;
  linkedAt?: number;
}

/**
 * Each Storyteller's Ex Libris API key, one per Discord user, kept encrypted. The key is
 * never returned by any API and never logged; only the client that calls Ex Libris reads it.
 */
export class ExLibrisLinks {
  constructor(
    private readonly db: Database.Database,
    private readonly box: SecretBox,
    private readonly now: () => number = Date.now,
  ) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS exlibris_links (
        user_id TEXT PRIMARY KEY,
        api_url TEXT NOT NULL,
        key_enc BLOB NOT NULL,
        account_id TEXT NOT NULL,
        display_name TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'ok',
        linked_at INTEGER NOT NULL);
    `);
  }

  /** Saves the key, replacing any earlier one. `apiUrl` is the API it was checked against. */
  link(userId: string, apiUrl: string, key: string, account: { id: string; name: string }): void {
    this.db
      .prepare(
        `INSERT INTO exlibris_links (user_id, api_url, key_enc, account_id, display_name, status, linked_at)
         VALUES (?, ?, ?, ?, ?, 'ok', ?)
         ON CONFLICT (user_id) DO UPDATE SET api_url = excluded.api_url, key_enc = excluded.key_enc,
           account_id = excluded.account_id, display_name = excluded.display_name,
           status = 'ok', linked_at = excluded.linked_at`,
      )
      .run(userId, apiUrl, this.box.seal(key, userId), account.id, account.name, this.now());
  }

  private row(userId: string) {
    return this.db.prepare('SELECT * FROM exlibris_links WHERE user_id = ?').get(userId) as
      | {
          api_url: string;
          key_enc: Buffer;
          display_name: string;
          status: string;
          linked_at: number;
        }
      | undefined;
  }

  /** A link made against another API (staging vs production) counts as no link at all. */
  state(userId: string, apiUrl: string): LinkState {
    const row = this.row(userId);
    if (!row || row.api_url !== apiUrl) return { state: 'none' };
    const readable = this.box.open(row.key_enc, userId) !== undefined;
    return {
      state: row.status === 'ok' && readable ? 'ok' : 'invalid',
      name: row.display_name,
      linkedAt: row.linked_at,
    };
  }

  /** The key to call the API with, only while the link is good and made for this API. */
  keyOf(userId: string, apiUrl: string): string | undefined {
    const row = this.row(userId);
    if (!row || row.api_url !== apiUrl || row.status !== 'ok') return undefined;
    return this.box.open(row.key_enc, userId);
  }

  /** Ex Libris answered 401: the key is revoked or wrong. */
  markInvalid(userId: string): void {
    this.db.prepare("UPDATE exlibris_links SET status = 'invalid' WHERE user_id = ?").run(userId);
  }

  unlink(userId: string): void {
    this.db.prepare('DELETE FROM exlibris_links WHERE user_id = ?').run(userId);
  }
}
