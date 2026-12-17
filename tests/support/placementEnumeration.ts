import type { Board, VertexId } from '@/games/catan';
import { validVertices, type VertexRule } from '@/games/catan';

/**
 * An occupation of the board, i.e. the set of vertices with a building, and the probability
 * that one run of the planner reaches it: `numerator / denominator` of the enumeration.
 */
export type Occupation = {
  readonly vertices: readonly VertexId[];
  readonly numerator: bigint;
};

/**
 * All occupations one hidden run (`drawRun` of `RetryOnDeadEnd`) can end in, with exact
 * probabilities. Without any randomness: every draw is uniform over the valid vertices, so the
 * probability of each step is 1 / (number of valid vertices) (Requirements 6.2.3).
 */
export type PlacementEnumeration = {
  /** Common denominator of all probabilities. */
  readonly denominator: bigint;
  /** Occupations where no valid vertex is left before `total` buildings (Requirements 6.2.4). */
  readonly deadEnds: readonly Occupation[];
  /** Occupations with all `total` buildings. */
  readonly complete: readonly Occupation[];
};

function gcd(a: bigint, b: bigint): bigint {
  return b === 0n ? a : gcd(b, a % b);
}

/**
 * Enumerates every occupation a single run can reach from the `fixed` buildings up to `total`
 * buildings (Fairness report 16.11.2026, S-1). Only the set of occupied vertices matters for
 * the next draw, so runs reaching the same set are merged. All probabilities are kept as
 * integers over the common denominator lcm(1 … n)^d, n being the valid vertices of the empty
 * board and d the number of draws, so nothing is rounded.
 */
export function enumerateRuns(
  board: Board,
  rules: readonly VertexRule[],
  total: number,
  fixed: readonly VertexId[] = [],
): PlacementEnumeration {
  const ids = [...board.vertices.keys()];
  const bit = new Map(ids.map((id, index) => [id, 1n << BigInt(index)]));
  const maxValid = validVertices(board, rules, []).length;
  let lcm = 1n;
  for (let count = 2n; count <= BigInt(maxValid); count++) {
    lcm = (lcm * count) / gcd(lcm, count);
  }

  const toVertices = (mask: bigint): VertexId[] =>
    ids.filter((id) => ((bit.get(id) ?? 0n) & mask) !== 0n);
  const deadEnds: Occupation[] = [];
  // Numerators after k draws are over lcm^k.
  const start = fixed.reduce((mask, id) => mask | (bit.get(id) ?? 0n), 0n);
  let level = new Map<bigint, bigint>([[start, 1n]]);
  const steps = total - fixed.length;
  for (let step = 0; step < steps; step++) {
    const next = new Map<bigint, bigint>();
    for (const [mask, numerator] of level) {
      const occupied = toVertices(mask);
      const valid = validVertices(board, rules, occupied);
      if (valid.length === 0) {
        deadEnds.push({ vertices: occupied, numerator: numerator * lcm ** BigInt(steps - step) });
        continue;
      }
      if (valid.length > maxValid) {
        throw new Error('more valid vertices than on the empty board');
      }
      const share = numerator * (lcm / BigInt(valid.length));
      for (const vertex of valid) {
        const child = mask | (bit.get(vertex) ?? 0n);
        next.set(child, (next.get(child) ?? 0n) + share);
      }
    }
    level = next;
  }

  return {
    denominator: lcm ** BigInt(steps),
    deadEnds,
    complete: [...level].map(([mask, numerator]) => ({ vertices: toVertices(mask), numerator })),
  };
}
