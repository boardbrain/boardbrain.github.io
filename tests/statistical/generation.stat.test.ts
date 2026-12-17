import type { CatanStep, VertexId } from '@/games/catan';
import { CATAN_BOARD, CATAN_STANDARD_RULES } from '@/games/catan';
import { CryptoRandomSource } from '@/infra/random/cryptoRandomSource';
import { describe, expect, it } from 'vitest';
import { aCatanSetup, runCatanGeneration } from '../support/catanGeneration';
import {
  chiSquareAgainstExpected,
  chiSquareAgainstUniform,
  criticalValue,
} from '../support/chiSquare';
import { defined } from '../support/defined';
import { inlandVertexKinds, type VertexKind } from '../support/placementCases';
import { enumerateRuns } from '../support/placementEnumeration';

// K-16, fairness report 16.11.2026 (G-3, S-3): the other files of the suite check the building
// blocks one by one; this one checks whole generations through the real flow (`CATAN_GENERATION`
// with its planner) and the real random source, so a fault in how the blocks are put together
// shows up too. 100,000 generations with 4 persons, as many as draws per check elsewhere
// (NFA-ZF-02); they take about 70 seconds on a development PC.
const GENERATIONS = 100_000;
const SIMULATION_TIMEOUT_MS = 600_000;
const board = CATAN_BOARD;
const kinds = inlandVertexKinds(board);

type Generation = readonly CatanStep[];

// The generations of each attempt: all checks share them, a retry draws new ones, so a retry
// is a fresh sample as in the other files (Architecture 14.4).
const simulations = new Map<number, readonly Generation[]>();

function generations(attempt: number): readonly Generation[] {
  const cached = simulations.get(attempt);
  if (cached !== undefined) {
    return cached;
  }
  const rng = new CryptoRandomSource();
  const setup = aCatanSetup(4);
  const simulated = Array.from({ length: GENERATIONS }, () =>
    runCatanGeneration(setup, rng).steps.map((record) => record.step),
  );
  simulations.set(attempt, simulated);
  return simulated;
}

function buildingsOf(steps: Generation): VertexId[] {
  return steps
    .flatMap((step) => (step.kind === 'building' ? [step] : []))
    .sort((a, b) => a.index - b.index)
    .map((step) => step.result);
}

function compositionOf(buildings: readonly VertexId[]): string {
  const count = (kind: VertexKind): number =>
    buildings.filter((vertex) => kinds.get(vertex) === kind).length;
  return `A${String(count('A'))} B${String(count('B'))} C${String(count('C'))}`;
}

// Exact probability of each composition of a complete placement, given that only runs without a
// dead end are shown (`RetryOnDeadEnd`); computed without randomness.
function exactCompositions(): Map<string, number> {
  const { complete } = enumerateRuns(board, CATAN_STANDARD_RULES, 8);
  const shown = complete.reduce((sum, { numerator }) => sum + numerator, 0n);
  const exact = new Map<string, bigint>();
  for (const { vertices, numerator } of complete) {
    const key = compositionOf(vertices);
    exact.set(key, (exact.get(key) ?? 0n) + numerator);
  }
  const scale = 10n ** 15n;
  return new Map(
    [...exact].map(([key, numerator]) => [
      key,
      Number((numerator * scale) / shown) / Number(scale),
    ]),
  );
}

function countsOf<K>(values: readonly K[], keys: readonly K[]): number[] {
  const counts = new Map<K, number>(keys.map((key) => [key, 0]));
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  expect(counts.size, 'no value outside the expected ones').toBe(keys.length);
  return keys.map((key) => counts.get(key) ?? 0);
}

describe('K-16 Whole generations with 4 persons and the real random source', () => {
  it(
    'US-PL-02 AK-3: the first building is on each of the 24 inland vertices equally often',
    { timeout: SIMULATION_TIMEOUT_MS },
    ({ task }) => {
      // The exact shift by redrawing hidden runs (at most 0.073 %, see planner.ts) is far below
      // what 100,000 draws can see; this checks that the flow adds no bias of its own.
      const first = generations(task.result?.retryCount ?? 0).map((steps) =>
        defined(buildingsOf(steps)[0], 'a first building'),
      );
      const counts = countsOf(first, board.inlandVertices);

      expect(chiSquareAgainstUniform(counts)).toBeLessThan(criticalValue(23));
    },
  );

  it(
    'US-PL-02 AK-3: the buildings of a placement lie on vertices of kind A, B and C as the exact computation says',
    { timeout: SIMULATION_TIMEOUT_MS },
    ({ task }) => {
      // Counted per generation, not per building: the 8 buildings of one placement depend on each
      // other through the distance rule, whole generations are independent.
      const exact = exactCompositions();
      const keys = [...exact.keys()];
      const counts = countsOf(
        generations(task.result?.retryCount ?? 0).map((steps) => compositionOf(buildingsOf(steps))),
        keys,
      );

      expect(keys).toHaveLength(17);
      expect(
        chiSquareAgainstExpected(
          counts,
          keys.map((key) => exact.get(key) ?? 0),
        ),
      ).toBeLessThan(criticalValue(keys.length - 1));
    },
  );

  it(
    'US-LS-03 AK-4: all 24 placement orders are equally likely',
    { timeout: SIMULATION_TIMEOUT_MS },
    ({ task }) => {
      const orders = generations(task.result?.retryCount ?? 0).map((steps) =>
        steps
          .flatMap((step) => (step.kind === 'order-spin' ? [step] : []))
          .sort((a, b) => a.position - b.position)
          .map((step) => step.result)
          .join(' '),
      );
      const keys = [...new Set(orders)];

      expect(keys).toHaveLength(24);
      expect(chiSquareAgainstUniform(countsOf(orders, keys))).toBeLessThan(criticalValue(23));
    },
  );

  it(
    'US-PL-03 AK-1: each road takes each of the three edges at its building equally often',
    { timeout: SIMULATION_TIMEOUT_MS },
    ({ task }) => {
      // Each road depends only on its building, so all 8 roads of a generation are independent
      // draws.
      const edges = generations(task.result?.retryCount ?? 0).flatMap((steps) => {
        const buildings = buildingsOf(steps);
        return steps.flatMap((step) => {
          if (step.kind !== 'road') {
            return [];
          }
          const vertex = board.vertices.get(defined(buildings[step.index], 'the road’s building'));
          return [defined(vertex, 'a vertex').edges.indexOf(step.result)];
        });
      });

      expect(edges).toHaveLength(8 * GENERATIONS);
      expect(chiSquareAgainstUniform(countsOf(edges, [0, 1, 2]))).toBeLessThan(criticalValue(2));
    },
  );
});
