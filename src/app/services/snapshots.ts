import type { Clock, IdGenerator, SnapshotRepositories } from '@/app/ports';
import {
  createSnapshot,
  snapshotsToRemove,
  type SnapshotKey,
  type SnapshotReason,
} from '@/core/backup';
import { buildSnapshotContent } from '@/core/exchange';
import type { IsoTimestamp } from '@/core/model';

/**
 * What taking a snapshot needs besides the repositories.
 */
export type SnapshotDependencies = {
  readonly ids: IdGenerator;
  readonly clock: Clock;
  /** Version of the app, written into the content (Architecture 7.5, 8.1). */
  readonly appVersion: string;
};

/**
 * The occasion of a snapshot and its moment.
 */
export type SnapshotOccasion = {
  readonly reason: SnapshotReason;
  /**
   * The moment of the snapshot. For "Vor …" it is the very moment the service stores its change
   * with, read from the clock once: with a later moment the change would count as saved already,
   * and the snapshot "Täglich" of the next day would be missing (K-53, Architecture 9.5).
   */
  readonly at: IsoTimestamp;
  /** Shown with the snapshot, e.g. the name of the imported file (Architecture 9.1). */
  readonly label?: string;
};

/**
 * Takes a snapshot of all user data inside the running transaction (US-DS-01 AK-1,
 * Architecture 9.1), applies the retention (AK-2, Architecture 9.3) and notes its moment for the
 * snapshot "Täglich" (Architecture 9.2). A service calls it before its own change, in the same
 * transaction, so snapshot and change are written together or not at all (ADR-013).
 *
 * C-W-3: it chains the promises of the repositories and is no async function itself. Dexie
 * keeps its transaction through one level of native async function only (see `resultService.ts`),
 * so the service can go on writing after awaiting it.
 */
export function takeSnapshot(
  repositories: SnapshotRepositories,
  { reason, at, label }: SnapshotOccasion,
  deps: SnapshotDependencies,
): Promise<SnapshotKey> {
  const id = deps.ids.newId();
  return repositories.importHistory
    .get()
    .then((history) =>
      repositories.userData.readAll().then((data) =>
        repositories.snapshots.add(
          createSnapshot({
            id,
            createdAt: at,
            reason,
            ...(label === undefined ? {} : { label }),
            // E-86: a restore of this snapshot takes over the imports in effect now.
            effectiveImports: history.effective,
            content: buildSnapshotContent(data, { appVersion: deps.appVersion, exportedAt: at }),
          }),
        ),
      ),
    )
    .then(() => repositories.snapshots.keys())
    .then((keys) =>
      repositories.snapshots.delete(
        snapshotsToRemove(keys, {
          now: at,
          dayOf: (moment) => deps.clock.localDateTime(moment).date,
        }),
      ),
    )
    .then(() => repositories.appState.update({ lastSnapshotAt: at }))
    .then(() => ({ id, createdAt: at, reason }));
}
