import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { parseLocalDate, toPersonId, type LocalDate, type PersonId } from '@/core/model';
import { checkStoredResult, MAX_SCORE, type ResultContent, type ResultRules } from './index';

const ANNA = toPersonId('00000000-0000-4000-8000-0000000000a1');
const BEN = toPersonId('00000000-0000-4000-8000-0000000000a2');
const CLARA = toPersonId('00000000-0000-4000-8000-0000000000a3');
const STRANGER = toPersonId('00000000-0000-4000-8000-0000000000a9');
const TABLE: readonly PersonId[] = [ANNA, BEN, CLARA];

function localDate(value: string): LocalDate {
  const parsed = parseLocalDate(value);
  if (!parsed.ok) throw new Error(value);
  return parsed.value;
}

const CATAN_LIKE: ResultRules = {
  editions: ['base', 'cities-and-knights'],
  modes: ['standard'],
  hasSingleWinner: true,
  scoring: 'highest-wins',
  allowsNegativeScores: false,
  supportsRanking: true,
  playerColors: ['red', 'blue', 'white', 'orange'],
  tracksDuration: true,
};
const CUSTOM: ResultRules = {
  editions: [],
  modes: [],
  hasSingleWinner: false,
  scoring: null,
  allowsNegativeScores: true,
  supportsRanking: true,
  playerColors: null,
  tracksDuration: false,
};
const SKYJO_LIKE: ResultRules = { ...CUSTOM, scoring: 'lowest-wins' };

const CATAN: ResultContent = {
  date: localDate('2026-11-15'),
  edition: 'base',
  mode: 'standard',
  winnerIds: [ANNA],
  scores: { [ANNA]: 10, [BEN]: 7, [CLARA]: 8 },
  catanColors: { [ANNA]: 'red', [BEN]: 'blue', [CLARA]: 'white' },
  durationMinutes: 90,
  notes: 'Knapp',
};
const PAD: ResultContent = {
  date: localDate('2026-11-15'),
  winnerIds: [BEN],
  scores: { [ANNA]: 12, [BEN]: -3, [CLARA]: 40 },
  rounds: [
    { [ANNA]: 2, [BEN]: -5, [CLARA]: 20 },
    { [ANNA]: 10, [BEN]: 2, [CLARA]: 20 },
  ],
  target: { kind: 'rounds', value: 2 },
};
const RANKING: ResultContent = {
  date: localDate('2026-11-15'),
  winnerIds: [ANNA, CLARA],
  places: { [ANNA]: 1, [BEN]: 3, [CLARA]: 1 },
};

describe('R1 of I4-E: check a stored result without throwing', () => {
  it('accepts what the form can store', () => {
    expect(checkStoredResult(CATAN, TABLE, CATAN_LIKE)).toBe('valid');
    expect(checkStoredResult(PAD, TABLE, SKYJO_LIKE)).toBe('valid');
    expect(checkStoredResult(RANKING, TABLE, CUSTOM)).toBe('valid');
    expect(
      checkStoredResult({ date: localDate('2026-11-15'), winnerIds: [BEN] }, TABLE, CUSTOM),
    ).toBe('valid');
  });

  it('accepts a date in the future: the clock of another device may run ahead', () => {
    expect(checkStoredResult({ ...CATAN, date: localDate('2099-01-01') }, TABLE, CATAN_LIKE)).toBe(
      'valid',
    );
  });

  it('R9: an edition or mode this app does not know comes from a newer version', () => {
    expect(checkStoredResult({ ...CATAN, edition: 'seafarers' }, TABLE, CATAN_LIKE)).toBe(
      'unknown-option',
    );
    expect(checkStoredResult({ ...CATAN, mode: 'speed' }, TABLE, CATAN_LIKE)).toBe(
      'unknown-option',
    );
    expect(checkStoredResult({ ...RANKING, edition: 'base' }, TABLE, CUSTOM)).toBe(
      'unknown-option',
    );
  });

  it.each<[string, ResultContent, ResultRules]>([
    ['no winner', { date: RANKING.date, winnerIds: [] }, CUSTOM],
    ['a winner twice', { date: RANKING.date, winnerIds: [ANNA, ANNA] }, CUSTOM],
    ['a winner who did not take part', { date: RANKING.date, winnerIds: [STRANGER] }, CUSTOM],
    [
      'two winners in Catan',
      { date: CATAN.date, edition: 'base', mode: 'standard', winnerIds: [ANNA, CLARA] },
      CATAN_LIKE,
    ],
    ['no edition in Catan', { date: CATAN.date, mode: 'standard', winnerIds: [ANNA] }, CATAN_LIKE],
    [
      'points in a game without points',
      { date: RANKING.date, winnerIds: [BEN], scores: { [ANNA]: 12, [BEN]: -3, [CLARA]: 40 } },
      CUSTOM,
    ],
    ['points for some participants', { ...CATAN, scores: { [ANNA]: 10, [BEN]: 7 } }, CATAN_LIKE],
    ['points for a stranger', { ...CATAN, scores: { ...CATAN.scores, [STRANGER]: 1 } }, CATAN_LIKE],
    [
      'negative points in Catan',
      { ...CATAN, scores: { [ANNA]: 10, [BEN]: -1, [CLARA]: 8 } },
      CATAN_LIKE,
    ],
    [
      'points above the limit',
      { ...CATAN, scores: { [ANNA]: MAX_SCORE + 1, [BEN]: 1, [CLARA]: 1 } },
      CATAN_LIKE,
    ],
    ['broken points', { ...CATAN, scores: { [ANNA]: 10.5, [BEN]: 1, [CLARA]: 1 } }, CATAN_LIKE],
    ['a winner without the best score', { ...CATAN, winnerIds: [BEN] }, CATAN_LIKE],
    ['the most points win where the fewest should', { ...PAD, winnerIds: [CLARA] }, SKYJO_LIKE],
    [
      'places and points together',
      { ...CATAN, places: { [ANNA]: 1, [BEN]: 3, [CLARA]: 2 } },
      CATAN_LIKE,
    ],
    ['places for some participants', { ...RANKING, places: { [ANNA]: 1, [CLARA]: 1 } }, CUSTOM],
    [
      'places that form no ranking',
      { ...RANKING, places: { [ANNA]: 1, [BEN]: 2, [CLARA]: 1 } },
      CUSTOM,
    ],
    ['a place out of range', { ...RANKING, places: { [ANNA]: 1, [BEN]: 4, [CLARA]: 1 } }, CUSTOM],
    ['winners other than place 1', { ...RANKING, winnerIds: [ANNA] }, CUSTOM],
    ['a ranking where the game has none', RANKING, { ...CUSTOM, supportsRanking: false }],
    [
      'rounds without points',
      { date: PAD.date, winnerIds: [BEN], rounds: [{ [ANNA]: 2, [BEN]: -5, [CLARA]: 20 }] },
      SKYJO_LIKE,
    ],
    ['rounds in a game without points', PAD, CUSTOM],
    [
      'no rounds',
      {
        date: PAD.date,
        winnerIds: [BEN],
        scores: { [ANNA]: 12, [BEN]: -3, [CLARA]: 40 },
        rounds: [],
      },
      SKYJO_LIKE,
    ],
    ['a round without a participant', { ...PAD, rounds: [{ [ANNA]: 12, [BEN]: -3 }] }, SKYJO_LIKE],
    [
      'points that are not the sums of the rounds',
      { ...PAD, scores: { [ANNA]: 12, [BEN]: -3, [CLARA]: 41 } },
      SKYJO_LIKE,
    ],
    [
      'a round above the limit',
      { ...PAD, rounds: [{ [ANNA]: 12, [BEN]: -3, [CLARA]: 100_000 }] },
      SKYJO_LIKE,
    ],
    ['a target without rounds', { ...RANKING, target: { kind: 'points', value: 100 } }, CUSTOM],
    ['a target of 0', { ...PAD, target: { kind: 'points', value: 0 } }, SKYJO_LIKE],
    [
      'colours in a game without colours',
      { ...RANKING, catanColors: { [ANNA]: 'red', [BEN]: 'blue', [CLARA]: 'white' } },
      CUSTOM,
    ],
    [
      'a colour twice',
      { ...CATAN, catanColors: { [ANNA]: 'red', [BEN]: 'red', [CLARA]: 'white' } },
      CATAN_LIKE,
    ],
    ['colours for some participants', { ...CATAN, catanColors: { [ANNA]: 'red' } }, CATAN_LIKE],
    ['a duration where the game has none', { ...RANKING, durationMinutes: 30 }, CUSTOM],
    ['a duration of 0', { ...CATAN, durationMinutes: 0 }, CATAN_LIKE],
    ['notes over 1000 characters', { ...RANKING, notes: 'x'.repeat(1001) }, CUSTOM],
  ])('rejects %s', (_name, result, rules) => {
    expect(checkStoredResult(result, TABLE, rules)).toBe('invalid');
  });

  it('never throws, whatever the result holds', () => {
    const value = fc.oneof(fc.integer({ min: -200_000, max: 200_000 }), fc.double());
    const perPerson = fc.dictionary(
      fc.constantFrom<string>(ANNA, BEN, CLARA, STRANGER, 'constructor', '__proto__'),
      value,
    );
    fc.assert(
      fc.property(
        fc.record(
          {
            winnerIds: fc.array(fc.constantFrom(ANNA, BEN, CLARA, STRANGER), { maxLength: 4 }),
            scores: perPerson,
            places: perPerson,
            rounds: fc.array(perPerson, { maxLength: 3 }),
            durationMinutes: value,
            edition: fc.constantFrom('base', 'other'),
          },
          { requiredKeys: ['winnerIds'] },
        ),
        fc.constantFrom(CATAN_LIKE, CUSTOM, SKYJO_LIKE),
        (fields, rules) => {
          const result: ResultContent = { date: localDate('2026-11-15'), ...fields };
          expect(['valid', 'unknown-option', 'invalid']).toContain(
            checkStoredResult(result, TABLE, rules),
          );
        },
      ),
    );
  });
});
