import { TEST_APP_VERSION } from '@tests/support/backupFakes';
import { SUPPORTED_GAME_NAMES } from '@tests/support/deliveryFakes';
import { ANNA, DUO, DUO_UNO, QUIZ, sampleUserData, SKYJO, UNO } from '@tests/support/exchangeFakes';
import { aPerson, sequentialIds, TickingClock } from '@tests/support/masterDataFakes';
import { aMatch } from '@tests/support/resultFakes';
import { createTestDb } from '@tests/support/testDatabase';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { IdGenerator } from '@/app/ports';
import { createBackupService, type BackupService } from '@/app/services/backupService';
import { createImportService } from '@/app/services/importService';
import { createMasterDataService, type MasterDataService } from '@/app/services/masterDataService';
import { createResultService, type ResultService } from '@/app/services/resultService';
import { compareUserData, hasChanges, type SnapshotReason } from '@/core/backup';
import {
  buildFullBackup,
  NO_DECISIONS,
  readExportFile,
  SELECT_ALL,
  type UserData,
} from '@/core/exchange';
import { parseLocalDate, toMatchId, toPersonId } from '@/core/model';
import { DEFAULT_SETTINGS } from '@/core/settings';
import { assert, type Result } from '@/core/shared';
import { SUPPORTED_GAME_IDS } from '@/games/registry';
import { createDexieBackupStore } from '@/infra/db/backupStore';
import type { BoardBrainDb } from '@/infra/db/database';
import { createDexieMasterDataStore } from '@/infra/db/masterDataStore';
import { createDexieResultStore } from '@/infra/db/resultStore';
import { isStorageFullError } from '@/infra/db/storageFull';

// K-53: a snapshot "Vor …" holds the state before its change, so the state after it needs the
// snapshot "Täglich" of the next day (Architecture 9.5). It was missing after an import and an
// edit, because the services read the clock twice; a clock that stands still never showed it.
// Every way of changing data with a snapshot runs here once with a clock that runs on.

const A_DAY = 24 * 60;
const DORA = toPersonId('00000000-0000-4000-8000-0000000000a9');
const NEW_MATCH = toMatchId('00000000-0000-4000-8000-0000000000d9');

let db: BoardBrainDb;
let clock: TickingClock;
// One source of ids for all services, as in the app: two snapshots never share an id.
let ids: IdGenerator;
let backups: BackupService;
let results: ResultService;
let masterData: MasterDataService;

async function value<T>(promise: Promise<Result<T, string>>): Promise<T> {
  const result = await promise;
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.value;
}

async function userDataOf(): Promise<UserData> {
  return {
    persons: await db.persons.toArray(),
    groups: await db.groups.toArray(),
    games: await db.games.toArray(),
    matches: await db.matches.toArray(),
  };
}

async function reasonsOf(): Promise<SnapshotReason[]> {
  const snapshots = await db.snapshots.orderBy('createdAt').toArray();
  return snapshots.map((snapshot) => snapshot.reason);
}

// The file has one match more than the device, on a day of its own: no possible duplicate to ask
// about.
async function importOneMatch(): Promise<unknown> {
  const date = parseLocalDate('2026-11-28');
  assert(date.ok, 'the day of the new match is a calendar day');
  const data = await userDataOf();
  const match = aMatch({
    id: NEW_MATCH,
    groupId: DUO,
    gameId: UNO,
    date: date.value,
    winnerIds: [ANNA],
  });
  const text = JSON.stringify(
    buildFullBackup(
      { ...data, matches: [...data.matches, match] },
      { appVersion: TEST_APP_VERSION, exportedAt: '2026-12-01T20:00:00.000Z' },
      {},
      DEFAULT_SETTINGS,
    ),
  );
  const service = createImportService({
    store: createDexieBackupStore(db),
    ids,
    clock,
    appVersion: TEST_APP_VERSION,
    supportedGameNames: SUPPORTED_GAME_NAMES,
    isStorageFull: isStorageFullError,
  });
  const prepared = await value(
    service.open({ name: 'backup.json', size: text.length, text: () => Promise.resolve(text) }),
  );
  return value(service.commit(prepared, SELECT_ALL, NO_DECISIONS, false));
}

async function renameAndRestore(): Promise<unknown> {
  const { id } = await backups.createManual();
  await value(masterData.renamePerson({ personId: ANNA, name: 'Anna B.' }));
  return value(backups.restore(id));
}

type Change = {
  readonly name: string;
  readonly reason: SnapshotReason;
  readonly run: () => Promise<unknown>;
};

const CHANGES: readonly Change[] = [
  { name: 'an import', reason: 'before-import', run: importOneMatch },
  { name: 'a restore', reason: 'before-restore', run: renameAndRestore },
  {
    name: 'an edited result',
    reason: 'before-edit',
    run: () => value(results.edit(DUO_UNO, { date: '2026-11-30', winnerIds: [ANNA] })),
  },
  {
    name: 'turning the points of a game',
    reason: 'before-edit',
    run: () =>
      value(masterData.changeCustomGameScoring({ gameId: SKYJO, scoring: 'highest-wins' })),
  },
  {
    name: 'a deleted result',
    reason: 'before-delete',
    run: () => value(results.delete(DUO_UNO)),
  },
  {
    name: 'a deleted person',
    reason: 'before-delete',
    run: () => value(masterData.deletePerson(DORA)),
  },
  {
    name: 'a deleted table',
    reason: 'before-delete',
    run: () => value(masterData.deleteGroup(DUO)),
  },
  {
    name: 'a deleted game',
    reason: 'before-delete',
    run: () => value(masterData.deleteCustomGame(QUIZ)),
  },
];

beforeEach(async () => {
  db = createTestDb();
  clock = new TickingClock('2026-12-21T22:07:00.000Z');
  ids = sequentialIds();
  const data = sampleUserData();
  await db.persons.bulkAdd([...data.persons, aPerson({ id: DORA, name: 'Dora' })]);
  await db.groups.bulkAdd([...data.groups]);
  await db.games.bulkAdd([...data.games]);
  await db.matches.bulkAdd([...data.matches]);
  const deps = { ids, clock, appVersion: TEST_APP_VERSION };
  backups = createBackupService({ ...deps, store: createDexieBackupStore(db) });
  results = createResultService({ ...deps, store: createDexieResultStore(db) });
  masterData = createMasterDataService({
    ...deps,
    store: createDexieMasterDataStore(db),
    supportedGameNames: [...SUPPORTED_GAME_NAMES.values()],
  });
});

afterEach(() => {
  db.close();
});

describe('K-53 US-DS-01 AK-3 the snapshot "Täglich" after a change with its own snapshot', () => {
  it.each(CHANGES)('AK-3: saves the state after $name on the next day', async (change) => {
    await change.run();
    const after = await userDataOf();
    expect((await reasonsOf()).at(-1)).toBe(change.reason);

    clock.advance(A_DAY);
    expect(await backups.checkDaily()).toBe(true);

    const daily = await db.snapshots.where('reason').equals('daily').toArray();
    expect(daily).toHaveLength(1);
    const content = readExportFile(daily[0]?.payload, { builtInGameIds: SUPPORTED_GAME_IDS });
    expect(content.ok && !hasChanges(compareUserData(after, content.value.data))).toBe(true);

    // Nothing changed since: the days after take none.
    clock.advance(A_DAY);
    expect(await backups.checkDaily()).toBe(false);
  });

  it('AK-3: takes none if "Manuell" already holds the last change', async () => {
    await value(results.edit(DUO_UNO, { date: '2026-11-30', winnerIds: [ANNA] }));
    await backups.createManual();

    clock.advance(A_DAY);

    expect(await backups.checkDaily()).toBe(false);
    expect(await reasonsOf()).toEqual(['before-edit', 'manual']);
  });
});
