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

// Occupations as bit masks over the vertices of the board, and lcm(1 … n), n being the valid
// vertices of the empty board: every step probability 1/count is lcm/count over lcm.
type Encoding = {
  readonly lcm: bigint;
  readonly maskOf: (vertices: readonly VertexId[]) => bigint;
  readonly toVertices: (mask: bigint) => VertexId[];
  readonly children: (mask: bigint, occupied: readonly VertexId[]) => bigint[];
};

function encode(board: Board, rules: readonly VertexRule[]): Encoding {
  const ids = [...board.vertices.keys()];
  const bit = new Map(ids.map((id, index) => [id, 1n << BigInt(index)]));
  const maxValid = validVertices(board, rules, []).length;
  let lcm = 1n;
  for (let count = 2n; count <= BigInt(maxValid); count++) {
    lcm = (lcm * count) / gcd(lcm, count);
  }
  return {
    lcm,
    maskOf: (vertices: readonly VertexId[]): bigint =>
      vertices.reduce((mask, id) => mask | (bit.get(id) ?? 0n), 0n),
    toVertices: (mask: bigint): VertexId[] =>
      ids.filter((id) => ((bit.get(id) ?? 0n) & mask) !== 0n),
    // The valid vertices of an occupation, each with the mask after a building there.
    children: (mask: bigint, occupied: readonly VertexId[]): bigint[] => {
      const valid = validVertices(board, rules, occupied);
      if (valid.length > maxValid) {
        throw new Error('more valid vertices than on the empty board');
      }
      return valid.map((vertex) => mask | (bit.get(vertex) ?? 0n));
    },
  };
}

/**
 * Enumerates every occupation a single run can reach from the empty board up to `total`
 * buildings (fairness report 16.11.2026, S-1). Only the set of occupied vertices matters for
 * the next draw, so runs reaching the same set are merged. All probabilities are kept as
 * integers over the common denominator lcm(1 … n)^total, so nothing is rounded.
 */
export function enumerateRuns(
  board: Board,
  rules: readonly VertexRule[],
  total: number,
): PlacementEnumeration {
  const { lcm, toVertices, children } = encode(board, rules);
  const deadEnds: Occupation[] = [];
  // Numerators after k draws are over lcm^k.
  let level = new Map<bigint, bigint>([[0n, 1n]]);
  for (let placed = 0; placed < total; placed++) {
    const next = new Map<bigint, bigint>();
    for (const [mask, numerator] of level) {
      const occupied = toVertices(mask);
      const reachable = children(mask, occupied);
      if (reachable.length === 0) {
        deadEnds.push({ vertices: occupied, numerator: numerator * lcm ** BigInt(total - placed) });
        continue;
      }
      const share = numerator * (lcm / BigInt(reachable.length));
      for (const child of reachable) {
        next.set(child, (next.get(child) ?? 0n) + share);
      }
    }
    level = next;
  }

  return {
    denominator: lcm ** BigInt(total),
    deadEnds,
    complete: [...level].map(([mask, numerator]) => ({ vertices: toVertices(mask), numerator })),
  };
}

/**
 * Exact chance that a run starting from `fixed` ends in a dead end before `total` buildings,
 * as `numerator / denominator`.
 */
export type DeadEndChance = (fixed: readonly VertexId[]) => {
  readonly numerator: bigint;
  readonly denominator: bigint;
};

/**
 * Computes the dead-end chance of every occupation backwards, each occupation once, and answers
 * from that for any start: d(occupation) is 1 without a valid vertex, 0 with all `total`
 * buildings, else the mean of d over the valid vertices. With k buildings placed, numerators
 * are over lcm(1 … n)^(total − k).
 */
export function deadEndChances(
  board: Board,
  rules: readonly VertexRule[],
  total: number,
): DeadEndChance {
  const { lcm, maskOf, toVertices, children } = encode(board, rules);
  const known = new Map<bigint, bigint>();
  const numeratorOf = (mask: bigint, placed: number): bigint => {
    const cached = known.get(mask);
    if (cached !== undefined) {
      return cached;
    }
    let numerator = 0n;
    if (placed < total) {
      const reachable = children(mask, toVertices(mask));
      if (reachable.length === 0) {
        numerator = lcm ** BigInt(total - placed);
      } else {
        const share = lcm / BigInt(reachable.length);
        for (const child of reachable) {
          numerator += share * numeratorOf(child, placed + 1);
        }
      }
    }
    known.set(mask, numerator);
    return numerator;
  };
  return (fixed) => ({
    numerator: numeratorOf(maskOf(fixed), fixed.length),
    denominator: lcm ** BigInt(total - fixed.length),
  });
}
