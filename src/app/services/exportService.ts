import type {
  BackupStore,
  Clock,
  DeliveryMode,
  DeliveryOutcome,
  ExportDocument,
  FileDelivery,
} from '@/app/ports';
import {
  buildFullBackup,
  buildPartialExport,
  exportFileName,
  type DataOnlyFile,
  type ExportFile,
  type FileNameScope,
  type FullBackupFile,
  type PartialScope,
  type ScopeNotFoundError,
} from '@/core/exchange';
import type { GameId } from '@/core/model';
import { ok, type Result } from '@/core/shared';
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
  /** Whether the device can share files; otherwise the view offers only saving (US-EI-01 AK-4). */
  canShareFiles(): boolean;
  /** Whether saving opens the share menu as well, so one button does both (ADR-034). */
  savesThroughShareMenu(): boolean;
  /**
   * Creates a full backup and shares or saves it (US-EI-01 AK-4). Once delivered it becomes the
   * last full backup (AK-5); a cancelled share menu changes nothing.
   */
  deliverFullBackup(mode: DeliveryMode): Promise<DeliveryOutcome>;
  /**
   * Creates a partial export and shares or saves it (US-EI-02 AK-3). A partial export never
   * counts as a full backup (AK-4).
   */
  deliverPartialExport(
    scope: PartialScope,
    mode: DeliveryMode,
  ): Promise<Result<DeliveryOutcome, ScopeNotFoundError>>;
};

/**
 * Dependencies of the export service.
 */
export type ExportServiceDependencies = {
  readonly store: BackupStore;
  readonly clock: Clock;
  /** Version of the app, written into the file (Architecture 7.5, 8.1). */
  readonly appVersion: string;
  readonly delivery: FileDelivery;
  /** Names of the supported games for the file name, e.g. Catan (Architecture 8.1). */
  readonly supportedGameNames: ReadonlyMap<GameId, string>;
};

function nameScopeOf(
  file: ExportFile,
  supportedGameNames: ReadonlyMap<GameId, string>,
): FileNameScope {
  const { scope, data } = file;
  const groupName = (id: string): string =>
    data.groups.find((group) => group.id === id)?.name ?? '';
  switch (scope.type) {
    case 'full':
    case 'snapshot':
      return { type: 'full' };
    case 'groups':
      return { type: 'groups', names: scope.ids.map(groupName) };
    case 'games':
      return {
        type: 'games',
        names: scope.ids.map(
          (id) =>
            data.games.find((game) => game.id === id)?.name ?? supportedGameNames.get(id) ?? '',
        ),
      };
    case 'matches':
      return { type: 'matches', groupName: groupName(scope.groupId) };
  }
}

/**
 * Creates the export service.
 */
export function createExportService(deps: ExportServiceDependencies): ExportService {
  const { store, clock, appVersion, delivery, supportedGameNames } = deps;

  // Architecture 8.1: indented and so readable, named with the local moment of the export.
  function documentOf(file: ExportFile): ExportDocument {
    return {
      name: exportFileName(
        nameScopeOf(file, supportedGameNames),
        clock.localDateTime(file.exportedAt),
      ),
      text: JSON.stringify(file, null, 2),
    };
  }

  const service: ExportService = {
    fullBackup() {
      return store.transaction(async (repositories) => {
        const data = await repositories.userData.readAll();
        const state = await repositories.appState.get();
        // FA-EI-09: all settings, read in the same transaction as the data.
        const settings = await repositories.settings.get();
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
          settings,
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

    canShareFiles() {
      return delivery.canShareFiles();
    },

    savesThroughShareMenu() {
      return delivery.savesThroughShareMenu();
    },

    async deliverFullBackup(mode) {
      const file = await service.fullBackup();
      const outcome = await delivery.deliver(documentOf(file), mode);
      if (outcome !== 'cancelled') {
        await service.recordFullBackup(file);
      }
      return outcome;
    },

    async deliverPartialExport(scope, mode) {
      const file = await service.partialExport(scope);
      if (!file.ok) {
        return file;
      }
      return ok(await delivery.deliver(documentOf(file.value), mode));
    },
  };
  return service;
}
