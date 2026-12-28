import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FloatingBanner } from './FloatingBanner';

function renderBanner(onAction = vi.fn(), holdMs?: number): { onClose: ReturnType<typeof vi.fn> } {
  const onClose = vi.fn();
  render(
    <FloatingBanner
      symbol="check"
      text="Stand von heute, 22:31 wiederhergestellt"
      action={{ label: 'Rückgängig', onClick: onAction }}
      durationMs={10_000}
      holdMs={holdMs}
      onClose={onClose}
    />,
  );
  return { onClose };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Architecture 13.6 a transient bar at the top (design I4-C U1, X1)', () => {
  it('goes on its own once its time is up', async () => {
    const { onClose } = renderBanner();

    await act(() => vi.advanceTimersByTimeAsync(9_900));
    expect(onClose).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('its time starts later if it is to wait, e.g. for a change of the design', async () => {
    const { onClose } = renderBanner(vi.fn(), 800);

    await act(() => vi.advanceTimersByTimeAsync(10_700));
    expect(onClose).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('its button does its own thing and does not close it', () => {
    const onAction = vi.fn();
    const { onClose } = renderBanner(onAction);
    const button = screen.getByRole('button', { name: 'Rückgängig' });

    fireEvent.pointerDown(button, { pointerId: 1 });
    fireEvent.pointerUp(button, { pointerId: 1 });
    fireEvent.click(button);

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('a short drag springs back, a swipe to the side closes it once', async () => {
    const { onClose } = renderBanner();
    const bar = screen.getByRole('status');

    fireEvent.pointerDown(bar, { pointerId: 1, clientX: 100, clientY: 20 });
    fireEvent.pointerMove(bar, { pointerId: 1, clientX: 130, clientY: 25 });
    fireEvent.pointerUp(bar, { pointerId: 1, clientX: 130, clientY: 25 });
    await act(() => vi.advanceTimersByTimeAsync(500));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.pointerDown(bar, { pointerId: 2, clientX: 100, clientY: 20 });
    fireEvent.pointerUp(bar, { pointerId: 2, clientX: 220, clientY: 20 });
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
