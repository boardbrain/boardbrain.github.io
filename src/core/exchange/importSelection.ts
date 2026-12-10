import type { GameId, GroupId, MatchId } from '@/core/model';
import { assert } from '@/core/shared';
import { withRequired } from './build';
import type { UserData } from './format';

/**
 * What of a file the user takes over (F6 of I4-E, US-EI-03 AK-11): everything, or tables with
 * all their matches, games with all their matches across all tables and single matches, like a
 * partial export (US-EI-02). What they need comes along (FA-EI-08).
 */
export type ImportSelection =
  | { readonly kind: 'all' }
  | {
      readonly kind: 'some';
      readonly groupIds: readonly GroupId[];
      /** Custom or supported games such as Catan. */
      readonly gameIds: readonly GameId[];
      readonly matchIds: readonly MatchId[];
    };

/**
 * Everything in the file.
 */
export const SELECT_ALL: ImportSelection = { kind: 'all' };

/**
 * The part of the data in a file the user chose (F6 of I4-E): the chosen tables with all their
 * matches, all matches of the chosen games, the chosen matches, and what they need, by the same
 * rule as a partial export (FA-EI-08). Records the selection does not need are left out, so the
 * import does not touch them and asks nothing about them.
 * @throws {InvariantError} if the selection is empty or names a record that is not in the file:
 *   the UI chooses only from the file.
 */
export function selectImportData(data: UserData, selection: ImportSelection): UserData {
  if (selection.kind === 'all') {
    return data;
  }
  const groupIds = new Set<string>(selection.groupIds);
  const gameIds = new Set<string>(selection.gameIds);
  const matchIds = new Set<string>(selection.matchIds);
  assert(groupIds.size + gameIds.size + matchIds.size > 0, 'the selection names something');
  assert(
    selection.groupIds.every((id) => data.groups.some((group) => group.id === id)),
    'the chosen tables are in the file',
  );
  assert(
    selection.matchIds.every((id) => data.matches.some((match) => match.id === id)),
    'the chosen matches are in the file',
  );
  assert(
    selection.gameIds.every(
      (id) =>
        data.games.some((game) => game.id === id) ||
        data.matches.some((match) => match.gameId === id),
    ),
    'the chosen games are in the file',
  );
  const matches = data.matches.filter(
    (match) => matchIds.has(match.id) || groupIds.has(match.groupId) || gameIds.has(match.gameId),
  );
  const neededGroupIds = new Set<string>([...groupIds, ...matches.map((match) => match.groupId)]);
  const groups = data.groups.filter((group) => neededGroupIds.has(group.id));
  const chosenGames = data.games.filter((game) => gameIds.has(game.id));
  return withRequired(data, groups, matches, chosenGames);
}
