import { defined } from '@tests/support/defined';
import { aPerson } from '@tests/support/masterDataFakes';
import { createTestDb, createTestIndexedDb } from '@tests/support/testDatabase';
import { Dexie } from 'dexie';
import { IDBKeyRange } from 'fake-indexeddb';
import { afterEach, describe, expect, it } from 'vitest';
import type { BoardBrainDb } from './database';
import { SCHEMA_VERSIONS } from './schema';

const openDbs: BoardBrainDb[] = [];

function track(db: BoardBrainDb): BoardBrainDb {
  openDbs.push(db);
  return db;
}

afterEach(() => {
  for (const db of openDbs.splice(0)) {
    db.close();
  }
});

describe('Architecture 7.3 database', () => {
  it('opens with schema version 3, the stores of version 1 and the score pad (10.5)', async () => {
    const db = track(createTestDb());

    await db.open();

    expect(db.verno).toBe(3);
    const schema = Object.fromEntries(
      db.tables.map((table) => [
        table.name,
        {
          key: table.schema.primKey.keyPath,
          indexes: table.schema.indexes.map((index) => index.name),
        },
      ]),
    );
    expect(schema).toEqual({
      persons: { key: 'id', indexes: ['name'] },
      groups: { key: 'id', indexes: [] },
      games: { key: 'id', indexes: [] },
      matches: { key: 'id', indexes: ['groupId', 'gameId', '[groupId+date]'] },
      snapshots: { key: 'id', indexes: ['createdAt', 'reason'] },
      session: { key: 'id', indexes: [] },
      scorePad: { key: 'id', indexes: [] },
      meta: { key: 'key', indexes: [] },
    });
  });

  it('lists schema versions in strictly ascending order', () => {
    const versions = SCHEMA_VERSIONS.map((schema) => schema.version);

    expect(versions).toEqual(versions.toSorted((a, b) => a - b));
    expect(new Set(versions).size).toBe(versions.length);
  });

  it('K-25: the database converts no session of an older format, it stays as it is', async () => {
    const indexedDB = createTestIndexedDb();
    const old = new Dexie('boardbrain', { indexedDB, IDBKeyRange });
    old.version(1).stores(defined(SCHEMA_VERSIONS[0], 'version 1').stores);
    await old.table('session').put({ id: 'current', schemaVersion: 4, clock: { pausedMs: 0 } });
    old.close();

    const db = track(createTestDb(indexedDB));

    expect(await db.session.get('current')).toEqual({
      id: 'current',
      schemaVersion: 4,
      clock: { pausedMs: 0 },
    });
  });

  it('keeps data when the app is opened again (reload)', async () => {
    const indexedDB = createTestIndexedDb();
    const first = track(createTestDb(indexedDB));
    await first.persons.add(aPerson({ name: 'Anna' }));
    first.close();

    const second = track(createTestDb(indexedDB));

    expect(await second.persons.toArray()).toEqual([aPerson({ name: 'Anna' })]);
  });
});
