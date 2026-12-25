import { describe, expect, it } from 'vitest';
import {
  floatsFrom,
  headPlaces,
  headTravel,
  placeBelow,
  placeInPage,
  restingShare,
  shareAfter,
  type HeadLayout,
} from './returningHead';

// A page as in the app: the head of 52 px begins 20 px below the top edge.
const HEAD = { top: 20, height: 52 };
const PLAIN: HeadLayout = { head: HEAD, bar: null, tabs: null };
const WITH_FILTER: HeadLayout = { head: HEAD, bar: { top: 145, height: 66 }, tabs: null };
const WIDE: HeadLayout = {
  head: HEAD,
  bar: { top: 149, height: 66 },
  tabs: { top: 96, height: 45 },
};
const LAYOUTS = { PLAIN, WITH_FILTER, WIDE };

// Scrolls in steps from the top of the page, as events of the browser report it.
function scrollThrough(layout: HeadLayout, places: readonly number[]): number {
  let share = 0;
  let from = 0;
  for (const to of places) {
    share = shareAfter(share, from, to, layout);
    from = to;
  }
  return share;
}

// Where a part is really seen: a sticky element stays in the page until it reaches its limit.
function seenAt(inPage: number, scrolled: number, limit: number): number {
  return Math.max(inPage - scrolled, limit);
}

describe('E-115 the head comes back on scrolling up', () => {
  it('is gone while reading down and moves pixel by pixel with the finger on the way up', () => {
    for (const layout of Object.values(LAYOUTS)) {
      const travel = headTravel(layout);
      expect(scrollThrough(layout, [100, 400, 900])).toBe(0);
      const share = scrollThrough(layout, [100, 400, 900, 890, 870]);
      expect(share * travel).toBeCloseTo(30);
      const places = headPlaces(layout, 870, share);
      expect(places.head).toBeCloseTo(4 - travel + 30);
      expect(scrollThrough(layout, [900, 900 - travel])).toBe(1);
      expect(scrollThrough(layout, [900, 500, 300])).toBe(1);
      expect(scrollThrough(layout, [900, 500, 500 + travel])).toBe(0);
    }
  });

  it('settles where it is closer to', () => {
    expect(restingShare(0)).toBe(0);
    expect(restingShare(0.5)).toBe(0);
    expect(restingShare(0.51)).toBe(1);
    expect(restingShare(1)).toBe(1);
  });

  it('is entirely out of view when hidden, filter and tabs included', () => {
    for (const layout of Object.values(LAYOUTS)) {
      const { head, bar, tabs, surfaceOpacity } = headPlaces(layout, 900, 0);
      const { height } = layout.tabs ?? { height: 0 };
      expect(head + HEAD.height).toBeLessThanOrEqual(0);
      expect(bar + (layout.bar?.height ?? 0)).toBeLessThanOrEqual(0);
      expect(tabs + height).toBeLessThanOrEqual(0);
      // Its shadow would remain otherwise.
      expect(surfaceOpacity).toBe(0);
    }
  });

  it('the bounce at the end and at the top of the page is no scrolling up', () => {
    const max = 1000;
    const bounce = [980, 1040, 1080, 1060, 1010, 1000].map((top) => placeInPage(top, 1800, 800));
    expect(Math.max(...bounce)).toBe(max);
    expect(scrollThrough(WITH_FILTER, [500, ...bounce])).toBe(0);
    expect(placeInPage(-60, 1800, 800)).toBe(0);
    // A page shorter than the view does not scroll at all.
    expect(placeInPage(0, 500, 800)).toBe(0);
  });

  it('starts anew at the top, where the head lies in the page itself', () => {
    expect(floatsFrom(PLAIN)).toBe(16);
    expect(scrollThrough(PLAIN, [900, 500, 16])).toBe(0);
    expect(scrollThrough(PLAIN, [900, 500, 17])).toBe(1);
    // No jump between the two: seen at the same place either way.
    const floating = headPlaces(PLAIN, 16, 1);
    expect(seenAt(HEAD.top, 16, floating.head)).toBe(4);
    expect(seenAt(HEAD.top, 16, headPlaces(PLAIN, 16, 0).head)).toBe(4);
    expect(floating.surfaceOpacity).toBe(0);
    expect(floating.floating).toBe(0);
  });

  it('nothing jumps: one pixel of scrolling never moves a part by more', () => {
    for (const layout of Object.values(LAYOUTS)) {
      const parts = [
        { inPage: layout.head.top, limit: 'head' } as const,
        ...(layout.bar === null ? [] : [{ inPage: layout.bar.top, limit: 'bar' } as const]),
        ...(layout.tabs === null ? [] : [{ inPage: layout.tabs.top, limit: 'tabs' } as const]),
      ];
      const way = [
        ...Array.from({ length: 400 }, (_, step) => step),
        ...Array.from({ length: 400 }, (_, step) => 400 - step),
        0,
      ];
      let share = 0;
      let from = 0;
      let before: ReturnType<typeof headPlaces> = headPlaces(layout, 0, 0);
      for (const to of way) {
        share = shareAfter(share, from, to, layout);
        const now = headPlaces(layout, to, share);
        for (const { inPage, limit } of parts) {
          const moved = seenAt(inPage, to, now[limit]) - seenAt(inPage, from, before[limit]);
          expect(Math.abs(moved)).toBeLessThanOrEqual(1.001);
        }
        expect(Math.abs(now.surfaceOpacity - before.surfaceOpacity)).toBeLessThanOrEqual(0.13);
        expect(Math.abs(now.floating - before.floating)).toBeLessThanOrEqual(0.13);
        before = now;
        from = to;
      }
    }
  });

  it('F2, L1: the surface reaches down behind the filter once that has come loose', () => {
    expect(headPlaces(WITH_FILTER, 600, 1).surfaceHeight).toBe(56 + 66);
    // Near the top the filter lies in the page again, the head still floats.
    const nearTop = headPlaces(WITH_FILTER, 60, 1);
    expect(nearTop.surfaceHeight).toBe(60);
    expect(nearTop.surfaceOpacity).toBe(1);
    expect(headPlaces(PLAIN, 600, 1).surfaceHeight).toBe(60);
  });

  it('P1: the tabs stand in the row of the head, below it only near the top', () => {
    const { head, tabs, isInRow } = headPlaces(WIDE, 600, 1);
    expect(isInRow).toBe(true);
    expect(tabs + 45 / 2).toBe(head + 52 / 2);
    // They touch the head from 40 px on.
    expect(headPlaces(WIDE, 41, 1).isInRow).toBe(true);
    expect(headPlaces(WIDE, 40, 1).isInRow).toBe(false);
    // Leaving with the page, they keep their place in it.
    expect(headPlaces(WIDE, 70, 0).isInRow).toBe(false);
    expect(headPlaces(PLAIN, 600, 1).isInRow).toBe(false);
  });

  it('P1: another tab begins right below the row', () => {
    const target = placeBelow('tabs', WIDE) ?? 0;
    expect((WIDE.tabs?.top ?? 0) - target).toBe(headPlaces(WIDE, 600, 1).tabs);
    expect(headPlaces(WIDE, target, 1).isInRow).toBe(true);
    expect(placeBelow('tabs', PLAIN)).toBeNull();
  });

  it('F2: a list filtered anew begins right below the filter', () => {
    for (const layout of [WITH_FILTER, WIDE]) {
      const target = placeBelow('bar', layout) ?? 0;
      expect((layout.bar?.top ?? 0) - target).toBe(headPlaces(layout, 600, 1).bar);
    }
    expect(placeBelow('bar', PLAIN)).toBeNull();
  });
});
