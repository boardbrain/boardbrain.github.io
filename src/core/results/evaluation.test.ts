import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { toPersonId, type PersonId, type ScoringDirection } from '@/core/model';
import {
  bestScorers,
  durationMinutesOf,
  placesOf,
  plausibilityWarnings,
  withWinnersFromScores,
} from './evaluation';

const FC_SEED = 20261115;
const ANNA = toPersonId('00000000-0000-4000-8000-0000000000a1');
const BEN = toPersonId('00000000-0000-4000-8000-0000000000a2');
const CLARA = toPersonId('00000000-0000-4000-8000-0000000000a3');
const DAVID = toPersonId('00000000-0000-4000-8000-0000000000a4');
const TABLE: readonly PersonId[] = [ANNA, BEN, CLARA, DAVID];

function points(anna: number, ben: number, clara: number, david: number): Record<PersonId, number> {
  return { [ANNA]: anna, [BEN]: ben, [CLARA]: clara, [DAVID]: david };
}

describe('US-ER-01 AK-8 plausibility warning', () => {
  it('warns about a duration of more than 8 hours', () => {
    expect(plausibilityWarnings({ durationMinutes: 481 })).toEqual(['duration-long']);
    expect(plausibilityWarnings({ durationMinutes: 1200 })).toEqual(['duration-long']);
  });

  it('warns nothing up to 8 hours or without a duration', () => {
    expect(plausibilityWarnings({ durationMinutes: 480 })).toEqual([]);
    expect(plausibilityWarnings({ durationMinutes: 95 })).toEqual([]);
    expect(plausibilityWarnings({})).toEqual([]);
  });
});

describe('US-ER-02 AK-6 best scorers (E-47)', () => {
  it('are the persons with the best score once every participant has points', () => {
    expect(bestScorers(points(10, 8, 8, 6), TABLE, 'highest-wins')).toEqual([ANNA]);
    expect(bestScorers(points(10, 8, 8, 6), TABLE, 'lowest-wins')).toEqual([DAVID]);
    expect(bestScorers(points(9, 9, 8, 6), TABLE, 'highest-wins')).toEqual([ANNA, BEN]);
  });

  it('are nobody while points are missing', () => {
    expect(bestScorers({ [ANNA]: 10 }, TABLE, 'highest-wins')).toEqual([]);
  });
});

describe('US-ER-02 AK-5 places from points (FA-ER-11)', () => {
  it('10, 8, 8, 6 points give the places 1, 2, 2, 4', () => {
    const places = placesOf(
      { winnerIds: [ANNA], scores: points(10, 8, 8, 6) },
      TABLE,
      'highest-wins',
    );

    expect(places).toEqual(
      new Map([
        [ANNA, 1],
        [BEN, 2],
        [CLARA, 2],
        [DAVID, 4],
      ]),
    );
  });

  it('when the fewest points win, 6, 8, 8, 10 points give the places 1, 2, 2, 4 (FA-SP-07)', () => {
    const places = placesOf(
      { winnerIds: [DAVID], scores: points(10, 8, 8, 6) },
      TABLE,
      'lowest-wins',
    );

    expect(places).toEqual(
      new Map([
        [ANNA, 4],
        [BEN, 2],
        [CLARA, 2],
        [DAVID, 1],
      ]),
    );
  });

  it('a tie at the top resolved for one of the best puts the other behind (E-47)', () => {
    const places = placesOf(
      { winnerIds: [BEN], scores: points(10, 10, 8, 6) },
      TABLE,
      'highest-wins',
    );

    expect(places).toEqual(
      new Map([
        [ANNA, 2],
        [BEN, 1],
        [CLARA, 3],
        [DAVID, 4],
      ]),
    );
  });

  it('the winner keeps place 1 after the direction of the game changed (FA-SP-07)', () => {
    const places = placesOf(
      { winnerIds: [DAVID], scores: points(10, 8, 8, 6) },
      TABLE,
      'highest-wins',
    );

    expect(places).toEqual(
      new Map([
        [ANNA, 2],
        [BEN, 3],
        [CLARA, 3],
        [DAVID, 1],
      ]),
    );
  });

  it('gives no places without points and ranking, or for a game without points', () => {
    expect(placesOf({ winnerIds: [ANNA] }, TABLE, 'highest-wins')).toBeNull();
    expect(placesOf({ winnerIds: [ANNA], scores: points(10, 8, 8, 6) }, TABLE, null)).toBeNull();
  });

  it('has place 1 for the winner, and a place k is shared by persons with the same score (property)', () => {
    const score = fc.integer({ min: -20, max: 20 });
    fc.assert(
      fc.property(
        fc.tuple(score, score, score, score),
        fc.constantFrom(...TABLE),
        fc.constantFrom<ScoringDirection>('highest-wins', 'lowest-wins'),
        ([a, b, c, d], winner, scoring) => {
          const scores = points(a, b, c, d);
          const places = placesOf({ winnerIds: [winner], scores }, TABLE, scoring);
          if (places === null) return false;
          const others = TABLE.filter((personId) => personId !== winner);
          const better = (x: number, y: number): boolean =>
            scoring === 'highest-wins' ? x > y : x < y;
          return (
            places.get(winner) === 1 &&
            others.every((personId) => {
              const place = places.get(personId) ?? 0;
              const ahead = others.filter((other) =>
                better(scores[other] ?? 0, scores[personId] ?? 0),
              ).length;
              return place === 2 + ahead;
            })
          );
        },
      ),
      { seed: FC_SEED },
    );
  });
});

describe('K-38 winners follow the points after the direction changed (E-81, US-VW-07 AK-3)', () => {
  it('the person with the best score in the new direction wins', () => {
    const result = { winnerIds: [ANNA], scores: points(10, 8, 8, 6) };

    expect(withWinnersFromScores(result, TABLE, 'lowest-wins')).toEqual({
      winnerIds: [DAVID],
      scores: points(10, 8, 8, 6),
    });
  });

  it('turning the direction back gives the winner from before', () => {
    const before = { winnerIds: [ANNA], scores: points(10, 8, 8, 6) };
    const turned = withWinnersFromScores(before, TABLE, 'lowest-wins');

    expect(withWinnersFromScores(turned, TABLE, 'highest-wins')).toEqual(before);
  });

  it('winners among the best stay, so a tie at the top decided by hand is kept', () => {
    const result = { winnerIds: [BEN], scores: points(10, 10, 8, 6) };

    expect(withWinnersFromScores(result, TABLE, 'highest-wins')).toBe(result);
  });

  it('a tie at the top in the new direction makes every best person a winner', () => {
    const result = { winnerIds: [ANNA], scores: points(10, 6, 8, 6) };

    expect(withWinnersFromScores(result, TABLE, 'lowest-wins').winnerIds).toEqual([BEN, DAVID]);
  });

  it('a tie decided by hand is lost after turning there and back: all best win', () => {
    const decided = { winnerIds: [BEN], scores: points(10, 10, 8, 6) };
    const turned = withWinnersFromScores(decided, TABLE, 'lowest-wins');

    expect(withWinnersFromScores(turned, TABLE, 'highest-wins').winnerIds).toEqual([ANNA, BEN]);
  });

  it('keeps results without points, with missing points, or of a game without points', () => {
    const winnerOnly = { winnerIds: [ANNA] };
    const ranking = { winnerIds: [ANNA], places: { [ANNA]: 1, [BEN]: 2, [CLARA]: 3, [DAVID]: 4 } };
    const missing = { winnerIds: [ANNA], scores: { [ANNA]: 1 } };
    const scored = { winnerIds: [ANNA], scores: points(1, 8, 8, 6) };

    expect(withWinnersFromScores(winnerOnly, TABLE, 'lowest-wins')).toBe(winnerOnly);
    expect(withWinnersFromScores(ranking, TABLE, 'lowest-wins')).toBe(ranking);
    expect(withWinnersFromScores(missing, TABLE, 'lowest-wins')).toBe(missing);
    expect(withWinnersFromScores(scored, TABLE, null)).toBe(scored);
  });

  it('gives a stored result without winners the best ones', () => {
    const result = { winnerIds: [], scores: points(1, 8, 8, 6) };

    expect(withWinnersFromScores(result, TABLE, 'highest-wins').winnerIds).toEqual([BEN, CLARA]);
  });

  it('always gives winners among the best and changes nothing a second time (property)', () => {
    const score = fc.integer({ min: -20, max: 20 });
    fc.assert(
      fc.property(
        fc.tuple(score, score, score, score),
        fc.subarray([...TABLE], { minLength: 1 }),
        fc.constantFrom<ScoringDirection>('highest-wins', 'lowest-wins'),
        ([a, b, c, d], winners, scoring) => {
          const once = withWinnersFromScores(
            { winnerIds: winners, scores: points(a, b, c, d) },
            TABLE,
            scoring,
          );
          const best = bestScorers(points(a, b, c, d), TABLE, scoring);
          return (
            once.winnerIds.length > 0 &&
            once.winnerIds.every((personId) => best.includes(personId)) &&
            withWinnersFromScores(once, TABLE, scoring) === once
          );
        },
      ),
      { seed: FC_SEED },
    );
  });
});

describe('US-ER-06 AK-5 places of a ranking by hand (FA-ER-12)', () => {
  it('are taken as entered, whatever the game counts', () => {
    const ranking = points(2, 1, 4, 2);
    const expected = new Map([
      [ANNA, 2],
      [BEN, 1],
      [CLARA, 4],
      [DAVID, 2],
    ]);

    expect(placesOf({ winnerIds: [BEN], places: ranking }, TABLE, null)).toEqual(expected);
    expect(placesOf({ winnerIds: [BEN], places: ranking }, TABLE, 'lowest-wins')).toEqual(expected);
  });
});

describe('US-AB-07 AK-4 duration in whole minutes', () => {
  it.each([
    [0, 1],
    [29_999, 1],
    [60_000, 1],
    [89_999, 1],
    [90_000, 2],
    [95 * 60_000 + 20_000, 95],
    [95 * 60_000 + 40_000, 96],
  ])('%i ms give %i minutes', (milliseconds, minutes) => {
    expect(durationMinutesOf(milliseconds)).toBe(minutes);
  });
});
