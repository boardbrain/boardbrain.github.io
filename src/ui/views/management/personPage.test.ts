import { aCustomGame, aGroup } from '@tests/support/masterDataFakes';
import { aMatch } from '@tests/support/resultFakes';
import { describe, expect, it } from 'vitest';
import {
  parseLocalDate,
  toGroupId,
  toMatchId,
  toPersonId,
  type LocalDate,
  type Match,
  type PersonId,
} from '@/core/model';
import { rankPersons } from '@/core/stats';
import { CATAN_GAME_ID } from '@/games/catan';
import { defaultStatisticsOf } from '@/ui/views/statistics/statsView';
import { matchesOfPerson, outcomeText, tableStanding } from './personPage';

const ANNA = toPersonId('00000000-0000-4000-8000-0000000000a1');
const BEN = toPersonId('00000000-0000-4000-8000-0000000000a2');
const CLARA = toPersonId('00000000-0000-4000-8000-0000000000a3');
const DAVID = toPersonId('00000000-0000-4000-8000-0000000000a4');
const TODAY = day('2026-11-30');
const EVENING = aGroup({
  name: 'Spieleabend',
  members: [
    { personId: ANNA, groupColor: 'red' },
    { personId: BEN, groupColor: 'blue' },
    { personId: CLARA, groupColor: 'yellow' },
    { personId: DAVID, groupColor: 'green' },
  ],
});
const FAMILY = aGroup({
  id: toGroupId('00000000-0000-4000-8000-0000000000c2'),
  name: 'Familie',
  members: [
    { personId: BEN, groupColor: 'red' },
    { personId: CLARA, groupColor: 'blue' },
  ],
});
const UNO = aCustomGame();

function day(text: string): LocalDate {
  const parsed = parseLocalDate(text);
  if (!parsed.ok) throw new Error(text);
  return parsed.value;
}

function match(id: number, winnerIds: readonly PersonId[], fields: Partial<Match> = {}): Match {
  return aMatch({
    id: toMatchId(`00000000-0000-4000-8000-0000000000${String(id)}`),
    groupId: EVENING.id,
    winnerIds,
    ...fields,
  });
}

describe('US-VW-09 Matches of a person: rank at a table', () => {
  it('AK-2: without matches there is no rank', () => {
    expect(tableStanding(EVENING, [], ANNA, [UNO], TODAY)).toBeNull();
  });

  it('AK-2: a person who does not sit at the table has no rank there', () => {
    expect(tableStanding(FAMILY, [match(10, [BEN])], ANNA, [UNO], TODAY)).toBeNull();
  });

  it('AK-2: gives the rank by wins and the wins', () => {
    const matches = [match(10, [BEN]), match(11, [BEN]), match(12, [ANNA]), match(13, [CLARA])];

    expect(tableStanding(EVENING, matches, BEN, [UNO], TODAY)).toEqual({ rank: 1, wins: 2 });
    // Anna and Clara share rank 2, David follows on rank 4 without a win.
    expect(tableStanding(EVENING, matches, ANNA, [UNO], TODAY)).toEqual({ rank: 2, wins: 1 });
    expect(tableStanding(EVENING, matches, CLARA, [UNO], TODAY)).toEqual({ rank: 2, wins: 1 });
    expect(tableStanding(EVENING, matches, DAVID, [UNO], TODAY)).toEqual({ rank: 4, wins: 0 });
  });

  it('AK-2: the following criteria decide as in the ranking of the table (3.8)', () => {
    // One win each; in the Catan match Clara won, Anna was second and Ben last, so Ø Platz
    // orders them.
    const catan = match(20, [CLARA], {
      gameId: CATAN_GAME_ID,
      scores: { [ANNA]: 8, [BEN]: 4, [CLARA]: 10, [DAVID]: 6 },
    });
    const matches = [match(21, [ANNA]), match(22, [BEN]), catan];

    expect(tableStanding(EVENING, matches, CLARA, [UNO], TODAY)).toEqual({ rank: 1, wins: 1 });
    expect(tableStanding(EVENING, matches, ANNA, [UNO], TODAY)).toEqual({ rank: 2, wins: 1 });
    expect(tableStanding(EVENING, matches, BEN, [UNO], TODAY)).toEqual({ rank: 3, wins: 1 });
  });

  it('AK-2: agrees with the ranking of the statistics of the table for everybody', () => {
    const matches = [
      match(30, [ANNA, BEN]),
      match(31, [CLARA]),
      match(32, [CLARA]),
      match(33, [DAVID], { places: { [ANNA]: 2, [BEN]: 3, [CLARA]: 4, [DAVID]: 1 } }),
    ];
    const participants = EVENING.members.map((member) => member.personId);
    const ranking = rankPersons(defaultStatisticsOf(matches, participants, [UNO], TODAY), 'wins');

    for (const { person, rank } of ranking) {
      expect(tableStanding(EVENING, matches, person.personId, [UNO], TODAY)).toEqual({
        rank,
        wins: person.wins,
      });
    }
  });
});

describe('US-VW-09 Matches of a person: her matches', () => {
  it('AK-3: takes the matches of every table she sits at, in the given order', () => {
    const atEvening = match(40, [ANNA]);
    const atFamily = match(41, [BEN], { groupId: FAMILY.id });
    const later = match(42, [CLARA]);

    expect(matchesOfPerson([atEvening, atFamily, later], [EVENING, FAMILY], ANNA)).toEqual([
      atEvening,
      later,
    ]);
    expect(matchesOfPerson([atEvening, atFamily, later], [EVENING, FAMILY], BEN)).toEqual([
      atEvening,
      atFamily,
      later,
    ]);
    expect(matchesOfPerson([atEvening], [FAMILY], ANNA)).toEqual([]);
  });
});

describe('US-VW-09 Matches of a person: her result', () => {
  it('AK-3: a win alone is "Sieg", a shared one "Unentschieden"', () => {
    expect(outcomeText(match(50, [ANNA]), EVENING, ANNA, [UNO])).toBe('Sieg');
    expect(outcomeText(match(51, [ANNA, BEN]), EVENING, ANNA, [UNO])).toBe('Unentschieden');
  });

  it('AK-3: otherwise her place from the points or the ranking', () => {
    const catan = match(52, [CLARA], {
      gameId: CATAN_GAME_ID,
      scores: { [ANNA]: 7, [BEN]: 8, [CLARA]: 10, [DAVID]: 8 },
    });
    const ranked = match(53, [DAVID], { places: { [ANNA]: 3, [BEN]: 2, [CLARA]: 4, [DAVID]: 1 } });

    expect(outcomeText(catan, EVENING, ANNA, [UNO])).toBe('Platz 4');
    expect(outcomeText(catan, EVENING, BEN, [UNO])).toBe('Platz 2');
    expect(outcomeText(ranked, EVENING, ANNA, [UNO])).toBe('Platz 3');
  });

  it('AK-3: without places there is nothing to show', () => {
    expect(outcomeText(match(54, [BEN]), EVENING, ANNA, [UNO])).toBeNull();
    // Points of a game that counts none give no places either.
    const points = match(55, [BEN], { scores: { [ANNA]: 1, [BEN]: 5, [CLARA]: 2, [DAVID]: 3 } });
    expect(outcomeText(points, EVENING, ANNA, [UNO])).toBeNull();
  });
});
