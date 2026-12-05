import { describe, expect, it, vi } from 'vitest';
import { onReturnToForeground, type VisibilityScope } from './foreground';

class FakeDocument implements VisibilityScope {
  visibilityState: DocumentVisibilityState = 'visible';
  private readonly listeners = new Set<() => void>();

  addEventListener(_type: 'visibilitychange', listener: () => void): void {
    this.listeners.add(listener);
  }

  removeEventListener(_type: 'visibilitychange', listener: () => void): void {
    this.listeners.delete(listener);
  }

  become(state: DocumentVisibilityState): void {
    this.visibilityState = state;
    this.listeners.forEach((listener) => {
      listener();
    });
  }
}

describe('US-DS-01 AK-3 return to the foreground (Architecture 9.2)', () => {
  it('calls back when the app becomes visible again, not when it is hidden', () => {
    const scope = new FakeDocument();
    const callback = vi.fn();
    onReturnToForeground(callback, scope);

    scope.become('hidden');
    expect(callback).not.toHaveBeenCalled();
    scope.become('visible');
    expect(callback).toHaveBeenCalledOnce();
  });

  it('stops calling back once stopped', () => {
    const scope = new FakeDocument();
    const callback = vi.fn();
    const stop = onReturnToForeground(callback, scope);

    stop();
    scope.become('hidden');
    scope.become('visible');
    expect(callback).not.toHaveBeenCalled();
  });
});
