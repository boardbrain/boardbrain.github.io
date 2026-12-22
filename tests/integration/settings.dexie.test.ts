import { TEST_APP_VERSION } from '@tests/support/backupFakes';
import { SUPPORTED_GAME_NAMES } from '@tests/support/deliveryFakes';
import { ANNA, BEN, DUO, sampleUserData } from '@tests/support/exchangeFakes';
import { defaultColors } from '@tests/support/groupColors';
import { sequentialIds, SettableClock, TEST_NOW } from '@tests/support/masterDataFakes';
import { SeededRandomSource } from '@tests/support/seededRandomSource';
import { aStoredSession } from '@tests/support/sessionFakes';
import { createTestDb, createTestIndexedDb } from '@tests/support/testDatabase';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { BackupStore, IdGenerator } from '@/app/ports';
import { createBackupService } from '@/app/services/backupService';
import { createImportService, type ImportService } from '@/app/services/importService';
import { createMasterDataService } from '@/app/services/masterDataService';
import { createResultService } from '@/app/services/resultService';
import { createSessionService } from '@/app/services/sessionService';
import { createSettingsService, type SettingsService } from '@/app/services/settingsService';
import { buildFullBackup, NO_DECISIONS, SELECT_ALL, type UserData } from '@/core/exchange';
import { DEFAULT_SETTINGS, type AppSettings } from '@/core/settings';
import { CATAN_GAME_ID } from '@/games/catan';
import { createDexieBackupStore } from '@/infra/db/backupStore';
import type { BoardBrainDb, MetaEntry } from '@/infra/db/database';
import { createDexieMasterDataStore } from '@/infra/db/masterDataStore';
import { createDexieResultStore } from '@/infra/db/resultStore';
import { createDexieSessionStore } from '@/infra/db/sessionStore';
import { createDexieSettingsStore, settingsRepository } from '@/infra/db/settingsRepositories';

// C-T-1 for I6-A: the settings on the real database schema with `fake-indexeddb`. Every store
// that reads the settings inside its transaction must span `meta`; only the real database shows
// a missing store (NotFoundError) or a transaction ended early (PrematureCommitError, C-W-3).

const LATER = '2026-10-08T20:00:00.000Z';

let indexedDB: ReturnType<typeof createTestIndexedDb>;
let db: BoardBrainDb;
let clock: SettableClock;
let ids: IdGenerator;

function settingsService(): SettingsService {
  return createSettingsService({ store: createDexieSettingsStore(db), clock });
}

function stored(): Promise<AppSettings> {
  return settingsRepository(db).get();
}

async function rawMeta(key: MetaEntry['key']): Promise<unknown> {
  const entry = await db.meta.get(key);
  return entry?.value;
}

async function seed(data: UserData): Promise<void> {
  await db.transaction('rw', [db.persons, db.groups, db.games, db.matches], async () => {
    await db.persons.bulkPut([...data.persons]);
    await db.groups.bulkPut([...data.groups]);
    await db.games.bulkPut([...data.games]);
    await db.matches.bulkPut([...data.matches]);
  });
}

async function userData(): Promise<Record<string, unknown[]>> {
  return {
    persons: await db.persons.orderBy('id').toArray(),
    groups: await db.groups.orderBy('id').toArray(),
    games: await db.games.orderBy('id').toArray(),
    matches: await db.matches.orderBy('id').toArray(),
  };
}

beforeEach(() => {
  indexedDB = createTestIndexedDb();
  db = createTestDb(indexedDB);
  clock = new SettableClock(TEST_NOW);
  ids = sequentialIds();
});

afterEach(() => {
  db.close();
});

describe('US-SP-05, US-GB-01, US-NB-06, US-ST-07 settings on the database', () => {
  it('starts with the defaults, stores every setting and keeps them after reopening', async () => {
    expect(await stored()).toEqual(DEFAULT_SETTINGS);
    const changed: AppSettings = {
      theme: 'glass',
      accent: 'berry',
      showsPattern: true,
      hidesCatan: true,
      keepsScreenOn: true,
      friendlyStatistics: true,
    };

    expect(await settingsService().change(changed)).toEqual({ ok: true, value: changed });
    db.close();
    db = createTestDb(indexedDB);

    expect(await stored()).toEqual(changed);
  });

  it('Architecture 7.4: a change counts for "Seitdem" and keeps the rest of the state', async () => {
    await db.meta.put({ key: 'state', value: { lastFullBackupAt: TEST_NOW } });
    clock.current = LATER;

    await settingsService().change({ theme: 'ocean' });

    expect(await rawMeta('state')).toEqual({
      lastFullBackupAt: TEST_NOW,
      lastSettingsChangeAt: LATER,
    });
  });

  it('writes nothing, not even the moment of a change, if nothing changes', async () => {
    await settingsService().change({ theme: 'wood', hidesCatan: false });

    expect(await rawMeta('settings')).toBeUndefined();
    expect(await rawMeta('state')).toBeUndefined();
  });

  it('ADR-035: keeps the fields of a newer version when it changes a setting', async () => {
    await db.meta.put({ key: 'settings', value: { theme: 'ocean', laterSwitch: true } });

    await settingsService().change({ hidesCatan: true });

    expect(await rawMeta('settings')).toEqual({
      theme: 'ocean',
      laterSwitch: true,
      hidesCatan: true,
    });
    expect(await stored()).toEqual({ ...DEFAULT_SETTINGS, theme: 'ocean', hidesCatan: true });
  });

  it('AK-8: "Ich hasse Catan!" stays off while a match runs, other settings change', async () => {
    await createDexieSessionStore(db).transaction(({ session }) => session.put(aStoredSession()));

    expect(await settingsService().change({ hidesCatan: true })).toEqual({
      ok: false,
      error: 'session-active',
    });
    expect(await stored()).toEqual(DEFAULT_SETTINGS);
    expect(await settingsService().change({ theme: 'forest' })).toMatchObject({ ok: true });
    expect(await stored()).toEqual({ ...DEFAULT_SETTINGS, theme: 'forest' });
  });
});

describe('US-SP-05 the services hide Catan on the database', () => {
  beforeEach(async () => {
    await seed(sampleUserData());
    await settingsService().change({ hidesCatan: true });
  });

  it('AK-3: no Catan match is prepared at a table that lets Catan in', async () => {
    const session = createSessionService({
      store: createDexieSessionStore(db),
      clock,
      rng: new SeededRandomSource(1),
    });

    expect(await session.prepare(DUO)).toEqual({ ok: false, error: 'catan-hidden' });
    expect(await db.session.count()).toBe(0);
  });

  it('AK-6: no new Catan result is drafted', async () => {
    const results = createResultService({
      store: createDexieResultStore(db),
      ids,
      clock,
      appVersion: TEST_APP_VERSION,
    });

    expect(await results.draft(DUO, CATAN_GAME_ID)).toEqual({ ok: false, error: 'catan-hidden' });
  });

  it('AK-4, AK-7: a new table cannot let Catan in, a stored one keeps its binding', async () => {
    const masterData = createMasterDataService({
      store: createDexieMasterDataStore(db),
      ids,
      clock,
      supportedGameNames: ['Catan'],
      appVersion: TEST_APP_VERSION,
    });
    const before = await userData();

    expect(
      await masterData.createGroup({
        name: 'Neu',
        binding: { kind: 'global' },
        personIds: [ANNA, BEN],
        colors: defaultColors(2, 'both'),
      }),
    ).toEqual({ ok: false, error: 'catan-hidden' });
    expect(await userData()).toEqual(before);

    const renamed = await masterData.editGroup({
      groupId: DUO,
      name: 'Umbenannt',
      binding: { kind: 'global' },
      colors: defaultColors(2, 'both'),
    });
    expect(renamed.ok && renamed.value.binding).toEqual({ kind: 'global' });
  });

  it('AK-2, AK-7: switching it off again changes no stored table or result', async () => {
    const before = await userData();

    await settingsService().change({ hidesCatan: false });
    await settingsService().change({ hidesCatan: true });

    expect(await userData()).toEqual(before);
  });
});

describe('FA-EI-09, FA-EI-10, FA-DS-07 settings in backups on the database', () => {
  const OTHER: AppSettings = {
    theme: 'ocean',
    accent: 'teal',
    showsPattern: true,
    hidesCatan: true,
    keepsScreenOn: true,
    friendlyStatistics: true,
  };

  function importsOn(store: BackupStore): ImportService {
    return createImportService({
      store,
      ids,
      clock,
      appVersion: TEST_APP_VERSION,
      supportedGameNames: SUPPORTED_GAME_NAMES,
      isStorageFull: () => false,
    });
  }

  function source(settings: AppSettings): {
    name: string;
    size: number;
    text: () => Promise<string>;
  } {
    const text = JSON.stringify(
      buildFullBackup(
        sampleUserData(),
        { appVersion: TEST_APP_VERSION, exportedAt: TEST_NOW },
        {},
        settings,
      ),
    );
    return { name: 'backup.json', size: text.length, text: () => Promise.resolve(text) };
  }

  it('takes the settings of a full backup over together with its data', async () => {
    const service = importsOn(createDexieBackupStore(db));
    const prepared = await service.open(source(OTHER));
    if (!prepared.ok) throw new Error(prepared.error);
    expect(prepared.value.differingSettings).toEqual({ ...OTHER });

    const result = await service.commit(prepared.value, SELECT_ALL, NO_DECISIONS, true);

    expect(result).toMatchObject({ ok: true, value: { adoptedSettings: { ...OTHER } } });
    expect(await stored()).toEqual(OTHER);
    // US-SP-05 AK-6, E-82: its Catan result comes along although Catan is now hidden.
    expect((await userData()).matches).toHaveLength(sampleUserData().matches.length);
  });

  it('an import failing after the settings were written leaves data and settings as they were', async () => {
    const real = createDexieBackupStore(db);
    const failing: BackupStore = {
      transaction: (work) =>
        real.transaction((repositories) =>
          work({
            ...repositories,
            settings: {
              ...repositories.settings,
              change: (changes, at) =>
                repositories.settings.change(changes, at).then(() => {
                  throw new Error('disk gone');
                }),
            },
          }),
        ),
    };
    const service = importsOn(failing);
    const prepared = await service.open(source(OTHER));
    if (!prepared.ok) throw new Error(prepared.error);

    await expect(service.commit(prepared.value, SELECT_ALL, NO_DECISIONS, true)).rejects.toThrow(
      'disk gone',
    );

    expect(await stored()).toEqual(DEFAULT_SETTINGS);
    expect(await rawMeta('state')).toBeUndefined();
    expect(await userData()).toEqual({ persons: [], groups: [], games: [], matches: [] });
    expect(await db.snapshots.count()).toBe(0);
  });

  it('FA-DS-07: restoring a snapshot keeps the settings of now', async () => {
    await seed(sampleUserData());
    const backups = createBackupService({
      store: createDexieBackupStore(db),
      ids,
      clock,
      appVersion: TEST_APP_VERSION,
    });
    const snapshot = await backups.createManual();
    await settingsService().change(OTHER);

    expect(await backups.restore(snapshot.id)).toMatchObject({ ok: true });

    expect(await stored()).toEqual(OTHER);
  });
});
