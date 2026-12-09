import type { Page } from '@playwright/test';

/** A step of a real touch. */
export type TouchType = 'touchStart' | 'touchMove' | 'touchEnd';

/**
 * Real touches through the Chrome DevTools Protocol, Chromium only: Playwright's own touch only
 * taps (design I4-B Z1, holding and dragging over rows).
 */
export async function fingerOn(
  page: Page,
): Promise<(type: TouchType, x?: number, y?: number) => Promise<void>> {
  const cdp = await page.context().newCDPSession(page);
  return async (type, x = 0, y = 0) => {
    await cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    });
  };
}
