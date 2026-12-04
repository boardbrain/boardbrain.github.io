import { TEST_APP_VERSION } from '@tests/support/backupFakes';
import { RecordingDelivery, SUPPORTED_GAME_NAMES } from '@tests/support/deliveryFakes';
import { ANNA, DUO_UNO, sampleUserData } from '@tests/support/exchangeFakes';
import { fixedClock, sequentialIds, SettableClock } from '@tests/support/masterDataFakes';
import { aStoredSession } from '@tests/support/sessionFakes';
import { createTestDb } from '@tests/support/testDatabase';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Clock } from '@/app/ports';
import { createBackupService, type BackupService } from '@/app/services/backupService';
import { createExportService } from '@/app/services/exportService';
import { createResultService } from '@/app/services/resultService';
import { readExportFile, type UserData } from '@/core/exchange';
import { SUPPORTED_GAME_IDS } from '@/games/registry';
import { createDexieBackupStore } from '@/infra/db/backupStore';
import type { BoardBrainDb } from '@/infra/db/database';
import { createDexieResultStore } from '@/infra/db/resultStore';

// C-W-3, like C-T-1: the services of I4-A on the real database schema with `fake-indexeddb`. Each
// way of writing several steps in one transaction runs here once; the E2E test of deleting a
// result repeats "Vor Löschen" in the browsers.

let db: BoardBrainDb;

async function store(data: UserData): Promise<void> {
  await db.persons.bulkAdd([...data.persons]);
  await db.groups.bulkAdd([...data.groups]);
  await db.games.bulkAdd([...data.games]);
  await db.matches.bulkAdd([...data.matches]);
}

function backups(clock: Clock = fixedClock('2026-12-03T20:00:00.000Z')): BackupService {
  return createBackupService({
    store: createDexieBackupStore(db),
    ids: sequentialIds(),
    clock,
    appVersion: TEST_APP_VERSION,
  });
}

beforeEach(async () => {
  db = createTestDb();
  await store(sampleUserData());
});

afterEach(() => {
  db.close();
});

describe('I4-A services on the database (US-DS-01 to US-DS-03, US-ER-05 AK-2)', () => {
  it('deleting a result takes "Vor Löschen" and deletes in one transaction', async () => {
    const results = createResultService({
      store: createDexieResultStore(db),
      ids: sequentialIds(),
      clock: fixedClock('2026-12-03T20:00:00.000Z'),
      appVersion: TEST_APP_VERSION,
    });

    expect(await results.delete(DUO_UNO)).toEqual({ ok: true, value: undefined });

    const [snapshot, ...others] = await db.snapshots.toArray();
    expect(others).toEqual([]);
    expect(snapshot?.reason).toBe('before-delete');
    const content = readExportFile(snapshot?.payload, { builtInGameIds: SUPPORTED_GAME_IDS });
    expect(content.ok && content.value.data.matches.map((match) => match.id)).toContain(DUO_UNO);
    expect(await db.matches.get(DUO_UNO)).toBeUndefined();
    expect(await db.meta.get('state')).toMatchObject({
      value: {
        lastSnapshotAt: '2026-12-03T20:00:00.000Z',
        lastUserDataChangeAt: '2026-12-03T20:00:00.000Z',
      },
    });
  });

  it('a manual snapshot keeps 15 and the retention reads only the indexes', async () => {
    const service = backups();

    for (let count = 0; count < 17; count += 1) {
      await service.createManual();
    }

    expect(await db.snapshots.count()).toBe(15);
    expect((await db.snapshots.toArray()).map((snapshot) => snapshot.id)).not.toContain(
      '00000000-0000-4000-8000-000000000001',
    );
  });

  it('"Täglich" takes a snapshot on a new day after a change, once', async () => {
    const clock = new SettableClock('2026-12-03T20:00:00.000Z');
    await db.meta.put({
      key: 'state',
      value: { lastUserDataChangeAt: '2026-12-02T21:00:00.000Z' },
    });

    expect(await backups(clock).checkDaily()).toBe(true);
    expect(await backups(clock).checkDaily()).toBe(false);

    expect(await db.snapshots.count()).toBe(1);
    expect(await db.meta.get('state')).toMatchObject({
      value: { lastDailyCheckDate: '2026-12-03' },
    });
  });

  it('a restore takes "Vor Wiederherstellung" and replaces all user data in one transaction', async () => {
    const service = backups();
    const { id } = await service.createManual();
    await db.matches.clear();
    await db.persons.update(ANNA, { name: 'Anni' });

    expect(await service.restore(id)).toEqual({ ok: true, value: undefined });

    expect(await db.matches.count()).toBe(sampleUserData().matches.length);
    expect((await db.persons.toArray()).map((person) => person.name)).toContain('Anna');
    expect((await db.snapshots.toArray()).map((snapshot) => snapshot.reason).toSorted()).toEqual([
      'before-restore',
      'manual',
    ]);
  });

  it('a locked restore changes nothing', async () => {
    const { id } = await backups().createManual();
    await db.session.put(aStoredSession());
    await db.matches.clear();

    expect(await backups().restore(id)).toEqual({ ok: false, error: 'session-active' });
    expect(await db.matches.count()).toBe(0);
    expect(await db.snapshots.count()).toBe(1);
  });

  it('a full backup reads all user data and notes the last full backup', async () => {
    const exports = createExportService({
      store: createDexieBackupStore(db),
      clock: fixedClock('2026-12-03T20:15:00.000Z'),
      appVersion: TEST_APP_VERSION,
      delivery: new RecordingDelivery(),
      supportedGameNames: SUPPORTED_GAME_NAMES,
    });

    const file = await exports.fullBackup();
    await exports.recordFullBackup(file);

    expect(file.data.matches).toHaveLength(sampleUserData().matches.length);
    expect(await db.meta.get('state')).toMatchObject({
      value: { lastFullBackupAt: '2026-12-03T20:15:00.000Z' },
    });
  });
});
