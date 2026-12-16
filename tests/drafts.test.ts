import Database from 'better-sqlite3';
import { describe, expect, it } from 'vitest';
import { emptyDraft } from '../src/game/creation.js';
import { Drafts } from '../src/state/drafts.js';

describe('Drafts', () => {
  it('open and save the drafts of a database made before the save numbers (#143)', () => {
    const db = new Database(':memory:');
    const old = JSON.stringify({ ...emptyDraft('neonate'), name: 'Vecchia' });
    db.exec(`CREATE TABLE character_drafts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        owner_id TEXT NOT NULL,
        data TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL);
      CREATE INDEX character_drafts_owner ON character_drafts (owner_id);`);
    db.prepare('INSERT INTO character_drafts VALUES (1, ?, ?, 1, 1)').run('111', old);
    const drafts = new Drafts(db, () => 5);
    const columns = (db.prepare('PRAGMA table_info(character_drafts)').all() as { name: string }[])
      .map((c) => c.name)
      .filter((name) => name.startsWith('save_'));
    expect(columns).toEqual(['save_page', 'save_n']);
    expect(drafts.get(1, '111')?.data.name).toBe('Vecchia');
    // Nothing stored yet: any save goes, with or without a number.
    const named = (name: string) => ({ ...emptyDraft('neonate'), name });
    expect(drafts.update(1, '111', named('Senza numero'))?.stale).toBe(false);
    expect(drafts.update(1, '111', named('Prima'), { page: 'pageAAAAAAAA', n: 5 })?.stale).toBe(
      false,
    );
    expect(drafts.update(1, '111', named('Tardi'), { page: 'pageAAAAAAAA', n: 4 })).toEqual({
      draft: expect.objectContaining({ data: named('Prima') }),
      stale: true,
    });
    // A second start on the new shape changes nothing.
    new Drafts(db);
    expect(drafts.get(1, '111')?.data.name).toBe('Prima');
    expect(drafts.update(1, '222', named('Altro'))).toBeUndefined();
    db.close();
  });

  it('adds the missing save column after a start that stopped between the two (#146)', () => {
    const db = new Database(':memory:');
    db.exec(`CREATE TABLE character_drafts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        owner_id TEXT NOT NULL,
        data TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        save_page TEXT);`);
    const old = JSON.stringify({ ...emptyDraft('neonate'), name: 'Mezza' });
    db.prepare('INSERT INTO character_drafts VALUES (1, ?, ?, 1, 1, NULL)').run('111', old);
    const drafts = new Drafts(db, () => 5);
    const named = (name: string) => ({ ...emptyDraft('neonate'), name });
    expect(drafts.update(1, '111', named('Dopo'), { page: 'pageAAAAAAAA', n: 1 })?.stale).toBe(
      false,
    );
    expect(drafts.get(1, '111')?.data.name).toBe('Dopo');
    db.close();
  });
});
