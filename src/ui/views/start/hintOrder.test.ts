import { describe, expect, it } from 'vitest';
import { freshHint, orderHints } from './hintOrder';

describe('K-37 R3 the order of the hints on the start', () => {
  it('R2: the hint on data loss lies before the update', () => {
    expect(orderHints(['update', 'data'], null)).toEqual(['data', 'update']);
  });

  it('R3: a hint that came while the start is open lies in front', () => {
    expect(orderHints(['data', 'update'], 'update')).toEqual(['update', 'data']);
    expect(orderHints(['data', 'update'], 'data')).toEqual(['data', 'update']);
  });

  it('a fresh hint that is gone again changes nothing', () => {
    expect(orderHints(['data'], 'update')).toEqual(['data']);
    expect(orderHints([], null)).toEqual([]);
  });

  it('a hint added now is the fresh one', () => {
    expect(freshHint(['data'], ['data', 'update'], null)).toBe('update');
    expect(freshHint([], ['update'], 'data')).toBe('update');
  });

  it('without a new hint the fresh one stays while it is there', () => {
    expect(freshHint(['data', 'update'], ['data', 'update'], 'update')).toBe('update');
    expect(freshHint(['data', 'update'], ['data'], 'update')).toBeNull();
    expect(freshHint(['data'], ['data'], null)).toBeNull();
  });
});
