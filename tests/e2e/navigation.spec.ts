import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

async function overflow(page: Page): Promise<{ horizontal: number; vertical: number }> {
  return page.evaluate(() => ({
    horizontal: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    vertical: document.documentElement.scrollHeight - document.documentElement.clientHeight,
  }));
}

// Same breakpoint as useIsPhone: below the width of a small tablet.
function isPhone(page: Page): boolean {
  return (page.viewportSize()?.width ?? 0) < 600;
}

/** Upper edge of the five cards of the main navigation. */
async function cardTops(page: Page): Promise<number[]> {
  const cards = page.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('link');
  await expect(cards).toHaveCount(5);
  return cards.evaluateAll((all) => all.map((card) => card.getBoundingClientRect().top));
}

test.describe('Architecture 13.1 app frame and navigation (design D-3)', () => {
  test('the start address shows the start view with the cards', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1, name: 'Start' })).toBeAttached();
    await expect(page.getByRole('link', { name: /^Personen: / })).toBeVisible();
    await expect(page.getByRole('link', { name: /^Tische: / })).toBeVisible();
    await expect(page.getByRole('link', { name: /^Spiele: / })).toBeVisible();
  });

  test('an unknown address leads to the start view', async ({ page }) => {
    await page.goto('/#/gibt-es-nicht');

    await expect(page).toHaveURL(/#\/$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Start' })).toBeAttached();
  });

  test('back leads to where the person came from', async ({ page }) => {
    await page.goto('/');
    const navigation = page.getByRole('navigation', { name: 'Hauptnavigation' });

    await page.getByRole('link', { name: /^Personen: / }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Personen' })).toBeVisible();
    await expect(navigation.getByRole('link', { name: 'Verwaltung' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await page.getByRole('button', { name: 'Zurück' }).click();
    await expect(page.getByRole('navigation', { name: 'Karten' })).toBeVisible();

    await navigation.getByRole('link', { name: 'Verwaltung' }).click();
    await page.getByRole('link', { name: /^Tische: / }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Tische' })).toBeVisible();
    await page.getByRole('button', { name: 'Zurück' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Verwaltung' })).toBeVisible();

    await page.getByRole('link', { name: /^Spiele: / }).click();
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1, name: 'Verwaltung' })).toBeVisible();

    await navigation.getByRole('link', { name: 'Start' }).click();
    await expect(page.getByRole('navigation', { name: 'Karten' })).toBeVisible();
  });

  test('back on a directly opened page leads to the management overview', async ({ page }) => {
    await page.goto('/#/verwaltung/spiele');

    await page.getByRole('button', { name: 'Zurück' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Verwaltung' })).toBeVisible();
  });

  test('design D-3: the start view fits the screen without scrolling', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: /^Spiele: / })).toBeVisible();

    expect(await overflow(page)).toEqual({ horizontal: 0, vertical: 0 });
    const cards = page.getByRole('navigation', { name: 'Karten' });
    const hand = page.getByRole('navigation', { name: 'Hauptnavigation' });
    const cardsBox = await cards.boundingBox();
    const handBox = await hand.boundingBox();
    expect(cardsBox).not.toBeNull();
    expect(handBox).not.toBeNull();
    // The fan sits above the card hand.
    expect((cardsBox?.y ?? 0) + (cardsBox?.height ?? 0)).toBeLessThanOrEqual(handBox?.y ?? 0);
  });

  test('design K-3: off the start view the hand folds, a tap leads straight on, holding fans it out', async ({
    page,
  }) => {
    test.skip(!isPhone(page), 'the hand folds only on phones');
    await page.goto('/');
    const navigation = page.getByRole('navigation', { name: 'Hauptnavigation' });
    await expect(navigation).toHaveAttribute('data-state', 'fanned');

    await navigation.getByRole('link', { name: 'Verwaltung' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Verwaltung' })).toBeVisible();
    await expect(navigation).toHaveAttribute('data-state', 'folded');

    // Hold the small Start card 12 px above the bottom edge: that point is on the card while it
    // is still folding in and afterwards. The page stays, the whole hand fans out.
    const start = navigation.getByRole('link', { name: 'Start' });
    const box = await start.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(
      (box?.x ?? 0) + (box?.width ?? 0) / 2,
      (page.viewportSize()?.height ?? 0) - 12,
    );
    await page.mouse.down();
    await page.waitForTimeout(700);
    await page.mouse.up();
    await expect(navigation).toHaveAttribute('data-state', 'open');
    await expect(page.getByRole('heading', { level: 1, name: 'Verwaltung' })).toBeVisible();

    await page
      .getByRole('button', { name: 'Navigation schließen' })
      .click({ position: { x: 20, y: 200 } });
    await expect(navigation).toHaveAttribute('data-state', 'folded');

    await start.click();
    await expect(page.getByRole('navigation', { name: 'Karten' })).toBeVisible();
    await expect(navigation).toHaveAttribute('data-state', 'fanned');
  });

  test('design K-3: on tablets the hand stays fanned out, also on sub-pages', async ({ page }) => {
    test.skip(isPhone(page), 'phones fold the hand');
    await page.goto('/#/verwaltung/personen');
    await expect(page.getByRole('heading', { level: 1, name: 'Personen' })).toBeVisible();

    await expect(page.getByRole('navigation', { name: 'Hauptnavigation' })).toHaveAttribute(
      'data-state',
      'fanned',
    );
  });

  // Each page is opened afresh: after a change of page the cards still glide to their places.
  for (const [name, path, active] of [
    ['the start view', '/', 0],
    ['Personen', '/#/verwaltung/personen', 1],
  ] as const) {
    test(`K-55: on tablets no outer card stands out above the middle one, every name is visible: ${name}`, async ({
      page,
    }) => {
      test.skip(isPhone(page), 'on phones the edge of the screen cuts off the outer cards');
      await page.goto(path);
      const tops = await cardTops(page);
      const middle = tops[2] ?? 0;

      // The boxes ignore the rounded corners, so the neighbours count about 1 px higher. The
      // active card is lifted on purpose (next test).
      for (const [index, top] of tops.entries()) {
        if (index !== active) expect(top).toBeGreaterThan(middle - 2);
      }
      expect(tops[4]).toBeGreaterThan(middle + 2);
      const hand = page.getByRole('navigation', { name: 'Hauptnavigation' });
      for (const card of ['Start', 'Verwaltung', 'Statistik', 'Daten', 'Einstellungen']) {
        await expect(hand.getByText(card, { exact: true })).toBeInViewport({ ratio: 1 });
      }
    });
  }

  test('K-55: the active card of the fanned hand is lifted on tablets, not on phones', async ({
    page,
  }) => {
    await page.goto('/');
    // The first and the last card are the same but for the lift of 6 px.
    const [start = 0, , , , settings = 0] = await cardTops(page);

    expect(Math.round(settings - start)).toBe(isPhone(page) ? 0 : 6);
  });

  test('NFA-GB-04: a pressed card of the fanned hand rises (I6-D)', async ({ page }) => {
    await page.goto('/');
    const hand = page.getByRole('navigation', { name: 'Hauptnavigation' });
    await expect(hand).toHaveAttribute('data-state', 'fanned');
    const card = hand.getByRole('link', { name: 'Statistik' });
    const top = async (): Promise<number> => (await card.boundingBox())?.y ?? 0;
    await expect.poll(async () => (await top()) > 0).toBe(true);
    const rest = await top();
    const box = await card.boundingBox();

    await page.mouse.move((box?.x ?? 0) + (box?.width ?? 0) / 2, rest + 40);
    await expect.poll(async () => Math.round(rest - (await top()))).toBe(6);
    await page.mouse.down();
    await expect.poll(async () => Math.round(rest - (await top()))).toBe(8);
    // Moved away before release: the card goes back and the page stays.
    await page.mouse.move(5, 5);
    await page.mouse.up();
    await expect.poll(async () => Math.round(rest - (await top()))).toBe(0);
    await expect(hand).toHaveAttribute('data-state', 'fanned');
  });

  for (const [path, heading] of [
    ['/#/verwaltung', 'Verwaltung'],
    ['/#/verwaltung/personen', 'Personen'],
    ['/#/verwaltung/spiele', 'Spiele'],
  ] as const) {
    test(`NFA-PL-04: ${heading} fits the screen without horizontal scrolling`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();

      expect((await overflow(page)).horizontal).toBeLessThanOrEqual(0);
    });
  }
});

test.describe('design I6-D S1: the change of page', () => {
  test.use({ isLeavingPageShown: true });

  // Clicks a control of the main navigation or a tab and watches every frame for 0.6 s, or longer
  // until the page left is gone: how visible the more visible one of both pages is, and whether the
  // page left is still there. WebKit on GitHub now and then draws only two frames in a second (K-30);
  // a page that never goes ends the watch after 8 s and is still there in the last frame.
  function framesAfterClick(
    page: Page,
    name: string,
  ): Promise<{ visible: number; isLeaving: boolean }[]> {
    return page.evaluate(async (wanted) => {
      const control = Array.from(
        document.querySelectorAll<HTMLElement>('nav a, [role="tab"]'),
      ).find((element) => element.textContent.trim() === wanted);
      const opacityOf = (main: Element | null): number =>
        main?.parentElement ? Number(getComputedStyle(main.parentElement).opacity) : 0;
      const seen: { visible: number; isLeaving: boolean }[] = [];
      const start = performance.now();
      control?.click();
      const isWatching = (): boolean => {
        const elapsed = performance.now() - start;
        return elapsed < 600 || (seen.at(-1)?.isLeaving === true && elapsed < 8000);
      };
      while (isWatching()) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        const left = document.querySelector('[data-page="leaving"] > main');
        const shown = document.querySelector('div:not([data-page]) > main');
        seen.push({
          visible: Math.max(opacityOf(left), opacityOf(shown)),
          isLeaving: left !== null,
        });
      }
      return seen;
    }, name);
  }

  test('a page dissolves into the next, another tab does not', async ({ page }) => {
    await page.goto('/#/verwaltung');
    await expect(page.getByRole('heading', { level: 1, name: 'Verwaltung' })).toBeVisible();

    const newPage = await framesAfterClick(page, 'Daten');
    await expect(page.getByRole('heading', { level: 1, name: 'Daten' })).toBeVisible();
    expect(newPage.some((frame) => frame.isLeaving)).toBe(true);
    expect(newPage.at(-1)?.isLeaving).toBe(false);
    // The screen is never empty, not even half: that would flicker.
    expect(Math.min(...newPage.map((frame) => frame.visible))).toBe(1);

    const newTab = await framesAfterClick(page, 'Sicherung');
    await expect(page.getByRole('tab', { name: 'Sicherung' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(newTab.some((frame) => frame.isLeaving)).toBe(false);
  });

  test('a new page can be used at once, while the old one still fades away', async ({ page }) => {
    await page.goto('/#/verwaltung');
    await page.getByRole('link', { name: /^Spiele: / }).click();
    await page.getByRole('button', { name: 'Zurück' }).click();
    await page.getByRole('link', { name: /^Personen: / }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Personen' })).toBeVisible();
  });
});

test.describe('NFA-PL-04 phones in landscape', () => {
  test.use({ viewport: { width: 844, height: 390 } });

  test('show only the hint to turn the phone', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByText('Bitte das Handy hochkant drehen')).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Hauptnavigation' })).toBeHidden();
  });
});
