import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createScreenKeeper, type ScreenLock, type WakeLockLike } from './screenKeeper';

class FakeLock extends EventTarget implements ScreenLock {
  released = false;

  release(): Promise<void> {
    this.released = true;
    this.dispatchEvent(new Event('release'));
    return Promise.resolve();
  }
}

// The browser: gives a lock only in the foreground and takes it back in the background.
class FakeBrowser extends EventTarget implements WakeLockLike {
  visibilityState: DocumentVisibilityState = 'visible';
  isRefusing = false;
  readonly locks: FakeLock[] = [];

  request(): Promise<ScreenLock> {
    if (this.isRefusing || this.visibilityState !== 'visible') {
      return Promise.reject(new DOMException('not now', 'NotAllowedError'));
    }
    const lock = new FakeLock();
    this.locks.push(lock);
    return Promise.resolve(lock);
  }

  get held(): number {
    return this.locks.filter((lock) => !lock.released).length;
  }

  hide(): void {
    this.visibilityState = 'hidden';
    for (const lock of this.locks) {
      if (!lock.released) {
        void lock.release();
      }
    }
    this.dispatchEvent(new Event('visibilitychange'));
  }

  show(): void {
    this.visibilityState = 'visible';
    this.dispatchEvent(new Event('visibilitychange'));
  }
}

// Lets the answers of the browser arrive.
async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe('US-NB-06 keeping the screen on (Architecture 12.5)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('AK-2, AK-3: holds one lock from "keepOn" until it is given back', async () => {
    const browser = new FakeBrowser();
    const keeper = createScreenKeeper(browser, browser);
    await settle();
    expect(browser.locks).toHaveLength(0);

    const giveBack = keeper.keepOn();
    await settle();
    expect(browser.held).toBe(1);

    giveBack();
    giveBack();
    await settle();
    expect(browser.held).toBe(0);
    expect(keeper.isRefused()).toBe(false);
  });

  it('AK-2: asks again on every return to the foreground, only while wanted', async () => {
    const browser = new FakeBrowser();
    const keeper = createScreenKeeper(browser, browser);
    const giveBack = keeper.keepOn();
    await settle();

    browser.hide();
    await settle();
    expect(browser.held).toBe(0);
    expect(keeper.isRefused()).toBe(false);
    browser.show();
    await settle();
    expect(browser.held).toBe(1);

    giveBack();
    browser.hide();
    browser.show();
    await settle();
    expect(browser.held).toBe(0);
  });

  it('AK-3: ended while the browser still decides, the lock goes back at once', async () => {
    const browser = new FakeBrowser();
    const keeper = createScreenKeeper(browser, browser);

    keeper.keepOn()();
    await settle();

    expect(browser.held).toBe(0);
  });

  it('two holders share one lock', async () => {
    const browser = new FakeBrowser();
    const keeper = createScreenKeeper(browser, browser);
    const first = keeper.keepOn();
    const second = keeper.keepOn();
    await settle();
    expect(browser.locks).toHaveLength(1);

    first();
    await settle();
    expect(browser.held).toBe(1);
    second();
    await settle();
    expect(browser.held).toBe(0);
  });

  it('AK-4: tells when the device refuses, and when it works again', async () => {
    const browser = new FakeBrowser();
    browser.isRefusing = true;
    const keeper = createScreenKeeper(browser, browser);
    const listener = vi.fn();
    const stop = keeper.onChange(listener);

    const giveBack = keeper.keepOn();
    await settle();
    expect(keeper.isRefused()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);

    browser.isRefusing = false;
    browser.show();
    await settle();
    expect(keeper.isRefused()).toBe(false);
    expect(browser.held).toBe(1);
    expect(listener).toHaveBeenCalledTimes(2);

    stop();
    giveBack();
    await settle();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('AK-4: tells when the device takes the lock back in the foreground', async () => {
    const browser = new FakeBrowser();
    const keeper = createScreenKeeper(browser, browser);
    keeper.keepOn();
    await settle();

    await browser.locks[0]?.release();

    expect(keeper.isRefused()).toBe(true);
  });

  it('AK-2: a return while the browser still answers asks once more', async () => {
    const browser = new FakeBrowser();
    const keeper = createScreenKeeper(browser, browser);
    const request = vi
      .spyOn(browser, 'request')
      .mockImplementationOnce(() => Promise.reject(new DOMException('hidden', 'NotAllowedError')));

    keeper.keepOn();
    browser.show();
    await settle();

    expect(request).toHaveBeenCalledTimes(2);
    expect(browser.held).toBe(1);
    expect(keeper.isRefused()).toBe(false);
  });

  it('AK-4: without the interface it says so and does nothing', async () => {
    const keeper = createScreenKeeper(undefined, new FakeBrowser());

    const giveBack = keeper.keepOn();
    await settle();
    giveBack();

    expect(keeper.isSupported).toBe(false);
    expect(keeper.isRefused()).toBe(false);
  });
});
