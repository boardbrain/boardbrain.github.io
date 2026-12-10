/**
 * K-36: the statistics compare what they show (Specification 3.8). Averages are shown with two
 * decimals, rates in whole percent; ranking, tie-breakers, podium and bars use exactly these
 * rounded values, so values shown equal are a tie.
 */
export const AVERAGE_DECIMALS = 2;

const AVERAGE_SCALE = 10 ** AVERAGE_DECIMALS;

// Half away from zero, as the German number display rounds; never -0, which would show "-0,00".
function roundHalfAwayFromZero(value: number): number {
  const rounded = Math.sign(value) * Math.round(Math.abs(value));
  return rounded === 0 ? 0 : rounded;
}

/**
 * K-36: the average of whole numbers rounded to hundredths, half away from zero, e.g. 409 over
 * 200 gives 2.05. It is computed from the sum, not from the average as a decimal: 409 / 200 as a
 * decimal is a little less than 2.045 and would round to 2.04. Equal results are the identical
 * number, so they compare equal.
 */
export function roundedAverage(sum: number, count: number): number {
  return roundHalfAwayFromZero((sum * AVERAGE_SCALE) / count) / AVERAGE_SCALE;
}

/**
 * K-36: a share in whole percent, half up, computed from the counts, e.g. 29 of 200 gives 15
 * (as a decimal 0.145 · 100 is a little less than 14.5 and would give 14); 0 without a whole.
 */
export function roundedPercent(part: number, whole: number): number {
  return whole === 0 ? 0 : roundHalfAwayFromZero((part * 100) / whole);
}
