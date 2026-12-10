import { expect, test } from './fixtures';
import { patchAppState, seedDatabase } from './seedDatabase';

const TABLE = { name: 'Freitagsrunde', members: ['Anna', 'Ben', 'Clara', 'David'] };
const DAY_MS = 24 * 60 * 60 * 1000;
const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const IPHONE_CHROME =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/138.0.7204.156 Mobile/15E148 Safari/604.1';
const ANDROID_CHROME =
  'Mozilla/5.0 (Linux; Android 15; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36';

function daysAgo(days: number): string {
  return new Date(Date.now() - days * DAY_MS).toISOString();
}

test.describe('US-IS-01 only the installed app on iPhone and iPad (I4-G)', () => {
  test.use({ isInstalledApp: false, userAgent: IPHONE_SAFARI });

  test('AK-1: Safari in a tab shows only the guide; AK-4 a backup for the app', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'BoardBrain installieren' })).toBeVisible();
    await expect(page.getByText('„Teilen“ antippen')).toBeVisible();
    await expect(page.getByRole('navigation')).toHaveCount(0);
    await expect(page.getByText('Schon Daten hier?')).toHaveCount(0);

    // Not even an address of the app leads past the guide.
    await page.goto('/#/verwaltung');
    await expect(page.getByRole('heading', { name: 'BoardBrain installieren' })).toBeVisible();

    await seedDatabase(page, [TABLE]);
    await page.reload();
    await expect(page.getByText('Schon Daten hier?')).toBeVisible();
    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Backup speichern' }).click();
    expect((await downloading).suggestedFilename()).toMatch(/_backup\.json\.txt$/);
  });

  test.describe('another browser', () => {
    test.use({ userAgent: IPHONE_CHROME });

    test('AK-2: shows the address to open in Safari', async ({ page, baseURL }) => {
      await page.goto('/');
      await expect(page.getByRole('heading', { name: 'In Safari öffnen' })).toBeVisible();
      await expect(page.getByText(`${baseURL ?? ''}/`, { exact: true })).toBeVisible();
    });
  });
});

test.describe('US-IS-01 AK-3 the app from the home screen', () => {
  test.use({ userAgent: IPHONE_SAFARI });

  test('can be used fully, without a hint to install', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: 'Karten' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'App installieren' })).toHaveCount(0);
  });
});

test.describe('US-IS-02 hint to install on Android and computers (I4-G)', () => {
  test.use({ isInstalledApp: false, userAgent: ANDROID_CHROME });

  test('AK-1, AK-3: lies on the start in a tab, explains the way and goes for good', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'App installieren' }).click();
    const sheet = page.getByRole('dialog', { name: 'App installieren' });
    await expect(sheet.getByText(/Browsermenü ⋮/)).toBeVisible();

    await sheet.getByRole('button', { name: 'Nicht mehr zeigen' }).click();
    await expect(page.getByRole('button', { name: 'App installieren' })).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('navigation', { name: 'Karten' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'App installieren' })).toHaveCount(0);
  });
});

test.describe('US-EI-07 export reminder (I4-G)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await seedDatabase(page, [TABLE]);
    await patchAppState(page, {
      lastFullBackupAt: daysAgo(40),
      lastUserDataChangeAt: daysAgo(2),
      dataLossNoticeSeenAt: daysAgo(40),
    });
  });

  test('AK-1, AK-2: lies on the start; "Später" hides it', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: 'Backup fällig, Letztes vor 40 Tagen' }),
    ).toBeVisible();
    await page.getByRole('button', { name: /^Backup fällig/ }).click();
    await page
      .getByRole('dialog', { name: 'Backup fällig' })
      .getByRole('button', { name: 'Später' })
      .click();

    await expect(page.getByRole('button', { name: /^Backup fällig/ })).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('navigation', { name: 'Karten' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Backup fällig/ })).toHaveCount(0);
  });

  test('AK-3: saving the backup ends it', async ({ page }) => {
    await page.getByRole('button', { name: /^Backup fällig/ }).click();
    const downloading = page.waitForEvent('download');
    await page
      .getByRole('dialog', { name: 'Backup fällig' })
      .getByRole('button', { name: 'Backup speichern' })
      .click();
    expect((await downloading).suggestedFilename()).toMatch(/_backup\.json\.txt$/);

    await expect(page.getByRole('button', { name: /^Backup fällig/ })).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('navigation', { name: 'Karten' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Backup fällig/ })).toHaveCount(0);
  });
});
