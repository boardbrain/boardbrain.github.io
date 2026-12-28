import { SnapshotDraft, TEST_APP_VERSION } from '@tests/support/backupFakes';
import { sampleUserData } from '@tests/support/exchangeFakes';
import { fixedClock, sequentialIds, TEST_NOW, utcDateTime } from '@tests/support/masterDataFakes';
import { describe, expect, it } from 'vitest';
import type { Clock, SnapshotRepositories } from '@/app/ports';
import { createSnapshot, type Snapshot } from '@/core/backup';
import { buildSnapshotContent, type DataOnlyFile } from '@/core/exchange';
import { takeSnapshot, type SnapshotDependencies } from './snapshots';

function emptyContent(at: string): DataOnlyFile {
  return buildSnapshotContent(
    { persons: [], groups: [], games: [], matches: [] },
    { appVersion: TEST_APP_VERSION, exportedAt: at },
  );
}

function repositoriesOf(draft: SnapshotDraft): SnapshotRepositories {
  return {
    userData: { readAll: () => Promise.resolve(sampleUserData()) },
    snapshots: draft.snapshotRepository(),
    appState: draft.appStateRepository(),
    importHistory: draft.importHistoryRepository(),
  };
}

describe('US-DS-01 taking a snapshot inside a transaction', () => {
  it('AK-1: stores date, time, occasion and all user data and notes the moment', async () => {
    const draft = new SnapshotDraft([], {});

    // K-53: the moment is the one of the change the service gives, never read from the clock.
    const taken = await takeSnapshot(
      repositoriesOf(draft),
      { reason: 'before-update', at: '2026-12-03T20:00:00.000Z' },
      {
        ids: sequentialIds(),
        clock: fixedClock('2026-12-03T20:00:00.001Z'),
        appVersion: TEST_APP_VERSION,
      },
    );

    expect(taken).toEqual({
      id: '00000000-0000-4000-8000-000000000001',
      createdAt: '2026-12-03T20:00:00.000Z',
      reason: 'before-update',
    });
    expect(draft.snapshots).toEqual([expect.objectContaining(taken)]);
    expect(draft.appState).toEqual({ lastSnapshotAt: '2026-12-03T20:00:00.000Z' });
  });

  it('keeps a label, e.g. the name of the imported file (Architecture 9.1)', async () => {
    const draft = new SnapshotDraft([], {});

    await takeSnapshot(
      repositoriesOf(draft),
      {
        reason: 'before-import',
        at: TEST_NOW,
        label: 'boardbrain_2026-12-03_vollsicherung.json',
      },
      { ids: sequentialIds(), clock: fixedClock(), appVersion: TEST_APP_VERSION },
    );

    expect(draft.snapshots[0]?.label).toBe('boardbrain_2026-12-03_vollsicherung.json');
  });

  it('E-86: remembers the imports in effect at its moment', async () => {
    const draft = new SnapshotDraft([], {}, { records: [], effective: ['i2', 'i1'] });

    await takeSnapshot(
      repositoriesOf(draft),
      { reason: 'manual', at: TEST_NOW },
      { ids: sequentialIds(), clock: fixedClock(), appVersion: TEST_APP_VERSION },
    );

    expect(draft.snapshots[0]?.effectiveImports).toEqual(['i2', 'i1']);
  });

  it('AK-2: applies the retention after storing: the 10 newest and the oldest of the day', async () => {
    const draft = new SnapshotDraft([], {});
    const deps = { ids: sequentialIds(), clock: fixedClock(), appVersion: TEST_APP_VERSION };

    for (let count = 0; count < 17; count += 1) {
      await takeSnapshot(repositoriesOf(draft), { reason: 'manual', at: TEST_NOW }, deps);
    }

    // Taken at the same moment, the later id counts as the newer one.
    expect(draft.snapshots.map((snapshot) => snapshot.id.slice(-2)).toSorted()).toEqual([
      '01',
      '08',
      '09',
      '10',
      '11',
      '12',
      '13',
      '14',
      '15',
      '16',
      '17',
    ]);
  });

  it('AK-2: counts days at the place of the device, as the clock gives them', async () => {
    const older = (id: string, createdAt: string): Snapshot =>
      createSnapshot({
        id,
        createdAt,
        reason: 'daily',
        effectiveImports: [],
        content: emptyContent(createdAt),
      });
    const recent = Array.from({ length: 9 }, (_, index) =>
      older(`recent-${String(index)}`, `2026-12-03T19:0${String(index)}:00.000Z`),
    );
    // 22:30 and 23:30 UTC on 2 December; one hour later at the place of the device, the second
    // one is already on 3 December, the first day of its own.
    const evening = older('evening', '2026-12-02T22:30:00.000Z');
    const late = older('late', '2026-12-02T23:30:00.000Z');
    const deps = (clock: Clock): SnapshotDependencies => ({
      ids: sequentialIds(),
      clock,
      appVersion: TEST_APP_VERSION,
    });
    const inUtc = new SnapshotDraft([evening, late, ...recent], {});
    const anHourLater = new SnapshotDraft([evening, late, ...recent], {});

    await takeSnapshot(
      repositoriesOf(inUtc),
      { reason: 'manual', at: '2026-12-03T20:00:00.000Z' },
      deps(fixedClock('2026-12-03T20:00:00.000Z')),
    );
    await takeSnapshot(
      repositoriesOf(anHourLater),
      { reason: 'manual', at: '2026-12-03T20:00:00.000Z' },
      deps({
        now: () => '2026-12-03T20:00:00.000Z',
        localDateTime: (at) => utcDateTime(new Date(Date.parse(at) + 3_600_000).toISOString()),
      }),
    );

    expect(inUtc.snapshots.map((snapshot) => snapshot.id)).not.toContain('late');
    expect(anHourLater.snapshots.map((snapshot) => snapshot.id)).toContain('late');
  });
});
