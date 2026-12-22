import { describe, expect, it } from 'vitest';
import { parseLocalDate, type LocalDate } from '@/core/model';
import { assert } from '@/core/shared';
import type { StatsPeriod } from '@/core/stats';
import { CATAN_GAME_ID } from '@/games/catan';
import {
  averageText,
  criterionText,
  editionOrder,
  matchCountText,
  percentText,
  periodLabel,
  periodParam,
  placeBarOf,
  readStatsParams,
  runText,
  runUnit,
  spanText,
  winsText,
  writeStatsParams,
} from './statsView';

function day(text: string): LocalDate {
  const parsed = parseLocalDate(text);
  assert(parsed.ok, 'a calendar day');
  return parsed.value;
}

describe('Design I3-D the filter in the address', () => {
  const periods: readonly StatsPeriod[] = [
    { kind: 'all' },
    { kind: 'year', year: 2025 },
    { kind: 'last-months', months: 3 },
    { kind: 'last-months', months: 12 },
    { kind: 'range', from: day('2026-03-01'), to: day('2026-03-31') },
  ];

  it.each(periods)('a period survives the way through the address: %o', (period) => {
    const params = writeStatsParams(new URLSearchParams(), { period });
    expect(readStatsParams(params).request.period).toEqual(period);
  });

  it('a period in the address is short and absent for all matches', () => {
    expect(periods.map(periodParam)).toEqual([null, '2025', '3m', '12m', '2026-03-01_2026-03-31']);
  });

  it('anything unknown in the address means all matches and wins', () => {
    const { request, criterion } = readStatsParams(
      new URLSearchParams('spiel=x&zeitraum=2026-02-30_2026-03-01&nach=gestern'),
    );
    expect(request).toEqual({ gameId: null, edition: null, period: { kind: 'all' } });
    expect(criterion).toBe('wins');
  });

  it('another game starts with all its editions and keeps the other parameters', () => {
    const params = writeStatsParams(
      new URLSearchParams('reiter=statistik&version=base&nach=platz'),
      {
        gameId: CATAN_GAME_ID,
      },
    );
    expect(params.toString()).toBe(`reiter=statistik&nach=platz&spiel=${CATAN_GAME_ID}`);
  });

  it('wins as criterion and all matches leave the address clean', () => {
    const params = writeStatsParams(new URLSearchParams('nach=serie&zeitraum=2025'), {
      criterion: 'wins',
      period: { kind: 'all' },
    });
    expect(params.toString()).toBe('');
  });
});

describe('Design I3-D texts of the statistics', () => {
  it('names the period', () => {
    expect(periodLabel({ kind: 'all' })).toBe('Gesamt');
    expect(periodLabel({ kind: 'last-months', months: 3 })).toBe('Letzte 3 Monate');
    expect(periodLabel({ kind: 'last-months', months: 12 })).toBe('Letzte 12 Monate');
    expect(periodLabel({ kind: 'year', year: 2026 })).toBe('2026');
    expect(periodLabel({ kind: 'range', from: day('2021-01-01'), to: day('2021-12-31') })).toBe(
      '2021',
    );
  });

  it('writes a span with the year once, across years twice and one day alone', () => {
    expect(spanText(day('2026-03-01'), day('2026-03-31'))).toBe('01.03. – 31.03.2026');
    expect(spanText(day('2025-12-20'), day('2026-01-06'))).toBe('20.12.2025 – 06.01.2026');
    expect(spanText(day('2026-03-01'), day('2026-03-01'))).toBe('01.03.2026');
  });

  it('a running series counts "since" its first match', () => {
    const run = { length: 3, firstDate: day('2026-03-01'), lastDate: day('2026-04-01') };
    expect(runText({ ...run, isOngoing: true })).toBe('seit 01.03.2026');
    expect(runText({ ...run, isOngoing: false })).toBe('01.03. – 01.04.2026');
  });

  it('E-57: a series shows no unit for 0, "Sieg" for 1 and "Siege in Folge" from 2', () => {
    expect([0, 1, 2, 7].map(runUnit)).toEqual(['', 'Sieg', 'Siege in Folge', 'Siege in Folge']);
  });

  it('K-36: counts in singular and plural, averages with two decimals and rates in whole percent', () => {
    expect([matchCountText(1), matchCountText(12)]).toEqual(['1 Partie', '12 Partien']);
    expect([winsText(1), winsText(0), winsText(19)]).toEqual(['1 Sieg', '0 Siege', '19 Siege']);
    expect([averageText(2), averageText(8.45), averageText(-0.67), averageText(null)]).toEqual([
      '2,00',
      '8,45',
      '-0,67',
      '–',
    ]);
    expect(percentText(67)).toBe('67 %');
  });

  it('average points of Catan are victory points', () => {
    expect(criterionText('average-score', CATAN_GAME_ID)).toBe('Ø Siegpunkte');
    expect(criterionText('average-score', null)).toBe('Ø Punkte');
  });
});

describe('US-ST-06 the place bar (K-21, E-62)', () => {
  const bar = (
    places: readonly (readonly [number, number])[],
    lastCount: number,
  ): ReturnType<typeof placeBarOf> =>
    placeBarOf({ placeCounts: new Map(places), allPlaceCounts: new Map(), lastCount }, false);

  it('AK-1: places 1 to 3 each, the places from 4 on as one part, "Letzter" at the right', () => {
    const { segments, label } = bar(
      [
        [1, 25],
        [2, 18],
        [3, 22],
        [4, 17],
        [5, 11],
        [11, 3],
      ],
      1,
    );
    expect(segments).toEqual([
      { tone: 1, count: 25 },
      { tone: 2, count: 18 },
      { tone: 3, count: 22 },
      { tone: 4, count: 31 },
      { tone: 'last', count: 1 },
    ]);
    expect(label).toBe('1. Platz 25, 2. Platz 18, 3. Platz 22, ab 4. Platz 31, Letzter 1');
  });

  it('AK-1: together the parts make the matches with places', () => {
    const places = [
      [2, 4],
      [6, 2],
      [7, 5],
    ] as const;
    const { segments } = bar(places, 3);
    expect(segments.reduce((sum, part) => sum + part.count, 0)).toBe(4 + 2 + 5 + 3);
  });

  it('AK-1: a single place from 4 on keeps its own name', () => {
    expect(bar([[4, 2]], 0).label).toBe('4. Platz 2, Letzter 0');
  });

  it('AK-1: a table of up to 4 places stays as it was, parts without matches are left out', () => {
    const { segments, label } = bar(
      [
        [1, 40],
        [2, 0],
        [3, 1],
      ],
      0,
    );
    expect(segments).toEqual([
      { tone: 1, count: 40 },
      { tone: 3, count: 1 },
    ]);
    expect(label).toBe('1. Platz 40, 3. Platz 1, Letzter 0');
  });
});

describe('K-33 the editions in the order of the game', () => {
  it('shows the base game first, also when Cities & Knights was played first', () => {
    expect(editionOrder(CATAN_GAME_ID, ['cities-and-knights', 'base'])).toEqual([
      'base',
      'cities-and-knights',
    ]);
  });

  it('puts an unknown edition last and keeps the order without a game', () => {
    expect(editionOrder(CATAN_GAME_ID, ['other', 'cities-and-knights', 'base'])).toEqual([
      'base',
      'cities-and-knights',
      'other',
    ]);
    expect(editionOrder(null, ['b', 'a'])).toEqual(['b', 'a']);
  });
});

describe('US-ST-07 the place bar of the friendly statistics', () => {
  const PERSON = {
    placeCounts: new Map([
      [1, 5],
      [4, 1],
    ]),
    lastCount: 3,
  };

  it('AK-3: has no part "Letzter", every match counts at its place', () => {
    const allPlaceCounts = new Map([
      [1, 5],
      [4, 2],
      [3, 1],
      [6, 1],
    ]);
    const { segments, label } = placeBarOf({ ...PERSON, allPlaceCounts }, true);

    expect(segments).toEqual([
      { tone: 1, count: 5 },
      { tone: 3, count: 1 },
      { tone: 4, count: 3 },
    ]);
    expect(label).toBe('1. Platz 5, 3. Platz 1, ab 4. Platz 3');
  });

  it('AK-3: a person who was only last still has a bar', () => {
    const { segments, label } = placeBarOf(
      { placeCounts: new Map(), allPlaceCounts: new Map([[4, 2]]), lastCount: 2 },
      true,
    );

    expect(segments).toEqual([{ tone: 4, count: 2 }]);
    expect(label).toBe('4. Platz 2');
  });
});
