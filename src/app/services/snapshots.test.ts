import { SnapshotDraft, TEST_APP_VERSION } from '@tests/support/backupFakes';
import { sampleUserData } from '@tests/support/exchangeFakes';
import { fixedClock, sequentialIds } from '@tests/support/masterDataFakes';
import { describe, expect, it } from 'vitest';
import type { SnapshotRepositories } from '@/app/ports';
import { takeSnapshot } from './snapshots';

function repositoriesOf(draft: SnapshotDraft): SnapshotRepositories {
  return {
    userData: { readAll: () => Promise.resolve(sampleUserData()) },
    snapshots: draft.snapshotRepository(),
    appState: draft.appStateRepository(),
  };
}

describe('US-DS-01 taking a snapshot inside a transaction', () => {
  it('AK-1: stores date, time, occasion and all user data and notes the moment', async () => {
    const draft = new SnapshotDraft([], {});

    const taken = await takeSnapshot(repositoriesOf(draft), 'before-update', {
      ids: sequentialIds(),
      clock: fixedClock('2026-12-03T20:00:00.000Z'),
      appVersion: TEST_APP_VERSION,
    });

    expect(taken).toEqual({
      id: '00000000-0000-4000-8000-000000000001',
      createdAt: '2026-12-03T20:00:00.000Z',
      reason: 'before-update',
    });
    expect(draft.snapshots).toEqual([expect.objectContaining(taken)]);
    expect(draft.appState).toEqual({ lastSnapshotAt: '2026-12-03T20:00:00.000Z' });
  });

  it('AK-2: applies the retention after storing', async () => {
    const draft = new SnapshotDraft([], {});
    const deps = { ids: sequentialIds(), clock: fixedClock(), appVersion: TEST_APP_VERSION };

    for (let count = 0; count < 17; count += 1) {
      await takeSnapshot(repositoriesOf(draft), 'manual', deps);
    }

    expect(draft.snapshots).toHaveLength(15);
  });
});
