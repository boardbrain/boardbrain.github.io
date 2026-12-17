import type { VertexId } from '@/games/catan';
import {
  drawBuilding,
  drawRoad,
  placementSchedule,
  RetryOnDeadEnd,
  validVertices,
} from '@/games/catan';
import {
  CATAN_BOARD,
  CATAN_EDITIONS,
  CATAN_STANDARD_RULES,
  catanPlacementRounds,
} from '@/games/catan';
import { CryptoRandomSource } from '@/infra/random/cryptoRandomSource';
import { describe, expect, it } from 'vitest';
import { chiSquareAgainstUniform, criticalValue } from '../support/chiSquare';
import { defined } from '../support/defined';
import { centreBlockers, inlandVertexKinds } from '../support/placementCases';

// NFA-ZF-02: 100,000 draws per check, chi-square against the uniform distribution, α = 0.001.
const DRAWS = 100_000;
const board = CATAN_BOARD;
const rules = CATAN_STANDARD_RULES;

// Fixed board states: the empty board and four of the six vertices of the dead end of
// Requirements 6.2.4. Every check here is one `pick` over a list of another length, so two
// states are enough (fairness report 16.11.2026, S-4); whole placements are checked in
// generation.stat.test.ts.
const STATES: readonly { name: string; occupied: readonly VertexId[] }[] = [
  { name: 'empty board', occupied: [] },
  { name: 'four vertices of the dead end', occupied: centreBlockers(board).slice(0, 4) },
];

// One vertex of each kind A, B and C (fairness report 16.11.2026, 4.1.4) for the road.
const kinds = inlandVertexKinds(board);
const ROAD_VERTICES = (['A', 'B', 'C'] as const).map((kind) => ({
  kind,
  vertex: defined(
    board.inlandVertices.find((vertex) => kinds.get(vertex) === kind),
    `a vertex of kind ${kind}`,
  ),
}));

describe('US-PL-02 Draw a building with the real random source', () => {
  it.each(STATES)('AK-3: every valid vertex is equally likely: $name', ({ occupied }) => {
    const valid = validVertices(board, rules, occupied);
    const rng = new CryptoRandomSource();
    const counts = new Map<VertexId, number>(valid.map((vertex) => [vertex, 0]));

    for (let draw = 0; draw < DRAWS; draw++) {
      const vertex = defined(drawBuilding(board, rules, occupied, rng), 'a valid vertex');
      counts.set(vertex, (counts.get(vertex) ?? 0) + 1);
    }

    expect(counts.size).toBe(valid.length);
    expect(chiSquareAgainstUniform([...counts.values()])).toBeLessThan(
      criticalValue(valid.length - 1),
    );
  });
});

describe('US-PL-03 Draw a road with the real random source', () => {
  it.each(ROAD_VERTICES)(
    'AK-1: each of the three edges at a building is equally likely: kind $kind',
    ({ vertex }) => {
      const rng = new CryptoRandomSource();
      const counts = new Map<string, number>();

      for (let draw = 0; draw < DRAWS; draw++) {
        const edge = drawRoad(board, vertex, rng);
        counts.set(edge, (counts.get(edge) ?? 0) + 1);
      }

      expect(counts.size).toBe(3);
      expect(chiSquareAgainstUniform([...counts.values()])).toBeLessThan(criticalValue(2));
    },
  );
});

// 100,000 complete placements take about 5 seconds on a development PC, right at the default
// limit of 5 seconds; the measurement gets a limit of its own instead of failing by chance.
const MEASUREMENT_TIMEOUT_MS = 60_000;

// A run ends in a dead end with exactly 1/4096 (planner.test.ts), so 100,000 placements need
// 24.4 hidden redraws on average. A fair source lands outside 10 to 43 in 0.055 % of the
// measurements, less often than the other checks fail by chance (fairness report 16.11.2026, S-2).
const DEAD_END_RUNS = { min: 10, max: 43 } as const;

describe('NFA-EW-08 Dead ends with 4 persons', () => {
  it.for(CATAN_EDITIONS)(
    'measures how often a placement is drawn again hidden, within the bounds of 1/4096 (%s)',
    { timeout: MEASUREMENT_TIMEOUT_MS },
    async (edition, { annotate }) => {
      // Architecture 14.4: 100,000 complete placements; the result goes into
      // docs/test-reports/sackgassen.md.
      const planner = new RetryOnDeadEnd();
      const rng = new CryptoRandomSource();
      const total = placementSchedule(
        ['P1', 'P2', 'P3', 'P4'],
        catanPlacementRounds(edition),
      ).length;
      const attemptCounts = new Map<number, number>();

      for (let placement = 0; placement < DRAWS; placement++) {
        const { attempts, buildings } = planner.plan({ board, rules, fixed: [], total }, rng);
        expect(buildings).toHaveLength(total);
        attemptCounts.set(attempts, (attemptCounts.get(attempts) ?? 0) + 1);
      }

      const runs = [...attemptCounts].reduce((sum, [attempts, count]) => sum + attempts * count, 0);
      const retried = DRAWS - (attemptCounts.get(1) ?? 0);
      const distribution = [...attemptCounts]
        .sort(([a], [b]) => a - b)
        .map(([attempts, count]) => `${String(attempts)}: ${String(count)}`)
        .join(', ');
      await annotate(
        [
          `Dead ends, 4 persons, ${edition}, ${String(DRAWS)} placements:`,
          `  runs in total: ${String(runs)}, dead-end runs: ${String(runs - DRAWS)} ` +
            `(${((100 * (runs - DRAWS)) / runs).toFixed(2)} % of all runs)`,
          `  placements with at least one hidden redraw: ${String(retried)} ` +
            `(${((100 * retried) / DRAWS).toFixed(2)} %)`,
          `  attempts per placement: mean ${(runs / DRAWS).toFixed(4)}, ` +
            `max ${String(Math.max(...attemptCounts.keys()))}`,
          `  distribution (attempts: placements): ${distribution}`,
          '',
        ].join('\n'),
      );

      expect(total).toBe(8);
      expect(runs - DRAWS).toBeGreaterThanOrEqual(DEAD_END_RUNS.min);
      expect(runs - DRAWS).toBeLessThanOrEqual(DEAD_END_RUNS.max);
    },
  );
});
