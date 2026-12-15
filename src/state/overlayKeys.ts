import type Database from 'better-sqlite3';
import { createHash, randomBytes } from 'node:crypto';

/** Prefix that makes a leaked key easy to recognise in logs and secret scanners. */
const PREFIX = 'elk_';

/** The database keeps only a hash: a copy of the database can't be used as a key. */
const hash = (key: string) => createHash('sha256').update(key).digest('hex');

/**
 * Keys for the Storyteller's OBS overlay: one per user, made in the web panel. The overlay
 * sends it to read the Chronicle on air and to move trackers from the Stream Deck.
 */
export class OverlayKeys {
  constructor(
    private readonly db: Database.Database,
    private readonly now: () => number = Date.now,
  ) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS overlay_keys (
        user_id TEXT PRIMARY KEY, key_hash TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL);
    `);
  }

  /** Makes a new key for the user, replacing the old one. The key is shown only once. */
  create(userId: string): string {
    const key = PREFIX + randomBytes(32).toString('base64url');
    this.db
      .prepare(
        `INSERT INTO overlay_keys (user_id, key_hash, created_at) VALUES (?, ?, ?)
         ON CONFLICT (user_id) DO UPDATE SET key_hash = excluded.key_hash,
           created_at = excluded.created_at`,
      )
      .run(userId, hash(key), this.now());
    return key;
  }

  /** The user a key belongs to. */
  userOf(key: string | undefined): string | undefined {
    if (!key || !key.startsWith(PREFIX) || key.length > 100) return undefined;
    const row = this.db
      .prepare('SELECT user_id FROM overlay_keys WHERE key_hash = ?')
      .get(hash(key)) as { user_id: string } | undefined;
    return row?.user_id;
  }

  /** When the user's key was made, if they have one. */
  createdAt(userId: string): number | undefined {
    const row = this.db
      .prepare('SELECT created_at FROM overlay_keys WHERE user_id = ?')
      .get(userId) as { created_at: number } | undefined;
    return row?.created_at;
  }

  revoke(userId: string): void {
    this.db.prepare('DELETE FROM overlay_keys WHERE user_id = ?').run(userId);
  }
}

/** What a view key opens: the whole scene with the webcams, or everything but the webcams. */
export interface ViewAccess {
  userId: string;
  cams: boolean;
}

const VIEW_PREFIX = 'elv_';
/** The key for Browser Sources that show no webcam: the roll box, the music, the panel's preview. */
const NO_CAMS_PREFIX = 'elr_';

/**
 * View keys for the OBS Browser Sources, which can only put a secret in the URL. A view key
 * shows the frames of the Storyteller's Chronicle on air and nothing else, so it is kept as
 * it is: the panel can show the OBS addresses again at any time.
 *
 * The full key also carries the VDO.Ninja ids of the webcams, and on VDO.Ninja the same id
 * that shows a webcam can send one in its place: treat it like a password. The second key,
 * without webcams, is for the sources that don't need them.
 */
export class ViewKeys {
  constructor(
    private readonly db: Database.Database,
    private readonly now: () => number = Date.now,
  ) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS overlay_view_keys (
        user_id TEXT PRIMARY KEY, view_key TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL);
    `);
    const columns = db.prepare('PRAGMA table_info(overlay_view_keys)').all() as { name: string }[];
    // Added with the key without webcams; older rows get one on first use.
    if (!columns.some((c) => c.name === 'no_cams_key')) {
      db.exec('ALTER TABLE overlay_view_keys ADD COLUMN no_cams_key TEXT');
      db.exec(
        'CREATE UNIQUE INDEX IF NOT EXISTS overlay_view_keys_no_cams ON overlay_view_keys (no_cams_key)',
      );
    }
  }

  /** The user's view key, made on first use. */
  get(userId: string): string {
    const row = this.db
      .prepare('SELECT view_key FROM overlay_view_keys WHERE user_id = ?')
      .get(userId) as { view_key: string } | undefined;
    return row?.view_key ?? this.renew(userId);
  }

  /** The user's key without webcams, made on first use like the view key. */
  noCams(userId: string): string {
    this.get(userId);
    const row = this.db
      .prepare('SELECT no_cams_key FROM overlay_view_keys WHERE user_id = ?')
      .get(userId) as { no_cams_key: string | null };
    if (row.no_cams_key) return row.no_cams_key;
    const key = NO_CAMS_PREFIX + randomBytes(24).toString('base64url');
    this.db
      .prepare('UPDATE overlay_view_keys SET no_cams_key = ? WHERE user_id = ?')
      .run(key, userId);
    return key;
  }

  /** New view keys, both of them: every OBS address made with the old ones stops working. */
  renew(userId: string): string {
    const key = VIEW_PREFIX + randomBytes(24).toString('base64url');
    const noCams = NO_CAMS_PREFIX + randomBytes(24).toString('base64url');
    this.db
      .prepare(
        `INSERT INTO overlay_view_keys (user_id, view_key, no_cams_key, created_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT (user_id) DO UPDATE SET view_key = excluded.view_key,
           no_cams_key = excluded.no_cams_key, created_at = excluded.created_at`,
      )
      .run(userId, key, noCams, this.now());
    return key;
  }

  /** Whose key this is, and whether it shows the webcams. */
  access(key: string | null | undefined): ViewAccess | undefined {
    if (!key || key.length > 100) return undefined;
    if (key.startsWith(VIEW_PREFIX)) {
      const row = this.db
        .prepare('SELECT user_id FROM overlay_view_keys WHERE view_key = ?')
        .get(key) as { user_id: string } | undefined;
      return row && { userId: row.user_id, cams: true };
    }
    if (key.startsWith(NO_CAMS_PREFIX)) {
      const row = this.db
        .prepare('SELECT user_id FROM overlay_view_keys WHERE no_cams_key = ?')
        .get(key) as { user_id: string } | undefined;
      return row && { userId: row.user_id, cams: false };
    }
    return undefined;
  }

  userOf(key: string | null | undefined): string | undefined {
    return this.access(key)?.userId;
  }
}
