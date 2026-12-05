import type { UserData } from '@/core/exchange';
import type { CustomGame, Group, Match, Person } from '@/core/model';

/**
 * What restoring a snapshot does to one kind of records (US-DS-02 AK-2, H1 of I4-C).
 */
export type KindChanges<T> = {
  /** New since the snapshot: they are missing afterwards. */
  readonly lost: readonly T[];
  /** Deleted since the snapshot: they come back. */
  readonly back: readonly T[];
  /** Changed since the snapshot: they become as they were then; the version of the snapshot. */
  readonly reset: readonly T[];
};

/**
 * What restoring a snapshot does to the user data, kind by kind.
 */
export type UserDataChanges = {
  readonly persons: KindChanges<Person>;
  readonly groups: KindChanges<Group>;
  readonly games: KindChanges<CustomGame>;
  readonly matches: KindChanges<Match>;
};

// The same JSON whatever the order of the keys; records are plain JSON data (Architecture 8.1).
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

/**
 * Whether two records hold the same data, whatever the order of their keys; a field that is
 * undefined counts as missing. Used to tell whether a change changes anything (US-DS-02 AK-2,
 * FA-DS-04).
 */
export function isSameRecord(a: unknown, b: unknown): boolean {
  return JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
}

function compareKind<T extends { readonly id: string }>(
  current: readonly T[],
  restored: readonly T[],
): KindChanges<T> {
  const now = new Map(current.map((record) => [record.id, record]));
  const then = new Map(restored.map((record) => [record.id, record]));
  return {
    lost: current.filter((record) => !then.has(record.id)),
    back: restored.filter((record) => !now.has(record.id)),
    reset: restored.filter((record) => {
      const present = now.get(record.id);
      return present !== undefined && !isSameRecord(present, record);
    }),
  };
}

/**
 * What restoring `restored` instead of `current` changes (US-DS-02 AK-2, H1 of I4-C): per kind
 * the records that are missing afterwards, come back or become as they were. Records are matched
 * by their id; a record counts as changed if any field differs, whatever the order of the keys.
 */
export function compareUserData(current: UserData, restored: UserData): UserDataChanges {
  return {
    persons: compareKind(current.persons, restored.persons),
    groups: compareKind(current.groups, restored.groups),
    games: compareKind(current.games, restored.games),
    matches: compareKind(current.matches, restored.matches),
  };
}

/**
 * Whether restoring changes anything at all; if not, the state is the same as now.
 */
export function hasChanges(changes: UserDataChanges): boolean {
  return Object.values(changes).some(
    (kind: KindChanges<unknown>) =>
      kind.lost.length > 0 || kind.back.length > 0 || kind.reset.length > 0,
  );
}
