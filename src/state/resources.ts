import type Database from 'better-sqlite3';
import {
  acquireDot,
  actionsLeft,
  askProblem,
  loseDot,
  recoverDots,
  recoverProblem,
  requestStatus,
  resourceState,
  spendDot,
  unspendDot,
  type RecoverPick,
  type AskProblem,
  type RecoverProblem,
  type RequestStatus,
  type ResourceMarks,
  type StoredRequestStatus,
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

/**
 * A request for one dot of a Resource (#158, #176, «Acquire Resources», Player Packet p. 113), as
 * the table reads it: the latest one per Resource in the Chronicle's latest Downtime.
 */
export interface AcquireRequest {
  id: number;
  resource: string;
  /** The subject as the owner typed it, for a Resource the sheet doesn't have yet. */
  detail?: string;
  status: RequestStatus;
  askedAt: number;
}

/**
 * Writes one new dot of a Resource on the sheet (#176): the store only keeps the marks beside
 * the sheet's dots, so the caller says how a dot is added. Called inside the transaction that
 * uses the downtime action; `detail` is the subject as typed, when the request had one.
 */
export type RaiseResource = (resource: string, detail: string | undefined) => void;

interface RequestRow {
  id: number;
  resource: string;
  detail: string | null;
  status: StoredRequestStatus;
  asked_at: number;
  downtime_id: number;
  ended_at: number | null;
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
    // #158: the owners' requests for a lost dot back, one row per request, kept once answered.
    // A new table on its own: what #152 made is not touched.
    db.exec(`
      CREATE TABLE IF NOT EXISTS resource_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        character_id INTEGER NOT NULL REFERENCES characters (id) ON DELETE CASCADE,
        downtime_id INTEGER NOT NULL REFERENCES chronicle_downtimes (id) ON DELETE CASCADE,
        resource TEXT NOT NULL,
        asked_by TEXT NOT NULL,
        asked_at INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'waiting',
        answered_by TEXT,
        answered_at INTEGER);
      CREATE INDEX IF NOT EXISTS resource_requests_character
        ON resource_requests (character_id, downtime_id);
    `);
    // #176: a request may be for a Resource the sheet doesn't have: its subject as typed. One
    // new column, empty on the rows already there (Invariant 6).
    const columns = db.prepare(`PRAGMA table_info(resource_requests)`).all() as { name: string }[];
    if (!columns.some((c) => c.name === 'detail')) {
      db.exec('ALTER TABLE resource_requests ADD COLUMN detail TEXT');
    }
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
      this.useAction(open.id, characterId);
      return { used: used + 1, actions: open.actions };
    })();
  }

  /** One downtime action of the character used in Downtime `downtimeId`. */
  private useAction(downtimeId: number, characterId: number): void {
    this.db
      .prepare(
        `INSERT INTO downtime_actions (downtime_id, character_id, used) VALUES (?, ?, 1)
         ON CONFLICT (downtime_id, character_id) DO UPDATE SET used = used + 1`,
      )
      .run(downtimeId, characterId);
  }

  /** The Resource keys of the character's requests waiting in Downtime `downtimeId`. */
  private waitingIn(downtimeId: number, characterId: number): string[] {
    const rows = this.db
      .prepare(
        `SELECT resource FROM resource_requests
         WHERE downtime_id = ? AND character_id = ? AND status = 'waiting' ORDER BY id`,
      )
      .all(downtimeId, characterId) as { resource: string }[];
    return rows.map((r) => r.resource);
  }

  /**
   * The character's «Acquire Resources» requests in its Chronicle's latest Downtime, open or
   * ended, the latest per Resource (#158): a request still waiting when that Downtime ended reads
   * 'lapsed' («scaduta») until the next Downtime opens. Withdrawn ones are left out.
   */
  requestsOf(characterId: number, chronicleId: number | undefined): AcquireRequest[] {
    if (chronicleId === undefined) return [];
    const rows = this.db
      .prepare(
        `SELECT r.id, r.resource, r.detail, r.status, r.asked_at, r.downtime_id, d.ended_at
         FROM resource_requests r JOIN chronicle_downtimes d ON d.id = r.downtime_id
         WHERE r.character_id = ? AND r.downtime_id =
           (SELECT MAX(id) FROM chronicle_downtimes WHERE chronicle_id = ?)
         ORDER BY r.id DESC`,
      )
      .all(characterId, chronicleId) as RequestRow[];
    const latest = new Map<string, AcquireRequest>();
    for (const r of rows) {
      if (latest.has(r.resource)) continue;
      latest.set(r.resource, {
        id: r.id,
        resource: r.resource,
        ...(r.detail ? { detail: r.detail } : {}),
        status: requestStatus(r.status, r.ended_at === null),
        askedAt: r.asked_at,
      });
    }
    return [...latest.values()].filter((r) => r.status !== 'withdrawn').reverse();
  }

  /** The character's requests waiting for the Storyteller in the Chronicle's open Downtime. */
  waitingRequests(characterId: number, chronicleId: number | undefined): AcquireRequest[] {
    return this.requestsOf(characterId, chronicleId).filter((r) => r.status === 'waiting');
  }

  /**
   * The owner asks the Storyteller for one dot of `resource` (a Resource with `total` dots on the
   * sheet, 0 for a new one, written with `detail`), in the Chronicle's open Downtime: a lost dot
   * back, or one more up to `max`. No action is used until the approval; refused, with nothing
   * written, as `askProblem` says (src/game/resources.ts).
   */
  ask(
    characterId: number,
    chronicleId: number | undefined,
    resource: string,
    total: number,
    userId: string,
    max: number,
    detail?: string,
  ): { id: number } | AskProblem {
    return this.db.transaction(() => {
      const open = chronicleId === undefined ? undefined : this.openDowntime(chronicleId);
      const share = open && this.downtimeOf(characterId, chronicleId);
      const state = resourceState(total, this.row(characterId, resource));
      const waiting = open ? this.waitingIn(open.id, characterId) : [];
      const problem = askProblem(resource, state, share, waiting, max);
      if (problem) return problem;
      const { lastInsertRowid } = this.db
        .prepare(
          `INSERT INTO resource_requests
             (character_id, downtime_id, resource, asked_by, asked_at, detail)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .run(characterId, open!.id, resource, userId, this.now(), detail?.trim() || null);
      return { id: Number(lastInsertRowid) };
    })();
  }

  /**
   * Withdraws a request still waiting in the open Downtime of the character's Chronicle; false
   * when there is none.
   */
  withdraw(characterId: number, chronicleId: number | undefined, requestId: number): boolean {
    const open = chronicleId === undefined ? undefined : this.openDowntime(chronicleId);
    if (!open) return false;
    const { changes } = this.db
      .prepare(
        `UPDATE resource_requests SET status = 'withdrawn', answered_at = ?
         WHERE id = ? AND character_id = ? AND downtime_id = ? AND status = 'waiting'`,
      )
      .run(this.now(), requestId, characterId, open.id);
    return changes > 0;
  }

  /**
   * The Storyteller's answer to a request (#158, #176): approved, a lost dot comes back, or with
   * none lost the Resource gains one (`raise` writes it on the sheet), and one of the character's
   * actions in the open Downtime is used, in one transaction that reads the marks and the actions
   * again; refused, nothing changes. 'answered' when the request is not waiting in the
   * Chronicle's open Downtime any more (answered, withdrawn, lapsed), so two quick taps give one
   * dot; 'no-actions' or 'at-max' when it can't be paid now (it stays waiting). The action is
   * not returned when the dot is taken away again (#158, answer 5).
   */
  answer(
    characterId: number,
    chronicleId: number | undefined,
    requestId: number,
    approved: boolean,
    totals: ReadonlyMap<string, number>,
    userId: string,
    max: number,
    raise: RaiseResource,
  ): { status: 'approved' | 'refused' } | 'answered' | 'no-actions' | 'at-max' {
    return this.db.transaction(() => {
      const open = chronicleId === undefined ? undefined : this.openDowntime(chronicleId);
      const row = this.db
        .prepare(
          `SELECT resource, detail FROM resource_requests
           WHERE id = ? AND character_id = ? AND downtime_id = ? AND status = 'waiting'`,
        )
        .get(requestId, characterId, open?.id ?? -1) as
        { resource: string; detail: string | null } | undefined;
      if (!open || !row) return 'answered' as const;
      if (approved) {
        if (actionsLeft(open.actions, this.used(open.id, characterId)) < 1) {
          return 'no-actions' as const;
        }
        const next = acquireDot(
          totals.get(row.resource) ?? 0,
          this.row(characterId, row.resource) ?? { spent: 0, lost: 0 },
          max,
        );
        if (next === 'at-max') return next;
        this.write(characterId, row.resource, next.marks, null);
        if (next.raised) raise(row.resource, row.detail ?? undefined);
        this.useAction(open.id, characterId);
      }
      const status = approved ? ('approved' as const) : ('refused' as const);
      this.db
        .prepare(
          `UPDATE resource_requests SET status = ?, answered_by = ?, answered_at = ? WHERE id = ?`,
        )
        .run(status, userId, this.now(), requestId);
      return { status };
    })();
  }

  /**
   * The Storyteller gives one dot straight from the sheet, with no request (#158, AC5; #176): a
   * lost dot back, or one more up to `max` (`raise` writes it, with `detail` for a new Resource),
   * for one of the character's actions in the open Downtime, as an approval. A request waiting
   * for that Resource is answered by it (approved), so it can't be paid a second time.
   */
  acquire(
    characterId: number,
    chronicleId: number | undefined,
    resource: string,
    total: number,
    userId: string,
    max: number,
    raise: RaiseResource,
    detail?: string,
  ): { used: number } | 'no-downtime' | 'no-actions' | 'at-max' {
    return this.db.transaction(() => {
      const open = chronicleId === undefined ? undefined : this.openDowntime(chronicleId);
      if (!open) return 'no-downtime' as const;
      const used = this.used(open.id, characterId);
      if (actionsLeft(open.actions, used) < 1) return 'no-actions' as const;
      const next = acquireDot(total, this.row(characterId, resource) ?? { spent: 0, lost: 0 }, max);
      if (next === 'at-max') return next;
      this.write(characterId, resource, next.marks, null);
      if (next.raised) raise(resource, detail);
      this.useAction(open.id, characterId);
      this.db
        .prepare(
          `UPDATE resource_requests SET status = 'approved', answered_by = ?, answered_at = ?
           WHERE downtime_id = ? AND character_id = ? AND resource = ? AND status = 'waiting'`,
        )
        .run(userId, this.now(), open.id, characterId, resource);
      return { used: used + 1 };
    })();
  }
}
