import { expect, test } from './fixtures';
import { markDataLossNoticeSeen, seedDatabase } from './seedDatabase';

const TABLE = { name: 'Freitagsrunde', members: ['Anna', 'Ben'] };
const HINT = 'Warum ein Backup?';

test.describe('K-40 the start is complete in its first frame', () => {
  test('coming back over the navigation, the hint and the cards are there at once', async ({
    page,
  }) => {
    await seedDatabase(page, [TABLE]);
    await markDataLossNoticeSeen(page, false);
    const navigation = page.getByRole('navigation', { name: 'Hauptnavigation' });
    await expect(page.getByRole('button', { name: HINT })).toBeVisible();
    await navigation.getByRole('link', { name: 'Verwaltung' }).click();
    await expect(page.getByRole('heading', { name: 'Verwaltung', level: 1 })).toBeVisible();

    // Every change of the page and every frame until the start has settled: once its heading is
    // there, the hint and all three cards must be there as well.
    await page.evaluate((hint) => {
      const frames: string[] = [];
      const isStart = (): boolean =>
        [...document.querySelectorAll('h1')].some((heading) => heading.textContent === 'Start');
      const look = (): void => {
        if (!isStart()) {
          return;
        }
        const hasHint = [...document.querySelectorAll('button')].some(
          (button) => button.textContent.includes(hint) && button.closest('[inert]') === null,
        );
        const cards = document.querySelectorAll('nav[aria-labelledby] a').length;
        frames.push(`${hasHint ? 'hint' : 'no hint'}, ${String(cards)} cards`);
      };
      new MutationObserver(look).observe(document.body, { childList: true, subtree: true });
      // 60 frames after the start first showed: it has long settled by then.
      let framesLeft = 60;
      const everyFrame = (): void => {
        look();
        framesLeft -= isStart() ? 1 : 0;
        if (framesLeft > 0) {
          requestAnimationFrame(everyFrame);
        } else {
          Object.assign(window, { startFrames: frames });
        }
      };
      requestAnimationFrame(everyFrame);
    }, HINT);
    await navigation.getByRole('link', { name: 'Start' }).click();

    await page.waitForFunction(() => 'startFrames' in window);
    const seen = await page.evaluate(() =>
      'startFrames' in window && Array.isArray(window.startFrames)
        ? [...new Set(window.startFrames.map(String))]
        : [],
    );
    expect(seen).toEqual(['hint, 3 cards']);
  });

  test('opening the app, the logo never shows bare before the hint lies over it', async ({
    page,
  }) => {
    await seedDatabase(page, [TABLE]);
    await markDataLossNoticeSeen(page, false);
    await page.addInitScript((hint) => {
      const frames: string[] = [];
      const look = (): void => {
        const logo = [...document.querySelectorAll('p')].find(
          (text) => text.textContent === 'BoardBrain',
        );
        if (logo === undefined || getComputedStyle(logo).visibility !== 'visible') {
          return;
        }
        const hasHint = [...document.querySelectorAll('button')].some((button) =>
          button.textContent.includes(hint),
        );
        frames.push(hasHint ? 'logo with hint' : 'logo bare');
      };
      let framesLeft = 120;
      const everyFrame = (): void => {
        look();
        framesLeft -= 1;
        if (framesLeft > 0) {
          requestAnimationFrame(everyFrame);
        } else {
          Object.assign(window, { logoFrames: frames });
        }
      };
      requestAnimationFrame(everyFrame);
    }, HINT);
    await page.reload();

    await page.waitForFunction(() => 'logoFrames' in window);
    const seen = await page.evaluate(() =>
      'logoFrames' in window && Array.isArray(window.logoFrames)
        ? [...new Set(window.logoFrames.map(String))]
        : [],
    );
    expect(seen).toEqual(['logo with hint']);
  });
});
