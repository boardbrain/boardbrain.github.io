import {
  sortByName,
  type CustomGame,
  type GameId,
  type Group,
  type IsoTimestamp,
  type Match,
} from '@/core/model';
import { sortMatches } from '@/core/results';
import type { AppSettings } from '@/core/settings';
import { assert, err, ok, type Result } from '@/core/shared';
import {
  CURRENT_FORMAT_VERSION,
  EXPORT_FORMAT,
  type DataOnlyFile,
  type ExportAppState,
  type FullBackupFile,
  type PartialScope,
  type UserData,
} from './format';

/**
 * What every export file names besides its data (Architecture 8.1).
 */
export type ExportContext = {
  readonly appVersion: string;
  readonly exportedAt: IsoTimestamp;
};

/**
 * Error code when a chosen group, game or match no longer exists, e.g. because it was changed in
 * another window meanwhile, or a match does not belong to the chosen group.
 */
export type ScopeNotFoundError = 'scope-not-found';

// Readable and stable order: persons, groups and games by name, matches in the order they were
// played (Specification 3.7), oldest first.
function ordered(data: UserData): UserData {
  return {
    persons: sortByName(data.persons),
    groups: sortByName(data.groups),
    games: sortByName(data.games),
    matches: sortMatches(data.matches),
  };
}

function envelope(context: ExportContext): Omit<DataOnlyFile, 'scope' | 'data'> {
  return {
    format: EXPORT_FORMAT,
    formatVersion: CURRENT_FORMAT_VERSION,
    appVersion: context.appVersion,
    exportedAt: context.exportedAt,
  };
}

/**
 * A full backup with all user data, all settings and the state of reminders (US-EI-01 AK-1,
 * FA-EI-09). It never contains snapshots or a running match (AK-2): they are not user data.
 */
export function buildFullBackup(
  data: UserData,
  context: ExportContext,
  appState: ExportAppState,
  settings: AppSettings,
): FullBackupFile {
  return {
    ...envelope(context),
    scope: { type: 'full' },
    data: ordered(data),
    settings: { ...settings },
    appState,
  };
}

/**
 * The content of a snapshot: all user data, without settings and without a running match
 * (US-DS-01 AK-4, FA-DS-07, Architecture 9.1).
 */
export function buildSnapshotContent(data: UserData, context: ExportContext): DataOnlyFile {
  return { ...envelope(context), scope: { type: 'snapshot' }, data: ordered(data) };
}

/**
 * The chosen groups, matches and custom games with what they need (FA-EI-08): the persons of the
 * groups and the custom games of the matches and of the bindings; Catan lives in the code and is
 * never exported (Architecture 8.1). The import selects with the same rule (F6 of I4-E).
 * Internal to `core/exchange`.
 */
export function withRequired(
  data: UserData,
  groups: readonly Group[],
  matches: readonly Match[],
  chosenGames: readonly CustomGame[],
): UserData {
  const personIds = new Set(groups.flatMap((group) => group.members.map((m) => m.personId)));
  const gameIds = new Set<GameId>([
    ...chosenGames.map((game) => game.id),
    ...matches.map((match) => match.gameId),
    ...groups.flatMap((group) => (group.binding.kind === 'game' ? [group.binding.gameId] : [])),
  ]);
  return ordered({
    persons: data.persons.filter((person) => personIds.has(person.id)),
    groups,
    games: data.games.filter((game) => gameIds.has(game.id)),
    matches,
  });
}

function selectData(
  data: UserData,
  scope: PartialScope,
  builtInGameIds: ReadonlySet<GameId>,
): UserData | undefined {
  switch (scope.type) {
    case 'groups': {
      const ids = new Set(scope.ids);
      const groups = data.groups.filter((group) => ids.has(group.id));
      if (groups.length !== ids.size) {
        return undefined;
      }
      const matches = data.matches.filter((match) => ids.has(match.groupId));
      return withRequired(data, groups, matches, []);
    }
    case 'games': {
      const ids = new Set(scope.ids);
      const chosen = data.games.filter((game) => ids.has(game.id));
      const builtIn = scope.ids.filter((id) => builtInGameIds.has(id));
      if (chosen.length + new Set(builtIn).size !== ids.size) {
        return undefined;
      }
      const matches = data.matches.filter((match) => ids.has(match.gameId));
      const groupIds = new Set(matches.map((match) => match.groupId));
      const groups = data.groups.filter((group) => groupIds.has(group.id));
      return withRequired(data, groups, matches, chosen);
    }
    case 'matches': {
      const ids = new Set(scope.ids);
      const group = data.groups.find((candidate) => candidate.id === scope.groupId);
      const matches = data.matches.filter((match) => ids.has(match.id));
      if (
        group === undefined ||
        matches.length !== ids.size ||
        matches.some((match) => match.groupId !== group.id)
      ) {
        return undefined;
      }
      return withRequired(data, [group], matches, []);
    }
  }
}

/**
 * A partial export of groups, games or selected matches of one group (US-EI-02 AK-1, FA-EI-02)
 * with all persons, groups and custom games they need (AK-2, FA-EI-08), without settings and
 * without the state of reminders (AK-4).
 * @param builtInGameIds Ids of the supported games such as Catan, which a games scope may name.
 */
export function buildPartialExport(
  data: UserData,
  scope: PartialScope,
  context: ExportContext,
  builtInGameIds: ReadonlySet<GameId>,
): Result<DataOnlyFile, ScopeNotFoundError> {
  assert(scope.ids.length > 0, 'a partial export names at least one record');
  const selected = selectData(data, scope, builtInGameIds);
  if (selected === undefined) {
    return err('scope-not-found');
  }
  return ok({ ...envelope(context), scope, data: selected });
}
