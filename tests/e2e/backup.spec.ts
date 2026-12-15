import type { Page } from '@playwright/test';
import { expect, storageNotProtected, test } from './fixtures';
import { seedMatch, seedResults } from './seedDatabase';

const TABLE = { name: 'Freitagsrunde', members: ['Anna', 'Ben', 'Clara', 'David'] };
const TAB = '/#/daten?reiter=sicherung';

function day(back: number): string {
  const date = new Date();
  date.setDate(date.getDate() - back);
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

async function deleteResult(page: Page, name: string): Promise<void> {
  await page.goto('/#/verwaltung/gruppen');
  await page
    .getByRole('link', { name: /Freitagsrunde/ })
    .first()
    .click();
  await page.getByRole('tab', { name: 'Ergebnisse' }).click();
  await page.getByRole('link', { name }).click();
  await page.getByRole('button', { name: 'Ergebnis löschen' }).click();
  await page
    .getByRole('alertdialog', { name: 'Ergebnis löschen?' })
    .getByRole('button', { name: 'Löschen' })
    .click();
  // The app goes back to the list of results.
  await expect(page.getByRole('tab', { name: 'Ergebnisse', selected: true })).toBeVisible();
  await expect(page.getByRole('link', { name })).toHaveCount(0);
}

test.describe('US-DS-02, US-DS-03 snapshots in the tab "Sicherung" (design I4-C)', () => {
  test('a manual snapshot, restoring a deleted result and undoing it', async ({ page }) => {
    await seedResults(page, TABLE, [
      { date: day(1), game: 'Uno', winners: ['Anna'] },
      { date: day(0), game: 'Uno', winners: ['David'] },
    ]);
    await page.goto(TAB);
    await expect(page.getByText(/^Noch keine/)).toBeVisible();

    // US-DS-03 AK-1, K3: the snapshot "Manuell", confirmed for a moment.
    await page.getByRole('button', { name: 'Sicherungspunkt anlegen' }).click();
    await expect(page.getByRole('button', { name: 'Angelegt' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Manuell gerade eben' })).toBeVisible();

    await deleteResult(page, 'Uno, David gewinnt');
    await page.goto(TAB);
    await expect(page.getByRole('heading', { name: 'Heute' })).toBeVisible();
    await page.getByRole('button', { name: /^Vor Löschen/ }).click();

    // AK-2, T1: what comes back, named; one red button restores.
    const sheet = page.getByRole('dialog', { name: /^Stand von / });
    await expect(sheet.getByText('Kommt zurück')).toBeVisible();
    await expect(sheet.getByText(/^Uno · heute · Freitagsrunde$/)).toBeVisible();
    await sheet.getByRole('button', { name: 'Wiederherstellen' }).click();

    // U1: the bar floats at the top and offers "Rückgängig"; the result is back.
    const bar = page.getByRole('status');
    await expect(bar).toContainText('wiederhergestellt');
    await expect(sheet).toBeHidden();
    await expect(page.getByRole('button', { name: /^Vor Wiederherstellung/ })).toBeVisible();
    await bar.getByRole('button', { name: 'Rückgängig' }).click();
    await expect(page.getByRole('status')).toHaveText('Rückgängig gemacht');

    await page.goto('/#/verwaltung/gruppen');
    await page
      .getByRole('link', { name: /Freitagsrunde/ })
      .first()
      .click();
    await page.getByRole('tab', { name: 'Ergebnisse' }).click();
    await expect(page.getByRole('link', { name: 'Uno, Anna gewinnt' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Uno, David gewinnt' })).toHaveCount(0);
  });

  test('X1: a swipe up closes the bar after restoring', async ({ page }) => {
    await seedResults(page, TABLE, [{ date: day(0), game: 'Uno', winners: ['Anna'] }]);
    await page.goto(TAB);
    await page.getByRole('button', { name: 'Sicherungspunkt anlegen' }).click();
    await deleteResult(page, 'Uno, Anna gewinnt');
    await page.goto(TAB);
    await page.getByRole('button', { name: /^Manuell/ }).click();
    // The message "Ergebnis gelöscht" may still float with its own "Wiederherstellen" (I5-C).
    await page
      .getByRole('dialog', { name: /^Stand von / })
      .getByRole('button', { name: 'Wiederherstellen' })
      .click();

    const bar = page.getByRole('status').filter({ hasText: 'wiederhergestellt' });
    const box = await bar.boundingBox();
    if (box === null) {
      throw new Error('the bar is not shown');
    }
    // It floats over the page at the top and moves nothing.
    expect(box.y).toBeLessThan(40);
    await page.mouse.move(box.x + 20, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 20, box.y - 40, { steps: 5 });
    await page.mouse.up();
    await expect(bar).toBeHidden();
  });

  test('AK-4: locked while a match runs; "Beenden" ends it', async ({ page }) => {
    await seedMatch(page, { table: TABLE });
    await page.goto(TAB);
    await page.getByRole('button', { name: 'Sicherungspunkt anlegen' }).click();

    await expect(page.getByText('Partie läuft · Wiederherstellen erst danach')).toBeVisible();
    await page.getByRole('button', { name: /^Manuell/ }).click();
    const sheet = page.getByRole('dialog', { name: /^Stand von / });
    await expect(sheet.getByText('Gleicher Stand wie jetzt · nichts zu tun')).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'Wiederherstellen' })).toHaveCount(0);
    await sheet.getByRole('button', { name: 'Beenden' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Beenden' }).click();

    await expect(page.getByText(/Wiederherstellen erst danach/)).toBeHidden();
  });
});

test.describe('US-IS-03 the state of the storage (design I4-C V1)', () => {
  test('AK-3: not protected: a warning on top of the tab leads to the backup', async ({ page }) => {
    await storageNotProtected(page);
    await page.goto(TAB);

    const warning = page.getByRole('alert');
    await expect(warning).toContainText('Speicher nicht geschützt');
    await warning.getByRole('button', { name: 'Zum Backup' }).click();
    await expect(page.getByRole('tab', { name: 'Export', selected: true })).toBeVisible();
    await page.getByRole('tab', { name: 'Sicherung' }).click();
    await page.getByRole('button', { name: 'So funktionieren Sicherungspunkte' }).click();
    await expect(page.getByRole('dialog').getByText(/^Nicht geschützt · \d/)).toBeVisible();
  });
});

test.describe('US-DS-01 AK-3 the snapshot "Täglich"', () => {
  test('is taken on the first return to the foreground of a new day after a change', async ({
    page,
  }) => {
    await page.clock.install();
    await seedResults(page, TABLE, [
      { date: day(1), game: 'Uno', winners: ['Anna'] },
      { date: day(0), game: 'Uno', winners: ['Ben'] },
    ]);
    await deleteResult(page, 'Uno, Ben gewinnt');
    await page.goto(TAB);
    await expect(page.getByRole('button', { name: /^Vor Löschen/ })).toBeVisible();

    await page.clock.fastForward('24:00:00');
    await page.evaluate(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    await expect(page.getByRole('button', { name: /^Täglich/ })).toBeVisible();
  });
});
