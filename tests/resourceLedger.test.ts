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
