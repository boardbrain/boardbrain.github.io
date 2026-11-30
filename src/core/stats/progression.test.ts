import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  ANNA,
  BEN,
  CARCASSONNE,
  CATAN,
  CLARA,
  DAVID,
  SKYJO,
  TABLE,
  UNO,
  gameOf,
  series,
} from '@tests/support/statsFakes';
import { PROGRESSION_MIN_MATCHES, winProgression } from './progression';
import { computeStatistics } from './statistics';

const FC_SEED = 20261130;

describe('US-ST-04 progression of the wins', () => {
  const matches = series([
    { winners: [ANNA] },
    { winners: [BEN, CLARA] },
    { winners: [ANNA] },
    { winners: [DAVID] },
  ]);

  it('AK-1: counts the wins per person after each match, starting at 0', () => {
    const progression = winProgression(matches, TABLE);

    expect(progression).toEqual([
      { personId: ANNA, wins: [0, 1, 1, 2, 2] },
      { personId: BEN, wins: [0, 0, 0, 0, 0] },
      { personId: CLARA, wins: [0, 0, 0, 0, 0] },
      { personId: DAVID, wins: [0, 0, 0, 0, 1] },
    ]);
  });

  it('AK-1: a draw is no win', () => {
    const progression = winProgression(series([{ winners: [ANNA, BEN] }]), TABLE);

    expect(progression.every((person) => person.wins.at(-1) === 0)).toBe(true);
  });

  it('AK-1: without matches every line is only its start', () => {
    expect(winProgression([], [ANNA, BEN])).toEqual([
      { personId: ANNA, wins: [0] },
      { personId: BEN, wins: [0] },
    ]);
  });

  it('AK-4: the progression needs three matches', () => {
    expect(PROGRESSION_MIN_MATCHES).toBe(3);
  });
});

describe('US-ST-04 invariants (property tests)', () => {
  const games = [CATAN, SKYJO, UNO, CARCASSONNE] as const;
  const matchArb = fc.record({
    game: fc.constantFrom(...games),
    winnerSeats: fc.uniqueArray(fc.integer({ min: 0, max: 3 }), { minLength: 1, maxLength: 3 }),
  });

  it('AK-1: steps of 0 or 1, only a sole winner climbs, the end equals the wins', () => {
    fc.assert(
      fc.property(fc.array(matchArb, { maxLength: 60 }), (list) => {
        const matches = series(
          list.map((entry) => ({
            game: entry.game,
            winners: entry.winnerSeats.flatMap((seat) => TABLE.slice(seat, seat + 1)),
          })),
        );
        const progression = winProgression(matches, TABLE);
        const stats = computeStatistics(matches, TABLE, null, gameOf);
        matches.forEach((match, index) => {
          const climbed = progression.filter(
            (person) => (person.wins[index + 1] ?? 0) - (person.wins[index] ?? 0) === 1,
          );
          const flat = progression.filter(
            (person) => person.wins[index + 1] === person.wins[index],
          );
          expect(climbed.length + flat.length).toBe(TABLE.length);
          expect(climbed.map((person) => person.personId)).toEqual(
            match.winnerIds.length === 1 ? match.winnerIds : [],
          );
        });
        for (const person of progression) {
          expect(person.wins).toHaveLength(matches.length + 1);
          expect(person.wins[0]).toBe(0);
          expect(person.wins.at(-1)).toBe(
            stats.persons.find((entry) => entry.personId === person.personId)?.wins,
          );
        }
      }),
      { seed: FC_SEED },
    );
  });
});
