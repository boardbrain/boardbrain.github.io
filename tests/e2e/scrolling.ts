import type { Page } from '@playwright/test';

/**
 * Scrolls the page as a person does, in small steps: only then the head comes back (design I6-D2).
 * The wheel is a made-up event, because Playwright cannot turn it in WebKit on a phone or tablet;
 * the app only asks whether it moved, the page is scrolled beside it. It turns by nothing, since
 * WebKit scrolls by itself for a made-up wheel, too. It turns with every step the app hears of,
 * however long the browser took to draw it (WebKit without a graphics card: over 200 ms). For the
 * same reason a finger rests on the page meanwhile: between two slow frames the head would take the
 * hand for gone and settle. Negative scrolls up.
 */
export async function scrollByHand(page: Page, distance: number): Promise<void> {
  await page.evaluate(async (all) => {
    const view = document.querySelector('main')?.parentElement;
    if (view === null || view === undefined) throw new Error('no page');
    const turn = (): void => {
      view.dispatchEvent(new WheelEvent('wheel'));
    };
    // Made up like the wheel (WebKit on a computer knows no `TouchEvent`); the app only counts.
    const touch = (type: 'touchstart' | 'touchend', fingers: number): void => {
      view.dispatchEvent(Object.assign(new Event(type), { touches: { length: fingers } }));
    };
    view.addEventListener('scroll', turn, { capture: true });
    touch('touchstart', 1);
    const steps = Math.max(1, Math.ceil(Math.abs(all) / 40));
    for (let step = 0; step < steps; step += 1) {
      turn();
      view.scrollTop += all / steps;
      await new Promise((resolve) => {
        requestAnimationFrame(resolve);
      });
    }
    touch('touchend', 0);
    view.removeEventListener('scroll', turn, { capture: true });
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
