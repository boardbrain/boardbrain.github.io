import type { BackupStore, Clock } from '@/app/ports';
import {
  buildFullBackup,
  buildPartialExport,
  type DataOnlyFile,
  type FullBackupFile,
  type PartialScope,
  type ScopeNotFoundError,
} from '@/core/exchange';
import type { Result } from '@/core/shared';
import { SUPPORTED_GAME_IDS } from '@/games/registry';

/**
 * Creating export files (FA-EI-01, FA-EI-02, Architecture 8). Passing them on is the task of
 * `infra/platform` (Architecture 8.3); data leave the device only through it, started by the
 * user (US-EI-01 AK-3, NFA-DH-02).
 */
export type ExportService = {
  /**
   * A full backup with all user data, the settings and the state of reminders (US-EI-01 AK-1),
   * without snapshots and without a running match (AK-2).
   */
  fullBackup(): Promise<FullBackupFile>;
  /**
   * A partial export of groups, games or selected matches of one group (US-EI-02) with all
   * persons, groups and custom games it needs, without settings (AK-4).
   */
  partialExport(scope: PartialScope): Promise<Result<DataOnlyFile, ScopeNotFoundError>>;
  /**
   * Notes a full backup as the last one once it was passed on or downloaded (US-EI-01 AK-5,
   * Architecture 8.3); a cancelled share menu changes nothing. Its moment is the time of the
   * export: changes made after it count as changes since the backup (Specification 3.11).
   */
  recordFullBackup(file: FullBackupFile): Promise<void>;
};

/**
 * Dependencies of the export service.
 */
export type ExportServiceDependencies = {
  readonly store: BackupStore;
  readonly clock: Clock;
  /** Version of the app, written into the file (Architecture 7.5, 8.1). */
  readonly appVersion: string;
};

/**
 * Creates the export service.
 */
export function createExportService(deps: ExportServiceDependencies): ExportService {
  const { store, clock, appVersion } = deps;
  return {
    fullBackup() {
      return store.transaction(async (repositories) => {
        const data = await repositories.userData.readAll();
        const state = await repositories.appState.get();
        return buildFullBackup(
          data,
          { appVersion, exportedAt: clock.now() },
          {
            ...(state.lastFullBackupAt === undefined
              ? {}
              : { lastFullBackupAt: state.lastFullBackupAt }),
            ...(state.reminderSnoozedUntil === undefined
              ? {}
              : { reminderSnoozedUntil: state.reminderSnoozedUntil }),
          },
        );
      });
    },

    partialExport(scope) {
      return store.transaction(async (repositories) =>
        buildPartialExport(
          await repositories.userData.readAll(),
          scope,
          { appVersion, exportedAt: clock.now() },
          SUPPORTED_GAME_IDS,
        ),
      );
    },

    recordFullBackup(file) {
      return store.transaction(async (repositories) => {
        const { lastFullBackupAt } = await repositories.appState.get();
        if (
          lastFullBackupAt === undefined ||
          Date.parse(lastFullBackupAt) < Date.parse(file.exportedAt)
        ) {
          await repositories.appState.update({ lastFullBackupAt: file.exportedAt });
        }
      });
    },
  };
}
