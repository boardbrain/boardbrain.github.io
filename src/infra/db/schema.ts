import type { Transaction } from 'dexie';
import type { CustomGame, Group, Match } from '@/core/model';

// The versions of the database schema in a module of their own, without Dexie at run time: the
// build reads the current version for `build-info.json` (Architecture 11.2, R8).

/**
 * One version of the database schema (Architecture 7.5). A schema change appends a new
 * version with only the changed stores and, if data must be converted, an `upgrade` function.
 * Existing versions are never changed, so every older database can be upgraded step by step.
 */
export type SchemaVersion = {
  readonly version: number;
  readonly stores: Readonly<Record<string, string | null>>;
  readonly upgrade?: (transaction: Transaction) => Promise<void>;
};

/**
 * K-38 (E-81): the winners of every result with points follow its points. Up to version 3,
 * turning the direction of a custom game kept the winners (US-VW-07 AK-3), so they could
 * contradict the points. Winners who are all among the best stay, as a tie at the top decided by
 * hand; otherwise every person with the best score wins. A frozen copy of `withWinnersFromScores`
 * (`core/results`), because an upgrade never changes; `updatedAt` stays, like a conversion.
 */
async function redetermineWinners(transaction: Transaction): Promise<void> {
  const games = await transaction.table<CustomGame, string>('games').toArray();
  const groups = await transaction.table<Group, string>('groups').toArray();
  const scoringOf = new Map(games.map((game) => [game.id, game.scoring]));
  const membersOf = new Map(
    groups.map((group) => [group.id, group.members.map((member) => member.personId)]),
  );
  await transaction
    .table<Match, string>('matches')
    .toCollection()
    .modify((match, ref) => {
      const scoring = scoringOf.get(match.gameId);
      const members = membersOf.get(match.groupId);
      const { scores } = match;
      if (scoring === undefined || members === undefined || scores === undefined) {
        return;
      }
      const values = members.flatMap((personId) => {
        const score = scores[personId];
        return score === undefined ? [] : [score];
      });
      if (values.length < members.length || values.length === 0) {
        return;
      }
      const best = scoring === 'highest-wins' ? Math.max(...values) : Math.min(...values);
      const bestIds = members.filter((personId) => scores[personId] === best);
      const winners = match.winnerIds;
      if (winners.length > 0 && winners.every((personId) => bestIds.includes(personId))) {
        return;
      }
      ref.value = { ...match, winnerIds: bestIds };
    });
}

/**
 * All schema versions in ascending order (Architecture 7.3). Version 1 already contains every
 * store of version 1 of the app, so later increments need no migration for their stores.
 */
export const SCHEMA_VERSIONS: readonly SchemaVersion[] = [
  {
    version: 1,
    stores: {
      persons: 'id, name',
      groups: 'id',
      games: 'id',
      matches: 'id, groupId, gameId, [groupId+date]',
      snapshots: 'id, createdAt, reason',
      session: 'id',
      meta: 'key',
    },
  },
  {
    // I3-B: no new store. Its conversion of a running match from a format that only existed
    // during development was removed before release 0.3.0 (K-25); a session of an unknown format
    // is reported as unknown (Architecture 10.3).
    version: 2,
    stores: {},
  },
  {
    // I3-C2: the running score pad in a store of its own, nothing to convert (Architecture 10.5).
    version: 3,
    stores: { scorePad: 'id' },
  },
  {
    // K-38: no new store; the winners of results with points follow their points (E-81).
    version: 4,
    stores: {},
    upgrade: redetermineWinners,
  },
];

/**
 * Version of the database schema of this app (Architecture 7.5). An update is offered only to a
 * build whose version is at least this one (Architecture 11.5, R8). A function, not a constant, so
 * a test build that appends a version reports it as well.
 */
export function latestSchemaVersion(): number {
  return Math.max(...SCHEMA_VERSIONS.map((schema) => schema.version));
}
