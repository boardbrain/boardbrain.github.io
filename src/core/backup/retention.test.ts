import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { parseLocalDate, type IsoTimestamp, type LocalDate } from '@/core/model';
import {
  SNAPSHOT_LIMIT,
  snapshotsToRemove,
  type RetentionContext,
  type SnapshotKey,
  type SnapshotReason,
} from './index';

const DAY_MS = 86_400_000;
// Friday, 4 December 2026, 22:40 UTC; the tests count days in UTC.
const NOW = '2026-12-04T22:40:00.000Z';

function utcDay(at: IsoTimestamp): LocalDate {
  const parsed = parseLocalDate(new Date(Date.parse(at)).toISOString().slice(0, 10));
  if (!parsed.ok) {
    throw new Error('a moment has a day');
  }
  return parsed.value;
}

function contextAt(now: IsoTimestamp): RetentionContext {
  return { now, dayOf: utcDay };
}
const CONTEXT = contextAt(NOW);

// A snapshot `daysAgo` days before NOW, `minutes` earlier still; id from both.
function ago(
  daysAgo: number,
  minutes = 0,
  reason: SnapshotReason = 'daily',
  id = `d${String(daysAgo)}m${String(minutes)}`,
): SnapshotKey {
  const at = Date.parse(NOW) - daysAgo * DAY_MS - minutes * 60_000;
  return { id, createdAt: new Date(at).toISOString(), reason };
}

function kept(snapshots: readonly SnapshotKey[], context = CONTEXT): string[] {
  const removed = new Set(snapshotsToRemove(snapshots, context));
  return snapshots.map((snapshot) => snapshot.id).filter((id) => !removed.has(id));
}

describe('US-DS-01 AK-2 retention of snapshots (FA-DS-05, Architecture 9.3)', () => {
  it('keeps the 10 newest, however close together', () => {
    const burst = Array.from({ length: 10 }, (_, minute) => ago(0, minute, 'before-delete'));

    expect(kept(burst)).toHaveLength(10);
    expect(snapshotsToRemove([], CONTEXT)).toEqual([]);
  });

  it('keeps the oldest of a day when a burst pushes it out of the 10 newest', () => {
    // Today: one "Täglich" at the start, then 12 deletions.
    const morning = ago(0, 300, 'daily', 'morning');
    const burst = Array.from({ length: 12 }, (_, minute) =>
      ago(0, minute, 'before-delete', `del${String(minute)}`),
    );

    const result = kept([morning, ...burst]);

    expect(result).toContain('morning');
    expect(result).not.toContain('del10');
    expect(result).not.toContain('del11');
    expect(result).toHaveLength(11);
  });

  it('keeps the oldest of each of the last 14 days, older days only by week', () => {
    // Two snapshots on each of the last 20 days, none today.
    const snapshots = Array.from({ length: 20 }, (_, index) => [
      ago(index + 1, 0),
      ago(index + 1, 60),
    ]).flat();

    const result = kept(snapshots);

    // Days 1 to 13 ago: the oldest of each (minute 60), the newer one only among the 10 newest.
    for (let day = 1; day <= 13; day += 1) {
      expect(result).toContain(`d${String(day)}m60`);
    }
    // 14 days ago is outside the window of 14 days, today included.
    expect(result).not.toContain('d14m0');
    expect(result.length).toBeLessThanOrEqual(SNAPSHOT_LIMIT);
  });

  it('keeps the oldest of each of the last 4 weeks, Monday to Sunday', () => {
    // NOW is a Friday; its week began on Monday, 30 November. 4 weeks: from Monday, 9 November.
    const snapshots = [
      { id: 'sun8', createdAt: '2026-11-08T20:00:00.000Z', reason: 'daily' },
      { id: 'mon9', createdAt: '2026-11-09T20:00:00.000Z', reason: 'daily' },
      { id: 'tue10', createdAt: '2026-11-10T20:00:00.000Z', reason: 'daily' },
      { id: 'mon16', createdAt: '2026-11-16T09:00:00.000Z', reason: 'manual' },
      { id: 'tue17', createdAt: '2026-11-17T09:00:00.000Z', reason: 'daily' },
      ...Array.from({ length: 10 }, (_, minute) => ago(0, minute)),
    ] satisfies SnapshotKey[];

    const result = kept(snapshots);

    expect(result).toContain('mon9');
    expect(result).not.toContain('tue10');
    expect(result).not.toContain('sun8');
    expect(result).toContain('mon16');
    expect(result).not.toContain('tue17');
  });

  it('never removes the snapshots of the last 3 imports, however old', () => {
    const imports = [100, 200, 300].map((days) =>
      ago(days, 0, 'before-import', `import${String(days)}`),
    );
    const older = ago(400, 0, 'before-import', 'import400');
    const recent = Array.from({ length: 10 }, (_, minute) => ago(0, minute));

    const result = kept([...imports, older, ...recent]);

    expect(result).toEqual(expect.arrayContaining(['import100', 'import200', 'import300']));
    expect(result).not.toContain('import400');
  });

  it('orders by the moment, not by the text of the timestamp', () => {
    const early = {
      id: 'early',
      createdAt: '2026-11-01T12:00:00+02:00',
      reason: 'manual',
    } as const;
    const late = { id: 'late', createdAt: '2026-11-01T11:00:00.000Z', reason: 'manual' } as const;
    const recent = Array.from({ length: 10 }, (_, minute) => ago(0, minute));

    expect(snapshotsToRemove([late, early, ...recent], CONTEXT)).toEqual(['early', 'late']);
  });

  it('keeps the snapshot just taken although the clock was set back and newer ones exist', () => {
    const fromTheFuture = Array.from({ length: 12 }, (_, index) =>
      ago(-1 - index, 0, 'before-delete', `future${String(index)}`),
    );
    const justTaken = { id: 'now', createdAt: NOW, reason: 'before-delete' } as const;

    const result = kept([...fromTheFuture, justTaken]);

    expect(result).toContain('now');
    expect(result.length).toBeLessThanOrEqual(SNAPSHOT_LIMIT);
  });

  it('keeps at most 29', () => {
    expect(SNAPSHOT_LIMIT).toBe(29);
  });
});

// Any snapshots within a year around NOW, some from a clock that was set back.
const anySnapshots = fc
  .array(
    fc.record({
      minutesAgo: fc.integer({ min: -3 * 24 * 60, max: 365 * 24 * 60 }),
      reason: fc.constantFrom<SnapshotReason>(
        'before-import',
        'before-restore',
        'before-delete',
        'before-update',
        'daily',
        'manual',
      ),
    }),
    { maxLength: 120 },
  )
  .map((records) =>
    records.map(({ minutesAgo, reason }, index): SnapshotKey => ({
      id: `s${String(index).padStart(3, '0')}`,
      createdAt: new Date(Date.parse(NOW) - minutesAgo * 60_000).toISOString(),
      reason,
    })),
  );

function placedNewestFirst(snapshots: readonly SnapshotKey[]): SnapshotKey[] {
  const now = Date.parse(NOW);
  return snapshots.toSorted((a, b) => {
    const at = (s: SnapshotKey): number => Math.min(Date.parse(s.createdAt), now);
    return (
      at(b) - at(a) || Date.parse(a.createdAt) - Date.parse(b.createdAt) || b.id.localeCompare(a.id)
    );
  });
}

describe('US-DS-01 AK-2 retention for any snapshots (property tests)', () => {
  it('keeps at most 29 and removes only snapshots it was given, each once', () => {
    fc.assert(
      fc.property(anySnapshots, (snapshots) => {
        const removed = snapshotsToRemove(snapshots, CONTEXT);
        const ids = new Set(snapshots.map((snapshot) => snapshot.id));
        expect(new Set(removed).size).toBe(removed.length);
        expect(removed.every((id) => ids.has(id))).toBe(true);
        expect(snapshots.length - removed.length).toBeLessThanOrEqual(SNAPSHOT_LIMIT);
      }),
    );
  });

  it('never removes the snapshot just taken, the 10 newest or the last 3 imports', () => {
    fc.assert(
      fc.property(anySnapshots, (others) => {
        const justTaken = { id: 'just-taken', createdAt: NOW, reason: 'manual' } as const;
        const snapshots = [...others, justTaken];
        const result = new Set(kept(snapshots));
        const order = placedNewestFirst(snapshots);
        expect(result.has('just-taken')).toBe(true);
        order.slice(0, 10).forEach((snapshot) => {
          expect(result.has(snapshot.id)).toBe(true);
        });
        order
          .filter((snapshot) => snapshot.reason === 'before-import')
          .slice(0, 3)
          .forEach((snapshot) => {
            expect(result.has(snapshot.id)).toBe(true);
          });
      }),
    );
  });

  it('keeps the oldest of every day of the last 14 that has snapshots', () => {
    fc.assert(
      fc.property(anySnapshots, (snapshots) => {
        const result = new Set(kept(snapshots));
        const today = Date.parse(`${utcDay(NOW)}T00:00:00.000Z`);
        const byDay = new Map<number, SnapshotKey>();
        for (const snapshot of placedNewestFirst(snapshots)) {
          const at = Math.min(Date.parse(snapshot.createdAt), Date.parse(NOW));
          const day = Math.floor((at - today) / DAY_MS);
          if (day > -14) {
            byDay.set(day, snapshot);
          }
        }
        byDay.forEach((snapshot) => {
          expect(result.has(snapshot.id)).toBe(true);
        });
      }),
    );
  });

  it('removes nothing more when nothing new comes (it is stable)', () => {
    fc.assert(
      fc.property(anySnapshots, (snapshots) => {
        const left = snapshots.filter(
          (snapshot) => !snapshotsToRemove(snapshots, CONTEXT).includes(snapshot.id),
        );
        expect(snapshotsToRemove(left, CONTEXT)).toEqual([]);
      }),
    );
  });
});
