/** The lasting hints on the start (K-37): the one-time hint on data loss and a new version. */
export type HintKey = 'data' | 'update';

// K-37 R2: the hint on data loss comes once in the life of the app and concerns the safety of the
// data, so it lies before the update, which can wait (during a match it waits anyway).
const FIXED_ORDER: readonly HintKey[] = ['data', 'update'];

/**
 * The order of the stack (K-37 R3): fixed as R2, but a hint that came while the start is open lies
 * in front once, so it is noticed. `fresh` is that hint, or null right after opening the start.
 */
export function orderHints(present: readonly HintKey[], fresh: HintKey | null): HintKey[] {
  const fixed = FIXED_ORDER.filter((key) => present.includes(key));
  return fresh !== null && fixed.includes(fresh)
    ? [fresh, ...fixed.filter((key) => key !== fresh)]
    : fixed;
}

/**
 * Which hint came last, from the hints before and now (K-37 R3): one that is new now; otherwise
 * the one that came before, as long as it is still there.
 */
export function freshHint(
  before: readonly HintKey[],
  now: readonly HintKey[],
  fresh: HintKey | null,
): HintKey | null {
  const added = now.find((key) => !before.includes(key));
  if (added !== undefined) {
    return added;
  }
  return fresh !== null && now.includes(fresh) ? fresh : null;
}
