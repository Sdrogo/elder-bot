import type Database from 'better-sqlite3';
import type { SheetDraft } from '../game/creation.js';

/** Drafts a player can keep at once: enough to try a few ideas, not a storage service. */
export const MAX_DRAFTS = 10;

export interface Draft {
  id: number;
  ownerId: string;
  data: SheetDraft;
  createdAt: number;
  updatedAt: number;
}

/**
 * Which save this is (#143): `page` is a random id made when the wizard opens, `n` grows with
 * every change on that page. Only a page's own older save can be told apart and thrown away.
 */
export interface SaveMark {
  page: string;
  n: number;
}

/** The page id the wizard makes, and the counter, as the panel accepts them. */
export const isSaveMark = (v: unknown): v is SaveMark => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return false;
  const { page, n } = v as Record<string, unknown>;
  return (
    typeof page === 'string' &&
    /^[A-Za-z0-9_-]{8,40}$/.test(page) &&
    typeof n === 'number' &&
    Number.isSafeInteger(n) &&
    n >= 0
  );
};

interface Row {
  id: number;
  owner_id: string;
  data: string;
  created_at: number;
  updated_at: number;
}

const toDraft = (r: Row): Draft => ({
  id: r.id,
  ownerId: r.owner_id,
  data: JSON.parse(r.data) as SheetDraft,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

/**
 * Character sheets in progress from the creation wizard, one row per draft, the sheet as JSON.
 * They belong to a user, not to a server: the server is chosen when the character is created.
 */
export class Drafts {
  constructor(
    private readonly db: Database.Database,
    private readonly now: () => number = Date.now,
  ) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS character_drafts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        owner_id TEXT NOT NULL,
        data TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS character_drafts_owner ON character_drafts (owner_id);
    `);
    // Added with the save numbers (#143): older drafts have none and take any save.
    const columns = db.prepare('PRAGMA table_info(character_drafts)').all() as { name: string }[];
    // Each column on its own (security review of #146): a start that stopped between the two
    // still adds the missing one next time.
    for (const [name, type] of [
      ['save_page', 'TEXT'],
      ['save_n', 'INTEGER'],
    ] as const) {
      if (!columns.some((c) => c.name === name)) {
        db.exec(`ALTER TABLE character_drafts ADD COLUMN ${name} ${type}`);
      }
    }
  }

  /** The user's drafts, the last changed first. */
  ownedBy(ownerId: string): Draft[] {
    const rows = this.db
      .prepare(
        'SELECT * FROM character_drafts WHERE owner_id = ? ORDER BY updated_at DESC, id DESC',
      )
      .all(ownerId) as Row[];
    return rows.map(toDraft);
  }

  /** One of the user's drafts; someone else's is not found. */
  get(id: number, ownerId: string): Draft | undefined {
    const row = this.db
      .prepare('SELECT * FROM character_drafts WHERE id = ? AND owner_id = ?')
      .get(id, ownerId) as Row | undefined;
    return row && toDraft(row);
  }

  create(ownerId: string, data: SheetDraft, mark?: SaveMark): Draft | 'limit' {
    return this.db.transaction(() => {
      const { n } = this.db
        .prepare('SELECT COUNT(*) AS n FROM character_drafts WHERE owner_id = ?')
        .get(ownerId) as { n: number };
      if (n >= MAX_DRAFTS) return 'limit' as const;
      const at = this.now();
      const { lastInsertRowid } = this.db
        .prepare(
          `INSERT INTO character_drafts (owner_id, data, created_at, updated_at, save_page, save_n)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .run(ownerId, JSON.stringify(data), at, at, mark?.page ?? null, mark?.n ?? null);
      return this.get(Number(lastInsertRowid), ownerId)!;
    })();
  }

  /**
   * Saves one of the user's drafts; someone else's is not found. A save from the same page as the
   * stored one with a number no higher is older (it arrived late): nothing is written and the
   * stored draft comes back as `stale`. A save from another page, or without a mark, always wins
   * (the latest save, as before #143); one without a mark forgets the stored page.
   */
  update(
    id: number,
    ownerId: string,
    data: SheetDraft,
    mark?: SaveMark,
  ): { draft: Draft; stale: boolean } | undefined {
    const page = mark?.page ?? null;
    const n = mark?.n ?? null;
    // The owner is in the WHERE first, so the number never tells anything about another's draft.
    const { changes } = this.db
      .prepare(
        `UPDATE character_drafts SET data = ?, updated_at = ?, save_page = ?, save_n = ?
         WHERE id = ? AND owner_id = ?
           AND (? IS NULL OR save_page IS NULL OR save_n IS NULL
                OR save_page <> ? OR save_n < ?)`,
      )
      .run(JSON.stringify(data), this.now(), page, n, id, ownerId, page, page, n);
    const draft = this.get(id, ownerId);
    return draft && { draft, stale: changes === 0 };
  }

  delete(id: number, ownerId: string): boolean {
    return (
      this.db.prepare('DELETE FROM character_drafts WHERE id = ? AND owner_id = ?').run(id, ownerId)
        .changes > 0
    );
  }
}
