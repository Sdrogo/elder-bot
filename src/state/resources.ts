import type Database from 'better-sqlite3';
import {
  actionsLeft,
  loseDot,
  recoverDots,
  recoverProblem,
  resourceState,
  spendDot,
  unspendDot,
  type RecoverPick,
  type RecoverProblem,
  type ResourceMarks,
} from '../game/resources.js';

/**
 * How long after a spend its undo is still taken (#152, AC2). The sheet offers it for a few
 * seconds (the toast); the server allows more, for a slow answer, and only once per spend.
 */
export const SPEND_UNDO_MS = 30_000;

/** A Chronicle's Downtime (Player Packet p. 113): each character has `actions` until it ends. */
export interface Downtime {
  id: number;
  chronicleId: number;
  actions: number;
  startedAt: number;
}

/** A character's share of the open Downtime. */
export interface DowntimeActions {
  actions: number;
  used: number;
  left: number;
}

interface MarkRow {
  resource: string;
  spent: number;
  lost: number;
  spent_at: number | null;
}

interface DowntimeRow {
  id: number;
  chronicle_id: number;
  actions: number;
  started_at: number;
}

const toDowntime = (r: DowntimeRow): Downtime => ({
  id: r.id,
  chronicleId: r.chronicle_id,
  actions: r.actions,
  startedAt: r.started_at,
});

/**
 * Spent and lost Resource dots on the sheets, and the Chronicles' Downtimes (#152). A Resource is
 * named by `resourceKey()` (src/game/creation.ts), its dots come from the sheet: this only stores
 * the marks beside them, so a sheet with no row has nothing spent or lost. Every change runs in
 * one transaction that reads the marks again, so two quick taps can't spend one dot twice or use
 * one action twice. The counts are the rules' (src/game/resources.ts).
 */
export class ResourceLedger {
  constructor(
    private readonly db: Database.Database,
    private readonly now: () => number = Date.now,
  ) {
    // Three new tables, each made on its own (a start that stopped half way makes the rest
    // next time). Nothing existing changes: additive only (Invariant 6).
    db.exec(`
      CREATE TABLE IF NOT EXISTS character_resources (
        character_id INTEGER NOT NULL REFERENCES characters (id) ON DELETE CASCADE,
        resource TEXT NOT NULL,
        spent INTEGER NOT NULL DEFAULT 0,
        lost INTEGER NOT NULL DEFAULT 0,
        spent_at INTEGER,
        PRIMARY KEY (character_id, resource));
    `);
    db.exec(`
      CREATE TABLE IF NOT EXISTS chronicle_downtimes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        chronicle_id INTEGER NOT NULL REFERENCES chronicles (id) ON DELETE CASCADE,
        actions INTEGER NOT NULL,
        started_at INTEGER NOT NULL,
        ended_at INTEGER);
      CREATE INDEX IF NOT EXISTS chronicle_downtimes_chronicle
        ON chronicle_downtimes (chronicle_id, ended_at);
    `);
    db.exec(`
      CREATE TABLE IF NOT EXISTS downtime_actions (
        downtime_id INTEGER NOT NULL REFERENCES chronicle_downtimes (id) ON DELETE CASCADE,
        character_id INTEGER NOT NULL REFERENCES characters (id) ON DELETE CASCADE,
        used INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (downtime_id, character_id));
    `);
  }

  /** The marks of a character's Resources, by Resource key; none for a Resource never marked. */
  marksOf(characterId: number): Map<string, ResourceMarks> {
    const rows = this.db
      .prepare(
        'SELECT resource, spent, lost, spent_at FROM character_resources WHERE character_id = ?',
      )
      .all(characterId) as MarkRow[];
    return new Map(rows.map((r) => [r.resource, { spent: r.spent, lost: r.lost }]));
  }

  private row(characterId: number, resource: string): MarkRow | undefined {
    return this.db
      .prepare(
        `SELECT resource, spent, lost, spent_at FROM character_resources
         WHERE character_id = ? AND resource = ?`,
      )
      .get(characterId, resource) as MarkRow | undefined;
  }

  private write(
    characterId: number,
    resource: string,
    marks: ResourceMarks,
    spentAt: number | null,
  ): void {
    this.db
      .prepare(
        `INSERT INTO character_resources (character_id, resource, spent, lost, spent_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (character_id, resource)
         DO UPDATE SET spent = excluded.spent, lost = excluded.lost, spent_at = excluded.spent_at`,
      )
      .run(characterId, resource, marks.spent, marks.lost, spentAt);
  }

  /** Spends one dot of a Resource that has `total` dots on the sheet now. */
  spend(characterId: number, resource: string, total: number): ResourceMarks | 'none-left' {
    return this.db.transaction(() => {
      const r = this.row(characterId, resource);
      const next = spendDot(total, r ?? { spent: 0, lost: 0 });
      if (next !== 'none-left') this.write(characterId, resource, next, this.now());
      return next;
    })();
  }

  /**
   * Takes back the last spend of a Resource, within SPEND_UNDO_MS and once: 'expired' when there
   * is no recent spend to take back (too late, already undone, or the dot moved since).
   */
  undo(characterId: number, resource: string, total: number): ResourceMarks | 'expired' {
    return this.db.transaction(() => {
      const r = this.row(characterId, resource);
      if (!r || r.spent_at === null || this.now() - r.spent_at > SPEND_UNDO_MS) {
        return 'expired' as const;
      }
      const next = unspendDot(total, r);
      if (next === 'none-spent') return 'expired' as const;
      this.write(characterId, resource, next, null);
      return next;
    })();
  }

  /** Loses one dot for good, spent or not (`which`); the spend before it can't be undone. */
  lose(
    characterId: number,
    resource: string,
    total: number,
    which: 'spent' | 'unspent',
  ): ResourceMarks | 'none' {
    return this.db.transaction(() => {
      const r = this.row(characterId, resource);
      const next = loseDot(total, r ?? { spent: 0, lost: 0 }, which);
      if (next !== 'none') this.write(characterId, resource, next, null);
      return next;
    })();
  }

  /** The Chronicle's open Downtime, if any. */
  openDowntime(chronicleId: number): Downtime | undefined {
    const row = this.db
      .prepare(
        `SELECT id, chronicle_id, actions, started_at FROM chronicle_downtimes
         WHERE chronicle_id = ? AND ended_at IS NULL ORDER BY id DESC LIMIT 1`,
      )
      .get(chronicleId) as DowntimeRow | undefined;
    return row && toDowntime(row);
  }

  /** Opens a Downtime with `actions` per character; 'open' when one is open already. */
  startDowntime(chronicleId: number, actions: number): Downtime | 'open' {
    return this.db.transaction(() => {
      if (this.openDowntime(chronicleId)) return 'open' as const;
      this.db
        .prepare(
          'INSERT INTO chronicle_downtimes (chronicle_id, actions, started_at) VALUES (?, ?, ?)',
        )
        .run(chronicleId, actions, this.now());
      return this.openDowntime(chronicleId)!;
    })();
  }

  /**
   * Ends the open Downtime; false when none is open. Unused actions are lost: the next Downtime
   * starts from its own number (#152, the product owner's answer 1).
   */
  endDowntime(chronicleId: number): boolean {
    const { changes } = this.db
      .prepare(
        'UPDATE chronicle_downtimes SET ended_at = ? WHERE chronicle_id = ? AND ended_at IS NULL',
      )
      .run(this.now(), chronicleId);
    return changes > 0;
  }

  private used(downtimeId: number, characterId: number): number {
    const row = this.db
      .prepare('SELECT used FROM downtime_actions WHERE downtime_id = ? AND character_id = ?')
      .get(downtimeId, characterId) as { used: number } | undefined;
    return row?.used ?? 0;
  }

  /** The character's actions in its Chronicle's open Downtime; undefined when none is open. */
  downtimeOf(characterId: number, chronicleId: number | undefined): DowntimeActions | undefined {
    if (chronicleId === undefined) return undefined;
    const open = this.openDowntime(chronicleId);
    if (!open) return undefined;
    const used = this.used(open.id, characterId);
    return { actions: open.actions, used, left: actionsLeft(open.actions, used) };
  }

  /**
   * One Recover Resources action (Player Packet p. 113) in the Chronicle's open Downtime:
   * `totals` are the sheet's dots by Resource. Refused, with nothing changed, outside a Downtime,
   * without an action left, or for a pick the rule refuses.
   */
  recover(
    characterId: number,
    chronicleId: number | undefined,
    picks: readonly RecoverPick[],
    totals: ReadonlyMap<string, number>,
  ): { used: number; actions: number } | 'no-downtime' | 'no-actions' | RecoverProblem {
    return this.db.transaction(() => {
      const open = chronicleId === undefined ? undefined : this.openDowntime(chronicleId);
      if (!open) return 'no-downtime' as const;
      const used = this.used(open.id, characterId);
      if (actionsLeft(open.actions, used) < 1) return 'no-actions' as const;
      const marks = this.marksOf(characterId);
      const spentOf = (key: string) =>
        totals.has(key) ? resourceState(totals.get(key)!, marks.get(key)).spent : 0;
      const problem = recoverProblem(picks, spentOf);
      if (problem) return problem;
      for (const p of picks) {
        const total = totals.get(p.resource)!;
        const s = resourceState(total, marks.get(p.resource));
        this.write(characterId, p.resource, recoverDots(s, p.dots), null);
      }
      this.db
        .prepare(
          `INSERT INTO downtime_actions (downtime_id, character_id, used) VALUES (?, ?, 1)
           ON CONFLICT (downtime_id, character_id) DO UPDATE SET used = used + 1`,
        )
        .run(open.id, characterId);
      return { used: used + 1, actions: open.actions };
    })();
  }
}
