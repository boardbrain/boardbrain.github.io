import type { RandomSource } from '@/core/random';
import { completeOrder, drawOrderSpin, orderSpinCount } from '@/core/draws';

/**
 * Draws the whole placement order the way the Catan flow does it step by step: n − 1 spins with
 * `drawOrderSpin`, the last place follows with `completeOrder` (FA-LS-02, US-LS-03). Tests use
 * it to check the order as a whole, e.g. that all n! orders are equally likely (AK-4).
 */
export function drawPlacementOrder<P>(persons: readonly P[], rng: RandomSource): P[] {
  const drawn: P[] = [];
  for (let spin = 0; spin < orderSpinCount(persons.length); spin++) {
    drawn.push(drawOrderSpin(persons, drawn, rng));
  }
  return completeOrder(persons, drawn);
}
