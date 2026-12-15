import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { seedResults } from './seedDatabase';

const TABLE = { name: 'Freitagsrunde', members: ['Anna', 'Ben', 'Clara', 'David'] };

async function openTable(page: Page): Promise<void> {
  await page.goto('/#/verwaltung/gruppen');
  await page
    .getByRole('link', { name: /Freitagsrunde/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: 'Freitagsrunde', level: 1 })).toBeVisible();
}

test.describe('I5-C confirmations after deleting and changing', () => {
  test('deleting a result says so; "Wiederherstellen" brings it back', async ({ page }) => {
    await seedResults(page, TABLE, [
      { date: '2026-10-30', game: 'Uno', winners: ['Anna'] },
      { date: '2026-10-31', game: 'Uno', winners: ['Ben'] },
    ]);
    await openTable(page);
    await page.getByRole('tab', { name: 'Ergebnisse' }).click();
    await page.getByRole('link', { name: 'Uno, Ben gewinnt' }).click();

    await page.getByRole('button', { name: 'Ergebnis löschen' }).click();
    const question = page.getByRole('alertdialog', { name: 'Ergebnis löschen?' });
    await expect(question).toContainText('Zurückholbar über Sicherungspunkt „Vor Löschen“');
    await question.getByRole('button', { name: 'Löschen' }).click();

    // Back at the list, the message floats with the snapshot "Vor Löschen" of this deletion.
    await expect(page.getByRole('tab', { name: 'Ergebnisse', selected: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Uno, Ben gewinnt' })).toHaveCount(0);
    const message = page.getByRole('status');
    await expect(message).toContainText('Ergebnis gelöscht');
    await message.getByRole('button', { name: 'Wiederherstellen' }).click();
    const sheet = page.getByRole('dialog', { name: /^Stand von / });
    await expect(sheet.getByText('Vor Löschen')).toBeVisible();
    await sheet.getByRole('button', { name: 'Wiederherstellen' }).click();

    await expect(page.getByRole('status')).toContainText('wiederhergestellt');
    await expect(page.getByRole('link', { name: 'Uno, Ben gewinnt' })).toBeVisible();
  });

  test('changing a table says so with its new name, briefly and without a button', async ({
    page,
  }) => {
    await seedResults(page, TABLE, []);
    await openTable(page);

    await page.getByRole('link', { name: 'Bearbeiten' }).click();
    const editor = page.getByRole('dialog', { name: 'Tisch bearbeiten' });
    await editor.getByLabel('Name des Tisches').fill('Spieleabend');
    await editor.getByRole('button', { name: 'Änderungen speichern' }).click();

    const message = page.getByRole('status');
    await expect(message).toHaveText('„Spieleabend“ geändert');
    await expect(message.getByRole('button')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Spieleabend', level: 1 })).toBeVisible();
    // Without a button it goes after 3 s.
    await expect(message).toHaveCount(0, { timeout: 6000 });
  });
});
