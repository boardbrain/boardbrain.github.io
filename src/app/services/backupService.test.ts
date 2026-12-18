import { InMemoryBackupStore, TEST_APP_VERSION } from '@tests/support/backupFakes';
import { BUILT_IN_GAME_ID, sampleUserData } from '@tests/support/exchangeFakes';
import { fixedClock, sequentialIds, SettableClock } from '@tests/support/masterDataFakes';
import { aStoredSession } from '@tests/support/sessionFakes';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Clock } from '@/app/ports';
import { createSnapshot, type Snapshot } from '@/core/backup';
import {
  buildSnapshotContent,
  readExportFile,
  type ExportFile,
  type UserData,
} from '@/core/exchange';
import { parseLocalDate, toGroupId, toMatchId, type LocalDate } from '@/core/model';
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
      effectiveImports: [],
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

// Records in the order of their ids: an export file may store them in another order.
function sorted<T extends { readonly id: string }>(records: readonly T[]): T[] {
  return records.toSorted((a, b) => a.id.localeCompare(b.id));
}

function sortedData(data: UserData): UserData {
  return {
    persons: sorted(data.persons),
    groups: sorted(data.groups),
    games: sorted(data.games),
    matches: sorted(data.matches),
  };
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

  it('US-DS-01 AK-2: keeps the 10 newest, one per day and week, and the last 3 imports', async () => {
    store.snapshots = [
      aSnapshot({ id: 'import', reason: 'before-import', createdAt: '2026-10-01T12:00:00.000Z' }),
      ...Array.from({ length: 14 }, (_, index) =>
        aSnapshot({
          id: `daily-${String(index + 10)}`,
          createdAt: `2026-11-${String(index + 10)}T12:00:00.000Z`,
        }),
      ),
    ];

    await launch().createManual();

    // On Thursday, 3 December: the manual one and 23. to 15. November are the 10 newest, 20.
    // November is the first of the 14 days, 10. November the oldest of the week from 9 November.
    const ids = store.snapshots.map((snapshot) => snapshot.id);
    expect(ids).toEqual(expect.arrayContaining(['import', 'daily-10', 'daily-15', 'daily-23']));
    expect(ids).not.toEqual(expect.arrayContaining([expect.stringMatching(/^daily-1[1-4]$/u)]));
    expect(store.snapshots).toHaveLength(12);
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

    expect(await launch().restore('old')).toEqual({
      ok: true,
      value: {
        id: '00000000-0000-4000-8000-000000000001',
        createdAt: '2026-12-03T20:00:00.000Z',
        reason: 'before-restore',
      },
    });

    expect(store.data.matches.toSorted((a, b) => a.id.localeCompare(b.id))).toEqual(
      old.matches.toSorted((a, b) => a.id.localeCompare(b.id)),
    );
    const before = store.snapshots.find((snapshot) => snapshot.reason === 'before-restore');
    expect(contentOf(before).data.matches).toEqual([]);
    expect(store.appState.lastUserDataChangeAt).toBe('2026-12-03T20:00:00.000Z');
  });

  it('AK-3: leaves the settings and the state of reminders as they are', async () => {
    store.snapshots = [aSnapshot({ id: 'old' })];
    store.settings = { theme: 'glass', hidesCatan: true, sound: false };
    store.appState = {
      lastFullBackupAt: '2026-11-01T10:00:00.000Z',
      reminderSnoozedUntil: '2026-12-08T10:00:00.000Z',
      lastSettingsChangeAt: '2026-11-02T10:00:00.000Z',
    };

    await launch().restore('old');

    // FA-DS-07: snapshots hold no settings, and a restore leaves them as they are.
    expect(store.settings).toEqual({ theme: 'glass', hidesCatan: true, sound: false });
    expect(store.appState.lastSettingsChangeAt).toBe('2026-11-02T10:00:00.000Z');
    expect(
      store.snapshots.find(({ reason }) => reason === 'before-restore')?.payload,
    ).not.toHaveProperty('settings');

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

describe('US-DS-02 undo a restore (H2 of I4-C)', () => {
  it('restoring the snapshot "Vor Wiederherstellung" brings back the state before', async () => {
    const now = { ...sampleUserData(), matches: [] };
    store.snapshots = [aSnapshot({ id: 'old' })];
    store.data = now;
    const service = launch();

    const restored = await service.restore('old');
    if (!restored.ok) throw new Error('restored');
    expect(await service.restore(restored.value.id)).toMatchObject({ ok: true });

    expect(sortedData(store.data)).toEqual(sortedData(now));
    // The undone state is kept as well: nothing is lost either way.
    expect(store.snapshots.map((snapshot) => snapshot.reason)).toEqual([
      'daily',
      'before-restore',
      'before-restore',
    ]);
  });
});

describe('US-DS-02 AK-2 what a restore would change (H1 of I4-C)', () => {
  it('names what is missing, comes back and becomes as it was, and changes nothing', async () => {
    const then = sampleUserData();
    const [kept, deleted] = then.matches;
    const [person] = then.persons;
    if (kept === undefined || deleted === undefined || person === undefined) {
      throw new Error('two matches and a person');
    }
    const renamed = { ...person, name: 'Person Z' };
    const added = { ...kept, id: toMatchId('00000000-0000-4000-8000-0000000000e1') };
    store.snapshots = [aSnapshot({ id: 'old' })];
    store.data = {
      ...then,
      persons: then.persons.map((each) => (each.id === person.id ? renamed : each)),
      matches: [...then.matches.filter((match) => match.id !== deleted.id), added],
    };
    const before = structuredClone(store.data);

    const preview = await launch().previewRestore('old');

    if (!preview.ok) throw new Error('a preview');
    expect(preview.value.snapshot).toEqual({
      id: 'old',
      createdAt: '2026-12-01T12:00:00.000Z',
      reason: 'daily',
    });
    expect(preview.value.changes.matches).toEqual({ lost: [added], back: [deleted], reset: [] });
    expect(preview.value.changes.persons).toEqual({ lost: [], back: [], reset: [person] });
    expect(sorted(preview.value.groups)).toEqual(sorted(then.groups));
    expect(sorted(preview.value.games)).toEqual(sorted(then.games));
    expect(store.data).toEqual(before);
    expect(store.snapshots).toHaveLength(1);
  });

  it('names the groups and games of both sides, those of the snapshot first', async () => {
    const then = sampleUserData();
    const [group] = then.groups;
    if (group === undefined) throw new Error('a group');
    const newGroup = {
      ...group,
      id: toGroupId('00000000-0000-4000-8000-0000000000e2'),
      name: 'Neuer Tisch',
    };
    store.snapshots = [aSnapshot({ id: 'old' })];
    store.data = {
      ...then,
      groups: [{ ...group, name: 'Umbenannt' }, newGroup],
    };

    const preview = await launch().previewRestore('old');

    if (!preview.ok) throw new Error('a preview');
    expect(sorted(preview.value.groups)).toEqual(sorted([...then.groups, newGroup]));
    expect(preview.value.groups.find((each) => each.id === group.id)?.name).toBe(group.name);
  });

  it('is not locked during a match: it only reads', async () => {
    store.snapshots = [aSnapshot({ id: 'old' })];
    store.session = aStoredSession();

    expect(await launch().previewRestore('old')).toMatchObject({ ok: true });
  });

  it('rejects a snapshot that no longer exists or cannot be read', async () => {
    store.snapshots = [
      aSnapshot({ id: 'newer', payload: { format: 'boardbrain-export', formatVersion: 99 } }),
    ];

    expect(await launch().previewRestore('gone')).toEqual({
      ok: false,
      error: 'snapshot-not-found',
    });
    expect(await launch().previewRestore('newer')).toEqual({
      ok: false,
      error: 'snapshot-unreadable',
    });
  });
});

describe('US-DS-04 AK-2 one-time hint on data loss (service)', () => {
  it('notes when the hint was closed and keeps the other state data', async () => {
    store.appState = { lastFullBackupAt: '2026-11-01T10:00:00.000Z' };

    await launch().dismissDataLossNotice();

    expect(store.appState).toEqual({
      lastFullBackupAt: '2026-11-01T10:00:00.000Z',
      dataLossNoticeSeenAt: '2026-12-03T20:00:00.000Z',
    });
    expect(store.snapshots).toEqual([]);
  });
});

describe('US-EI-07 AK-2 "Später" at the export reminder (service)', () => {
  it('hides the reminder for 7 days and keeps the other state data', async () => {
    store.appState = { lastFullBackupAt: '2026-11-01T10:00:00.000Z' };

    await launch().snoozeExportReminder();

    expect(store.appState).toEqual({
      lastFullBackupAt: '2026-11-01T10:00:00.000Z',
      reminderSnoozedUntil: '2026-12-10T20:00:00.000Z',
    });
  });
});

describe('US-IS-02 AK-3 hint to install the app (service)', () => {
  it('notes when the hint was put away and keeps the other state data', async () => {
    store.appState = { lastFullBackupAt: '2026-11-01T10:00:00.000Z' };

    await launch().dismissInstallHint();

    expect(store.appState).toEqual({
      lastFullBackupAt: '2026-11-01T10:00:00.000Z',
      installHintDismissedAt: '2026-12-03T20:00:00.000Z',
    });
    expect(store.snapshots).toEqual([]);
  });
});
