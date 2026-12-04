import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useToday } from './useToday';

// A moment at the place of the device, so the test holds in every time zone.
function local(day: number, hours: number, minutes: number): Date {
  return new Date(2026, 11, day, hours, minutes);
}

describe('useToday ("heute" turns into "gestern" after midnight)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(local(3, 23, 59));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('gives the new day within a minute after midnight', () => {
    const { result } = renderHook(() => useToday());
    expect(result.current).toBe('2026-12-03');

    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current).toBe('2026-12-04');
  });

  it('renders again only when the day changes', () => {
    let renders = 0;
    renderHook(() => {
      renders += 1;
      return useToday();
    });
    vi.setSystemTime(local(3, 22, 0));

    act(() => {
      vi.advanceTimersByTime(30 * 60_000);
    });
    expect(renders).toBe(1);
  });

  it('checks right away when the app comes back the next day', () => {
    const { result } = renderHook(() => useToday());
    vi.setSystemTime(local(5, 9, 0));

    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(result.current).toBe('2026-12-05');
  });
});
