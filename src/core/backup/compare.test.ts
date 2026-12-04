import { ANNA, DUO_UNO, OLD_UNO, sampleUserData, UNO } from '@tests/support/exchangeFakes';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { UserData } from '@/core/exchange';
import { compareUserData, hasChanges, isSameRecord } from './index';

function ids(records: readonly { readonly id: string }[]): string[] {
  return records.map((record) => record.id);
}

describe('US-DS-02 AK-2 consequences of restoring a snapshot (H1 of I4-C)', () => {
  it('finds nothing when the snapshot holds the state of now', () => {
    const changes = compareUserData(sampleUserData(), sampleUserData());

    expect(hasChanges(changes)).toBe(false);
    expect(changes.matches).toEqual({ lost: [], back: [], reset: [] });
  });

  it('a record new since the snapshot is missing afterwards', () => {
    const then = sampleUserData();
    const now = { ...then, matches: then.matches.filter((match) => match.id !== DUO_UNO) };

    const changes = compareUserData(then, now);

    expect(ids(changes.matches.lost)).toEqual([DUO_UNO]);
    expect(changes.matches.back).toEqual([]);
    expect(hasChanges(changes)).toBe(true);
  });

  it('a record deleted since the snapshot comes back', () => {
    const then = sampleUserData();
    const now = { ...then, matches: then.matches.filter((match) => match.id !== OLD_UNO) };

    const changes = compareUserData(now, then);

    expect(ids(changes.matches.back)).toEqual([OLD_UNO]);
    expect(changes.matches.lost).toEqual([]);
  });

  it('a changed record becomes as it was, shown in its version of the snapshot', () => {
    const then = sampleUserData();
    const now: UserData = {
      ...then,
      persons: then.persons.map((person) =>
        person.id === ANNA ? { ...person, name: 'Anna B.' } : person,
      ),
      games: then.games.map((game) => (game.id === UNO ? { ...game, archived: true } : game)),
    };

    const changes = compareUserData(now, then);

    expect(changes.persons.reset).toEqual([then.persons.find((person) => person.id === ANNA)]);
    expect(ids(changes.games.reset)).toEqual([UNO]);
    expect(changes.persons.lost).toEqual([]);
    expect(changes.groups).toEqual({ lost: [], back: [], reset: [] });
  });

  it('the order of the fields does not count as a change', () => {
    const then = sampleUserData();
    const reordered: UserData = {
      ...then,
      // The id first becomes the id last.
      persons: then.persons.map(({ id, ...rest }) => ({ ...rest, id })),
      matches: then.matches.map(({ id, ...rest }) => ({ ...rest, id })),
    };

    expect(hasChanges(compareUserData(then, reordered))).toBe(false);
  });

  it('is symmetric: what is lost one way comes back the other way', () => {
    const data = sampleUserData();
    fc.assert(
      fc.property(
        fc.subarray([...data.matches]),
        fc.subarray([...data.matches]),
        (first, second) => {
          const a = { ...data, matches: first };
          const b = { ...data, matches: second };
          expect(ids(compareUserData(a, b).matches.lost)).toEqual(
            ids(compareUserData(b, a).matches.back).filter((id) => ids(first).includes(id)),
          );
          expect(hasChanges(compareUserData(a, b))).toBe(ids(first).join() !== ids(second).join());
        },
      ),
    );
  });
});

describe('FA-DS-04 whether a change changes anything', () => {
  it('compares the data, not the order of the keys; undefined counts as missing', () => {
    expect(isSameRecord({ a: 1, b: [1, { c: 2, d: 3 }] }, { b: [1, { d: 3, c: 2 }], a: 1 })).toBe(
      true,
    );
    expect(isSameRecord({ a: 1, b: undefined }, { a: 1 })).toBe(true);
    expect(isSameRecord({ a: 1 }, { a: 2 })).toBe(false);
    expect(isSameRecord({ a: [1, 2] }, { a: [2, 1] })).toBe(false);
  });
});
