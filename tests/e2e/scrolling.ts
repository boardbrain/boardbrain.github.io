import type { Page } from '@playwright/test';

/**
 * Scrolls the page as a person does, in small steps: only then the head comes back (design I6-D2).
 * The wheel is a made-up event, because Playwright cannot turn it in WebKit on a phone or tablet;
 * the app only asks whether it moved, the page is scrolled beside it. It turns by nothing, since
 * WebKit scrolls by itself for a made-up wheel, too. Negative scrolls up.
 */
export async function scrollByHand(page: Page, distance: number): Promise<void> {
  await page.evaluate(async (all) => {
    const view = document.querySelector('main')?.parentElement;
    if (view === null || view === undefined) throw new Error('no page');
    const steps = Math.max(1, Math.ceil(Math.abs(all) / 40));
    for (let step = 0; step < steps; step += 1) {
      view.dispatchEvent(new WheelEvent('wheel'));
      view.scrollTop += all / steps;
      await new Promise((resolve) => {
        requestAnimationFrame(resolve);
      });
    }
  }, distance);
}

/** Moves the page as the app does it itself, without a finger or wheel. */
export async function scrollByApp(page: Page, distance: number): Promise<void> {
  await page.evaluate((all) => {
    const view = document.querySelector('main')?.parentElement;
    if (view === null || view === undefined) throw new Error('no page');
    view.scrollTop += all;
  }, distance);
}

/** How far the page is scrolled. */
export async function scrolledTo(page: Page): Promise<number> {
  return page.evaluate(() => document.querySelector('main')?.parentElement?.scrollTop ?? 0);
}
