import type { BackupStore } from '@/app/ports';
import { compareUserData, hasChanges, recordImport, type SnapshotKey } from '@/core/backup';
import {
  analyzeImport,
  checkImportConflicts,
  importDetails,
  isEmptyUserData,
  parseImportText,
  planImport,
  selectImportData,
  MAX_IMPORT_BYTES,
  type DecisionsIncompleteError,
  type ExportFile,
  type FileConflictError,
  type GameCatalog,
  type ImportAnalysis,
  type ImportDecisions,
  type ImportInput,
  type ImportReadError,
  type ImportSelection,
  type ImportSummary,
  type UserData,
} from '@/core/exchange';
import {
  toGameId,
  toGroupId,
  type CustomGame,
  type GameId,
  type IsoTimestamp,
  type Match,
  type MatchId,
} from '@/core/model';
import { changedByFile, type SettingsChanges } from '@/core/settings';
import { assert, err, ok, type Result } from '@/core/shared';
import { gameCapabilities, SUPPORTED_GAMES } from '@/games/registry';
import type { SessionActiveError } from './sessionService';
import { takeSnapshot, type SnapshotDependencies } from './snapshots';

/**
 * A file chosen for the import; a browser `File` fits (Architecture 8.3).
 */
export type ImportFileSource = {
  readonly name: string;
  /** Bytes; a file over the limit is never read (R10 of I4-E). */
  readonly size: number;
  text(): Promise<string>;
};

/**
 * A file read for the import (phase 1, Architecture 8.4) with the data here at that moment. The
 * questions are asked about these data; the takeover checks that they did not change (R5 of I4-E).
 */
export type PreparedImport = {
  readonly fileName: string;
  readonly file: ExportFile;
  readonly local: UserData;
  /**
   * The settings of a full backup that differ from mine at that moment, or `null`: only then the
   * app asks once whether to take them over (FA-EI-10, US-EI-03 AK-8). A file without settings,
   * e.g. of a version before I6, asks nothing.
   */
  readonly differingSettings: SettingsChanges | null;
};

/**
 * Why a file cannot be imported at all: unreadable (US-EI-03 AK-4, AK-10), locked during a match
 * or score pad (AK-7), or a table whose persons differ from the table here with the same id
 * (ADR-036).
 */
export type ImportOpenError = ImportReadError | SessionActiveError | FileConflictError;

/**
 * Error code when the data changed after the file was read, e.g. in another window (R5 of I4-E).
 * Nothing is written; the import starts again with the questions.
 */
export type DataChangedError = 'data-changed';

/**
 * Error code when the storage of the device is full (R6 of I4-E). Nothing is written.
 */
export type StorageFullError = 'storage-full';

/**
 * Why the takeover did not happen. Nothing was written in any case (US-EI-03 AK-1).
 */
export type ImportCommitError =
  SessionActiveError | DataChangedError | DecisionsIncompleteError | StorageFullError;

/**
 * The finished import (US-EI-03 AK-6).
 */
export type ImportResult = {
  readonly summary: ImportSummary;
  /** The snapshot "Vor Import"; missing if the import changed no data (F5 of I4-E). */
  readonly snapshot?: SnapshotKey;
  /** The settings taken over from the file (FA-EI-10); `null` if none changed. */
  readonly adoptedSettings: SettingsChanges | null;
};

/**
 * What the import will do, shown before "Importieren" (B5 of I4-F): the summary and my games that
 * count points from now on (E-84). `commit` with the same answers does exactly this.
 */
export type ImportPreview = {
  readonly summary: ImportSummary;
  readonly adopted: readonly CustomGame[];
  readonly hasChanges: boolean;
};

/**
 * Importing an export file in the four phases of Architecture 8.4. Only `commit` writes.
 */
export type ImportService = {
  /**
   * Phase 1: reads and checks the file completely (US-EI-03 AK-4, AK-10) and the data here.
   * Locked while a match is in generation or running or a score pad runs (AK-7, FA-AB-09); the UI
   * then offers to end it.
   */
  open(source: ImportFileSource): Promise<Result<PreparedImport, ImportOpenError>>;
  /**
   * Phases 2 and 3: the questions for the chosen part of the file (F6 of I4-E) and the decisions
   * so far. Pure: reads and writes nothing.
   */
  analyze(
    prepared: PreparedImport,
    selection: ImportSelection,
    decisions: ImportDecisions,
  ): ImportAnalysis;
  /**
   * What phase 4 would do with these answers, without writing (B5 of I4-F, US-EI-03 AK-6).
   */
  preview(
    prepared: PreparedImport,
    selection: ImportSelection,
    decisions: ImportDecisions,
  ): Result<ImportPreview, DecisionsIncompleteError>;
  /**
   * Phase 4 in one transaction (US-EI-03 AK-1): checks the lock again (AK-7) and that the data did
   * not change since `open` (R5), takes the snapshot "Vor Import" with the file name, writes
   * the records and notes the import in the history (US-EI-06, E-83, E-86). Without changes it
   * writes nothing, not even a snapshot (F5). A full backup taken over completely into empty data
   * counts as the last full backup (F4). With `shouldAdoptSettings` the settings of a full backup that
   * differ from mine are taken over in the same transaction (FA-EI-10); they are no user data, so
   * they alone take no snapshot, and undoing the import keeps them (FA-DS-07). Catan results of the
   * file come along with "Ich hasse Catan!" as well: they were played elsewhere (US-SP-05 AK-6,
   * E-82).
   */
  commit(
    prepared: PreparedImport,
    selection: ImportSelection,
    decisions: ImportDecisions,
    shouldAdoptSettings: boolean,
  ): Promise<Result<ImportResult, ImportCommitError>>;
};

/**
 * Dependencies of the import service.
 */
export type ImportServiceDependencies = SnapshotDependencies & {
  readonly store: BackupStore;
  /** Names of the supported games in the UI language: no custom game may have one (E-31). */
  readonly supportedGameNames: ReadonlyMap<GameId, string>;
  /** Whether an error of the storage means it is full (`infra/db`). */
  readonly isStorageFull: (error: unknown) => boolean;
};

/**
 * The supported games and the rules of custom games for the import (Architecture 8.4, ADR-028).
 */
export function importGameCatalog(names: ReadonlyMap<GameId, string>): GameCatalog {
  return {
    builtIn: new Map(
      SUPPORTED_GAMES.map((game) => {
        const name = names.get(game.id);
        assert(name !== undefined, `the supported game ${game.id} has a name`);
        return [game.id, { name, rules: gameCapabilities(game.id), playerCount: game.playerCount }];
      }),
    ),
    customGameRules: (game) => gameCapabilities(game.id, game),
  };
}

function isSameUserData(a: UserData, b: UserData): boolean {
  return !hasChanges(compareUserData(a, b));
}

function idOf({ id }: Match): MatchId {
  return id;
}

// US-EI-06 AK-3: how many written records are new here and how many existed and changed; from the
// records, so my games that take the points of the file count as changed too (E-84).
function writtenCounts(
  written: readonly { readonly id: string }[],
  local: readonly { readonly id: string }[],
): { readonly added: number; readonly changed: number } {
  const here = new Set(local.map(({ id }) => id));
  const changed = written.filter(({ id }) => here.has(id)).length;
  return { added: written.length - changed, changed };
}

// FA-EI-09: only a full backup holds settings.
function settingsOfFile(file: ExportFile): SettingsChanges {
  return file.scope.type === 'full' && 'settings' in file ? file.settings : {};
}

function earlier(at: IsoTimestamp, now: IsoTimestamp): IsoTimestamp {
  return Date.parse(at) > Date.parse(now) ? now : at;
}

/**
 * Creates the import service.
 */
export function createImportService(deps: ImportServiceDependencies): ImportService {
  const { store, clock, ids } = deps;
  const catalog = importGameCatalog(deps.supportedGameNames);
  const inputOf = (
    prepared: PreparedImport,
    selection: ImportSelection,
    local: UserData,
  ): ImportInput => ({
    file: selectImportData(prepared.file.data, selection),
    local,
    catalog,
  });

  return {
    async open(source) {
      if (source.size > MAX_IMPORT_BYTES) {
        return err('file-too-large');
      }
      const parsed = parseImportText(await source.text(), catalog);
      if (!parsed.ok) {
        return parsed;
      }
      return store.transaction(async (repositories) => {
        if (
          (await repositories.session.get()) !== undefined ||
          (await repositories.scorePad.get()) !== undefined
        ) {
          return err('session-active');
        }
        const local = await repositories.userData.readAll();
        const conflicts = checkImportConflicts(parsed.value.data, local);
        if (!conflicts.ok) {
          return conflicts;
        }
        const differingSettings = changedByFile(
          await repositories.settings.get(),
          settingsOfFile(parsed.value),
        );
        return ok({ fileName: source.name, file: parsed.value, local, differingSettings });
      });
    },

    analyze(prepared, selection, decisions) {
      return analyzeImport(inputOf(prepared, selection, prepared.local), decisions);
    },

    preview(prepared, selection, decisions) {
      const plan = planImport(inputOf(prepared, selection, prepared.local), decisions, {
        now: clock.now(),
        newGroupId: () => toGroupId(ids.newId()),
        newGameId: () => toGameId(ids.newId()),
      });
      if (!plan.ok) {
        return plan;
      }
      const { summary, adopted, hasChanges: isChanging } = plan.value;
      return ok({ summary, adopted, hasChanges: isChanging });
    },

    commit(prepared, selection, decisions, shouldAdoptSettings) {
      return store
        .transaction(async (repositories): Promise<Result<ImportResult, ImportCommitError>> => {
          // Architecture 10.4: the service checks the lock itself, not only the UI.
          if (
            (await repositories.session.get()) !== undefined ||
            (await repositories.scorePad.get()) !== undefined
          ) {
            return err('session-active');
          }
          const local = await repositories.userData.readAll();
          if (!isSameUserData(local, prepared.local)) {
            return err('data-changed');
          }
          const now = clock.now();
          const plan = planImport(inputOf(prepared, selection, local), decisions, {
            now,
            newGroupId: () => toGroupId(ids.newId()),
            newGameId: () => toGameId(ids.newId()),
          });
          if (!plan.ok) {
            return plan;
          }
          const { records, summary, hasChanges: isChanging } = plan.value;
          // FA-EI-10: compared with my settings of this moment, not of `open`.
          const adoptedSettings = shouldAdoptSettings
            ? changedByFile(await repositories.settings.get(), settingsOfFile(prepared.file))
            : null;
          if (!isChanging) {
            if (adoptedSettings !== null) {
              await repositories.settings.change(adoptedSettings, now);
            }
            return ok({ summary, adoptedSettings });
          }
          const snapshot = await takeSnapshot(
            repositories,
            { reason: 'before-import', at: now, label: prepared.fileName },
            deps,
          );
          await repositories.userData.putAll(records, now);
          // US-EI-06 AK-3, E-83, E-86: what it took over, kept on the device only.
          const before = new Set(local.matches.map((match) => match.id));
          const persons = writtenCounts(records.persons, local.persons);
          const groups = writtenCounts(records.groups, local.groups);
          const games = writtenCounts(records.games, local.games);
          const history = await repositories.importHistory.get();
          await repositories.importHistory.put(
            recordImport(history, {
              snapshotId: snapshot.id,
              importedAt: now,
              fileName: prepared.fileName,
              newMatchIds: records.matches.filter((match) => !before.has(match.id)).map(idOf),
              changedMatchIds: records.matches.filter((match) => before.has(match.id)).map(idOf),
              newPersons: persons.added,
              changedPersons: persons.changed,
              newGroups: groups.added,
              changedGroups: groups.changed,
              newGames: games.added,
              changedGames: games.changed,
              details: importDetails(local, records, plan.value.mapped),
            }),
          );
          // F4 of I4-E: the data here are now exactly this full backup.
          if (
            prepared.file.scope.type === 'full' &&
            selection.kind === 'all' &&
            isEmptyUserData(local)
          ) {
            await repositories.appState.update({
              lastFullBackupAt: earlier(prepared.file.exportedAt, now),
            });
          }
          if (adoptedSettings !== null) {
            await repositories.settings.change(adoptedSettings, now);
          }
          return ok({ summary, snapshot, adoptedSettings });
        })
        .catch((error: unknown) => {
          if (deps.isStorageFull(error)) {
            return err('storage-full');
          }
          throw error;
        });
    },
  };
}
