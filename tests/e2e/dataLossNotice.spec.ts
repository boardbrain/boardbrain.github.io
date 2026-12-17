import { expect, test } from './fixtures';
import { markDataLossNoticeSeen, seedDatabase } from './seedDatabase';

const TABLE = { name: 'Freitagsrunde', members: ['Anna', 'Ben'] };
const TITLE = 'Deine Daten liegen nur auf diesem Gerät';

test.describe('US-DS-04 the one-time hint on data loss (design I4-C C1, H2)', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install();
    await seedDatabase(page, [TABLE]);
    await page.goto('/#/verwaltung');
    // Seeded data count as known; as after the first data entered in the app.
    await markDataLossNoticeSeen(page, false);
    await page
      .getByRole('navigation', { name: 'Hauptnavigation' })
      .getByRole('link', { name: 'Start' })
      .click();
  });

  test('AK-1, AK-4, C1, Z15: a banner on the start offers it; open, the back key does nothing for 15 s', async ({
    page,
  }) => {
    const notice = page.getByRole('dialog', { name: TITLE });
    const read = page.getByRole('button', { name: 'Warum ein Backup?' });
    await expect(page.getByRole('button', { name: 'Warum ein Backup?' })).toBeVisible();
    await page.clock.fastForward(15_000);
    await expect(notice).toBeHidden();
    // It stays until it is read.
    await page.reload();
    await read.click();
    await expect(notice).toBeVisible();
    await expect(notice.getByRole('heading', { name: 'Keine Haftung' })).toBeVisible();
    const understood = notice.getByRole('button', { name: 'Verstanden' });
    await expect(understood).toBeDisabled();
    // AK-4, K-49: the only way out.
    await expect(notice.getByRole('button')).toHaveCount(1);

    await page.goBack();
    await expect(notice).toBeVisible();
    await expect(page).toHaveURL(/#\/$/);

    await page.clock.fastForward(15_000);
    await understood.click();
    await expect(notice).toBeHidden();
    // The hint read slides aside (unit test DataLossNotice); on the clock fast-forwarded here its
    // fading would wait for the real time, so it is checked after loading again.
    await page.reload();
    await expect(page.getByRole('navigation', { name: 'Karten' })).toBeVisible();
    await expect(read).toBeHidden();
  });
});
