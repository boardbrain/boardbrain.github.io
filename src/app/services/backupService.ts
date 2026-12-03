import type { BackupStore } from '@/app/ports';
import { isDailySnapshotDue, type SnapshotKey } from '@/core/backup';
import { readExportFile } from '@/core/exchange';
import { err, ok, type Result } from '@/core/shared';
import { SUPPORTED_GAME_IDS } from '@/games/registry';
import type { SessionActiveError } from './sessionService';
import { takeSnapshot, type SnapshotDependencies } from './snapshots';

/**
 * Error code when the snapshot to restore no longer exists, e.g. removed by the retention in
 * another window meanwhile.
 */
export type SnapshotNotFoundError = 'snapshot-not-found';

/**
 * Error code when the content of a snapshot cannot be read, e.g. one written by a newer app
 * version (Architecture 8.2).
 */
export type SnapshotUnreadableError = 'snapshot-unreadable';

/**
 * Taking and restoring snapshots (FA-DS-*, Architecture 9). A snapshot "Vor Löschen" is taken by
 * the service that deletes, in its own transaction (Architecture 9.2).
 */
export type BackupService = {
  /** Takes a snapshot with the occasion "Manuell" (US-DS-03 AK-1, FA-DS-06). */
  createManual(): Promise<SnapshotKey>;
  /**
   * Takes the snapshot "Täglich" if it is due (US-DS-01 AK-3, FA-DS-04, Architecture 9.2); called
   * at the start and on every return to the foreground. Notes the day of the check either way, in
   * the same transaction, so two windows never take it twice. Returns whether it took one.
   */
  checkDaily(): Promise<boolean>;
  /**
   * Restores a snapshot (US-DS-02, Architecture 9.4): first the snapshot "Vor Wiederherstellung"
   * of the current state (AK-2), then the user data of the chosen one, in one transaction. The
   * settings stay as they are (AK-3). Locked while a match is in generation or running or a score
   * pad runs (AK-4, FA-AB-09, FA-NB-02); the UI then offers to end it.
   */
  restore(
    snapshotId: string,
  ): Promise<Result<void, SessionActiveError | SnapshotNotFoundError | SnapshotUnreadableError>>;
};

/**
 * Dependencies of the backup service.
 */
export type BackupServiceDependencies = SnapshotDependencies & {
  readonly store: BackupStore;
};

/**
 * Creates the backup service.
 */
export function createBackupService(deps: BackupServiceDependencies): BackupService {
  const { store, clock } = deps;
  return {
    createManual() {
      return store.transaction((repositories) => takeSnapshot(repositories, 'manual', deps));
    },

    checkDaily() {
      return store.transaction(async (repositories) => {
        const today = clock.localDateTime(clock.now()).date;
        const state = await repositories.appState.get();
        const isDue = isDailySnapshotDue(state, today);
        if (isDue) {
          await takeSnapshot(repositories, 'daily', deps);
        }
        if (state.lastDailyCheckDate !== today) {
          await repositories.appState.update({ lastDailyCheckDate: today });
        }
        return isDue;
      });
    },

    restore(snapshotId) {
      return store.transaction(async (repositories) => {
        // Architecture 10.4: the service checks the lock itself, not only the UI.
        if (
          (await repositories.session.get()) !== undefined ||
          (await repositories.scorePad.get()) !== undefined
        ) {
          return err('session-active');
        }
        const snapshot = await repositories.snapshots.get(snapshotId);
        if (snapshot === undefined) {
          return err('snapshot-not-found');
        }
        const content = readExportFile(snapshot.payload, { builtInGameIds: SUPPORTED_GAME_IDS });
        if (!content.ok) {
          return err('snapshot-unreadable');
        }
        await takeSnapshot(repositories, 'before-restore', deps);
        await repositories.userData.replaceAll(content.value.data, clock.now());
        return ok(undefined);
      });
    },
  };
}
