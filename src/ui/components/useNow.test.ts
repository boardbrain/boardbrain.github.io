import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNow } from './useNow';

describe('useNow (design I4-B V2, "gerade eben" does not stay)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T10:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('gives the current time and renews it on every tick', () => {
    const { result } = renderHook(() => useNow(15_000));
    const start = result.current;

    act(() => {
      vi.advanceTimersByTime(14_999);
    });
    expect(result.current).toBe(start);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe(start + 15_000);
  });
});
