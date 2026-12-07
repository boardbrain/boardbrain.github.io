import { ANNA, BEN, DUO, UNO } from '@tests/support/exchangeFakes';
import { aMatch } from '@tests/support/resultFakes';
import { describe, expect, it } from 'vitest';
import { parseLocalTime, toMatchId, type LocalTime, type Match } from '@/core/model';
import type { ImportQuestion } from './importAnalysis';
import { duplicateHint, suggestedDuplicate } from './importDuplicates';

function at(value: string): LocalTime {
  const parsed = parseLocalTime(value);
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
});
