import type { Locator, Page } from '@playwright/test';
import { fingerOn } from './fingers';
import { expect, test } from './fixtures';
import { scrollByApp, scrollByHand, scrolledTo } from './scrolling';
import { seedResults } from './seedDatabase';

// Design I6-D2 (E-115): the head leaves the view while reading down and comes back on scrolling
// up, with the filter and, on a wide screen, with the tabs in its row.

const TABLE = { name: 'Freitagsrunde', members: ['Anna', 'Ben'] };
const GROUP = '/#/verwaltung/gruppen/00000000-0000-4000-8000-000000000101';
// From 1000 px on the tabs share the row of the head.
const WIDE_PX = 1000;

// Long enough on every device, also with the filter "Uno".
const RESULTS = Array.from({ length: 60 }, (_, index) => ({
  date: `2026-${String(4 + Math.floor(index / 28)).padStart(2, '0')}-${String((index % 28) + 1).padStart(2, '0')}`,
  game: index % 2 === 0 ? 'Uno' : 'Skyjo',
  winners: ['Anna'],
}));

type Parts = { back: Locator; name: Locator; plus: Locator; filter: Locator; tab: Locator };

async function openResults(page: Page): Promise<Parts> {
  await seedResults(page, TABLE, RESULTS);
  await page.goto(`${GROUP}?reiter=ergebnisse`);
  await expect(page.getByRole('link', { name: /Uno|Skyjo/ })).toHaveCount(60);
  return {
    back: page.getByRole('button', { name: 'Zurück' }),
    name: page.getByRole('heading', { level: 1, name: 'Freitagsrunde' }),
    plus: page.getByRole('link', { name: 'Ergebnis eintragen' }),
    filter: page.getByRole('radio', { name: /^Alle/ }),
    tab: page.getByRole('tab', { name: 'Statistik' }),
  };
}

// Half of a part would count as in view, too; not exactly 1, for the title is scaled and rounded.
async function expectAllThere(...parts: readonly Locator[]): Promise<void> {
  for (const part of parts) await expect(part).toBeInViewport({ ratio: 0.99 });
}

async function expectGone(...parts: readonly Locator[]): Promise<void> {
  for (const part of parts) await expect(part).not.toBeInViewport();
}

const topOf = async (part: Locator): Promise<number> => (await part.boundingBox())?.y ?? Number.NaN;

async function endOf(part: Locator): Promise<number> {
  const box = await part.boundingBox();
  return box === null ? Number.NaN : box.x + box.width;
}

async function gapBetween(left: Locator, right: Locator): Promise<number> {
  return ((await right.boundingBox())?.x ?? Number.NaN) - (await endOf(left));
}

test.describe('E-115 the head comes back on scrolling up', () => {
  test('gone while reading, back with the filter on scrolling up, at its place at the top', async ({
    page,
  }) => {
    const { back, name, plus, filter, tab } = await openResults(page);
    const places = [await topOf(back), await topOf(filter), await topOf(tab)];

    await scrollByHand(page, 900);
    await expectGone(back, name, plus, filter, tab);

    await scrollByHand(page, -200);
    await expectAllThere(back, name, plus, filter);
    // Design A3: the tabs stay at the top of the page; on a wide screen see below.
    if ((page.viewportSize()?.width ?? 0) < WIDE_PX) await expectGone(tab);

    await scrollByHand(page, 300);
    await expectGone(back, filter);

    await scrollByHand(page, -1200);
    expect(await scrolledTo(page)).toBe(0);
    await expect
      .poll(async () => [await topOf(back), await topOf(filter), await topOf(tab)])
      .toEqual(places);
  });

  test('follows a small movement and settles where it is closer to', async ({ page }) => {
    const { back } = await openResults(page);
    await scrollByHand(page, 900);

    await scrollByHand(page, -40);
    await expectGone(back);
    // Longer than the rest after which it settles: a bit of it does not stay in view.
    await expect.poll(() => topOf(page.getByRole('radio', { name: /^Alle/ }))).toBeLessThan(-40);

    await scrollByHand(page, -100);
    await expectAllThere(back);
    await expect.poll(() => topOf(back)).toBe(8);
  });

  test('stays away when the app moves the page itself', async ({ page }) => {
    const { back, filter } = await openResults(page);
    await scrollByHand(page, 1200);
    await expectGone(back);
    // Beyond the glide after the last turn of the wheel.
    await page.waitForTimeout(400);

    await scrollByApp(page, -500);
    await page.waitForTimeout(300);
    await expectGone(back, filter);
  });

  test('comes into view for the focus of the keyboard', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'the tab key of WebKit skips buttons and links');
    const { back, filter } = await openResults(page);
    await scrollByHand(page, 900);
    await expectGone(back, filter);

    await filter.focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(filter).toBeFocused();
    await expectAllThere(back, filter);
  });

  test('a head with only a title stays away', async ({ page }) => {
    await page.setViewportSize({ width: page.viewportSize()?.width ?? 0, height: 520 });
    await page.goto('/#/einstellungen');
    const title = page.getByRole('heading', { level: 1, name: 'Einstellungen' });
    await expect(title).toBeInViewport();
    await scrollByHand(page, 400);
    test.skip((await scrolledTo(page)) < 80, 'the page is not long enough on this device');
    await expectGone(title);

    await scrollByHand(page, -30);
    await page.waitForTimeout(300);
    await expectGone(title);
  });

  test('real finger: the head hangs on it and does not settle before it is lifted', async ({
    page,
    browserName,
    isMobile,
  }) => {
    test.skip(
      browserName !== 'chromium' || !isMobile,
      'touches through the Chrome DevTools Protocol',
    );
    const { back } = await openResults(page);
    const finger = await fingerOn(page);
    const x = 200;
    const drag = async (from: number, to: number): Promise<void> => {
      for (let step = 1; step <= 10; step += 1) {
        await finger('touchMove', x, from + ((to - from) * step) / 10);
      }
    };
    await finger('touchStart', x, 600);
    await drag(600, 100);
    await finger('touchEnd');
    await finger('touchStart', x, 500);
    await drag(500, 100);
    await finger('touchEnd');
    await expectGone(back);
    await page.waitForTimeout(400);

    await finger('touchStart', x, 200);
    await drag(200, 295);
    await page.waitForTimeout(400);
    const held = await topOf(back);
    expect(held).toBeGreaterThan(-60);
    expect(held).toBeLessThan(8);
    await finger('touchEnd');
    await expect.poll(() => topOf(back)).toBe(8);
  });
});

test.describe('E-115 on a wide screen (design P1)', () => {
  test.use({ viewport: { width: 1180, height: 820 } });

  test('the tabs come back in the row of the head, between name and plus', async ({ page }) => {
    const { back, name, plus, filter, tab } = await openResults(page);
    const first = page.getByRole('tab', { name: 'Am Tisch' });
    await scrollByHand(page, 900);
    await expectGone(back, name, plus, filter, tab);

    await scrollByHand(page, -200);
    await expectAllThere(back, name, plus, filter, first, tab);
    expect(Math.abs((await topOf(tab)) - (await topOf(back)))).toBeLessThan(6);
    await expect.poll(() => gapBetween(tab, plus)).toBeGreaterThanOrEqual(0);
    expect(await gapBetween(name, first)).toBeGreaterThanOrEqual(0);

    // At the top they lie below the head again, over the whole width of their column.
    await scrollByHand(page, -1200);
    await expect.poll(() => topOf(tab)).toBeGreaterThan((await topOf(back)) + 44);
    await expect.poll(async () => Math.abs((await endOf(tab)) - (await endOf(plus)))).toBe(0);
  });

  test('another tab from far down begins right below the row', async ({ page }) => {
    const { back, tab } = await openResults(page);
    await scrollByHand(page, 1200);
    await scrollByHand(page, -200);
    await expectAllThere(back, tab);

    await tab.click();
    await expect(tab).toHaveAttribute('aria-selected', 'true');
    const podium = page.getByRole('radio', { name: 'Siege' }).first();
    await expect(podium).toBeInViewport();
    await expectAllThere(back, tab);
    expect(await topOf(podium)).toBeGreaterThan((await topOf(tab)) + 40);
    expect(await scrolledTo(page)).toBeLessThan(200);
  });
});

test.describe('E-115 with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the head comes back all the same', async ({ page }) => {
    const { back, filter } = await openResults(page);
    await scrollByHand(page, 900);
    await expectGone(back, filter);
    await scrollByHand(page, -100);
    await expectAllThere(back, filter);
  });
});
