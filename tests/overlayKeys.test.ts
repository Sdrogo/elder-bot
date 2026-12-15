import Database from 'better-sqlite3';
import { describe, expect, it } from 'vitest';
import { ViewKeys } from '../src/state/overlayKeys.js';

describe('ViewKeys', () => {
  it('give a key without webcams to a database made before it existed', () => {
    const db = new Database(':memory:');
    db.exec(`CREATE TABLE overlay_view_keys (
      user_id TEXT PRIMARY KEY, view_key TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL);
      INSERT INTO overlay_view_keys VALUES ('111', 'elv_old', 1);`);
    const keys = new ViewKeys(db);
    expect(keys.get('111')).toBe('elv_old');
    expect(keys.access('elv_old')).toEqual({ userId: '111', cams: true });
    const noCams = keys.noCams('111');
    expect(noCams).toMatch(/^elr_[\w-]{32}$/);
    expect(keys.noCams('111')).toBe(noCams);
    expect(keys.access(noCams)).toEqual({ userId: '111', cams: false });
    // A key of the wrong kind is no key at all.
    expect(keys.access(noCams.replace('elr_', 'elv_'))).toBeUndefined();
    expect(keys.access('elr_nope')).toBeUndefined();
    db.close();
  });
});
