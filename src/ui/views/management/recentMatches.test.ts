import { aCustomGame, aGroup, aPerson } from '@tests/support/masterDataFakes';
import { aMatch } from '@tests/support/resultFakes';
import { describe, expect, it } from 'vitest';
import {
  parseLocalDate,
  toGroupId,
  toMatchId,
  toPersonId,
  type LocalDate,
  type Match,
} from '@/core/model';
import { CATAN_GAME_ID } from '@/games/catan';
import { dayWord, findMatches, recentCardNote } from './recentMatches';

function day(text: string): LocalDate {
  const parsed = parseLocalDate(text);
  if (!parsed.ok) throw new Error(text);
  return parsed.value;
}

const TODAY = day('2026-11-29');
const CLARA = toPersonId('00000000-0000-4000-8000-0000000000a3');
const FAMILY = aGroup({
  id: toGroupId('00000000-0000-4000-8000-0000000000c2'),
  name: 'Familie Weber',
  members: [{ personId: CLARA, groupColor: 'red' }],
});
const CONTEXT = {
  groups: [aGroup({ name: 'Spieleabend' }), FAMILY],
  persons: [
    aPerson(),
    aPerson({ id: toPersonId('00000000-0000-4000-8000-0000000000a2'), name: 'Ben' }),
    aPerson({ id: CLARA, name: 'Clara' }),
  ],
  customGames: [aCustomGame()],
};

function match(id: number, fields: Partial<Match> = {}): Match {
  return aMatch({ id: toMatchId(`00000000-0000-4000-8000-0000000000${String(id)}`), ...fields });
}

const UNO = match(11);
const CATAN = match(12, { gameId: CATAN_GAME_ID });
const AT_FAMILY = match(13, { groupId: FAMILY.id, winnerIds: [CLARA] });
const ALL = [UNO, CATAN, AT_FAMILY];

describe('US-VW-08 Recent matches (card and search)', () => {
  it('AK-1: names today and yesterday by word, older days as in the lists', () => {
    expect(dayWord(TODAY, TODAY)).toBe('heute');
    expect(dayWord(day('2026-11-28'), TODAY)).toBe('gestern');
    expect(dayWord(day('2026-11-27'), TODAY)).toBe('Fr, 27.11.');
    expect(dayWord(day('2025-12-31'), TODAY)).toBe('Mi, 31.12.2025');
  });

  it('AK-1: the card names game and day of the latest match', () => {
    const latest = match(14, { gameId: CATAN_GAME_ID, date: day('2026-11-28') });

    expect(recentCardNote([UNO, latest], CONTEXT.customGames, TODAY)).toBe('Catan · gestern');
    expect(recentCardNote([match(15, { date: TODAY })], CONTEXT.customGames, TODAY)).toBe(
      'Uno · heute',
    );
  });

  it('AK-1: without matches the card says so', () => {
    expect(recentCardNote([], CONTEXT.customGames, TODAY)).toBe('noch keine Partien');
  });

  it('AK-3: finds the matches of a game, ignoring case and spaces around', () => {
    expect(findMatches(ALL, '  uno ', CONTEXT)).toEqual([UNO, AT_FAMILY]);
    expect(findMatches(ALL, 'CAT', CONTEXT)).toEqual([CATAN]);
  });

  it('AK-3: finds the matches of a table', () => {
    expect(findMatches(ALL, 'Weber', CONTEXT)).toEqual([AT_FAMILY]);
  });

  it('AK-3: finds the matches a person took part in, not only those they won', () => {
    expect(findMatches(ALL, 'ben', CONTEXT)).toEqual([UNO, CATAN]);
    expect(findMatches(ALL, 'Clara', CONTEXT)).toEqual([AT_FAMILY]);
  });

  it('AK-3: an empty search finds all, an unknown text none', () => {
    expect(findMatches(ALL, '   ', CONTEXT)).toEqual(ALL);
    expect(findMatches(ALL, 'Wizard', CONTEXT)).toEqual([]);
  });

  it('AK-3: a match of an unknown table is found only by its game', () => {
    const lost = match(16, { groupId: toGroupId('00000000-0000-4000-8000-0000000000c9') });

    expect(findMatches([lost], 'Uno', CONTEXT)).toEqual([lost]);
    expect(findMatches([lost], 'Anna', CONTEXT)).toEqual([]);
  });
});
