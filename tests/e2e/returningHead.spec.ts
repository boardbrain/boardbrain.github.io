import type { Locator, Page } from '@playwright/test';
import { fingerOn } from './fingers';
import { expect, test } from './fixtures';
import { scrollByApp, scrollByHand, scrolledTo } from './scrolling';
import { seedDatabase, seedResults } from './seedDatabase';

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

/** Clicks and returns how far the last card moved with every frame drawn until the page rests. */
async function wayOfLastCard(page: Page, button: Locator): Promise<number[]> {
  const steps = page.evaluate(async () => {
    const card = [...document.querySelectorAll('main li')].at(-1);
    if (card === undefined) return [];
    const topNow = (): number => card.getBoundingClientRect().top;
    await new Promise((resolve) => {
      addEventListener('click', resolve, { capture: true, once: true });
    });
    const way: number[] = [];
    let last = topNow();
    let still = 0;
    while (still < 12) {
      await new Promise((resolve) => {
        requestAnimationFrame(() => setTimeout(resolve));
      });
      const top = topNow();
      still = top === last ? still + 1 : 0;
      if (top !== last) way.push(top - last);
      last = top;
    }
    return way;
  });
  await tapInHead(page, button);
  return steps;
}

/** Waits until the head has come back with a control and settled. */
async function expectSettled(button: Locator): Promise<void> {
  await expectAllThere(button);
  let last = Number.NaN;
  await expect
    .poll(async () => {
      const before = last;
      last = await topOf(button);
      return last === before;
    })
    .toBe(true);
}

/**
 * Taps a control of the head by its place, as a finger does. The click of Playwright first tries
 * to scroll it below the room kept free for the head, in WebKit by some hundred pixels.
 */
async function tapInHead(page: Page, button: Locator): Promise<void> {
  await expectSettled(button);
  const box = await button.boundingBox();
  if (box === null) throw new Error('no button');
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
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

  test('the filter begins the new list right below it', async ({ page }) => {
    const { back } = await openResults(page);
    await scrollByHand(page, 1500);
    await scrollByHand(page, -200);
    const uno = page.getByRole('radio', { name: /^Uno/ });
    await tapInHead(page, uno);
    await expect(page.getByRole('link', { name: /Skyjo/ })).toHaveCount(0);
    await expectAllThere(back, uno);
    // The newest result, not one from the middle of the list.
    const first = page.getByRole('link', { name: /Uno/ }).first();
    await expect(first).toBeInViewport({ ratio: 0.99 });
    expect(await topOf(first)).toBeGreaterThan((await topOf(uno)) + 40);
  });

  for (const [control, role, name] of [
    ['Personen suchen', 'searchbox', 'Person suchen'],
    ['Neue Person', 'textbox', 'Name'],
  ] as const) {
    test(`"${control}" glides up to its field, always in one direction`, async ({
      page,
      browserName,
    }) => {
      const members = Array.from({ length: 60 }, (_, index) => `Person ${String(index + 10)}`);
      await seedDatabase(
        page,
        [0, 12, 24, 36, 48].map((from) => ({
          name: `Tisch ${String(from)}`,
          members: members.slice(from, from + 12),
        })),
      );
      await page.goto('/#/verwaltung/personen');
      await expect(page.getByRole('link', { name: /^Person/ })).toHaveCount(60);
      // The one in the head: a second plus is the last card of the page.
      const button = page.getByRole('button', { name: control }).first();
      const field = page.getByRole(role, { name, exact: true });

      await scrollByApp(page, 700);
      await scrollByHand(page, -150);
      const way = await wayOfLastCard(page, button);
      await expect(field).toBeFocused();
      await expect(field).toBeInViewport({ ratio: 0.99 });
      expect(await scrolledTo(page)).toBe(0);
      expect(
        way.filter((step) => step < -1),
        'never back',
      ).toEqual([]);
      // WebKit without a graphics card draws only one or two frames in this time.
      if (browserName === 'chromium') expect(way.length, 'not at once').toBeGreaterThan(2);

      // Open but far away, the same button leads back to it.
      await scrollByApp(page, 700);
      await scrollByHand(page, -150);
      await tapInHead(page, button);
      await expect.poll(() => scrolledTo(page)).toBe(0);
      await expect(field).toBeFocused();
    });
  }

  test('sorting glides up to where the new order begins, the head stays', async ({
    page,
    browserName,
  }) => {
    const games = Array.from({ length: 40 }, (_, index) => ({
      date: `2026-${String(4 + Math.floor(index / 28)).padStart(2, '0')}-${String((index % 28) + 1).padStart(2, '0')}`,
      game: `Spiel ${String(index + 10)}`,
      winners: ['Anna'],
    }));
    await seedResults(page, TABLE, games);
    await page.goto('/#/partie/neu');
    const cards = page.locator('main li').filter({ hasText: /Spiel \d/ });
    await expect(cards).toHaveCount(40);
    await scrollByApp(page, 700);
    await scrollByHand(page, -150);
    const sort = page.getByRole('button', { name: /^Sortiert nach/ });
    await expectSettled(sort);

    const start = await scrolledTo(page);
    const seen = page.evaluate(async () => {
      const head = document.querySelector('main h1');
      const view = document.querySelector('main')?.parentElement;
      const drawn: { place: number; head: number }[] = [];
      await new Promise((resolve) => {
        addEventListener('click', resolve, { capture: true, once: true });
      });
      while ((view?.scrollTop ?? 0) > 0) {
        // The place at the frame itself: after a slow one the next step of the glide may come first.
        const place = await new Promise<number>((resolve) => {
          requestAnimationFrame(() => {
            const now = view?.scrollTop ?? Number.NaN;
            setTimeout(() => {
              resolve(now);
            });
          });
        });
        drawn.push({ place, head: head?.getBoundingClientRect().top ?? Number.NaN });
      }
      return drawn;
    });
    await tapInHead(page, sort);
    const drawn = await seen;
    // WebKit goes to the top by itself when the cards change their places; then the first frame of
    // the new order would already be there. This holds however slowly the browser draws.
    expect(drawn[0]?.place, 'not at once').toBeGreaterThan(0);
    // WebKit without a graphics card may need longer for one frame than the whole glide takes
    // (25.12.2026 on GitHub: 450 of 400 ms), so only Chromium has to show the way between.
    if (browserName === 'chromium') {
      expect(
        drawn.some(({ place }) => place > 0 && place < start),
        'on the way',
      ).toBe(true);
    }
    expect(Math.min(...drawn.map(({ head }) => head))).toBeGreaterThanOrEqual(0);
    expect(await scrolledTo(page)).toBe(0);
    await expectAllThere(sort);
    await expect(cards.first()).toBeInViewport();
  });

  test('the tab key goes through the head without moving the page', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'the tab key of WebKit skips buttons and links');
    const { plus, filter } = await openResults(page);
    await scrollByHand(page, 1200);
    await scrollByHand(page, -200);
    await expectAllThere(plus, filter);
    await page.waitForTimeout(300);
    const place = await scrolledTo(page);
    await filter.focus();
    for (let step = 0; step < 3; step += 1) await page.keyboard.press('Tab');
    await page.waitForTimeout(200);
    expect(await scrolledTo(page)).toBe(place);
    await expectAllThere(plus, filter);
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
