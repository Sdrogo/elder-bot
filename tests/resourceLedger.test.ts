import Database from 'better-sqlite3';
import { describe, expect, it } from 'vitest';
import { newCharacter } from '../src/game/character.js';
import { Campaign } from '../src/state/campaign.js';
import { ResourceLedger, SPEND_UNDO_MS } from '../src/state/resources.js';
import { brujah } from './fixtures/sheets.js';

/** A database as main had it before #152, with a Chronicle and a character with a full sheet. */
function oldDatabase() {
  const db = new Database(':memory:');
  const campaign = new Campaign(db);
  const chronicle = campaign.createChronicle({
    guildId: 'g',
    storytellerId: '111',
    name: 'Notti',
    sect: 'camarilla',
  });
  const c = campaign.createCharacter({
    guildId: 'g',
    ownerId: '222',
    name: 'Bruno',
    clan: 'brujah',
    values: newCharacter({ tier: 'neonate', stamina: 3, composure: 3, resolve: 2 }),
    sheet: { data: brujah(), approvals: [] },
  });
  if (typeof chronicle !== 'object' || typeof c !== 'object') throw new Error('setup');
  campaign.join(chronicle.id, c.id);
  return { db, campaign, chronicle, character: c };
}

/** What the store asked to be written on the sheet: one line per new dot (#176). */
const raised: string[] = [];
const raise = (resource: string, detail: string | undefined) => {
  raised.push(detail === undefined ? resource : `${resource}|${detail}`);
};

const tables = (db: Database.Database) =>
  (
    db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all() as {
      name: string;
    }[]
  ).map((t) => t.name);

describe('ResourceLedger (#152)', () => {
  it('opens a database made before #152: the old sheet has nothing spent or lost', () => {
    const { db, character, chronicle } = oldDatabase();
    expect(tables(db)).not.toContain('character_resources');
    const ledger = new ResourceLedger(db);
    expect(tables(db)).toEqual(
      expect.arrayContaining(['character_resources', 'chronicle_downtimes', 'downtime_actions']),
    );
    expect(ledger.marksOf(character.id)).toEqual(new Map());
    expect(ledger.openDowntime(chronicle.id)).toBeUndefined();
    // A second start on the new shape changes nothing.
    ledger.spend(character.id, 'wealth:', 2);
    new ResourceLedger(db);
    expect(ledger.marksOf(character.id).get('wealth:')).toMatchObject({ spent: 1, lost: 0 });
    db.close();
  });

  it('adds the missing tables after a start that stopped half way', () => {
    const { db, character, chronicle } = oldDatabase();
    // Only the first table was made before the start stopped.
    db.exec(`CREATE TABLE character_resources (
        character_id INTEGER NOT NULL REFERENCES characters (id) ON DELETE CASCADE,
        resource TEXT NOT NULL,
        spent INTEGER NOT NULL DEFAULT 0,
        lost INTEGER NOT NULL DEFAULT 0,
        spent_at INTEGER,
        PRIMARY KEY (character_id, resource));`);
    db.prepare(
      'INSERT INTO character_resources (character_id, resource, spent) VALUES (?, ?, 1)',
    ).run(character.id, 'haven:squat');
    const ledger = new ResourceLedger(db, () => 1000);
    expect(ledger.marksOf(character.id).get('haven:squat')).toMatchObject({ spent: 1, lost: 0 });
    expect(ledger.startDowntime(chronicle.id, 2)).toMatchObject({ actions: 2 });
    db.close();
  });

  it('spends, undoes within the window and only once', () => {
    let now = 1000;
    const { db, character } = oldDatabase();
    const ledger = new ResourceLedger(db, () => now);
    expect(ledger.spend(character.id, 'wealth:', 2)).toEqual({ spent: 1, lost: 0 });
    expect(ledger.spend(character.id, 'wealth:', 2)).toEqual({ spent: 2, lost: 0 });
    expect(ledger.spend(character.id, 'wealth:', 2)).toBe('none-left');
    now += SPEND_UNDO_MS;
    expect(ledger.undo(character.id, 'wealth:', 2)).toEqual({ spent: 1, lost: 0 });
    // The undo is used: a second one is not a free recovery.
    expect(ledger.undo(character.id, 'wealth:', 2)).toBe('expired');
    ledger.spend(character.id, 'wealth:', 2);
    now += SPEND_UNDO_MS + 1;
    expect(ledger.undo(character.id, 'wealth:', 2)).toBe('expired');
    expect(ledger.undo(character.id, 'mask:', 2)).toBe('expired');
    expect(ledger.marksOf(character.id).get('wealth:')).toMatchObject({ spent: 2 });
    db.close();
  });

  it('loses a dot for good, spent or not', () => {
    const { db, character } = oldDatabase();
    const ledger = new ResourceLedger(db, () => 1);
    ledger.spend(character.id, 'haven:squat', 2);
    expect(ledger.lose(character.id, 'haven:squat', 2, 'spent')).toEqual({ spent: 0, lost: 1 });
    expect(ledger.lose(character.id, 'haven:squat', 2, 'spent')).toBe('none');
    expect(ledger.lose(character.id, 'haven:squat', 2, 'unspent')).toEqual({ spent: 0, lost: 2 });
    expect(ledger.lose(character.id, 'haven:squat', 2, 'unspent')).toBe('none');
    // The undo of a spend whose dot was lost since gives nothing back.
    expect(ledger.undo(character.id, 'haven:squat', 2)).toBe('expired');
    db.close();
  });

  it('opens and ends one Downtime per Chronicle, its actions counted per character', () => {
    const { db, campaign, character, chronicle } = oldDatabase();
    const ledger = new ResourceLedger(db, () => 5);
    const started = ledger.startDowntime(chronicle.id, 1);
    expect(started).toMatchObject({ chronicleId: chronicle.id, actions: 1, startedAt: 5 });
    expect(ledger.startDowntime(chronicle.id, 3)).toBe('open');
    ledger.spend(character.id, 'haven:squat', 2);
    ledger.spend(character.id, 'haven:squat', 2);
    ledger.spend(character.id, 'wealth:', 2);
    const totals = new Map([
      ['haven:squat', 2],
      ['wealth:', 2],
    ]);
    const used = ledger.recover(
      character.id,
      chronicle.id,
      [{ resource: 'haven:squat', dots: 2 }],
      totals,
    );
    expect(used).toEqual({ used: 1, actions: 1 });
    expect(ledger.marksOf(character.id).get('haven:squat')).toMatchObject({ spent: 0 });
    // No action left: nothing comes back.
    expect(
      ledger.recover(character.id, chronicle.id, [{ resource: 'wealth:', dots: 1 }], totals),
    ).toBe('no-actions');
    expect(ledger.marksOf(character.id).get('wealth:')).toMatchObject({ spent: 1 });
    // Ended: the actions left are lost, and no recovery outside a Downtime.
    expect(ledger.endDowntime(chronicle.id)).toBe(true);
    expect(ledger.endDowntime(chronicle.id)).toBe(false);
    expect(ledger.openDowntime(chronicle.id)).toBeUndefined();
    expect(
      ledger.recover(character.id, chronicle.id, [{ resource: 'wealth:', dots: 1 }], totals),
    ).toBe('no-downtime');
    // The next Downtime starts from its own number.
    ledger.startDowntime(chronicle.id, 2);
    expect(ledger.downtimeOf(character.id, chronicle.id)).toMatchObject({ actions: 2, used: 0 });
    // A bad pick uses no action.
    expect(
      ledger.recover(character.id, chronicle.id, [{ resource: 'wealth:', dots: 2 }], totals),
    ).toBe('not-spent');
    expect(ledger.downtimeOf(character.id, chronicle.id)).toMatchObject({ used: 0 });
    // Deleting the character takes its marks along.
    campaign.deleteCharacter(character.id);
    expect(ledger.marksOf(character.id)).toEqual(new Map());
    db.close();
  });
});

// Issue #158: requests for a lost dot back, «Acquire Resources» (Player Packet p. 113).
describe('ResourceLedger: Acquire Resources requests (#158)', () => {
  /** A database as #152 left it: its three tables, a lost dot, an open Downtime. */
  function database152() {
    const old = oldDatabase();
    const ledger152 = new ResourceLedger(old.db, () => 10);
    // #152's own shape, before resource_requests: drop it if this version made it.
    old.db.exec('DROP TABLE IF EXISTS resource_requests');
    ledger152.lose(old.character.id, 'wealth:', 2, 'unspent');
    ledger152.startDowntime(old.chronicle.id, 2);
    return old;
  }

  it('opens a database made by #152: a sheet with lost dots and no request', () => {
    const { db, character, chronicle } = database152();
    expect(tables(db)).not.toContain('resource_requests');
    const ledger = new ResourceLedger(db, () => 20);
    expect(tables(db)).toContain('resource_requests');
    expect(ledger.marksOf(character.id).get('wealth:')).toMatchObject({ spent: 0, lost: 1 });
    expect(ledger.requestsOf(character.id, chronicle.id)).toEqual([]);
    expect(ledger.downtimeOf(character.id, chronicle.id)).toMatchObject({ actions: 2, used: 0 });
    db.close();
  });

  it('asks, refuses a second ask, approves once: the dot back and one action used', () => {
    const { db, character, chronicle } = database152();
    const ledger = new ResourceLedger(db, () => 20);
    const asked = ledger.ask(character.id, chronicle.id, 'wealth:', 2, '222', 5);
    if (typeof asked !== 'object') throw new Error(String(asked));
    expect(ledger.ask(character.id, chronicle.id, 'wealth:', 2, '222', 5)).toBe('asked');
    // Asking uses no action (answer 3).
    expect(ledger.downtimeOf(character.id, chronicle.id)).toMatchObject({ used: 0 });
    expect(ledger.requestsOf(character.id, chronicle.id)).toEqual([
      { id: asked.id, resource: 'wealth:', status: 'waiting', askedAt: 20 },
    ]);
    const totals = new Map([['wealth:', 2]]);
    expect(
      ledger.answer(character.id, chronicle.id, asked.id, true, totals, '111', 5, raise),
    ).toEqual({
      status: 'approved',
    });
    expect(ledger.answer(character.id, chronicle.id, asked.id, true, totals, '111', 5, raise)).toBe(
      'answered',
    );
    expect(ledger.marksOf(character.id).get('wealth:')).toMatchObject({ spent: 0, lost: 0 });
    expect(ledger.downtimeOf(character.id, chronicle.id)).toMatchObject({ used: 1, left: 1 });
    // Nothing lost any more, and Wealth is at the most it can have: no new request.
    expect(ledger.ask(character.id, chronicle.id, 'wealth:', 2, '222', 2)).toBe('at-max');
    expect(raised).toEqual([]);
    db.close();
  });

  it('refuses or withdraws without changing anything; a waiting one lapses at the end', () => {
    const { db, character, chronicle } = database152();
    const ledger = new ResourceLedger(db, () => 20);
    const totals = new Map([['wealth:', 2]]);
    const first = ledger.ask(character.id, chronicle.id, 'wealth:', 2, '222', 5);
    if (typeof first !== 'object') throw new Error(String(first));
    expect(
      ledger.answer(character.id, chronicle.id, first.id, false, totals, '111', 5, raise),
    ).toEqual({
      status: 'refused',
    });
    expect(ledger.requestsOf(character.id, chronicle.id)).toMatchObject([{ status: 'refused' }]);
    const second = ledger.ask(character.id, chronicle.id, 'wealth:', 2, '222', 5);
    if (typeof second !== 'object') throw new Error(String(second));
    // Only in the open Downtime of the character's own Chronicle (security review, PR #159).
    expect(ledger.withdraw(character.id, undefined, second.id)).toBe(false);
    expect(ledger.withdraw(character.id, chronicle.id + 1, second.id)).toBe(false);
    expect(ledger.withdraw(character.id, chronicle.id, second.id)).toBe(true);
    expect(ledger.withdraw(character.id, chronicle.id, second.id)).toBe(false);
    const third = ledger.ask(character.id, chronicle.id, 'wealth:', 2, '222', 5);
    if (typeof third !== 'object') throw new Error(String(third));
    expect(ledger.marksOf(character.id).get('wealth:')).toMatchObject({ lost: 1 });
    expect(ledger.downtimeOf(character.id, chronicle.id)).toMatchObject({ used: 0 });
    ledger.endDowntime(chronicle.id);
    // The latest request per Resource, as the table reads it: lapsed.
    expect(ledger.requestsOf(character.id, chronicle.id)).toMatchObject([
      { id: third.id, status: 'lapsed' },
    ]);
    expect(ledger.answer(character.id, chronicle.id, third.id, true, totals, '111', 5, raise)).toBe(
      'answered',
    );
    expect(ledger.withdraw(character.id, chronicle.id, third.id)).toBe(false);
    // A new Downtime starts with no request shown.
    ledger.startDowntime(chronicle.id, 1);
    expect(ledger.requestsOf(character.id, chronicle.id)).toEqual([]);
    expect(ledger.marksOf(character.id).get('wealth:')).toMatchObject({ lost: 1 });
    db.close();
  });

  it('does not approve without an action left, and gives a dot straight back', () => {
    const { db, character, chronicle } = database152();
    const ledger = new ResourceLedger(db, () => 20);
    ledger.lose(character.id, 'haven:squat', 2, 'unspent');
    const totals = new Map([
      ['wealth:', 2],
      ['haven:squat', 2],
    ]);
    const asked = ledger.ask(character.id, chronicle.id, 'wealth:', 2, '222', 5);
    if (typeof asked !== 'object') throw new Error(String(asked));
    // The Storyteller gives Haven back straight away, and answers the waiting Wealth with it.
    expect(ledger.acquire(character.id, chronicle.id, 'haven:squat', 2, '111', 5, raise)).toEqual({
      used: 1,
    });
    expect(ledger.acquire(character.id, chronicle.id, 'wealth:', 2, '111', 5, raise)).toEqual({
      used: 2,
    });
    expect(ledger.requestsOf(character.id, chronicle.id)).toMatchObject([
      { resource: 'wealth:', status: 'approved' },
    ]);
    // Who approved it is kept, as with an answer (security review, PR #159).
    expect(
      db.prepare('SELECT answered_by FROM resource_requests WHERE id = ?').get(asked.id),
    ).toEqual({ answered_by: '111' });
    expect(ledger.marksOf(character.id).get('haven:squat')).toMatchObject({ lost: 0 });
    // No action left, or nothing lost: refused, nothing changed.
    ledger.lose(character.id, 'wealth:', 2, 'unspent');
    expect(ledger.acquire(character.id, chronicle.id, 'wealth:', 2, '111', 5, raise)).toBe(
      'no-actions',
    );
    expect(ledger.ask(character.id, chronicle.id, 'wealth:', 2, '222', 5)).toBe('no-actions');
    expect(ledger.acquire(character.id, chronicle.id, 'haven:squat', 2, '111', 5, raise)).toBe(
      'no-actions',
    );
    ledger.endDowntime(chronicle.id);
    ledger.startDowntime(chronicle.id, 1);
    expect(ledger.acquire(character.id, chronicle.id, 'haven:squat', 2, '111', 2, raise)).toBe(
      'at-max',
    );
    const again = ledger.ask(character.id, chronicle.id, 'wealth:', 2, '222', 5);
    if (typeof again !== 'object') throw new Error(String(again));
    ledger.spend(character.id, 'wealth:', 2);
    expect(
      ledger.recover(character.id, chronicle.id, [{ resource: 'wealth:', dots: 1 }], totals),
    ).toEqual({ used: 1, actions: 1 });
    // The action went to a Recover Resources meanwhile: the approval can't be paid.
    expect(ledger.answer(character.id, chronicle.id, again.id, true, totals, '111', 5, raise)).toBe(
      'no-actions',
    );
    expect(ledger.requestsOf(character.id, chronicle.id)).toMatchObject([{ status: 'waiting' }]);
    expect(ledger.acquire(character.id, undefined, 'wealth:', 2, '111', 5, raise)).toBe(
      'no-downtime',
    );
    db.close();
  });

  // Issue #176: with no dot lost, the action raises the Resource by 1, or gives a new one.
  it('opens a database made by #158: its requests keep reading, with no subject (#176)', () => {
    const { db, character, chronicle } = database152();
    // #158's own shape of the table, before the `detail` column.
    db.exec(`
      CREATE TABLE resource_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        character_id INTEGER NOT NULL REFERENCES characters (id) ON DELETE CASCADE,
        downtime_id INTEGER NOT NULL REFERENCES chronicle_downtimes (id) ON DELETE CASCADE,
        resource TEXT NOT NULL,
        asked_by TEXT NOT NULL,
        asked_at INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'waiting',
        answered_by TEXT,
        answered_at INTEGER);
      INSERT INTO resource_requests (character_id, downtime_id, resource, asked_by, asked_at)
        VALUES (${character.id}, 1, 'wealth:', '222', 15);
    `);
    const ledger = new ResourceLedger(db, () => 20);
    expect(ledger.requestsOf(character.id, chronicle.id)).toEqual([
      { id: 1, resource: 'wealth:', status: 'waiting', askedAt: 15 },
    ]);
    // Opening it a second time changes nothing.
    new ResourceLedger(db);
    expect(ledger.requestsOf(character.id, chronicle.id)).toHaveLength(1);
    db.close();
  });

  it('raises a Resource with nothing lost by one dot, once, for one action (#176)', () => {
    const { db, character, chronicle } = database152();
    const ledger = new ResourceLedger(db, () => 20);
    raised.length = 0;
    const totals = new Map([['haven:squat', 2]]);
    const asked = ledger.ask(character.id, chronicle.id, 'haven:squat', 2, '222', 5);
    if (typeof asked !== 'object') throw new Error(String(asked));
    // Nothing is written until the Storyteller says yes.
    expect(raised).toEqual([]);
    expect(
      ledger.answer(character.id, chronicle.id, asked.id, true, totals, '111', 5, raise),
    ).toEqual({ status: 'approved' });
    expect(ledger.answer(character.id, chronicle.id, asked.id, true, totals, '111', 5, raise)).toBe(
      'answered',
    );
    expect(raised).toEqual(['haven:squat']);
    expect(ledger.downtimeOf(character.id, chronicle.id)).toMatchObject({ used: 1, left: 1 });
    // A lost dot comes back before any new one: Wealth lost one, so nothing is raised.
    expect(ledger.acquire(character.id, chronicle.id, 'wealth:', 2, '111', 5, raise)).toEqual({
      used: 2,
    });
    expect(raised).toEqual(['haven:squat']);
    expect(ledger.marksOf(character.id).get('wealth:')).toMatchObject({ lost: 0 });
    db.close();
  });

  it('gives a new Resource at 1 dot, with its subject as typed (#176)', () => {
    const { db, character, chronicle } = database152();
    const ledger = new ResourceLedger(db, () => 20);
    raised.length = 0;
    const asked = ledger.ask(
      character.id,
      chronicle.id,
      'contact:mechanic',
      0,
      '222',
      5,
      'Mechanic',
    );
    if (typeof asked !== 'object') throw new Error(String(asked));
    expect(ledger.requestsOf(character.id, chronicle.id)).toEqual([
      {
        id: asked.id,
        resource: 'contact:mechanic',
        detail: 'Mechanic',
        status: 'waiting',
        askedAt: 20,
      },
    ]);
    expect(
      ledger.answer(character.id, chronicle.id, asked.id, true, new Map(), '111', 5, raise),
    ).toEqual({ status: 'approved' });
    // The Storyteller gives another straight away.
    expect(
      ledger.acquire(character.id, chronicle.id, 'fame:', 0, '111', 5, raise, 'Local'),
    ).toEqual({ used: 2 });
    expect(raised).toEqual(['contact:mechanic|Mechanic', 'fame:|Local']);
    db.close();
  });

  it("never raises above the maximum, and uses no action when it can't (#176)", () => {
    const { db, character, chronicle } = database152();
    const ledger = new ResourceLedger(db, () => 20);
    raised.length = 0;
    expect(ledger.ask(character.id, chronicle.id, 'haven:squat', 5, '222', 5)).toBe('at-max');
    expect(ledger.acquire(character.id, chronicle.id, 'haven:squat', 5, '111', 5, raise)).toBe(
      'at-max',
    );
    // The sheet reached the maximum while a request waited: it stays waiting, nothing is used.
    const asked = ledger.ask(character.id, chronicle.id, 'haven:squat', 4, '222', 5);
    if (typeof asked !== 'object') throw new Error(String(asked));
    const full = new Map([['haven:squat', 5]]);
    expect(ledger.answer(character.id, chronicle.id, asked.id, true, full, '111', 5, raise)).toBe(
      'at-max',
    );
    expect(ledger.requestsOf(character.id, chronicle.id)).toMatchObject([{ status: 'waiting' }]);
    expect(ledger.downtimeOf(character.id, chronicle.id)).toMatchObject({ used: 0 });
    expect(raised).toEqual([]);
    // When the dot can't be written, nothing else is: no action used, the request still waits.
    const failing = () => {
      throw new Error('not written');
    };
    const four = new Map([['haven:squat', 4]]);
    expect(() =>
      ledger.answer(character.id, chronicle.id, asked.id, true, four, '111', 5, failing),
    ).toThrow('not written');
    expect(ledger.requestsOf(character.id, chronicle.id)).toMatchObject([{ status: 'waiting' }]);
    expect(ledger.downtimeOf(character.id, chronicle.id)).toMatchObject({ used: 0 });
    db.close();
  });
});
