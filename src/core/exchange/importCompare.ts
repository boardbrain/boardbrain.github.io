import type { Match, PersonId } from '@/core/model';

// Architecture 8.4: the same JSON whatever the order of the keys; a field that is undefined counts
// as missing. Lists keep their order: the order of rounds and members means something.
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonical);
  }
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, field]) => field !== undefined)
        .toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([key, field]) => [key, canonical(field)]),
    );
  }
  return value;
}

function asFields(record: object): ReadonlyMap<string, unknown> {
  return new Map(Object.entries(record).filter(([, field]) => field !== undefined));
}

/**
 * The fields in which two records of the same kind differ, in the order of their names, leaving
 * out `ignored` (Architecture 8.4: K1 and K2). Empty if they hold the same data.
 */
export function differingFields(a: object, b: object, ignored: readonly string[]): string[] {
  const first = asFields(a);
  const second = asFields(b);
  const names = new Set([...first.keys(), ...second.keys()]);
  return [...names]
    .filter((name) => !ignored.includes(name))
    .filter(
      (name) =>
        JSON.stringify(canonical(first.get(name))) !== JSON.stringify(canonical(second.get(name))),
    )
    .toSorted();
}

// The winners are a set: their order means nothing (R7 of I4-E).
function withSortedWinners(match: Match): Match {
  return { ...match, winnerIds: [...match.winnerIds].sort() };
}

/**
 * Fields in which two matches differ (K1, K2): all but the moments of entry and change, which
 * like `createdAt` of other records are no content (Architecture 8.4); the winners as a set.
 */
export function differingMatchFields(a: Match, b: Match): string[] {
  return differingFields(withSortedWinners(a), withSortedWinners(b), ['recordedAt', 'updatedAt']);
}

/**
 * Key of a possible duplicate (K4, Specification 3.9): table, game and the set of winners; the
 * day is checked by `isPossibleDuplicate`, which also looks across midnight.
 */
export function duplicateKey(match: Match): string {
  return [match.groupId, match.gameId, ...[...match.winnerIds].sort()].join('|');
}

function mapRecord<T>(
  record: Readonly<Record<PersonId, T>>,
  participants: readonly PersonId[],
  personOf: (id: PersonId) => PersonId,
): Record<PersonId, T> {
  const mapped: Record<PersonId, T> = {};
  for (const id of participants) {
    const value = record[id];
    if (value !== undefined) {
      mapped[personOf(id)] = value;
    }
  }
  return mapped;
}

/**
 * A match of the file as it would be stored here: its table, game and persons replaced by the
 * ones they are assigned to (Specification 3.9 rule 8).
 * @param participants The members of its table in the file; every key of the match is one.
 */
export function mapMatch(
  match: Match,
  participants: readonly PersonId[],
  ids: {
    readonly groupId: Match['groupId'];
    readonly gameId: Match['gameId'];
    readonly personOf: (id: PersonId) => PersonId;
  },
): Match {
  const { personOf } = ids;
  const { scores, places, rounds, catanColors } = match;
  return {
    ...match,
    groupId: ids.groupId,
    gameId: ids.gameId,
    winnerIds: match.winnerIds.map(personOf),
    ...(scores === undefined ? {} : { scores: mapRecord(scores, participants, personOf) }),
    ...(places === undefined ? {} : { places: mapRecord(places, participants, personOf) }),
    ...(rounds === undefined
      ? {}
      : { rounds: rounds.map((round) => mapRecord(round, participants, personOf)) }),
    ...(catanColors === undefined
      ? {}
      : { catanColors: mapRecord(catanColors, participants, personOf) }),
  };
}
