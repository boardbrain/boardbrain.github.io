import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { seedResults } from './seedDatabase';

// K-24: WebKit looks for a fixed element 4 px below the middle of the top edge to colour the
// status bar of an installed app; without one, iPadOS and iOS 26 blur the top of the app. The
// strip is pure decoration without a role, so the tests find it by its class.
const STRIP = '.statusBarStrip';

// The element at the point WebKit tests, counting the strip although taps pass through it.
async function elementAtTopEdge(page: Page): Promise<string> {
  return page.evaluate((selector) => {
    const strip = document.querySelector<HTMLElement>(selector);
    if (strip === null) return 'no strip';
    strip.style.pointerEvents = 'auto';
    const found = document.elementFromPoint(innerWidth / 2, 4);
    strip.style.pointerEvents = '';
    if (found === strip) return 'strip';
    return found === null ? 'nothing' : found.className || found.tagName;
  }, STRIP);
}

// The top of the screen with and without the strip: it must not paint anything.
async function expectStripPaintsNothing(page: Page): Promise<void> {
  const clip = { x: 0, y: 0, width: page.viewportSize()?.width ?? 0, height: 24 };
  const withStrip = await page.screenshot({ clip, animations: 'disabled' });
  await page.locator(STRIP).evaluate((strip) => {
    strip.style.display = 'none';
  });
  const withoutStrip = await page.screenshot({ clip, animations: 'disabled' });
  await page.locator(STRIP).evaluate((strip) => {
    strip.style.display = '';
  });
  expect(withStrip.equals(withoutStrip)).toBe(true);
}

test.describe('K-24 status bar on iPadOS and iOS', () => {
  test('the installed app asks for the default status bar, not a translucent one', async ({
    page,
  }) => {
    await page.goto('/');
    const style = page.locator('meta[name="apple-mobile-web-app-status-bar-style"]');
    await expect(style).toHaveAttribute('content', 'default');
  });

  test('WebKit finds the strip at the top: opaque in the surface colour, as wide as the screen', async ({
    page,
  }) => {
    await page.goto('/');
    // The logo reaches into the part compared below and shows only once the start has loaded; the
    // heading is there before (27.12.2026: it appeared between the two pictures).
    await expect(
      page.getByRole('button', { name: 'Logo von BoardBrain', exact: true }),
    ).toBeVisible();

    const box = await page.locator(STRIP).boundingBox();
    const width = page.viewportSize()?.width ?? 0;
    expect(box).toEqual({ x: 0, y: 0, width, height: 16 });

    const colours = await page.locator(STRIP).evaluate((strip) => {
      const probe = document.createElement('div');
      probe.style.backgroundColor = 'var(--color-surface)';
      document.body.append(probe);
      const surface = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return { strip: getComputedStyle(strip).backgroundColor, surface };
    });
    expect(colours.strip).toBe(colours.surface);
    expect(colours.strip).toMatch(/^rgb\(/);

    expect(await elementAtTopEdge(page)).toBe('strip');
    await expectStripPaintsNothing(page);
  });

  test('a long view scrolls visibly beneath the strip and taps pass through it', async ({
    page,
  }) => {
    const results = Array.from({ length: 30 }, (_, index) => ({
      date: `2026-10-${String(index + 1).padStart(2, '0')}`,
      game: `Spiel ${String(index + 1).padStart(2, '0')}`,
      winners: ['Anna'],
    }));
    await seedResults(page, { name: 'Freitagsrunde', members: ['Anna', 'Ben'] }, results);
    await page.getByRole('link', { name: 'Partie' }).click();
    const game = page.getByRole('link', { name: 'Spiel 15' });
    await game.scrollIntoViewIfNeeded();
    // The view scrolls until the link lies right at the top edge, under the strip.
    await game.evaluate((link) => {
      let view = link.parentElement;
      while (view !== null && getComputedStyle(view).overflowY !== 'auto') {
        view = view.parentElement;
      }
      view?.scrollBy(0, link.getBoundingClientRect().top - 2);
    });
    await expect.poll(async () => (await game.boundingBox())?.y ?? 99).toBeLessThan(8);

    expect(await elementAtTopEdge(page)).toBe('strip');
    await expectStripPaintsNothing(page);

    const box = await game.boundingBox();
    await page.mouse.click((box?.x ?? 0) + 40, 6);
    await expect(page.getByRole('heading', { name: 'Ergebnis eintragen' })).toBeVisible();
  });

  test('a dialog above the app covers the strip and colours the bar itself', async ({ page }) => {
    await seedResults(page, { name: 'Freitagsrunde', members: ['Anna', 'Ben'] }, []);
    await page.goto('/#/verwaltung/gruppen');
    await page.getByRole('button', { name: 'Neuer Tisch' }).first().click();
    await expect(page.getByRole('dialog', { name: 'Neuer Tisch' })).toBeVisible();

    expect(await elementAtTopEdge(page)).not.toBe('strip');
  });
});
