import { describe, expect, it } from 'vitest';
import { parseLocalDate, type LocalDate } from '@/core/model';
import {
  chartTicks,
  chartXs,
  linePath,
  nearestLine,
  nearestMatch,
  plotHeight,
  spreadLabels,
  yearMarks,
} from './winsChartGeometry';

function day(value: string): LocalDate {
  const parsed = parseLocalDate(value);
  if (!parsed.ok) {
    throw new Error(value);
  }
  return parsed.value;
}

describe('US-ST-04 geometry of the progression', () => {
  it('AK-1: the axis reaches the best value with at most five round values', () => {
    expect(chartTicks(0)).toEqual({ top: 1, ticks: [0, 1] });
    expect(chartTicks(3)).toEqual({ top: 3, ticks: [0, 1, 2, 3] });
    expect(chartTicks(19)).toEqual({ top: 20, ticks: [0, 5, 10, 15, 20] });
    expect(chartTicks(61)).toEqual({ top: 80, ticks: [0, 20, 40, 60, 80] });
    for (let max = 0; max <= 900; max++) {
      const { top, ticks } = chartTicks(max);
      expect(top).toBeGreaterThanOrEqual(max);
      expect(ticks.length).toBeLessThanOrEqual(5);
    }
  });

  it('AK-1: every match is an equal step from the start to the end', () => {
    expect(chartXs(4, 10, 50)).toEqual([10, 20, 30, 40, 50]);
    expect(chartXs(0, 10, 50)).toEqual([10]);
  });

  it('AK-1: a straight line through the points', () => {
    expect(linePath([0, 10, 20], [5, 5, 2.25])).toBe('M0.0,5.0L10.0,5.0L20.0,2.3');
  });

  it('AK-5: coins keep their order and distance inside the plot', () => {
    const placed = spreadLabels(
      [
        { key: 'a', y: 50 },
        { key: 'b', y: 50 },
        { key: 'c', y: 10 },
        { key: 'd', y: 100 },
      ],
      20,
      0,
      100,
    );
    expect(placed.get('c')).toBe(10);
    expect(placed.get('a')).toBe(50);
    expect(placed.get('b')).toBe(70);
    expect(placed.get('d')).toBe(100);
  });

  it('AK-5: at the bottom the coins move up instead of out', () => {
    const placed = spreadLabels(
      [
        { key: 'a', y: 100 },
        { key: 'b', y: 100 },
        { key: 'c', y: 100 },
      ],
      20,
      0,
      100,
    );
    expect([placed.get('a'), placed.get('b'), placed.get('c')]).toEqual([60, 80, 100]);
  });

  it('marks the change of a year between two matches', () => {
    const dates = [day('2025-12-20'), day('2025-12-30'), day('2026-01-05')];
    expect(yearMarks(dates, [0, 10, 20, 30])).toEqual([{ x: 25, year: '2026' }]);
  });

  it('AK-7: reads the match nearest to the finger', () => {
    const xs = [0, 10, 20, 30];
    expect(nearestMatch(xs, -40)).toBe(1);
    expect(nearestMatch(xs, 16)).toBe(2);
    expect(nearestMatch(xs, 99)).toBe(3);
  });

  it('AK-6: a tap picks the nearest line within reach', () => {
    const lines = [
      { key: 'a', ys: [100, 80] },
      { key: 'b', ys: [100, 40] },
    ];
    expect(nearestLine(lines, [0, 10], 10, 50, 22)).toBe('b');
    expect(nearestLine(lines, [0, 10], 10, 75, 22)).toBe('a');
    expect(nearestLine(lines, [0, 10], 10, 200, 22)).toBeNull();
  });

  it('AK-6, K-47: a tap on the slope between two matches picks its line', () => {
    // Points 160 px apart; halfway the line stands at 90, while both points are 50 px away.
    const lines = [
      { key: 'rising', ys: [140, 40, 40] },
      { key: 'flat', ys: [140, 140, 140] },
    ];
    expect(nearestLine(lines, [0, 160, 320], 80, 90, 22)).toBe('rising');
  });

  it('K-47: a steep slope counts by its shortest distance, not straight up or down', () => {
    const lines = [{ key: 'steep', ys: [200, 0] }];
    // 15 px right of the line, but 150 px below the line straight above the finger.
    expect(nearestLine(lines, [0, 20], 25, 50, 22)).toBe('steep');
  });

  it('K-47: the start of the lines on the left can be tapped', () => {
    const lines = [{ key: 'a', ys: [140, 40] }];
    expect(nearestLine(lines, [26, 300], 20, 145, 22)).toBe('a');
  });

  it('K-47: on an equal distance the line drawn on top wins', () => {
    const lines = [
      { key: 'below', ys: [100, 100] },
      { key: 'top', ys: [100, 100] },
    ];
    expect(nearestLine(lines, [0, 100], 50, 100, 22)).toBe('top');
  });

  it('K-47: a tap beside all lines picks none', () => {
    const lines = [{ key: 'a', ys: [140, 40, 40] }];
    expect(nearestLine(lines, [0, 160, 320], 80, 140, 22)).toBeNull();
  });

  it('the plot grows with the persons and the width', () => {
    expect(plotHeight(2, 300)).toBe(140);
    expect(plotHeight(12, 300)).toBe(260);
    expect(plotHeight(4, 700)).toBe(224);
  });
});
