import { InMemoryBackupStore, TEST_APP_VERSION } from '@tests/support/backupFakes';
import { SUPPORTED_GAME_NAMES } from '@tests/support/deliveryFakes';
import {
  ANNA,
  BEN,
  BUILT_IN_GAME_ID,
  CLARA,
  DUO,
  DUO_UNO,
  sampleUserData,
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
import { aStoredSession } from '@tests/support/sessionFakes';
import { beforeEach, describe, expect, it } from 'vitest';
import type { BackupRepositories } from '@/app/ports';
import { EMPTY_IMPORT_HISTORY } from '@/core/backup';
import {
  buildFullBackup,
  buildPartialExport,
  MAX_IMPORT_BYTES,
  NO_DECISIONS,
  readExportFile,
  SELECT_ALL,
  type ExportFile,
  type ImportDecision,
  type ImportDecisions,
  type UserData,
} from '@/core/exchange';
import { toGameId, toGroupId, toMatchId, toPersonId } from '@/core/model';
import { createScorePad } from '@/core/scorepad';
import { SUPPORTED_GAME_IDS } from '@/games/registry';
import {
  createImportService,
  importGameCatalog,
  type ImportFileSource,
  type ImportService,
  type PreparedImport,
} from './importService';
import { createBackupService, type BackupService } from './backupService';
import { DEFAULT_SETTINGS } from '@/core/settings';

const NOW = '2026-12-06T18:00:00.000Z';
const EXPORTED_AT = '2026-12-01T20:00:00.000Z';
const FILE_NAME = 'boardbrain_2026-12-01_vollsicherung.json';
const EMPTY: UserData = { persons: [], groups: [], games: [], matches: [] };

// The friends' device: their own Anna and Ben with other ids, their table, their Uno.
const F_ANNA = toPersonId('00000000-0000-4000-8000-0000000000f1');
const F_BEN = toPersonId('00000000-0000-4000-8000-0000000000f2');
const F_TABLE = toGroupId('00000000-0000-4000-8000-0000000000f3');
const F_UNO = toGameId('00000000-0000-4000-8000-0000000000f4');
const F_UNO_MATCH = toMatchId('00000000-0000-4000-8000-0000000000f5');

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

let store: InMemoryBackupStore;
let isFull: (error: unknown) => boolean;

beforeEach(() => {
  store = new InMemoryBackupStore();
  isFull = () => false;
});

function launch(): ImportService {
  return createImportService({
    store,
    ids: sequentialIds(),
    clock: fixedClock(NOW),
    appVersion: TEST_APP_VERSION,
    supportedGameNames: SUPPORTED_GAME_NAMES,
    isStorageFull: (error) => isFull(error),
  });
}

function fullBackupOf(data: UserData, exportedAt = EXPORTED_AT): ExportFile {
  return buildFullBackup(data, { appVersion: TEST_APP_VERSION, exportedAt }, {}, DEFAULT_SETTINGS);
}

function sourceOf(content: unknown, name = FILE_NAME): ImportFileSource {
  const text = typeof content === 'string' ? content : JSON.stringify(content);
  return { name, size: text.length, text: () => Promise.resolve(text) };
}

async function opened(content: unknown, service = launch()): Promise<PreparedImport> {
  const result = await service.open(sourceOf(content));
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.value;
}

function decisionsOf(entries: Record<string, ImportDecision>): ImportDecisions {
  return new Map(Object.entries(entries));
}

// Answers for the friends' file on a device with Anna, Ben and Uno: their Uno is ours, their
// table is new, their Anna and Ben are ours.
const FRIENDS_ANSWERS = decisionsOf({
  [`game:${F_UNO}`]: { kind: 'map', to: UNO },
  [`group:${F_TABLE}`]: { kind: 'create', name: 'Freitagsrunde' },
  [`person:${F_ANNA}`]: { kind: 'map', to: ANNA },
  [`person:${F_BEN}`]: { kind: 'map', to: BEN },
});

describe('US-EI-03 reading a file for the import (service)', () => {
  it('AK-10: refuses a file over the limit without reading it', async () => {
    const source: ImportFileSource = {
      name: FILE_NAME,
      size: MAX_IMPORT_BYTES + 1,
      text: () => Promise.reject(new Error('never read')),
    };

    await expect(launch().open(source)).resolves.toEqual({ ok: false, error: 'file-too-large' });
  });

  it('AK-4: refuses a file that is no export, unchanged data', async () => {
    store.data = sampleUserData();

    await expect(launch().open(sourceOf('Einkaufsliste'))).resolves.toEqual({
      ok: false,
      error: 'not-an-export',
    });
    await expect(launch().open(sourceOf({ format: 'other' }))).resolves.toEqual({
      ok: false,
      error: 'not-an-export',
    });
    expect(store.data).toEqual(sampleUserData());
    expect(store.snapshots).toEqual([]);
  });

  it('AK-7: is locked while a match runs or a score pad is open', async () => {
    const file = fullBackupOf(friendsData());
    store.session = aStoredSession();
    await expect(launch().open(sourceOf(file))).resolves.toEqual({
      ok: false,
      error: 'session-active',
    });

    store.session = undefined;
    store.scorePad = createScorePad({
      gameId: BUILT_IN_GAME_ID,
      groupId: DUO,
      participants: [ANNA, BEN],
      startedAt: NOW,
      settings: { target: null, calculation: 'app' },
    });
    await expect(launch().open(sourceOf(file))).resolves.toEqual({
      ok: false,
      error: 'session-active',
    });
  });

  it('ADR-036: refuses a table whose persons differ from the table here with the same id', async () => {
    store.data = sampleUserData();
    const data = sampleUserData();
    const file = fullBackupOf({
      ...data,
      groups: data.groups.map((group) =>
        group.id === DUO
          ? {
              ...group,
              members: group.members.map((member) =>
                member.personId === BEN ? { ...member, personId: CLARA } : member,
              ),
            }
          : group,
      ),
      matches: data.matches.filter((match) => match.groupId !== DUO),
    });

    await expect(launch().open(sourceOf(file))).resolves.toEqual({
      ok: false,
      error: 'file-conflicts',
    });
  });

  it('keeps the file name, the checked file and the data here', async () => {
    store.data = sampleUserData();
    const file = fullBackupOf(friendsData());

    const prepared = await opened(file);

    expect(prepared.fileName).toBe(FILE_NAME);
    expect(prepared.file).toEqual(JSON.parse(JSON.stringify(file)));
    expect(prepared.local).toEqual(sampleUserData());
  });

  it('builds the catalogue of the supported games with their names', () => {
    const catalog = importGameCatalog(SUPPORTED_GAME_NAMES);

    expect([...catalog.builtIn.keys()]).toEqual([...SUPPORTED_GAME_IDS]);
    expect(catalog.builtIn.get(BUILT_IN_GAME_ID)?.name).toBe('Catan');
    expect(() => importGameCatalog(new Map())).toThrow();
  });
});

describe('US-EI-03, US-EI-05 the questions (service)', () => {
  it('asks about the chosen part of the file only and writes nothing', async () => {
    store.data = sampleUserData();
    const prepared = await opened(fullBackupOf(friendsData()));
    const service = launch();

    const all = service.analyze(prepared, SELECT_ALL, NO_DECISIONS);
    const persons = service.analyze(
      prepared,
      { kind: 'some', groupIds: [], gameIds: [F_UNO], matchIds: [] },
      NO_DECISIONS,
    );

    expect(all.questions.map((question) => question.key)).toEqual([`game:${F_UNO}`]);
    expect(all.isComplete).toBe(false);
    expect(persons.questions.map((question) => question.key)).toEqual([`game:${F_UNO}`]);
    expect(service.analyze(prepared, SELECT_ALL, FRIENDS_ANSWERS).isComplete).toBe(true);
    expect(store.data).toEqual(sampleUserData());
  });
});

describe('US-EI-03 taking over (service)', () => {
  it('AK-1, AK-6: writes all records with the snapshot "Vor Import" named after the file', async () => {
    store.data = sampleUserData();
    const prepared = await opened(fullBackupOf(friendsData()));

    const result = await launch().commit(prepared, SELECT_ALL, FRIENDS_ANSWERS, false);

    if (!result.ok) throw new Error(result.error);
    expect(result.value.summary.matches.added).toBe(1);
    expect(result.value.summary.groups.added).toBe(1);
    expect(result.value.snapshot).toEqual({
      id: '00000000-0000-4000-8000-000000000002',
      createdAt: NOW,
      reason: 'before-import',
    });
    expect(store.snapshots).toHaveLength(1);
    expect(store.snapshots[0]).toMatchObject({ reason: 'before-import', label: FILE_NAME });
    const before = readExportFile(store.snapshots[0]?.payload, {
      builtInGameIds: SUPPORTED_GAME_IDS,
    });
    expect(before.ok && before.value.data.matches).toHaveLength(sampleUserData().matches.length);
    // ADR-036: the new table with assigned persons gets an id of this device.
    const table = store.data.groups.find((group) => group.name === 'Freitagsrunde');
    expect(table?.id).toBe('00000000-0000-4000-8000-000000000001');
    expect(table?.members.map((member) => member.personId)).toEqual([ANNA, BEN]);
    expect(store.data.matches.find((match) => match.id === F_UNO_MATCH)).toMatchObject({
      groupId: table?.id,
      gameId: UNO,
      winnerIds: [ANNA],
    });
    expect(store.data.persons).toEqual(sampleUserData().persons);
    expect(store.appState.lastUserDataChangeAt).toBe(NOW);
    // F4: data here before, so this was no restore of a full backup.
    expect(store.appState.lastFullBackupAt).toBeUndefined();
  });

  it('F6: takes over only the chosen part with what it needs', async () => {
    store.data = sampleUserData();
    const data = friendsData();
    const second = aMatch({
      id: toMatchId('00000000-0000-4000-8000-0000000000f6'),
      groupId: F_TABLE,
      gameId: F_UNO,
      winnerIds: [F_BEN],
      recordedAt: '2026-10-08T21:00:00.000Z',
    });
    const prepared = await opened(fullBackupOf({ ...data, matches: [...data.matches, second] }));

    const result = await launch().commit(
      prepared,
      { kind: 'some', groupIds: [], gameIds: [], matchIds: [second.id] },
      FRIENDS_ANSWERS,
      false,
    );

    if (!result.ok) throw new Error(result.error);
    expect(result.value.summary.matches.added).toBe(1);
    expect(store.data.matches.map((match) => match.id)).toContain(second.id);
    expect(store.data.matches.map((match) => match.id)).not.toContain(F_UNO_MATCH);
  });

  it('F5: an import without changes writes nothing, not even a snapshot', async () => {
    store.data = sampleUserData();
    store.appState = { lastUserDataChangeAt: EXPORTED_AT };
    const prepared = await opened(fullBackupOf(sampleUserData()));

    const result = await launch().commit(prepared, SELECT_ALL, NO_DECISIONS, false);

    if (!result.ok) throw new Error(result.error);
    expect(result.value.snapshot).toBeUndefined();
    expect(result.value.summary.matches).toEqual({
      added: 0,
      updated: 0,
      skipped: sampleUserData().matches.length,
      mapped: 0,
      redetermined: 0,
    });
    expect(store.snapshots).toEqual([]);
    expect(store.data).toEqual(sampleUserData());
    expect(store.appState).toEqual({ lastUserDataChangeAt: EXPORTED_AT });
  });

  it('F4: a full backup taken over completely into empty data counts as the last full backup', async () => {
    const prepared = await opened(fullBackupOf(sampleUserData()));

    const result = await launch().commit(prepared, SELECT_ALL, NO_DECISIONS, false);

    if (!result.ok) throw new Error(result.error);
    expect(store.data.matches).toHaveLength(sampleUserData().matches.length);
    expect(store.appState.lastFullBackupAt).toBe(EXPORTED_AT);
  });

  it('F4: a backup from the future counts from now', async () => {
    const prepared = await opened(fullBackupOf(sampleUserData(), '2027-01-01T10:00:00.000Z'));

    await launch().commit(prepared, SELECT_ALL, NO_DECISIONS, false);

    expect(store.appState.lastFullBackupAt).toBe(NOW);
  });

  it('F4: a part of a full backup or a partial export does not count as a full backup', async () => {
    const part = await opened(fullBackupOf(sampleUserData()));
    await launch().commit(
      part,
      { kind: 'some', groupIds: [DUO], gameIds: [], matchIds: [] },
      NO_DECISIONS,
      false,
    );
    expect(store.data.matches.length).toBeGreaterThan(0);
    expect(store.appState.lastFullBackupAt).toBeUndefined();

    store = new InMemoryBackupStore();
    const exported = buildPartialExport(
      sampleUserData(),
      { type: 'groups', ids: [DUO] },
      { appVersion: TEST_APP_VERSION, exportedAt: EXPORTED_AT },
      SUPPORTED_GAME_IDS,
    );
    if (!exported.ok) throw new Error(exported.error);
    const partial = await opened(exported.value);
    await launch().commit(partial, SELECT_ALL, NO_DECISIONS, false);
    expect(store.data.groups.map((group) => group.id)).toEqual([DUO]);
    expect(store.appState.lastFullBackupAt).toBeUndefined();
  });

  it('AK-9: takes over everything into empty data without a question', async () => {
    const prepared = await opened(fullBackupOf(friendsData()));

    // F1 of I4-F: into empty data nothing is named as settled, everything is new.
    expect(launch().analyze(prepared, SELECT_ALL, NO_DECISIONS)).toEqual({
      questions: [],
      settled: [],
      isComplete: true,
    });
    const result = await launch().commit(prepared, SELECT_ALL, NO_DECISIONS, false);

    if (!result.ok) throw new Error(result.error);
    expect(store.data.groups.map((group) => group.id)).toEqual([F_TABLE]);
    expect(store.data.persons.map((person) => person.id).toSorted()).toEqual([F_ANNA, F_BEN]);
  });

  it('refuses incomplete decisions and writes nothing', async () => {
    store.data = sampleUserData();
    const prepared = await opened(fullBackupOf(friendsData()));

    await expect(launch().commit(prepared, SELECT_ALL, NO_DECISIONS, false)).resolves.toEqual({
      ok: false,
      error: 'decisions-incomplete',
    });
    expect(store.data).toEqual(sampleUserData());
    expect(store.snapshots).toEqual([]);
  });

  it('B5 of I4-F: the preview shows what taking over does and writes nothing', async () => {
    store.data = sampleUserData();
    const prepared = await opened(fullBackupOf(friendsData()));

    const preview = launch().preview(prepared, SELECT_ALL, FRIENDS_ANSWERS);

    if (!preview.ok) throw new Error(preview.error);
    expect(preview.value.hasChanges).toBe(true);
    expect(preview.value.adopted).toEqual([]);
    expect(store.data).toEqual(sampleUserData());
    expect(store.snapshots).toEqual([]);
    const committed = await launch().commit(prepared, SELECT_ALL, FRIENDS_ANSWERS, false);
    if (!committed.ok) throw new Error(committed.error);
    expect(preview.value.summary).toEqual(committed.value.summary);
  });

  it('B5 of I4-F: the preview needs all answers', async () => {
    store.data = sampleUserData();
    const prepared = await opened(fullBackupOf(friendsData()));

    expect(launch().preview(prepared, SELECT_ALL, NO_DECISIONS)).toEqual({
      ok: false,
      error: 'decisions-incomplete',
    });
  });

  it('AK-7: checks the lock again when taking over', async () => {
    store.data = sampleUserData();
    const prepared = await opened(fullBackupOf(friendsData()));
    store.session = aStoredSession();

    await expect(launch().commit(prepared, SELECT_ALL, FRIENDS_ANSWERS, false)).resolves.toEqual({
      ok: false,
      error: 'session-active',
    });
    expect(store.data).toEqual(sampleUserData());
    expect(store.snapshots).toEqual([]);
  });

  it('R5: refuses when the data changed after reading the file', async () => {
    store.data = sampleUserData();
    const prepared = await opened(fullBackupOf(friendsData()));
    store.data = {
      ...store.data,
      matches: store.data.matches.map((match) =>
        match.id === DUO_UNO ? { ...match, notes: 'Später geändert' } : match,
      ),
    };
    const changed = structuredClone(store.data);

    await expect(launch().commit(prepared, SELECT_ALL, FRIENDS_ANSWERS, false)).resolves.toEqual({
      ok: false,
      error: 'data-changed',
    });
    expect(store.data).toEqual(changed);
    expect(store.snapshots).toEqual([]);
  });

  it('R6: reports a full storage and writes nothing', async () => {
    store.data = sampleUserData();
    const prepared = await opened(fullBackupOf(friendsData()));
    const quota = new Error('full');
    isFull = (error) => error === quota;
    failPutAll(quota);

    await expect(launch().commit(prepared, SELECT_ALL, FRIENDS_ANSWERS, false)).resolves.toEqual({
      ok: false,
      error: 'storage-full',
    });
    expect(store.data).toEqual(sampleUserData());
    expect(store.snapshots).toEqual([]);
  });

  it('passes on any other error and writes nothing', async () => {
    store.data = sampleUserData();
    const prepared = await opened(fullBackupOf(friendsData()));
    const broken = new Error('broken');
    failPutAll(broken);

    await expect(launch().commit(prepared, SELECT_ALL, FRIENDS_ANSWERS, false)).rejects.toBe(
      broken,
    );
    expect(store.data).toEqual(sampleUserData());
    expect(store.snapshots).toEqual([]);
  });

  it('F5: an empty backup into empty data writes nothing', async () => {
    const file = fullBackupOf(EMPTY);
    const prepared = await opened(file);

    const result = await launch().commit(prepared, SELECT_ALL, NO_DECISIONS, false);

    if (!result.ok) throw new Error(result.error);
    expect(result.value.snapshot).toBeUndefined();
    expect(store.appState).toEqual({});
  });
});

describe('US-EI-06 the history of imports (service)', () => {
  // Import and backup service share their ids, so no snapshot id comes twice.
  const ids = sequentialIds();
  const importer = (): ImportService =>
    createImportService({
      store,
      ids,
      clock: fixedClock(NOW),
      appVersion: TEST_APP_VERSION,
      supportedGameNames: SUPPORTED_GAME_NAMES,
      isStorageFull: () => false,
    });
  const backups = (): BackupService =>
    createBackupService({ store, ids, clock: fixedClock(NOW), appVersion: TEST_APP_VERSION });

  // Imports the friends' file and returns the id of its snapshot "Vor Import".
  async function importFriends(name = FILE_NAME): Promise<string> {
    const opened = await importer().open(sourceOf(fullBackupOf(friendsData()), name));
    if (!opened.ok) throw new Error(opened.error);
    const result = await importer().commit(opened.value, SELECT_ALL, FRIENDS_ANSWERS, false);
    if (!result.ok || result.value.snapshot === undefined) throw new Error('imported');
    return result.value.snapshot.id;
  }

  async function restore(snapshotId: string): Promise<string> {
    const result = await backups().restore(snapshotId);
    if (!result.ok) throw new Error(result.error);
    return result.value.id;
  }

  it('AK-1, AK-3: notes what an import took over, in effect', async () => {
    store.data = sampleUserData();

    const snapshotId = await importFriends();

    const table = store.data.groups.find((group) => group.name === 'Freitagsrunde');
    expect(store.importHistory).toEqual({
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
          // Anna, Ben and Uno are assigned to mine under the same name: nothing to name.
          details: {
            persons: [],
            groups: [
              { id: table?.id, name: 'Freitagsrunde', change: 'new', binding: { kind: 'global' } },
            ],
            games: [],
            matchFields: {},
          },
        },
      ],
      effective: [snapshotId],
    });
    expect(table).toBeDefined();
  });

  it('AK-3: counts my game that counts points from now on as changed (E-84)', async () => {
    const DICE = toGameId('00000000-0000-4000-8000-0000000000e7');
    const F_DICE = toGameId('00000000-0000-4000-8000-0000000000f7');
    const F_DICE_MATCH = toMatchId('00000000-0000-4000-8000-0000000000f8');
    const mine = sampleUserData();
    store.data = { ...mine, games: [...mine.games, aCustomGame({ id: DICE, name: 'Würfeln' })] };
    const friends = friendsData();
    const file: UserData = {
      ...friends,
      games: [
        ...friends.games,
        aCustomGame({ id: F_DICE, name: 'Würfeln', scoring: 'highest-wins' }),
      ],
      matches: [
        ...friends.matches,
        aMatch({
          id: F_DICE_MATCH,
          groupId: F_TABLE,
          gameId: F_DICE,
          winnerIds: [F_ANNA],
          scores: { [F_ANNA]: 20, [F_BEN]: 3 },
        }),
      ],
    };
    const prepared = await opened(fullBackupOf(file), importer());

    const result = await importer().commit(
      prepared,
      SELECT_ALL,
      new Map([
        ...FRIENDS_ANSWERS,
        [`game:${F_DICE}`, { kind: 'map', to: DICE, adoptScoring: true }],
      ]),
      false,
    );

    if (!result.ok) throw new Error(result.error);
    expect(store.importHistory.records[0]).toMatchObject({
      newMatchIds: [F_UNO_MATCH, F_DICE_MATCH],
      newGames: 0,
      changedGames: 1,
    });
    expect(store.importHistory.records[0]?.details.games).toEqual([
      {
        id: DICE,
        name: 'Würfeln',
        change: 'changed',
        fields: ['scoring'],
        scoring: 'highest-wins',
      },
    ]);
  });

  it('AK-3: notes my matches the import changed', async () => {
    store.data = sampleUserData();
    const mine = sampleUserData();
    const changed = {
      ...mine,
      matches: mine.matches.map((match) =>
        match.id === DUO_UNO
          ? { ...match, notes: 'Sehr knapp', updatedAt: '2026-12-01T19:00:00.000Z' }
          : match,
      ),
    };
    const opened = await importer().open(sourceOf(fullBackupOf(changed)));
    if (!opened.ok) throw new Error(opened.error);

    const result = await importer().commit(
      opened.value,
      SELECT_ALL,
      decisionsOf({ [`match:${DUO_UNO}`]: { kind: 'take' } }),
      false,
    );

    if (!result.ok) throw new Error(result.error);
    expect(store.importHistory.records[0]).toMatchObject({
      newMatchIds: [],
      changedMatchIds: [DUO_UNO],
      details: { matchFields: { [DUO_UNO]: ['notes'] } },
    });
  });

  it('F5: an import without changes is not noted', async () => {
    store.data = sampleUserData();
    const opened = await importer().open(sourceOf(fullBackupOf(sampleUserData())));
    if (!opened.ok) throw new Error(opened.error);

    await importer().commit(opened.value, SELECT_ALL, NO_DECISIONS, false);

    expect(store.importHistory).toEqual(EMPTY_IMPORT_HISTORY);
  });

  it('AK-1: keeps the last 3 imports, the newest first', async () => {
    const first = await importFriends('1.json');
    store.data = EMPTY;
    const second = await importFriends('2.json');
    store.data = EMPTY;
    const third = await importFriends('3.json');
    store.data = EMPTY;
    const fourth = await importFriends('4.json');

    expect(store.importHistory.records.map((record) => record.fileName)).toEqual([
      '4.json',
      '3.json',
      '2.json',
    ]);
    expect(store.importHistory.effective).toEqual([fourth, third, second]);
    expect(store.importHistory.effective).not.toContain(first);
  });

  it('AK-2, AK-5: undoing an import restores its snapshot, then it takes no effect', async () => {
    store.data = sampleUserData();
    const snapshotId = await importFriends();

    await restore(snapshotId);

    expect(byId(store.data)).toEqual(byId(sampleUserData()));
    expect(store.importHistory.records).toHaveLength(1);
    expect(store.importHistory.effective).toEqual([]);
  });

  it('AK-5: undoing the undo makes the import take effect again', async () => {
    store.data = sampleUserData();
    const snapshotId = await importFriends();
    const imported = store.data;
    const undo = await restore(snapshotId);

    await restore(undo);

    expect(byId(store.data)).toEqual(byId(imported));
    expect(store.importHistory.effective).toEqual([snapshotId]);
  });

  it('AK-5: restoring a snapshot from before an import ends it, a later one keeps it', async () => {
    store.data = sampleUserData();
    const before = (await backups().createManual()).id;
    const first = await importFriends('1.json');
    const between = (await backups().createManual()).id;
    store.data = sampleUserData();
    const second = await importFriends('2.json');

    await restore(between);
    expect(store.importHistory.effective).toEqual([first]);

    await restore(before);
    expect(store.importHistory.effective).toEqual([]);
    expect(store.importHistory.records.map((record) => record.snapshotId)).toEqual([second, first]);
  });
});

// The records in the order of their ids: a restore may store them in another order.
function byId(data: UserData): UserData {
  const sorted = <T extends { readonly id: string }>(records: readonly T[]): T[] =>
    records.toSorted((a, b) => a.id.localeCompare(b.id));
  return {
    persons: sorted(data.persons),
    groups: sorted(data.groups),
    games: sorted(data.games),
    matches: sorted(data.matches),
  };
}

// Lets the writing of the records fail inside the transaction, after the snapshot.
function failPutAll(error: Error): void {
  const transaction = store.transaction.bind(store);
  store.transaction = <T>(work: (repositories: BackupRepositories) => Promise<T>): Promise<T> =>
    transaction((repositories) =>
      work({
        ...repositories,
        userData: { ...repositories.userData, putAll: () => Promise.reject(error) },
      }),
    );
}

describe('FA-EI-10, US-EI-03 AK-8 the settings of a full backup (service)', () => {
  const CHOSEN = {
    theme: 'forest',
    accent: 'raspberry',
    showsPattern: true,
    hidesCatan: true,
    keepsScreenOn: true,
    friendlyStatistics: true,
  } as const;

  function backupWith(data: UserData, settings: typeof DEFAULT_SETTINGS = CHOSEN): ExportFile {
    return buildFullBackup(
      data,
      { appVersion: TEST_APP_VERSION, exportedAt: EXPORTED_AT },
      {},
      settings,
    );
  }

  it('AK-8: asks only about the settings that differ from mine', async () => {
    store.settings = { theme: 'forest', hidesCatan: true };

    const prepared = await opened(backupWith(sampleUserData()));

    expect(prepared.differingSettings).toEqual({
      accent: 'raspberry',
      showsPattern: true,
      keepsScreenOn: true,
      friendlyStatistics: true,
    });
  });

  it('AK-8: asks nothing about the same settings, a file without settings or a partial export', async () => {
    store.settings = { ...CHOSEN };
    expect((await opened(backupWith(sampleUserData()))).differingSettings).toBeNull();

    store.settings = undefined;
    const before06 = { ...backupWith(sampleUserData()), settings: {} };
    expect((await opened(before06)).differingSettings).toBeNull();
    const partial = buildPartialExport(
      sampleUserData(),
      { type: 'groups', ids: [DUO] },
      { appVersion: TEST_APP_VERSION, exportedAt: EXPORTED_AT },
      SUPPORTED_GAME_IDS,
    );
    if (!partial.ok) throw new Error(partial.error);
    expect((await opened(partial.value)).differingSettings).toBeNull();
  });

  it('Architecture 8.2: ignores settings a newer version knows and this one does not', async () => {
    const newer = {
      ...backupWith(sampleUserData()),
      settings: { theme: 'neon', accent: 'moss', sound: false },
    };

    expect((await opened(newer)).differingSettings).toEqual({ accent: 'moss' });
  });

  it('FA-EI-10: takes over the differing settings with the data in one go', async () => {
    store.settings = { theme: 'ocean', sound: false };

    const result = await launch().commit(
      await opened(backupWith(sampleUserData())),
      SELECT_ALL,
      NO_DECISIONS,
      true,
    );

    if (!result.ok) throw new Error(result.error);
    expect(result.value.adoptedSettings).toEqual(CHOSEN);
    expect(store.settings).toEqual({ ...CHOSEN, sound: false });
    expect(store.appState.lastSettingsChangeAt).toBe(NOW);
    expect(store.data.matches).toHaveLength(sampleUserData().matches.length);
  });

  it('FA-EI-10: keeps my settings if I do not take them over', async () => {
    store.settings = { theme: 'ocean' };

    const result = await launch().commit(
      await opened(backupWith(sampleUserData())),
      SELECT_ALL,
      NO_DECISIONS,
      false,
    );

    expect(result.ok && result.value.adoptedSettings).toBeNull();
    expect(store.settings).toEqual({ theme: 'ocean' });
    expect(store.appState.lastSettingsChangeAt).toBeUndefined();
  });

  it('E-80: settings alone are taken over without a snapshot and without an entry in the history', async () => {
    store.data = sampleUserData();
    const prepared = await opened(backupWith(sampleUserData()));

    const result = await launch().commit(prepared, SELECT_ALL, NO_DECISIONS, true);

    if (!result.ok) throw new Error(result.error);
    expect(result.value.snapshot).toBeUndefined();
    expect(result.value.adoptedSettings).toEqual(CHOSEN);
    expect(store.settings).toEqual(CHOSEN);
    expect(store.snapshots).toEqual([]);
    expect(store.importHistory).toEqual(EMPTY_IMPORT_HISTORY);
    expect(store.data).toEqual(sampleUserData());
  });

  it('E-80: settings equal by now write nothing', async () => {
    store.data = sampleUserData();
    const prepared = await opened(backupWith(sampleUserData()));
    store.settings = { ...CHOSEN };

    const result = await launch().commit(prepared, SELECT_ALL, NO_DECISIONS, true);

    expect(result.ok && result.value.adoptedSettings).toBeNull();
    expect(store.appState).toEqual({});
  });

  it('AK-7: nothing is taken over while a match runs', async () => {
    const prepared = await opened(backupWith(sampleUserData()));
    store.session = aStoredSession();

    expect(await launch().commit(prepared, SELECT_ALL, NO_DECISIONS, true)).toEqual({
      ok: false,
      error: 'session-active',
    });
    expect(store.settings).toBeUndefined();
  });

  it('US-SP-05 AK-6, E-82: Catan results of the file come along with "Ich hasse Catan!"', async () => {
    store.settings = { hidesCatan: true };
    const catanMatches = sampleUserData().matches.filter(
      (match) => match.gameId === BUILT_IN_GAME_ID,
    );
    expect(catanMatches.length).toBeGreaterThan(0);

    const result = await launch().commit(
      await opened(backupWith(sampleUserData(), DEFAULT_SETTINGS)),
      SELECT_ALL,
      NO_DECISIONS,
      false,
    );

    expect(result.ok).toBe(true);
    expect(store.data.matches.map(({ id }) => id)).toEqual(
      expect.arrayContaining(catanMatches.map(({ id }) => id)),
    );
    expect(store.settings).toEqual({ hidesCatan: true });
  });

  it('FA-DS-07: undoing the import keeps the settings taken over', async () => {
    store.data = sampleUserData();
    const data = friendsData();
    const result = await launch().commit(
      await opened(backupWith(data)),
      SELECT_ALL,
      FRIENDS_ANSWERS,
      true,
    );
    if (!result.ok || result.value.snapshot === undefined) throw new Error('imported');
    const backups = createBackupService({
      store,
      ids: sequentialIds(),
      clock: fixedClock(NOW),
      appVersion: TEST_APP_VERSION,
    });

    const undone = await backups.restore(result.value.snapshot.id);

    expect(undone.ok).toBe(true);
    const ids = (records: readonly { readonly id: string }[]): string[] =>
      records.map(({ id }) => id).toSorted();
    expect(ids(store.data.matches)).toEqual(ids(sampleUserData().matches));
    expect(ids(store.data.groups)).toEqual(ids(sampleUserData().groups));
    expect(store.settings).toEqual(CHOSEN);
  });
});
