import { createTestDb, createTestIndexedDb } from '@tests/support/testDatabase';
import { Dexie } from 'dexie';
import { IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import type { BoardBrainDb } from '@/infra/db/database';
import { readErrorLog } from '@/infra/db/errorLogStore';
import { createDexieMasterDataStore } from '@/infra/db/masterDataStore';
import { readAllMatches, readMatchesOfGroup } from '@/infra/db/matchQueries';

// No data lost by updates (Development Guidelines 8.2, Architecture 7.3): every release since
// 0.3.0 leaves a frozen database in `tests/fixtures/databases`, with the schema and records exactly
// as that release stores them. Never change a fixture; a change of the stored data needs an upgrade
// step so that every fixture still opens with all its data.

/** A database as a release stored it. */
type DatabaseFixture = {
  readonly release: string;
  /** Version of the database schema of that release (Architecture 7.5). */
  readonly databaseVersion: number;
  /** All stores of that version, as Dexie declares them. */
  readonly stores: Readonly<Record<string, string>>;
  readonly records: Readonly<Record<string, readonly unknown[]>>;
};

const FIXTURES = Object.values(
  import.meta.glob<DatabaseFixture>('../fixtures/databases/*.json', {
    eager: true,
    import: 'default',
  }),
);

/** Writes the fixture as its release did, then opens it with the current app. */
async function openReleased(fixture: DatabaseFixture): Promise<BoardBrainDb> {
  const indexedDB = createTestIndexedDb();
  const old = new Dexie('boardbrain', { indexedDB, IDBKeyRange });
  old.version(fixture.databaseVersion).stores(fixture.stores);
  await old.transaction('rw', old.tables, async () => {
    for (const [store, records] of Object.entries(fixture.records)) {
      await old.table(store).bulkAdd([...records]);
    }
  });
  old.close();
  const db = createTestDb(indexedDB);
  await db.open();
  return db;
}

function recordsOf(fixture: DatabaseFixture, store: string): readonly unknown[] {
  return fixture.records[store] ?? [];
}

describe('Development Guidelines 8.2 no data lost by updates', () => {
  it('has the database of release 0.3.0', () => {
    expect(FIXTURES.map((fixture) => fixture.release)).toContain('0.3.0');
  });

  describe.each(FIXTURES)('database of release $release', (fixture) => {
    it('opens with the current schema and keeps every record of every store', async () => {
      const db = await openReleased(fixture);

      expect(db.verno).toBeGreaterThanOrEqual(fixture.databaseVersion);
      const stores = Object.keys(fixture.records);
      const stored = Object.fromEntries(
        await Promise.all(
          stores.map(async (store): Promise<[string, unknown[]]> => [
            store,
            await db.table(store).toArray(),
          ]),
        ),
      );
      expect(Object.fromEntries(stores.map((store) => [store, stored[store]?.length]))).toEqual(
        Object.fromEntries(stores.map((store) => [store, recordsOf(fixture, store).length])),
      );
      expect(stored).toEqual(
        Object.fromEntries(
          stores.map((store) => [store, expect.arrayContaining([...recordsOf(fixture, store)])]),
        ),
      );
      db.close();
    });

    it('reads persons, tables, games, results and errors the way the app does', async () => {
      const db = await openReleased(fixture);

      const masterData = await createDexieMasterDataStore(db).transaction(
        async ({ persons, groups, customGames }) => ({
          persons: await persons.listAll(),
          groups: await groups.listAll(),
          games: await customGames.listAll(),
        }),
      );
      expect(masterData.persons).toHaveLength(recordsOf(fixture, 'persons').length);
      expect(masterData.groups).toHaveLength(recordsOf(fixture, 'groups').length);
      expect(masterData.games).toHaveLength(recordsOf(fixture, 'games').length);
      const matches = await readAllMatches(db);
      expect(matches).toHaveLength(recordsOf(fixture, 'matches').length);
      let matchesByGroup = 0;
      for (const group of masterData.groups) {
        matchesByGroup += (await readMatchesOfGroup(db, group.id)).length;
      }
      expect(matchesByGroup).toBe(matches.length);
      expect((await readErrorLog(db)).length).toBeGreaterThan(0);
      db.close();
    });
  });
});
