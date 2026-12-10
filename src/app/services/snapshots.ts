import type { Clock, IdGenerator, SnapshotRepositories } from '@/app/ports';
import {
  createSnapshot,
  snapshotsToRemove,
  type SnapshotKey,
  type SnapshotReason,
} from '@/core/backup';
import { buildSnapshotContent } from '@/core/exchange';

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
 * Takes a snapshot of all user data inside the running transaction (US-DS-01 AK-1,
 * Architecture 9.1), applies the retention (AK-2, Architecture 9.3) and notes its moment for the
 * snapshot "Täglich" (Architecture 9.2). A service calls it before its own change, in the same
 * transaction, so snapshot and change are written together or not at all (ADR-013).
 *
 * C-W-3: it chains the promises of the repositories and is no async function itself. Dexie
 * keeps its transaction through one level of native async function only (see `resultService.ts`),
 * so the service can go on writing after awaiting it.
 * @param label Shown with the snapshot, e.g. the name of the imported file (Architecture 9.1).
 */
export function takeSnapshot(
  repositories: SnapshotRepositories,
  reason: SnapshotReason,
  deps: SnapshotDependencies,
  label?: string,
): Promise<SnapshotKey> {
  const now = deps.clock.now();
  const id = deps.ids.newId();
  return repositories.importHistory
    .get()
    .then((history) =>
      repositories.userData.readAll().then((data) =>
        repositories.snapshots.add(
          createSnapshot({
            id,
            createdAt: now,
            reason,
            ...(label === undefined ? {} : { label }),
            // E-86: a restore of this snapshot takes over the imports in effect now.
            effectiveImports: history.effective,
            content: buildSnapshotContent(data, { appVersion: deps.appVersion, exportedAt: now }),
          }),
        ),
      ),
    )
    .then(() => repositories.snapshots.keys())
    .then((keys) =>
      repositories.snapshots.delete(
        snapshotsToRemove(keys, {
          now,
          dayOf: (at) => deps.clock.localDateTime(at).date,
        }),
      ),
    )
    .then(() => repositories.appState.update({ lastSnapshotAt: now }))
    .then(() => ({ id, createdAt: now, reason }));
}
