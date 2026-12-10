import { ANNA, BEN, DUO, UNO } from '@tests/support/exchangeFakes';
import { aMatch } from '@tests/support/resultFakes';
import { describe, expect, it } from 'vitest';
import {
  parseLocalDate,
  parseLocalTime,
  toMatchId,
  type LocalDate,
  type LocalTime,
  type Match,
} from '@/core/model';
import type { ImportQuestion } from './importAnalysis';
import { duplicateHint, isPossibleDuplicate, suggestedDuplicate } from './importDuplicates';

function at(value: string): LocalTime {
  const parsed = parseLocalTime(value);
  if (!parsed.ok) throw new Error(value);
  return parsed.value;
}

function on(value: string): LocalDate {
  const parsed = parseLocalDate(value);
  if (!parsed.ok) throw new Error(value);
  return parsed.value;
}

const FILE = toMatchId('00000000-0000-4000-8000-0000000000f1');
const imported = aMatch({
  id: FILE,
  groupId: DUO,
  gameId: UNO,
  winnerIds: [ANNA],
  time: at('20:05'),
});

function mine(n: number, change: Partial<Match>): Match {
  return aMatch({
    id: toMatchId(`00000000-0000-4000-8000-0000000000d${String(n)}`),
    groupId: DUO,
    gameId: UNO,
    winnerIds: [ANNA],
    ...change,
  });
}

function question(
  local: readonly Match[],
  blocked: readonly Match[] = [],
  file: Match = imported,
): Extract<ImportQuestion, { kind: 'match-duplicate' }> {
  return {
    key: `match:${FILE}`,
    kind: 'match-duplicate',
    imported: file,
    local: local.map((record) =>
      blocked.includes(record) ? { record, blockedBy: 'match-taken', takenBy: 'x' } : { record },
    ),
  };
}

describe('P3 of I4-F what tells a possible duplicate apart', () => {
  it('minutes later or earlier, only with both times', () => {
    expect(duplicateHint(imported, mine(1, { time: at('20:12') }))).toEqual({
      minutes: 7,
      points: 'none',
    });
    expect(duplicateHint(imported, mine(1, { time: at('19:50') })).minutes).toBe(-15);
    expect(duplicateHint(imported, mine(1, {}))).toEqual({ points: 'none' });
  });

  it('points the same, different, only on one side', () => {
    const scored = { ...imported, scores: { [ANNA]: 10, [BEN]: 8 } };
    expect(duplicateHint(scored, mine(1, { scores: { [ANNA]: 10, [BEN]: 8 } })).points).toBe(
      'same',
    );
    expect(duplicateHint(scored, mine(1, { scores: { [ANNA]: 10, [BEN]: 7 } })).points).toBe(
      'different',
    );
    expect(duplicateHint(scored, mine(1, {})).points).toBe('file-only');
    expect(duplicateHint(imported, mine(1, { places: { [ANNA]: 1, [BEN]: 2 } })).points).toBe(
      'here-only',
    );
  });
});

describe('P3 of I4-F the suggestion: only where nothing speaks against it', () => {
  it('the nearest time within an hour', () => {
    const near = mine(1, { time: at('20:12') });
    const far = mine(2, { time: at('21:30') });
    expect(suggestedDuplicate(question([far, near]))).toBe(near);
    expect(suggestedDuplicate(question([far]))).toBeUndefined();
  });

  it('the same points before a nearer time; different points never', () => {
    const scored = { ...imported, scores: { [ANNA]: 10, [BEN]: 8 } };
    const same = mine(1, { time: at('20:50'), scores: { [ANNA]: 10, [BEN]: 8 } });
    const unknown = mine(2, { time: at('20:06') });
    const other = mine(3, { time: at('20:05'), scores: { [ANNA]: 9, [BEN]: 8 } });
    expect(suggestedDuplicate(question([unknown, same, other], [], scored))).toBe(same);
    expect(suggestedDuplicate(question([other], [], scored))).toBeUndefined();
  });

  it('without a time it may be offered, but not a match taken by another answer (E-87)', () => {
    const untimed = mine(1, {});
    expect(suggestedDuplicate(question([untimed]))).toBe(untimed);
    expect(suggestedDuplicate(question([untimed], [untimed]))).toBeUndefined();
  });

  it('PO 09.12.2026: two equally good leave the choice to the user', () => {
    const before = mine(1, { time: at('19:35') });
    const after = mine(2, { time: at('20:35') });
    expect(suggestedDuplicate(question([before, after]))).toBeUndefined();
    expect(suggestedDuplicate(question([mine(1, {}), mine(2, {})]))).toBeUndefined();
    const nearer = mine(3, { time: at('20:15') });
    expect(suggestedDuplicate(question([before, after, nearer]))).toBe(nearer);
  });

  it('across midnight with a time like on the same day; without a time only asked', () => {
    const late = { ...imported, date: on('2026-10-07'), time: at('23:40') };
    const afterMidnight = mine(1, { date: on('2026-10-08'), time: at('00:15') });
    expect(suggestedDuplicate(question([afterMidnight], [], late))).toBe(afterMidnight);
    const nextDay = mine(2, { date: on('2026-10-08') });
    expect(suggestedDuplicate(question([nextDay], [], late))).toBeUndefined();
  });
});

describe('K4 (PO 09.12.2026) a possible duplicate across midnight', () => {
  const evening = { ...imported, date: on('2026-10-07'), time: at('23:30') };
  // The match of the file without a time, e.g. entered by hand.
  const untimed = (date: string): Match =>
    aMatch({ id: FILE, groupId: DUO, gameId: UNO, winnerIds: [ANNA], date: on(date) });

  it('counts the minutes and days across midnight, months and years', () => {
    expect(duplicateHint(evening, mine(1, { date: on('2026-10-08'), time: at('00:20') }))).toEqual({
      days: 1,
      minutes: 50,
      points: 'none',
    });
    const newYear = { ...imported, date: on('2026-12-31'), time: at('23:50') };
    expect(
      duplicateHint(newYear, mine(1, { date: on('2027-01-01'), time: at('00:05') })).minutes,
    ).toBe(15);
    expect(duplicateHint(evening, mine(1, { date: on('2026-10-08') }))).toEqual({
      days: 1,
      points: 'none',
    });
  });

  it('the same day always, whatever the time', () => {
    expect(
      isPossibleDuplicate(evening, mine(1, { date: on('2026-10-07'), time: at('08:00') })),
    ).toBe(true);
  });

  it('the day before or after with both times at most 120 minutes apart', () => {
    expect(
      isPossibleDuplicate(evening, mine(1, { date: on('2026-10-08'), time: at('01:30') })),
    ).toBe(true);
    expect(
      isPossibleDuplicate(evening, mine(1, { date: on('2026-10-08'), time: at('01:31') })),
    ).toBe(false);
    const afterMidnight = { ...imported, date: on('2026-10-08'), time: at('00:40') };
    expect(
      isPossibleDuplicate(afterMidnight, mine(1, { date: on('2026-10-07'), time: at('22:40') })),
    ).toBe(true);
  });

  it('the day after without a time: a result entered by hand after midnight', () => {
    expect(isPossibleDuplicate(evening, mine(1, { date: on('2026-10-08') }))).toBe(true);
    const laterUntimed = untimed('2026-10-08');
    expect(
      isPossibleDuplicate(laterUntimed, mine(1, { date: on('2026-10-07'), time: at('23:30') })),
    ).toBe(true);
    // The earlier one without a time and the later one with: the later began after midnight.
    expect(
      isPossibleDuplicate(
        untimed('2026-10-07'),
        mine(1, { date: on('2026-10-08'), time: at('00:10') }),
      ),
    ).toBe(false);
  });

  it('never two days apart', () => {
    expect(isPossibleDuplicate(evening, mine(1, { date: on('2026-10-09') }))).toBe(false);
    expect(isPossibleDuplicate(evening, mine(1, { date: on('2026-10-06') }))).toBe(false);
  });
});
