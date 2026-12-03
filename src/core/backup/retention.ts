import { millisecondsOf } from './appState';
import type { SnapshotKey } from './snapshot';

/**
 * Most snapshots kept (FA-DS-05, US-DS-01 AK-2).
 */
export const SNAPSHOT_LIMIT = 15;

/**
 * Number of the newest snapshots "Vor Import" that are never removed: the last imports can be
 * undone (FA-EI-04, US-EI-06).
 */
export const PROTECTED_IMPORTS = 3;

function newestFirst(a: SnapshotKey, b: SnapshotKey): number {
  return millisecondsOf(b.createdAt) - millisecondsOf(a.createdAt) || b.id.localeCompare(a.id);
}

/**
 * Ids of the snapshots to remove after a new one was stored (FA-DS-05, US-DS-01 AK-2,
 * Architecture 9.3): beyond 15, the oldest go first, except the snapshots of the last 3 imports.
 */
export function snapshotsToRemove(snapshots: readonly SnapshotKey[]): string[] {
  const sorted = snapshots.toSorted(newestFirst);
  const protectedIds = new Set(
    sorted
      .filter((snapshot) => snapshot.reason === 'before-import')
      .slice(0, PROTECTED_IMPORTS)
      .map((snapshot) => snapshot.id),
  );
  const excess = sorted.length - SNAPSHOT_LIMIT;
  if (excess <= 0) {
    return [];
  }
  return sorted
    .toReversed()
    .filter((snapshot) => !protectedIds.has(snapshot.id))
    .slice(0, excess)
    .map((snapshot) => snapshot.id);
}
