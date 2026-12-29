import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

// A low window: the unfolded design is taller than what is left of the page, on every device.
const LOW = { width: 402, height: 520 };

async function openSettings(page: Page): Promise<void> {
  await page.setViewportSize(LOW);
  await page.goto('/#/einstellungen');
  await expect(page.getByRole('button', { name: /^Design/u })).toBeVisible();
}

test.describe('K-57, K-58 the page moves calmly when something opens or closes', () => {
  test('K-58: the page stands still as soon as a finger touches it', async ({ page }) => {
    await openSettings(page);
    // In the page itself: the touch comes within the frame in which the page glides, however slow
    // the machine is.
    const places = await page.evaluate(async () => {
      const view = document.querySelector('main')?.parentElement;
      const row = [...document.querySelectorAll('button')].find((button) =>
        button.textContent.startsWith('Design'),
      );
      if (view === null || view === undefined || row === undefined) throw new Error('no page');
      const frame = (): Promise<number> => new Promise(requestAnimationFrame);
      row.click();
      while (view.scrollTop < 4) await frame();
      const tile = document.querySelector('[role="radio"]');
      // Some time after the last frame, as on a slow device: stopping must not move the page to
      // where it would be by now, or the finger lets go on something else.
      await new Promise((resolve) => setTimeout(resolve));
      const touched = view.scrollTop;
      const end = performance.now() + 50;
      while (performance.now() < end);
      tile?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      const after: number[] = [];
      for (let count = 0; count < 40; count += 1) {
        await frame();
        after.push(view.scrollTop);
      }
      return { touched, after };
    });
    expect(places.touched).toBeGreaterThan(0);
    expect(new Set(places.after)).toEqual(new Set([places.touched]));
  });

  test('K-58: the page does not glide away under a finger that came down before', async ({
    page,
  }) => {
    await openSettings(page);
    // The finger comes down on the row itself, right after it began to open its content.
    const places = await page.evaluate(async () => {
      const view = document.querySelector('main')?.parentElement;
      const row = [...document.querySelectorAll('button')].find((button) =>
        button.textContent.startsWith('Design'),
      );
      if (view === null || view === undefined || row === undefined) throw new Error('no page');
      const frame = (): Promise<number> => new Promise(requestAnimationFrame);
      row.click();
      await frame();
      row.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      const touched = view.scrollTop;
      // Open once the panel no longer cuts its content off, and then some frames for a glide.
      const panel = row.parentElement?.querySelector('[role="radiogroup"]')?.closest('[style]');
      if (!(panel instanceof HTMLElement)) throw new Error('nothing opened');
      while (panel.style.overflow !== 'visible') await frame();
      for (let count = 0; count < 30; count += 1) await frame();
      return { touched, after: view.scrollTop };
    });
    expect(places.after).toBe(places.touched);
  });

  test('K-58: untouched, the page glides until the content is in view', async ({ page }) => {
    await openSettings(page);
    const row = page.getByRole('button', { name: /^Design/u });
    await expect(row).toBeInViewport();
    await row.click();
    await expect(
      page.getByRole('radiogroup', { name: 'Akzentfarbe' }).getByRole('radio').last(),
    ).toBeInViewport({ ratio: 1 });
  });

  test('K-57: closing at the end of the page takes it up step by step', async ({ page }) => {
    await openSettings(page);
    await page.getByRole('button', { name: /^Design/u }).click();
    await expect(page.getByRole('radiogroup', { name: 'Akzentfarbe' })).toBeVisible();
    // For every frame: where the page stands, and the furthest place it still has.
    const { start, frames } = await page.evaluate(async () => {
      const view = document.querySelector('main')?.parentElement;
      const row = [...document.querySelectorAll('button')].find((button) =>
        button.textContent.startsWith('Design'),
      );
      if (view === null || view === undefined || row === undefined) throw new Error('no page');
      const frame = (): Promise<number> => new Promise(requestAnimationFrame);
      // The glide of the opening is over: the page has rested for 20 frames.
      for (let still = 0, last = -1; still < 20; last = view.scrollTop) {
        await frame();
        still = view.scrollTop === last ? still + 1 : 0;
      }
      view.scrollTop = view.scrollHeight;
      const from = view.scrollTop;
      row.click();
      const seen: { place: number; end: number }[] = [];
      while (document.querySelector('[role="radiogroup"]') !== null) {
        await frame();
        seen.push({ place: view.scrollTop, end: view.scrollHeight - view.clientHeight });
      }
      return { start: from, frames: seen };
    });
    expect(start).toBeGreaterThan(100);
    expect(frames.length).toBeGreaterThan(0);
    // Never further up than the shorter page asks for; heights are rounded.
    for (const { place, end } of frames) {
      expect(place).toBeGreaterThanOrEqual(Math.min(start, end) - 2);
    }
    expect(frames.at(-1)?.place).toBeLessThan(start - 100);
  });
});
