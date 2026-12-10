import { describe, expect, it } from 'vitest';
import { AVERAGE_DECIMALS, roundedAverage, roundedPercent } from './rounding';

describe('K-36 rounding of what the statistics show', () => {
  it('shows averages with two decimals', () => {
    expect(AVERAGE_DECIMALS).toBe(2);
  });

  it('rounds an average to hundredths from the sum, half away from zero', () => {
    expect(roundedAverage(409, 200)).toBe(2.05);
    expect(roundedAverage(4, 3)).toBe(1.33);
    expect(roundedAverage(5, 3)).toBe(1.67);
    expect(roundedAverage(45, 23)).toBe(1.96);
    expect(roundedAverage(47, 23)).toBe(2.04);
    expect(roundedAverage(-409, 200)).toBe(-2.05);
    expect(roundedAverage(-2, 3)).toBe(-0.67);
  });

  it('gives equal results for averages that round alike, so they compare equal', () => {
    expect(roundedAverage(399, 200)).toBe(roundedAverage(2, 1));
    expect(roundedAverage(1013, 200)).toBe(roundedAverage(1014, 200));
  });

  it('never gives minus zero', () => {
    expect(Object.is(roundedAverage(-1, 300), 0)).toBe(true);
    expect(Object.is(roundedAverage(0, 4), 0)).toBe(true);
  });

  it('rounds a share to whole percent from the counts, 0 without a whole', () => {
    expect(roundedPercent(29, 200)).toBe(15);
    expect(roundedPercent(2, 3)).toBe(67);
    expect(roundedPercent(1, 8)).toBe(13);
    expect(roundedPercent(0, 5)).toBe(0);
    expect(roundedPercent(3, 0)).toBe(0);
  });
});
