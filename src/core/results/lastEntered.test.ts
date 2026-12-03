import { describe, expect, it } from 'vitest';
import { parseLocalDate, toGroupId, toMatchId, type Match } from '@/core/model';
import { assert } from '@/core/shared';
import { aMatch } from '@tests/support/resultFakes';
import { LAST_ENTERED_GAP_HOURS, lastEnteredMatches, playedSpan } from './lastEntered';

const EVENING = toGroupId('00000000-0000-4000-8000-0000000000c1');
const OTHER = toGroupId('00000000-0000-4000-8000-0000000000c2');

// A match of a table played on `date`, entered at `recordedAt` (UTC).
function entry(number: number, groupId: typeof EVENING, date: string, recordedAt: string): Match {
  const day = parseLocalDate(date);
  assert(day.ok, `${date} is a calendar day`);
  return aMatch({
    id: toMatchId(`00000000-0000-4000-8000-${String(number).padStart(12, '0')}`),
    groupId,
    date: day.value,
    recordedAt: `${recordedAt}:00.000Z`,
  });
}

function numbersOf(matches: readonly Match[] | undefined): number[] {
  return (matches ?? []).map((match) => Number(match.id.slice(-12)));
}

describe('US-EI-02 AK-5 "Zuletzt eingetragen"', () => {
  it('AK-5: is missing without matches', () => {
    expect(lastEnteredMatches([])).toBeNull();
  });

  it('AK-5: keeps an evening past midnight together and leaves out another table', () => {
    const matches = [
      entry(30, OTHER, '2026-12-02', '2026-12-02T18:40'),
      entry(31, EVENING, '2026-12-02', '2026-12-02T20:55'),
      entry(32, EVENING, '2026-12-02', '2026-12-02T22:20'),
      entry(33, EVENING, '2026-12-03', '2026-12-02T23:45'),
      entry(34, EVENING, '2026-12-03', '2026-12-03T00:05'),
      entry(3, EVENING, '2026-11-29', '2026-11-29T21:00'),
    ];

    const last = lastEnteredMatches(matches);

    expect(last?.groupId).toBe(EVENING);
    expect(numbersOf(last?.matches)).toEqual([31, 32, 33, 34]);
    expect(playedSpan(last?.matches ?? [])).toEqual({ first: '2026-12-02', last: '2026-12-03' });
  });

  it('AK-5: keeps a long game day whole as long as no pause is longer than 6 hours', () => {
    const day = ['09:40', '11:30', '14:00', '16:45', '19:10', '21:30', '22:50'];
    const matches = day.map((at, index) =>
      entry(40 + index, EVENING, '2026-12-02', `2026-12-02T${at}`),
    );

    expect(numbersOf(lastEnteredMatches(matches)?.matches)).toEqual([40, 41, 42, 43, 44, 45, 46]);
  });

  it('AK-5: a pause of exactly 6 hours still belongs, a minute more separates', () => {
    expect(LAST_ENTERED_GAP_HOURS).toBe(6);
    const exactly = [
      entry(1, EVENING, '2026-12-02', '2026-12-02T12:00'),
      entry(2, EVENING, '2026-12-02', '2026-12-02T18:00'),
    ];
    const longer = [
      entry(1, EVENING, '2026-12-02', '2026-12-02T11:59'),
      entry(2, EVENING, '2026-12-02', '2026-12-02T18:00'),
    ];

    expect(numbersOf(lastEnteredMatches(exactly)?.matches)).toEqual([1, 2]);
    expect(numbersOf(lastEnteredMatches(longer)?.matches)).toEqual([2]);
  });

  it('AK-5: a match entered afterwards goes along and widens the span of days', () => {
    const matches = [
      entry(50, EVENING, '2026-12-03', '2026-12-03T16:00'),
      entry(51, EVENING, '2026-12-03', '2026-12-03T16:40'),
      entry(52, EVENING, '2026-11-26', '2026-12-03T17:05'),
    ];

    const last = lastEnteredMatches(matches);

    expect(numbersOf(last?.matches)).toEqual([52, 50, 51]);
    expect(playedSpan(last?.matches ?? [])).toEqual({ first: '2026-11-26', last: '2026-12-03' });
  });

  it('AK-5: entries at another table in between do not break the chain', () => {
    const matches = [
      entry(1, EVENING, '2026-12-02', '2026-12-02T19:00'),
      entry(2, OTHER, '2026-12-02', '2026-12-02T20:00'),
      entry(3, EVENING, '2026-12-02', '2026-12-02T21:00'),
    ];

    expect(numbersOf(lastEnteredMatches(matches)?.matches)).toEqual([1, 3]);
  });

  it('AK-5: the newest entry decides, not the newest day played', () => {
    const matches = [
      entry(1, OTHER, '2026-12-03', '2026-12-03T10:00'),
      entry(2, EVENING, '2026-11-20', '2026-12-03T11:00'),
    ];

    expect(lastEnteredMatches(matches)?.groupId).toBe(EVENING);
  });

  it('AK-5: entries at the same moment are ordered by id, so the result never depends on the read order', () => {
    const a = entry(1, EVENING, '2026-12-02', '2026-12-02T20:00');
    const b = entry(2, OTHER, '2026-12-02', '2026-12-02T20:00');

    expect(lastEnteredMatches([a, b])?.groupId).toBe(OTHER);
    expect(lastEnteredMatches([b, a])?.groupId).toBe(OTHER);
  });

  it('names no span without matches', () => {
    expect(playedSpan([])).toBeNull();
  });
});
