import { TEST_APP_VERSION } from '@tests/support/backupFakes';
import { RecordingDelivery, SUPPORTED_GAME_NAMES } from '@tests/support/deliveryFakes';
import { fixedClock, sequentialIds, SettableClock } from '@tests/support/masterDataFakes';
import { createTestDb, createTestIndexedDb } from '@tests/support/testDatabase';
import { Dexie } from 'dexie';
import { IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { createBackupService } from '@/app/services/backupService';
import { createExportService } from '@/app/services/exportService';
import { createImportService } from '@/app/services/importService';
import { createMasterDataService } from '@/app/services/masterDataService';
import { createSettingsService } from '@/app/services/settingsService';
import { NO_DECISIONS, readExportFile, SELECT_ALL } from '@/core/exchange';
import { DEFAULT_SETTINGS } from '@/core/settings';
import { SUPPORTED_GAME_IDS } from '@/games/registry';
import { createDexieBackupStore } from '@/infra/db/backupStore';
import type { BoardBrainDb } from '@/infra/db/database';
import { readErrorLog } from '@/infra/db/errorLogStore';
import { isStorageFullError } from '@/infra/db/storageFull';
import { createDexieMasterDataStore } from '@/infra/db/masterDataStore';
import { readAllMatches, readMatchesOfGroup } from '@/infra/db/matchQueries';
import { latestSchemaVersion } from '@/infra/db/schema';
import { createDexieSettingsStore, settingsRepository } from '@/infra/db/settingsRepositories';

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

// All user data in the order of their ids, as stored.
async function userDataOf(db: BoardBrainDb): Promise<Record<string, unknown[]>> {
  return {
    persons: await db.persons.orderBy('id').toArray(),
    groups: await db.groups.orderBy('id').toArray(),
    games: await db.games.orderBy('id').toArray(),
    matches: await db.matches.orderBy('id').toArray(),
  };
}

function withoutUpdatedAt(records: readonly unknown[]): unknown[] {
  return records.map((record) =>
    typeof record === 'object' && record !== null
      ? Object.fromEntries(Object.entries(record).filter(([field]) => field !== 'updatedAt'))
      : record,
  );
}

function recordsOf(fixture: DatabaseFixture, store: string): readonly unknown[] {
  return fixture.records[store] ?? [];
}

// What the release stored under `meta.settings`; nothing before 0.6.0.
function settingsIn(fixture: DatabaseFixture): object {
  for (const entry of recordsOf(fixture, 'meta')) {
    if (typeof entry !== 'object' || entry === null) continue;
    if (!('key' in entry) || entry.key !== 'settings' || !('value' in entry)) continue;
    if (typeof entry.value === 'object' && entry.value !== null) return entry.value;
  }
  return {};
}

describe('Development Guidelines 8.2 no data lost by updates', () => {
  it('has the databases of releases 0.3.0, 0.4.0 and 0.6.0', () => {
    expect(FIXTURES.map((fixture) => fixture.release)).toEqual(
      expect.arrayContaining(['0.3.0', '0.4.0', '0.6.0']),
    );
  });

  it('R8 (ADR-035): the schema of this app is not lower than the one of any release', () => {
    // Otherwise no release could update to this build: the service worker never offers a build
    // with a lower schema version than the running one.
    for (const fixture of FIXTURES) {
      expect(latestSchemaVersion()).toBeGreaterThanOrEqual(fixture.databaseVersion);
    }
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

    it('I4-A: exports every record as a full backup and a snapshot that read back completely', async () => {
      const db = await openReleased(fixture);
      const store = createDexieBackupStore(db);
      const clock = fixedClock('2026-12-03T20:00:00.000Z');
      const exports = createExportService({
        store,
        clock,
        appVersion: TEST_APP_VERSION,
        delivery: new RecordingDelivery(),
        supportedGameNames: SUPPORTED_GAME_NAMES,
      });
      const backups = createBackupService({
        store,
        clock,
        ids: sequentialIds(),
        appVersion: TEST_APP_VERSION,
      });

      const file = await exports.fullBackup();
      const read = readExportFile(JSON.parse(JSON.stringify(file)), {
        builtInGameIds: SUPPORTED_GAME_IDS,
      });
      const { id } = await backups.createManual();

      expect(read).toEqual({ ok: true, value: file });
      for (const store of ['persons', 'groups', 'games', 'matches'] as const) {
        expect(file.data[store]).toHaveLength(recordsOf(fixture, store).length);
      }
      // The release stored a running match; a restore is locked until it ends (US-DS-02 AK-4).
      expect(await backups.restore(id)).toMatchObject(
        (await db.session.count()) + (await db.scorePad.count()) > 0
          ? { ok: false, error: 'session-active' }
          : { ok: true },
      );
      await db.session.clear();
      await db.scorePad.clear();
      const before = await userDataOf(db);
      await db.matches.clear();
      await db.persons.clear();
      expect(await backups.restore(id)).toMatchObject({ ok: true });
      // I4-C: a restore brings back every record exactly, field by field.
      expect(await userDataOf(db)).toEqual(before);
      db.close();
    });

    it('I4-C: every snapshot it stored restores', async () => {
      const db = await openReleased(fixture);
      await db.session.clear();
      await db.scorePad.clear();
      const backups = createBackupService({
        store: createDexieBackupStore(db),
        clock: fixedClock('2026-12-10T20:00:00.000Z'),
        ids: sequentialIds(),
        appVersion: TEST_APP_VERSION,
      });

      for (const snapshot of recordsOf(fixture, 'snapshots')) {
        const id =
          typeof snapshot === 'object' && snapshot !== null && 'id' in snapshot
            ? snapshot.id
            : null;
        if (typeof id !== 'string') throw new Error('a snapshot has an id');
        expect(await backups.restore(id)).toMatchObject({ ok: true });
      }
      db.close();
    });

    it('I5-A: archives, revives and deletes everything, and "Vor Löschen" brings it all back', async () => {
      const db = await openReleased(fixture);
      await db.session.clear();
      await db.scorePad.clear();
      const ids = sequentialIds();
      const clock = new SettableClock('2026-12-20T18:00:00.000Z');
      const masterData = createMasterDataService({
        store: createDexieMasterDataStore(db),
        ids,
        clock,
        supportedGameNames: [...SUPPORTED_GAME_NAMES.values()],
        appVersion: TEST_APP_VERSION,
      });
      const before = await userDataOf(db);
      const { persons, groups, games, matches } = {
        persons: await db.persons.toArray(),
        groups: await db.groups.toArray(),
        games: await db.games.toArray(),
        matches: await db.matches.count(),
      };
      const value = async (result: Promise<{ readonly ok: boolean }>): Promise<void> => {
        expect(await result).toMatchObject({ ok: true });
        clock.advance(1);
      };

      // Each record goes there and back and ends as it was, archived or not.
      for (const { id, archived: isArchived } of persons) {
        await value(isArchived ? masterData.revivePerson(id) : masterData.archivePerson(id));
        await value(isArchived ? masterData.archivePerson(id) : masterData.revivePerson(id));
      }
      for (const { id, archived: isArchived } of groups) {
        await value(isArchived ? masterData.reviveGroup(id) : masterData.archiveGroup(id));
        await value(isArchived ? masterData.archiveGroup(id) : masterData.reviveGroup(id));
      }
      for (const { id, archived: isArchived } of games) {
        await value(
          isArchived ? masterData.reviveCustomGame(id) : masterData.archiveCustomGame(id),
        );
        await value(
          isArchived ? masterData.archiveCustomGame(id) : masterData.reviveCustomGame(id),
        );
      }
      expect(withoutUpdatedAt((await userDataOf(db)).groups ?? [])).toEqual(
        withoutUpdatedAt(before.groups ?? []),
      );
      const firstDeletion = new Set((await db.snapshots.toArray()).map((snapshot) => snapshot.id));
      let deletedMatches = 0;
      for (const group of groups) {
        const deleted = await masterData.deleteGroup(group.id);
        if (!deleted.ok) throw new Error(deleted.error);
        deletedMatches += deleted.value.deletedMatches;
        clock.advance(1);
      }
      for (const person of persons) {
        await value(masterData.deletePerson(person.id));
      }
      for (const game of games) {
        await value(masterData.deleteCustomGame(game.id));
      }

      expect(deletedMatches).toBe(matches);
      expect(await userDataOf(db)).toEqual({ persons: [], groups: [], games: [], matches: [] });
      // The oldest snapshot of the day stays (Architecture 9.3): the one before the first deletion.
      const snapshot = (await db.snapshots.orderBy('createdAt').toArray()).find(
        (candidate) => !firstDeletion.has(candidate.id) && candidate.reason === 'before-delete',
      );
      if (snapshot === undefined) throw new Error('the first deletion stored a snapshot');
      const backups = createBackupService({
        store: createDexieBackupStore(db),
        clock,
        ids,
        appVersion: TEST_APP_VERSION,
      });
      expect(await backups.restore(snapshot.id)).toMatchObject({ ok: true });
      expect(withoutUpdatedAt((await userDataOf(db)).persons ?? [])).toEqual(
        withoutUpdatedAt(before.persons ?? []),
      );
      expect(withoutUpdatedAt((await userDataOf(db)).groups ?? [])).toEqual(
        withoutUpdatedAt(before.groups ?? []),
      );
      expect(withoutUpdatedAt((await userDataOf(db)).games ?? [])).toEqual(
        withoutUpdatedAt(before.games ?? []),
      );
      expect((await userDataOf(db)).matches).toEqual(before.matches);
      db.close();
    });

    it('I6-A: keeps its settings, else starts with the defaults, locks "Ich hasse Catan!" during its match and changes no record', async () => {
      const db = await openReleased(fixture);
      const settings = createSettingsService({
        store: createDexieSettingsStore(db),
        clock: fixedClock('2026-12-18T20:00:00.000Z'),
      });
      const before = await userDataOf(db);
      const stateEntry = await db.meta.get('state');
      const stateBefore = stateEntry?.key === 'state' ? stateEntry.value : {};

      const settingsBefore = { ...DEFAULT_SETTINGS, ...settingsIn(fixture) };
      expect(await settingsRepository(db).get()).toEqual(settingsBefore);
      expect(await settings.change({ hidesCatan: true })).toEqual({
        ok: false,
        error: 'session-active',
      });
      await db.session.clear();
      expect(
        await settings.change({ hidesCatan: true, theme: 'felt', accent: null }),
      ).toMatchObject({ ok: true });

      expect(await settingsRepository(db).get()).toEqual({
        ...settingsBefore,
        hidesCatan: true,
        theme: 'felt',
        accent: null,
      });
      expect(await userDataOf(db)).toEqual(before);
      expect((await db.meta.get('state'))?.value).toEqual({
        ...stateBefore,
        lastSettingsChangeAt: '2026-12-18T20:00:00.000Z',
      });
      db.close();
    });

    it('I4-E: its full backup imports into empty data completely and into itself without change', async () => {
      const db = await openReleased(fixture);
      await db.session.clear();
      await db.scorePad.clear();
      const file = await createExportService({
        store: createDexieBackupStore(db),
        clock: fixedClock('2026-12-03T20:00:00.000Z'),
        appVersion: TEST_APP_VERSION,
        delivery: new RecordingDelivery(),
        supportedGameNames: SUPPORTED_GAME_NAMES,
      }).fullBackup();
      const text = JSON.stringify(file);
      const source = { name: 'backup.json', size: text.length, text: () => Promise.resolve(text) };
      const importInto = async (target: BoardBrainDb): Promise<unknown> => {
        const service = createImportService({
          store: createDexieBackupStore(target),
          clock: fixedClock('2026-12-06T18:00:00.000Z'),
          ids: sequentialIds(),
          appVersion: TEST_APP_VERSION,
          supportedGameNames: SUPPORTED_GAME_NAMES,
          isStorageFull: isStorageFullError,
        });
        const prepared = await service.open(source);
        if (!prepared.ok) throw new Error(prepared.error);
        expect(service.analyze(prepared.value, SELECT_ALL, NO_DECISIONS).questions).toEqual([]);
        return service.commit(prepared.value, SELECT_ALL, NO_DECISIONS, false);
      };

      const before = await userDataOf(db);
      expect(await importInto(db)).toMatchObject({
        ok: true,
        value: { summary: { matches: { added: 0, updated: 0 } } },
      });
      expect(await userDataOf(db)).toEqual(before);

      const empty = createTestDb();
      expect(await importInto(empty)).toMatchObject({ ok: true });
      const imported = await userDataOf(empty);
      for (const store of ['persons', 'groups', 'games', 'matches'] as const) {
        // Taken over with every field; only the moment of the change is the import (R8 of I4-E).
        expect(withoutUpdatedAt(imported[store] ?? [])).toEqual(
          withoutUpdatedAt(before[store] ?? []),
        );
      }
      empty.close();
      db.close();
    });
  });
});
