import { describe, expect, it } from 'vitest';
import { snapshotsToRemove, type SnapshotKey, type SnapshotReason } from './index';

// Snapshot number `day` of December 2026 at noon, id `s‹day›`.
function on(day: number, reason: SnapshotReason = 'daily'): SnapshotKey {
  const date = String(day).padStart(2, '0');
  return { id: `s${date}`, createdAt: `2026-12-${date}T12:00:00.000Z`, reason };
}

function days(from: number, to: number, reason?: SnapshotReason): SnapshotKey[] {
  return Array.from({ length: to - from + 1 }, (_, index) => on(from + index, reason));
}

describe('US-DS-01 AK-2 retention of snapshots (FA-DS-05, Architecture 9.3)', () => {
  it('keeps up to 15 snapshots', () => {
    expect(snapshotsToRemove(days(1, 15))).toEqual([]);
    expect(snapshotsToRemove([])).toEqual([]);
  });

  it('removes the oldest when a 16th comes', () => {
    expect(snapshotsToRemove(days(1, 16))).toEqual(['s01']);
  });

  it('removes as many oldest as exceed 15, in any stored order', () => {
    expect(snapshotsToRemove(days(1, 18).toReversed())).toEqual(['s01', 's02', 's03']);
  });

  it('never removes the snapshots of the last 3 imports, however old', () => {
    const snapshots = [...days(1, 3, 'before-import'), ...days(4, 16)];

    expect(snapshotsToRemove(snapshots)).toEqual(['s04']);
  });

  it('removes a 4th older import like any other snapshot', () => {
    const snapshots = [on(1, 'before-import'), ...days(2, 4, 'before-import'), ...days(5, 16)];

    expect(snapshotsToRemove(snapshots)).toEqual(['s01']);
  });

  it('orders by the moment, not by the text of the timestamp', () => {
    const early = {
      id: 'early',
      createdAt: '2026-12-01T12:00:00+02:00',
      reason: 'manual',
    } as const;
    const late = { id: 'late', createdAt: '2026-12-01T11:00:00.000Z', reason: 'manual' } as const;

    expect(snapshotsToRemove([late, early, ...days(2, 15)])).toEqual(['early']);
  });

  it('orders snapshots of the same moment by id', () => {
    const twin = { ...on(1), id: 's00' };

    expect(snapshotsToRemove([on(1), twin, ...days(2, 15)])).toEqual(['s00']);
  });
});
