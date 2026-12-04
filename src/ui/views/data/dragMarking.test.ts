import { describe, expect, it } from 'vitest';
import { edgeScrollSpeed, marksAfterDrag } from './dragMarking';

const ROWS = ['a', 'b', 'c', 'd', 'e'];

describe('design I4-B Z1 marking by holding and dragging', () => {
  it('marks every row between the first and the current one', () => {
    expect([...marksAfterDrag(ROWS, new Set(['e']), 1, 3, true)].sort()).toEqual([
      'b',
      'c',
      'd',
      'e',
    ]);
  });

  it('works upwards as well', () => {
    expect([...marksAfterDrag(ROWS, new Set(), 3, 0, true)].sort()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('loosens the rows when the first one was marked', () => {
    expect([...marksAfterDrag(ROWS, new Set(ROWS), 0, 2, false)].sort()).toEqual(['d', 'e']);
  });

  it('gives rows back their earlier state when dragging back', () => {
    const before = new Set(['c']);
    const far = marksAfterDrag(ROWS, before, 0, 4, true);
    const back = marksAfterDrag(ROWS, before, 0, 1, true);

    expect(far.size).toBe(5);
    expect([...back].sort()).toEqual(['a', 'b', 'c']);
  });

  it('only marks the first row while the finger rests on it', () => {
    expect([...marksAfterDrag(ROWS, new Set(), 2, 2, true)]).toEqual(['c']);
  });
});

describe('design I4-B Z1 scrolling at the edge while dragging', () => {
  const edges = { top: 0, bottom: 600 };

  it('stands still away from the edges', () => {
    expect(edgeScrollSpeed(300, edges, 64)).toBe(0);
    expect(edgeScrollSpeed(64, edges, 64)).toBe(0);
    expect(edgeScrollSpeed(536, edges, 64)).toBe(0);
  });

  it('scrolls up near the top and down near the bottom, faster deeper in', () => {
    expect(edgeScrollSpeed(60, edges, 64)).toBe(-1);
    expect(edgeScrollSpeed(0, edges, 64)).toBe(-16);
    expect(edgeScrollSpeed(560, edges, 64)).toBe(6);
    expect(edgeScrollSpeed(640, edges, 64)).toBe(26);
  });
});
