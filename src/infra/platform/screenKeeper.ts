import type { ScreenKeeper } from '@/app/ports';
import { onReturnToForeground, type VisibilityScope } from './foreground';

/** The part of a `WakeLockSentinel` the app uses. */
export type ScreenLock = {
  readonly released: boolean;
  release(): Promise<void>;
  addEventListener(type: 'release', listener: () => void): void;
};

/**
 * The part of `navigator.wakeLock` the app uses. Passed as a parameter so it can be tested
 * without a browser; `undefined` where the browser does not offer it.
 */
export type WakeLockLike = {
  request(type: 'screen'): Promise<ScreenLock>;
};

function browserWakeLock(): WakeLockLike | undefined {
  return 'wakeLock' in navigator ? navigator.wakeLock : undefined;
}

/**
 * Keeps the screen on with the Screen Wake Lock of the browser (US-NB-06, Architecture 12.5). The
 * browser takes the lock back by itself when the app goes to the background; on every return the
 * app asks again (AK-2).
 */
export function createScreenKeeper(
  wakeLock: WakeLockLike | undefined = browserWakeLock(),
  scope: VisibilityScope = document,
): ScreenKeeper {
  let holders = 0;
  let lock: ScreenLock | null = null;
  let isAsking = false;
  // Counts the wishes: a new one, e.g. on a return while the browser still answers, asks again.
  let wishes = 0;
  let isRefused = false;
  const listeners = new Set<() => void>();

  // Asked anew after every wait: the page and the score pad go on meanwhile.
  const isWanted = (): boolean => holders > 0;
  const isVisible = (): boolean => scope.visibilityState === 'visible';

  function setRefused(isNowRefused: boolean): void {
    if (isRefused !== isNowRefused) {
      isRefused = isNowRefused;
      for (const listener of listeners) {
        listener();
      }
    }
  }

  async function giveBack(held: ScreenLock): Promise<void> {
    try {
      await held.release();
    } catch (error: unknown) {
      console.warn('Releasing the screen lock failed', error);
    }
  }

  async function ask(source: WakeLockLike): Promise<void> {
    wishes++;
    if (isAsking || !isWanted() || !isVisible()) {
      return;
    }
    if (lock !== null && !lock.released) {
      return;
    }
    isAsking = true;
    const answered = wishes;
    let given: ScreenLock | null = null;
    try {
      given = await source.request('screen');
    } catch (error: unknown) {
      // E.g. to save battery, or because the app just went to the background.
      console.warn('The device does not keep the screen on', error);
    }
    isAsking = false;
    if (given === null) {
      if (wishes !== answered) {
        await ask(source);
        return;
      }
      setRefused(isWanted() && isVisible());
      return;
    }
    // Ended while the browser decided.
    if (!isWanted()) {
      await giveBack(given);
      return;
    }
    const current = given;
    lock = current;
    setRefused(false);
    current.addEventListener('release', () => {
      if (lock !== current) {
        return;
      }
      lock = null;
      // In the foreground only the device takes the lock back, e.g. with little battery.
      setRefused(isWanted() && isVisible());
    });
  }

  if (wakeLock !== undefined) {
    onReturnToForeground(() => {
      void ask(wakeLock);
    }, scope);
  }

  return {
    isSupported: wakeLock !== undefined,
    keepOn() {
      if (wakeLock === undefined) {
        return () => undefined;
      }
      holders++;
      void ask(wakeLock);
      let isHolding = true;
      return () => {
        if (!isHolding) {
          return;
        }
        isHolding = false;
        holders--;
        if (isWanted()) {
          return;
        }
        const held = lock;
        lock = null;
        setRefused(false);
        if (held !== null) {
          void giveBack(held);
        }
      };
    },
    isRefused: () => isRefused,
    onChange: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
