import type { ImportDetails } from '@/core/exchange';
import type { IsoTimestamp, MatchId } from '@/core/model';

/**
 * How many imports the history keeps (US-EI-06 AK-1): as many as the retention protects
 * snapshots "Vor Import" (Architecture 9.3).
 */
export const IMPORT_HISTORY_SIZE = 3;

/**
 * One import in the history (US-EI-06 AK-3, E-83, Architecture 8.4). Its key is the id of its
 * snapshot "Vor Import"; restoring that snapshot undoes it (AK-2).
 */
export type ImportRecord = {
  readonly snapshotId: string;
  readonly importedAt: IsoTimestamp;
  readonly fileName: string;
  /** Matches the import added. */
  readonly newMatchIds: readonly MatchId[];
  /** My matches the import changed, also those whose winners it determined anew (K-38). */
  readonly changedMatchIds: readonly MatchId[];
  /** How many persons, tables and games it added or changed. */
  readonly newPersons: number;
  readonly changedPersons: number;
  readonly newGroups: number;
  readonly changedGroups: number;
  readonly newGames: number;
  readonly changedGames: number;
  /**
   * Record by record what it took over (PO 09.12.2026); missing for imports from before, which
   * show the numbers only.
   */
  readonly details?: ImportDetails;
};

/**
 * The history of the last imports, kept on the device only (US-EI-06 AK-4, E-86): the newest
 * first, and which of them still take effect in the data now (AK-5).
 */
export type ImportHistory = {
  readonly records: readonly ImportRecord[];
  /** Snapshot ids of the imports that take effect now. */
  readonly effective: readonly string[];
};

/**
 * The history before the first import.
 */
export const EMPTY_IMPORT_HISTORY: ImportHistory = { records: [], effective: [] };

/**
 * The history after an import (US-EI-06 AK-1): it comes first and takes effect; the oldest beyond
 * {@link IMPORT_HISTORY_SIZE} drop out.
 */
export function recordImport(history: ImportHistory, record: ImportRecord): ImportHistory {
  return adoptEffective(
    { records: [record, ...history.records].slice(0, IMPORT_HISTORY_SIZE), effective: [] },
    [record.snapshotId, ...history.effective],
  );
}

/**
 * The history after restoring a snapshot (US-EI-06 AK-5, E-86): exactly the imports that took
 * effect when the snapshot was taken take effect again. Undoing an import restores its snapshot
 * "Vor Import", so it no longer takes effect; undoing that again brings it back.
 * @param effective The imports in effect at the moment of the snapshot; none for a snapshot
 *   taken before the history existed.
 */
export function adoptEffective(
  history: ImportHistory,
  effective: readonly string[],
): ImportHistory {
  const now = new Set(effective);
  return {
    records: history.records,
    effective: history.records
      .map((record) => record.snapshotId)
      .filter((snapshotId) => now.has(snapshotId)),
  };
}

/**
 * Whether an import still takes effect, so "Rückgängig" is offered (US-EI-06 AK-5).
 */
export function isEffectiveImport(history: ImportHistory, snapshotId: string): boolean {
  return history.effective.includes(snapshotId);
}
