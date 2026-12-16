import type { LocalDate } from '@/core/model';

// Geometry of the progression of the wins (US-ST-04, design I3-E, Architecture 13.7): pure
// functions, the component only measures its width and draws.

/** Space left of the plot for the values of the axis, in px. */
export const CHART_PAD_LEFT = 26;
/** Space right of the plot for the coins at the line ends, in px. */
export const CHART_PAD_RIGHT = 40;
/** Space above the plot, in px. */
export const CHART_PAD_TOP = 12;
/** Space below the plot for the first and last date, in px. */
export const CHART_PAD_BOTTOM = 24;
/** Coins at the line ends keep at least this distance, in px (AK-5). */
export const COIN_GAP = 21;
/** A tap selects a line within this distance, in px (AK-6). */
export const TAP_DISTANCE = 22;
/** A sideways drag from this distance on reads single matches, in px (AK-7). */
export const DRAG_START = 8;

const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];

/**
 * Values of the axis: from 0 to the first round value at or above `max`, at most five values.
 */
export function chartTicks(max: number): { readonly top: number; readonly ticks: number[] } {
  const highest = Math.max(1, max);
  const step = STEPS.find((candidate) => highest / candidate <= 4) ?? Math.ceil(highest / 4);
  const top = Math.ceil(highest / step) * step;
  return { top, ticks: Array.from({ length: top / step + 1 }, (_, index) => index * step) };
}

/**
 * Height of the plot: grows with the persons (room for their coins) and the width, from 140 to
 * 260 px.
 */
export function plotHeight(personCount: number, width: number): number {
  return Math.round(Math.max(140, Math.min(260, Math.max(personCount * 21 + 8, width * 0.32))));
}

/**
 * The x of each point, one equal step per match (AX1): point 0 is the start before the first
 * match, point `matchCount` the end.
 */
export function chartXs(matchCount: number, x0: number, x1: number): number[] {
  return Array.from(
    { length: matchCount + 1 },
    (_, index) => x0 + ((x1 - x0) * index) / Math.max(1, matchCount),
  );
}

/**
 * A straight line through the points (FO2).
 */
export function linePath(xs: readonly number[], ys: readonly number[]): string {
  return xs
    .map((x, index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${(ys[index] ?? 0).toFixed(1)}`)
    .join('');
}

/**
 * Where the coins stand: in the order of their `y`, at least `gap` apart, inside `low` to `high`
 * (AK-5). Equal values keep the given order.
 */
export function spreadLabels<K>(
  items: readonly { readonly key: K; readonly y: number }[],
  gap: number,
  low: number,
  high: number,
): Map<K, number> {
  const sorted = items.map((item, order) => ({ ...item, order }));
  sorted.sort((a, b) => a.y - b.y || a.order - b.order);
  const placed: number[] = [];
  sorted.forEach((item, index) => {
    placed.push(Math.max(item.y, index === 0 ? low : (placed[index - 1] ?? low) + gap));
  });
  for (let index = sorted.length - 1; index >= 0; index--) {
    const below = index === sorted.length - 1 ? high : (placed[index + 1] ?? high) - gap;
    placed[index] = Math.min(placed[index] ?? below, below);
  }
  return new Map(sorted.map((item, index) => [item.key, placed[index] ?? item.y]));
}

/**
 * A faint mark between two matches where a new year begins, with its year.
 */
export function yearMarks(
  dates: readonly LocalDate[],
  xs: readonly number[],
): { readonly x: number; readonly year: string }[] {
  const marks: { x: number; year: string }[] = [];
  dates.forEach((date, index) => {
    const before = dates[index - 1];
    if (before === undefined || before.slice(0, 4) === date.slice(0, 4)) {
      return;
    }
    marks.push({ x: ((xs[index] ?? 0) + (xs[index + 1] ?? 0)) / 2, year: date.slice(0, 4) });
  });
  return marks;
}

/**
 * The match whose point lies nearest to `x`, from 1 to the last one.
 */
export function nearestMatch(xs: readonly number[], x: number): number {
  let best = 1;
  for (let index = 2; index < xs.length; index++) {
    if (Math.abs((xs[index] ?? 0) - x) < Math.abs((xs[best] ?? 0) - x)) {
      best = index;
    }
  }
  return best;
}

// The shortest distance from (x, y) to the segment from (ax, ay) to (bx, by).
function segmentDistance(
  x: number,
  y: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const length = dx * dx + dy * dy;
  const share =
    length === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / length));
  return Math.hypot(x - (ax + share * dx), y - (ay + share * dy));
}

/**
 * The line nearest to the point (`x`, `y`), if it lies within `distance` (AK-6, K-47): measured
 * to the whole line, slopes between two matches and the start included. On an equal distance the
 * later line wins, it is drawn on top.
 */
export function nearestLine<K>(
  lines: readonly { readonly key: K; readonly ys: readonly number[] }[],
  xs: readonly number[],
  x: number,
  y: number,
  distance: number,
): K | null {
  let best: K | null = null;
  let bestDistance = distance;
  for (const line of lines) {
    let gap = Infinity;
    for (let index = 1; index < xs.length; index++) {
      gap = Math.min(
        gap,
        segmentDistance(
          x,
          y,
          xs[index - 1] ?? 0,
          line.ys[index - 1] ?? 0,
          xs[index] ?? 0,
          line.ys[index] ?? 0,
        ),
      );
    }
    if (gap <= bestDistance) {
      best = line.key;
      bestDistance = gap;
    }
  }
  return best;
}
