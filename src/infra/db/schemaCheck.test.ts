import { createTestDb, createTestIndexedDb } from '@tests/support/testDatabase';
import { Dexie } from 'dexie';
import { IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it, vi } from 'vitest';
import { latestSchemaVersion, SCHEMA_VERSIONS } from './schema';
import { isNewerThanApp, onUpgradeElsewhere, storedSchemaVersion } from './schemaCheck';

// A database as a newer build leaves it: all stores of this app and one more version.
async function upgradedByNewerBuild(indexedDB: IDBFactory): Promise<void> {
  const newer = new Dexie('boardbrain', { indexedDB, IDBKeyRange });
  for (const schema of SCHEMA_VERSIONS) {
    newer.version(schema.version).stores(schema.stores);
  }
  newer.version(latestSchemaVersion() + 1).stores({ later: 'id' });
  await newer.open();
  newer.close();
}

describe('ADR-035 data of a newer build (R5)', () => {
  it('Dexie opens them without an error, the check tells', async () => {
    const indexedDB = createTestIndexedDb();
    await upgradedByNewerBuild(indexedDB);
    const db = createTestDb(indexedDB);

    await db.open();

    expect(isNewerThanApp(db)).toBe(true);
    expect(storedSchemaVersion(db)).toBe(latestSchemaVersion() + 1);
    db.close();
  });

  it('data of this build and of older ones are not newer', async () => {
    const db = createTestDb();
    await db.open();

    expect(isNewerThanApp(db)).toBe(false);
    db.close();
  });

  it('the schema version of this app is the highest one listed', () => {
    expect(latestSchemaVersion()).toBe(SCHEMA_VERSIONS.at(-1)?.version);
  });
});

describe('ADR-035 another window upgrades the database (R6)', () => {
  it('calls back, so the window loads anew', async () => {
    const indexedDB = createTestIndexedDb();
    const db = createTestDb(indexedDB);
    await db.open();
    const callback = vi.fn();
    onUpgradeElsewhere(db, callback);

    await upgradedByNewerBuild(indexedDB);

    expect(callback).toHaveBeenCalledOnce();
  });
});
