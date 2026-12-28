import { TEST_APP_VERSION } from '@tests/support/backupFakes';
import { SUPPORTED_GAME_NAMES } from '@tests/support/deliveryFakes';
import {
  ANNA,
  BEN,
  DUO,
  sampleUserData,
  SKYJO,
  SKYJO_PAD,
  UNO,
} from '@tests/support/exchangeFakes';
import {
  aCustomGame,
  aGroup,
  aPerson,
  fixedClock,
  sequentialIds,
} from '@tests/support/masterDataFakes';
import { aMatch } from '@tests/support/resultFakes';
import { createTestDb } from '@tests/support/testDatabase';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { BackupStore } from '@/app/ports';
import { createBackupService } from '@/app/services/backupService';
import { createMasterDataService } from '@/app/services/masterDataService';
import {
  createImportService,
  type ImportFileSource,
  type ImportService,
  type PreparedImport,
} from '@/app/services/importService';
import {
  buildFullBackup,
  NO_DECISIONS,
  SELECT_ALL,
  type ImportDecisions,
  type UserData,
} from '@/core/exchange';
import {
  parseLocalDate,
  toGameId,
  toGroupId,
  toMatchId,
  toPersonId,
  type LocalDate,
  type Match,
} from '@/core/model';
import { createDexieBackupStore } from '@/infra/db/backupStore';
import type { BoardBrainDb } from '@/infra/db/database';
import { createDexieMasterDataStore } from '@/infra/db/masterDataStore';
import { isStorageFullError } from '@/infra/db/storageFull';
import formatOne from '../fixtures/exports/format-1.json';
import { DEFAULT_SETTINGS } from '@/core/settings';

// C-W-3 for I4-E: the import on the real database schema with `fake-indexeddb`. Snapshot "Vor
// Import" and the records are written in one transaction, or nothing is (US-EI-03 AK-1).

const NOW = '2026-12-06T18:00:00.000Z';
const FILE_NAME = 'boardbrain_2026-12-01_vollsicherung.json';

const F_ANNA = toPersonId('00000000-0000-4000-8000-0000000000f1');
const F_BEN = toPersonId('00000000-0000-4000-8000-0000000000f2');
const F_TABLE = toGroupId('00000000-0000-4000-8000-0000000000f3');
const F_UNO = toGameId('00000000-0000-4000-8000-0000000000f4');
const F_UNO_MATCH = toMatchId('00000000-0000-4000-8000-0000000000f5');

// The friends' device: their own Anna and Ben, their table, their Uno.
function friendsData(): UserData {
  return {
    persons: [aPerson({ id: F_ANNA, name: 'Anna' }), aPerson({ id: F_BEN, name: 'Ben' })],
    games: [aCustomGame({ id: F_UNO, name: 'Uno' })],
    groups: [
      aGroup({
        id: F_TABLE,
        name: 'Freitagsrunde',
        members: [
          { personId: F_ANNA, groupColor: 'green', catanColor: 'white' },
          { personId: F_BEN, groupColor: 'yellow', catanColor: 'orange' },
        ],
      }),
    ],
    matches: [aMatch({ id: F_UNO_MATCH, groupId: F_TABLE, gameId: F_UNO, winnerIds: [F_ANNA] })],
  };
}

const FRIENDS_ANSWERS: ImportDecisions = new Map([
  [`game:${F_UNO}`, { kind: 'map', to: UNO }],
  [`group:${F_TABLE}`, { kind: 'create', name: 'Freitagsrunde' }],
  [`person:${F_ANNA}`, { kind: 'map', to: ANNA }],
  [`person:${F_BEN}`, { kind: 'map', to: BEN }],
]);

let db: BoardBrainDb;

async function store(data: UserData): Promise<void> {
  await db.persons.bulkAdd([...data.persons]);
  await db.groups.bulkAdd([...data.groups]);
  await db.games.bulkAdd([...data.games]);
  await db.matches.bulkAdd([...data.matches]);
}

// All user data in the order of their ids, as stored.
async function userDataOf(): Promise<UserData> {
  return {
    persons: await db.persons.orderBy('id').toArray(),
    groups: await db.groups.orderBy('id').toArray(),
    games: await db.games.orderBy('id').toArray(),
    matches: await db.matches.orderBy('id').toArray(),
  };
}

function imports(backupStore: BackupStore = createDexieBackupStore(db)): ImportService {
  return createImportService({
    store: backupStore,
    ids: sequentialIds(),
    clock: fixedClock(NOW),
    appVersion: TEST_APP_VERSION,
    supportedGameNames: SUPPORTED_GAME_NAMES,
    isStorageFull: isStorageFullError,
  });
}

function sourceOf(content: unknown): ImportFileSource {
  const text = JSON.stringify(content);
  return { name: FILE_NAME, size: text.length, text: () => Promise.resolve(text) };
}

function fileOf(data: UserData): unknown {
  return buildFullBackup(
    data,
    { appVersion: TEST_APP_VERSION, exportedAt: '2026-12-01T20:00:00.000Z' },
    {},
    DEFAULT_SETTINGS,
  );
}

async function opened(content: unknown, service = imports()): Promise<PreparedImport> {
  const result = await service.open(sourceOf(content));
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

// An import whose writing of the records fails after it wrote them, like a full disk.
function failingAfterPutAll(error: Error): ImportService {
  const real = createDexieBackupStore(db);
  return imports({
    transaction: (work) =>
      real.transaction((repositories) =>
        work({
          ...repositories,
          userData: {
            ...repositories.userData,
            putAll: (records, at) =>
              repositories.userData.putAll(records, at).then(() => {
                throw error;
              }),
          },
        }),
      ),
  });
}

beforeEach(() => {
  db = createTestDb();
});

afterEach(() => {
  db.close();
});

describe('I4-E import on the database (US-EI-03, US-EI-05)', () => {
  beforeEach(async () => {
    await store(sampleUserData());
  });

  it('AK-1: writes the snapshot "Vor Import" and the records in one transaction', async () => {
    const prepared = await opened(fileOf(friendsData()));

    const result = await imports().commit(prepared, SELECT_ALL, FRIENDS_ANSWERS, false);

    expect(result).toMatchObject({ ok: true, value: { snapshot: { reason: 'before-import' } } });
    const snapshots = await db.snapshots.toArray();
    expect(snapshots.map(({ reason, label }) => ({ reason, label }))).toEqual([
      { reason: 'before-import', label: FILE_NAME },
    ]);
    const data = await userDataOf();
    expect(data.persons).toHaveLength(sampleUserData().persons.length);
    expect(data.games).toHaveLength(sampleUserData().games.length);
    expect(data.groups).toHaveLength(sampleUserData().groups.length + 1);
    expect(data.matches.find((match) => match.id === F_UNO_MATCH)).toMatchObject({
      gameId: UNO,
      winnerIds: [ANNA],
    });
    expect(await db.meta.get('state')).toMatchObject({ value: { lastUserDataChangeAt: NOW } });
    // US-EI-06 AK-3, E-86: the history in its own entry, in the same transaction.
    const snapshotId = snapshots[0]?.id ?? '';
    expect(await db.meta.get('imports')).toEqual({
      key: 'imports',
      value: {
        records: [
          {
            snapshotId,
            importedAt: NOW,
            fileName: FILE_NAME,
            newMatchIds: [F_UNO_MATCH],
            changedMatchIds: [],
            newPersons: 0,
            changedPersons: 0,
            newGroups: 1,
            changedGroups: 0,
            newGames: 0,
            changedGames: 0,
            details: {
              persons: [],
              groups: [expect.objectContaining({ name: 'Freitagsrunde', change: 'new' })],
              games: [],
              matchFields: {},
            },
          },
        ],
        effective: [snapshotId],
      },
    });
    expect(snapshots[0]?.effectiveImports).toEqual([]);
  });

  it('AK-1: an import that fails midway changes nothing, not even the snapshots', async () => {
    const prepared = await opened(fileOf(friendsData()));
    const before = { ...(await userDataOf()), state: await db.meta.get('state') };

    await expect(
      failingAfterPutAll(new Error('disk full')).commit(
        prepared,
        SELECT_ALL,
        FRIENDS_ANSWERS,
        false,
      ),
    ).rejects.toThrow('disk full');

    expect({ ...(await userDataOf()), state: await db.meta.get('state') }).toEqual(before);
    expect(await db.snapshots.count()).toBe(0);
    expect(await db.meta.get('imports')).toBeUndefined();
  });

  it('R6: a full storage is reported, and nothing is written', async () => {
    const prepared = await opened(fileOf(friendsData()));
    const before = await userDataOf();

    const result = await failingAfterPutAll(new DOMException('full', 'QuotaExceededError')).commit(
      prepared,
      SELECT_ALL,
      FRIENDS_ANSWERS,
      false,
    );

    expect(result).toEqual({ ok: false, error: 'storage-full' });
    expect(await userDataOf()).toEqual(before);
    expect(await db.snapshots.count()).toBe(0);
  });

  it('US-EI-03 AK-1: restoring "Vor Import" gives back every record exactly', async () => {
    const before = await userDataOf();
    const prepared = await opened(fileOf(friendsData()));
    const result = await imports().commit(prepared, SELECT_ALL, FRIENDS_ANSWERS, false);
    if (!result.ok || result.value.snapshot === undefined) throw new Error('imported');
    expect(await userDataOf()).not.toEqual(before);

    const imported = await userDataOf();
    let undoIds = 0;
    const backups = createBackupService({
      store: createDexieBackupStore(db),
      ids: {
        newId: () => {
          undoIds += 1;
          return `00000000-0000-4000-8000-0000000000e${String(undoIds)}`;
        },
      },
      clock: fixedClock(NOW),
      appVersion: TEST_APP_VERSION,
    });
    const undone = await backups.restore(result.value.snapshot.id);
    if (!undone.ok) throw new Error(undone.error);

    expect(await userDataOf()).toEqual(before);
    // US-EI-06 AK-5: undone, it no longer takes effect; undoing that brings it back.
    expect(await db.meta.get('imports')).toMatchObject({ value: { effective: [] } });
    expect(await backups.restore(undone.value.id)).toMatchObject({ ok: true });
    expect(await userDataOf()).toEqual(imported);
    expect(await db.meta.get('imports')).toMatchObject({
      value: { effective: [result.value.snapshot.id] },
    });
  });

  it('R5: refuses when the data changed after reading the file, and writes nothing', async () => {
    const prepared = await opened(fileOf(friendsData()));
    await db.groups.update(DUO, { name: 'Anna und Ben' });
    const changed = await userDataOf();

    expect(await imports().commit(prepared, SELECT_ALL, FRIENDS_ANSWERS, false)).toEqual({
      ok: false,
      error: 'data-changed',
    });
    expect(await userDataOf()).toEqual(changed);
    expect(await db.snapshots.count()).toBe(0);
  });

  it('AK-7, F5: the own full backup again changes nothing and writes nothing', async () => {
    const before = { ...(await userDataOf()), state: await db.meta.get('state') };
    const prepared = await opened(fileOf(sampleUserData()));

    const result = await imports().commit(prepared, SELECT_ALL, NO_DECISIONS, false);

    expect(result).toMatchObject({ ok: true, value: { summary: { matches: { added: 0 } } } });
    expect({ ...(await userDataOf()), state: await db.meta.get('state') }).toEqual(before);
    expect(await db.snapshots.count()).toBe(0);
  });
});

describe('K-38: a full backup after turning the direction of a game', () => {
  it('imports completely into empty data and into itself without change', async () => {
    await store(sampleUserData());
    const masterData = createMasterDataService({
      store: createDexieMasterDataStore(db),
      ids: sequentialIds(),
      clock: fixedClock(NOW),
      appVersion: TEST_APP_VERSION,
      supportedGameNames: ['Catan'],
    });
    await masterData.changeCustomGameScoring({ gameId: SKYJO, scoring: 'highest-wins' });
    const turned = await userDataOf();
    // Ben has the most points in Skyjo: he wins now.
    expect(turned.matches.find((match) => match.id === SKYJO_PAD)?.winnerIds).toEqual([BEN]);
    const backup = fileOf(turned);

    expect(
      await imports().commit(await opened(backup), SELECT_ALL, NO_DECISIONS, false),
    ).toMatchObject({
      ok: true,
      value: { summary: { matches: { added: 0 } } },
    });
    expect(await userDataOf()).toEqual(turned);

    db.close();
    db = createTestDb();
    const result = await imports().commit(await opened(backup), SELECT_ALL, NO_DECISIONS, false);

    expect(result).toMatchObject({ ok: true });
    const restored = await userDataOf();
    // The import is the last change of every record.
    expect(restored.matches).toEqual(turned.matches.map((match) => ({ ...match, updatedAt: NOW })));
    expect(restored.games.map((game) => [game.id, game.scoring])).toEqual(
      turned.games.map((game) => [game.id, game.scoring]),
    );
  });
});

describe('NFA-DH-04 the file of format version 1 imports', () => {
  it('completely into empty data, without a question, and counts as the last full backup', async () => {
    const prepared = await opened(formatOne);

    expect(imports().analyze(prepared, SELECT_ALL, NO_DECISIONS)).toMatchObject({
      questions: [],
      isComplete: true,
    });
    const result = await imports().commit(prepared, SELECT_ALL, NO_DECISIONS, false);

    expect(result).toMatchObject({ ok: true });
    const data = await userDataOf();
    expect({
      persons: data.persons.length,
      groups: data.groups.length,
      games: data.games.length,
      matches: data.matches.length,
    }).toEqual({ persons: 4, groups: 3, games: 3, matches: 4 });
    expect(await db.meta.get('state')).toMatchObject({
      value: { lastFullBackupAt: '2026-12-03T20:15:00.000Z' },
    });

    // The same file again changes nothing (US-EI-03 AK-7).
    const again = await imports().commit(await opened(formatOne), SELECT_ALL, NO_DECISIONS, false);
    expect(again).toMatchObject({ ok: true });
    expect(again.ok && again.value.snapshot).toBeUndefined();
    expect(await userDataOf()).toEqual(data);
  });
});

// A valid day of 2026 for the index.
function dateOf(index: number): LocalDate {
  const month = String((index % 12) + 1).padStart(2, '0');
  const day = String((index % 28) + 1).padStart(2, '0');
  const parsed = parseLocalDate(`2026-${month}-${day}`);
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.value;
}

describe('R12 of I4-E: a large file', () => {
  it('imports 5000 matches into empty data and again without change in reasonable time', async () => {
    const data = sampleUserData();
    const matches: Match[] = Array.from({ length: 5000 }, (_, index) =>
      aMatch({
        id: toMatchId(`00000000-0000-4000-9000-${String(index).padStart(12, '0')}`),
        groupId: DUO,
        gameId: UNO,
        date: dateOf(index),
        winnerIds: [index % 2 === 0 ? ANNA : BEN],
        recordedAt: '2026-11-01T20:00:00.000Z',
      }),
    );
    const file = fileOf({ ...data, matches: [...data.matches, ...matches] });

    const started = performance.now();
    const first = await imports().commit(await opened(file), SELECT_ALL, NO_DECISIONS, false);
    const second = await imports().commit(await opened(file), SELECT_ALL, NO_DECISIONS, false);
    const elapsed = performance.now() - started;

    expect(first).toMatchObject({ ok: true, value: { summary: { matches: { added: 5004 } } } });
    expect(second).toMatchObject({ ok: true, value: { summary: { matches: { skipped: 5004 } } } });
    expect(await db.matches.count()).toBe(5004);
    expect(elapsed).toBeLessThan(15_000);

    // K4 for each of them: the same matches with other ids ask 5000 questions at once.
    const copies = fileOf({
      ...data,
      matches: matches.map((match) => ({
        ...match,
        id: toMatchId(match.id.replace('9000', 'a000')),
      })),
    });
    const asking = performance.now();
    const analysis = imports().analyze(await opened(copies), SELECT_ALL, NO_DECISIONS);
    expect(
      analysis.questions.filter((question) => question.kind === 'match-duplicate'),
    ).toHaveLength(5000);
    expect(performance.now() - asking).toBeLessThan(5_000);
  }, 30_000);
});
