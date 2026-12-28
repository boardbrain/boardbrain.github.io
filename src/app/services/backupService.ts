import type { BackupStore } from '@/app/ports';
import {
  adoptEffective,
  compareUserData,
  isDailySnapshotDue,
  snoozeExportReminder,
  type Snapshot,
  type SnapshotKey,
  type UserDataChanges,
} from '@/core/backup';
import { readExportFile, type UserData } from '@/core/exchange';
import type { CustomGame, Group } from '@/core/model';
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
 * What restoring a snapshot would change (US-DS-02 AK-2, H1 of I4-C), shown before the user
 * confirms.
 */
export type RestorePreview = {
  readonly snapshot: SnapshotKey;
  readonly changes: UserDataChanges;
  /**
   * Groups and custom games of now and of the snapshot, the snapshot's version first, to name the
   * matches that change although their group or game exists only on one side.
   */
  readonly groups: readonly Group[];
  readonly games: readonly CustomGame[];
};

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
   * What restoring the snapshot would change compared with the current data (US-DS-02 AK-2). Reads
   * only; the lock during a match does not apply.
   */
  previewRestore(
    snapshotId: string,
  ): Promise<Result<RestorePreview, SnapshotNotFoundError | SnapshotUnreadableError>>;
  /**
   * Restores a snapshot (US-DS-02, Architecture 9.4): first the snapshot "Vor Wiederherstellung"
   * of the current state (AK-2), then the user data of the chosen one, in one transaction. The
   * settings stay as they are (AK-3). Locked while a match is in generation or running or a score
   * pad runs (AK-4, FA-AB-09, FA-NB-02); the UI then offers to end it. The imports in effect
   * become those of the snapshot (US-EI-06 AK-5, E-86), so undoing an import is restoring its
   * snapshot "Vor Import". Returns the snapshot "Vor Wiederherstellung": restoring it undoes the
   * restore (H2 of I4-C).
   */
  restore(
    snapshotId: string,
  ): Promise<
    Result<SnapshotKey, SessionActiveError | SnapshotNotFoundError | SnapshotUnreadableError>
  >;
  /** Notes that the one-time hint on data loss was closed (US-DS-04 AK-2). */
  dismissDataLossNotice(): Promise<void>;
  /** "Später" at the reminder of a full backup: hides it for 7 days (US-EI-07 AK-2). */
  snoozeExportReminder(): Promise<void>;
  /** Puts the hint to install the app away for good (US-IS-02 AK-3). */
  dismissInstallHint(): Promise<void>;
};

function keyOf({ id, createdAt, reason }: Snapshot): SnapshotKey {
  return { id, createdAt, reason };
}

// The content of a snapshot; unreadable if a newer version of the app wrote it (Architecture 8.2).
function dataOf(snapshot: Snapshot): Result<UserData, SnapshotUnreadableError> {
  const content = readExportFile(snapshot.payload, { builtInGameIds: SUPPORTED_GAME_IDS });
  return content.ok ? ok(content.value.data) : err('snapshot-unreadable');
}

// Records of both sides by id, those of `first` winning.
function union<T extends { readonly id: string }>(first: readonly T[], second: readonly T[]): T[] {
  const ids = new Set(first.map((record) => record.id));
  return [...first, ...second.filter((record) => !ids.has(record.id))];
}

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
      return store.transaction((repositories) =>
        takeSnapshot(repositories, { reason: 'manual', at: clock.now() }, deps),
      );
    },

    checkDaily() {
      return store.transaction(async (repositories) => {
        const now = clock.now();
        const today = clock.localDateTime(now).date;
        const state = await repositories.appState.get();
        const isDue = isDailySnapshotDue(state, today);
        if (isDue) {
          await takeSnapshot(repositories, { reason: 'daily', at: now }, deps);
        }
        if (state.lastDailyCheckDate !== today) {
          await repositories.appState.update({ lastDailyCheckDate: today });
        }
        return isDue;
      });
    },

    previewRestore(snapshotId) {
      return store.transaction(async (repositories) => {
        const snapshot = await repositories.snapshots.get(snapshotId);
        if (snapshot === undefined) {
          return err('snapshot-not-found');
        }
        const restored = dataOf(snapshot);
        if (!restored.ok) {
          return restored;
        }
        const current = await repositories.userData.readAll();
        return ok({
          snapshot: keyOf(snapshot),
          changes: compareUserData(current, restored.value),
          groups: union(restored.value.groups, current.groups),
          games: union(restored.value.games, current.games),
        });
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
        const restored = dataOf(snapshot);
        if (!restored.ok) {
          return restored;
        }
        const at = clock.now();
        const before = await takeSnapshot(repositories, { reason: 'before-restore', at }, deps);
        await repositories.userData.replaceAll(restored.value, at);
        // US-EI-06 AK-5, E-86: the imports in effect are those of the restored state.
        const history = await repositories.importHistory.get();
        await repositories.importHistory.put(adoptEffective(history, snapshot.effectiveImports));
        return ok(before);
      });
    },

    dismissDataLossNotice() {
      return store.transaction((repositories) =>
        repositories.appState.update({ dataLossNoticeSeenAt: clock.now() }),
      );
    },

    snoozeExportReminder() {
      return store.transaction((repositories) =>
        repositories.appState.update({ reminderSnoozedUntil: snoozeExportReminder(clock.now()) }),
      );
    },

    dismissInstallHint() {
      return store.transaction((repositories) =>
        repositories.appState.update({ installHintDismissedAt: clock.now() }),
      );
    },
  };
}
