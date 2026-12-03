import { InMemoryBackupStore, TEST_APP_VERSION } from '@tests/support/backupFakes';
import { BUILT_IN_GAME_ID, sampleUserData } from '@tests/support/exchangeFakes';
import { fixedClock, sequentialIds, SettableClock } from '@tests/support/masterDataFakes';
import { aStoredSession } from '@tests/support/sessionFakes';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Clock } from '@/app/ports';
import { createSnapshot, type Snapshot } from '@/core/backup';
import { buildSnapshotContent, readExportFile, type ExportFile } from '@/core/exchange';
import { parseLocalDate, type LocalDate } from '@/core/model';
import { createScorePad } from '@/core/scorepad';
import { CATAN_GAME_ID } from '@/games/catan';
import { SUPPORTED_GAME_IDS } from '@/games/registry';
import { createBackupService, type BackupService } from './backupService';

let store: InMemoryBackupStore;

beforeEach(() => {
  store = new InMemoryBackupStore();
});

function launch(clock: Clock = fixedClock('2026-12-03T20:00:00.000Z')): BackupService {
  return createBackupService({ store, ids: sequentialIds(), clock, appVersion: TEST_APP_VERSION });
}

function aSnapshot(fields: Partial<Snapshot> & { readonly id: string }): Snapshot {
  return {
    ...createSnapshot({
      id: fields.id,
      createdAt: '2026-12-01T12:00:00.000Z',
      reason: 'daily',
      content: buildSnapshotContent(sampleUserData(), {
        appVersion: TEST_APP_VERSION,
        exportedAt: '2026-12-01T12:00:00.000Z',
      }),
    }),
    ...fields,
  };
}

// The content of a snapshot, read like a restore reads it.
function contentOf(snapshot: Snapshot | undefined): ExportFile {
  const file = readExportFile(snapshot?.payload, { builtInGameIds: SUPPORTED_GAME_IDS });
  if (!file.ok) {
    throw new Error(`the snapshot is readable: ${file.error}`);
  }
  return file.value;
}

function today(value: string): LocalDate {
  const parsed = parseLocalDate(value);
  if (!parsed.ok) {
    throw new Error(`${value} is a day`);
  }
  return parsed.value;
}

describe('the sample is a Catan match', () => {
  it('uses the id of Catan for the supported game', () => {
    expect(BUILT_IN_GAME_ID).toBe(CATAN_GAME_ID);
  });
});

describe('US-DS-03 manual snapshot (service)', () => {
  it('AK-1: takes a snapshot with the occasion "Manuell" of all user data', async () => {
    store.data = sampleUserData();

    const taken = await launch().createManual();

    expect(taken).toEqual({
      id: '00000000-0000-4000-8000-000000000001',
      createdAt: '2026-12-03T20:00:00.000Z',
      reason: 'manual',
    });
    expect(store.snapshots).toHaveLength(1);
    expect(store.snapshots[0]).toMatchObject(taken);
    expect(contentOf(store.snapshots[0])).toMatchObject({
      appVersion: TEST_APP_VERSION,
      scope: { type: 'snapshot' },
    });
    expect(contentOf(store.snapshots[0]).data.matches).toHaveLength(
      sampleUserData().matches.length,
    );
    expect(store.appState.lastSnapshotAt).toBe('2026-12-03T20:00:00.000Z');
  });

  it('US-DS-01 AK-2: keeps the newest 15 and the last 3 imports', async () => {
    store.snapshots = [
      aSnapshot({ id: 'import', reason: 'before-import', createdAt: '2026-11-01T12:00:00.000Z' }),
      ...Array.from({ length: 14 }, (_, index) =>
        aSnapshot({
          id: `daily-${String(index + 10)}`,
          createdAt: `2026-11-${String(index + 10)}T12:00:00.000Z`,
        }),
      ),
    ];

    await launch().createManual();

    expect(store.snapshots.map((snapshot) => snapshot.id)).not.toContain('daily-10');
    expect(store.snapshots.map((snapshot) => snapshot.id)).toContain('import');
    expect(store.snapshots).toHaveLength(15);
  });

  it('US-DS-01 AK-4: holds no settings, no state of reminders and no running match', async () => {
    store.data = sampleUserData();
    store.session = aStoredSession();
    store.appState = { lastFullBackupAt: '2026-11-01T10:00:00.000Z' };

    await launch().createManual();

    const [snapshot] = store.snapshots;
    expect(snapshot?.payload).not.toHaveProperty('settings');
    expect(snapshot?.payload).not.toHaveProperty('appState');
    expect(Object.keys(contentOf(snapshot).data).toSorted()).toEqual([
      'games',
      'groups',
      'matches',
      'persons',
    ]);
  });
});

describe('US-DS-01 AK-3 snapshot "Täglich" (service)', () => {
  it('takes it at the first check of a new day after a change and notes the day', async () => {
    store.data = sampleUserData();
    store.appState = {
      lastDailyCheckDate: today('2026-12-02'),
      lastUserDataChangeAt: '2026-12-02T21:00:00.000Z',
      lastSnapshotAt: '2026-12-02T08:00:00.000Z',
    };

    expect(await launch().checkDaily()).toBe(true);

    expect(store.snapshots.map((snapshot) => snapshot.reason)).toEqual(['daily']);
    expect(store.appState).toMatchObject({
      lastDailyCheckDate: '2026-12-03',
      lastSnapshotAt: '2026-12-03T20:00:00.000Z',
    });
  });

  it('takes it once a day, also when two windows check', async () => {
    store.appState = { lastUserDataChangeAt: '2026-12-02T21:00:00.000Z' };
    const service = launch();

    await Promise.all([service.checkDaily(), service.checkDaily()]);
    await service.checkDaily();

    expect(store.snapshots).toHaveLength(1);
  });

  it('after the app stayed open over midnight', async () => {
    const clock = new SettableClock('2026-12-02T23:00:00.000Z');
    const service = launch(clock);
    store.appState = { lastUserDataChangeAt: '2026-12-01T21:00:00.000Z' };
    await service.checkDaily();
    store.appState = { ...store.appState, lastUserDataChangeAt: '2026-12-02T23:30:00.000Z' };

    clock.advance(90);

    expect(await service.checkDaily()).toBe(true);
    expect(store.snapshots).toHaveLength(2);
  });

  it('takes none without a change since the last snapshot, but notes the day', async () => {
    store.appState = {
      lastUserDataChangeAt: '2026-12-02T08:00:00.000Z',
      lastSnapshotAt: '2026-12-02T21:00:00.000Z',
    };

    expect(await launch().checkDaily()).toBe(false);

    expect(store.snapshots).toEqual([]);
    expect(store.appState.lastDailyCheckDate).toBe('2026-12-03');
  });

  it('writes nothing at a second check on the same day', async () => {
    store.appState = { lastDailyCheckDate: today('2026-12-03') };

    expect(await launch().checkDaily()).toBe(false);
    expect(store.appState).toEqual({ lastDailyCheckDate: '2026-12-03' });
  });
});

describe('US-DS-02 restore a snapshot (service)', () => {
  it('AK-2: first takes "Vor Wiederherstellung" of the current state, then restores', async () => {
    const old = sampleUserData();
    store.snapshots = [aSnapshot({ id: 'old' })];
    store.data = { ...old, matches: [] };

    expect(await launch().restore('old')).toEqual({ ok: true, value: undefined });

    expect(store.data.matches.toSorted((a, b) => a.id.localeCompare(b.id))).toEqual(
      old.matches.toSorted((a, b) => a.id.localeCompare(b.id)),
    );
    const before = store.snapshots.find((snapshot) => snapshot.reason === 'before-restore');
    expect(contentOf(before).data.matches).toEqual([]);
    expect(store.appState.lastUserDataChangeAt).toBe('2026-12-03T20:00:00.000Z');
  });

  it('AK-3: leaves the settings and the state of reminders as they are', async () => {
    store.snapshots = [aSnapshot({ id: 'old' })];
    store.appState = {
      lastFullBackupAt: '2026-11-01T10:00:00.000Z',
      reminderSnoozedUntil: '2026-12-08T10:00:00.000Z',
    };

    await launch().restore('old');

    expect(store.appState).toMatchObject({
      lastFullBackupAt: '2026-11-01T10:00:00.000Z',
      reminderSnoozedUntil: '2026-12-08T10:00:00.000Z',
    });
  });

  it('AK-4: is locked during a match in generation or running', async () => {
    store.snapshots = [aSnapshot({ id: 'old' })];
    store.session = aStoredSession();

    expect(await launch().restore('old')).toEqual({ ok: false, error: 'session-active' });
    expect(store.snapshots).toHaveLength(1);
    expect(store.data.matches).toEqual([]);
  });

  it('AK-4: is locked while a score pad runs (FA-NB-02)', async () => {
    const data = sampleUserData();
    const [group] = data.groups;
    if (group === undefined) throw new Error('a group');
    store.snapshots = [aSnapshot({ id: 'old' })];
    store.scorePad = createScorePad({
      gameId: data.games[0]?.id ?? CATAN_GAME_ID,
      groupId: group.id,
      participants: group.members.map((member) => member.personId),
      startedAt: '2026-12-03T19:00:00.000Z',
      settings: { target: null, calculation: 'app' },
    });

    expect(await launch().restore('old')).toEqual({ ok: false, error: 'session-active' });
  });

  it('rejects a snapshot that no longer exists', async () => {
    expect(await launch().restore('gone')).toEqual({ ok: false, error: 'snapshot-not-found' });
  });

  it('rejects an unreadable snapshot and changes nothing', async () => {
    store.snapshots = [
      aSnapshot({ id: 'newer', payload: { format: 'boardbrain-export', formatVersion: 99 } }),
    ];
    store.data = sampleUserData();

    expect(await launch().restore('newer')).toEqual({ ok: false, error: 'snapshot-unreadable' });
    expect(store.snapshots).toHaveLength(1);
    expect(store.data).toEqual(sampleUserData());
  });
});
