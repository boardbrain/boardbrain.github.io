import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { seedMatch, seedResults } from './seedDatabase';

const TABLE = { name: 'Freitagsrunde', members: ['Anna', 'Ben', 'Clara', 'David'] };

async function openTable(page: Page): Promise<void> {
  await page.goto('/#/verwaltung/gruppen');
  await page
    .getByRole('link', { name: /Freitagsrunde/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: 'Freitagsrunde', level: 1 })).toBeVisible();
}

test.describe('US-VW-03 archive and delete a table (design I5-B)', () => {
  test('archive, undo, revive from the list, delete and restore the snapshot', async ({ page }) => {
    await seedResults(page, TABLE, [
      { date: '2026-10-30', game: 'Uno', winners: ['Anna'] },
      { date: '2026-10-31', game: 'Uno', winners: ['Ben'] },
    ]);
    await openTable(page);

    // AK-1, D1: the question names what stays; the message offers "Rückgängig".
    await page.getByRole('button', { name: 'Archivieren' }).click();
    const question = page.getByRole('alertdialog', { name: '„Freitagsrunde“ archivieren?' });
    await expect(question).toContainText('Ergebnisse und Statistik bleiben');
    await question.getByRole('button', { name: 'Archivieren' }).click();
    const message = page.getByRole('status');
    await expect(message).toContainText('„Freitagsrunde“ archiviert');
    await expect(page.getByRole('button', { name: 'Wiederbeleben' })).toBeVisible();
    await message.getByRole('button', { name: 'Rückgängig' }).click();
    await expect(page.getByRole('status')).toHaveText('Rückgängig gemacht');
    await expect(page.getByRole('button', { name: 'Archivieren' })).toBeVisible();

    // C: archived, the table waits folded at the end of the list; the stripe revives it.
    await page.getByRole('button', { name: 'Archivieren' }).click();
    await question.getByRole('button', { name: 'Archivieren' }).click();
    await page.goto('/#/verwaltung/gruppen');
    await page.getByRole('button', { name: 'Archiviert · 1' }).click();
    await page
      .getByRole('list', { name: 'Archiviert' })
      .getByRole('link', { name: /Freitagsrunde/ })
      .click();
    await page.getByRole('button', { name: 'Wiederbeleben' }).click();
    await expect(page.getByRole('status')).toContainText('„Freitagsrunde“ wiederbelebt');

    // AK-3, W1 + T2: deleting names the matches and the snapshot, then goes back to the list.
    await page.getByRole('button', { name: 'Tisch löschen' }).click();
    const deletion = page.getByRole('alertdialog', { name: '„Freitagsrunde“ löschen?' });
    await expect(deletion).toContainText('Auch 2 Partien gehen verloren');
    await expect(deletion).toContainText('Zurückholbar über Sicherungspunkt „Vor Löschen“');
    await deletion.getByRole('button', { name: 'Tisch löschen' }).click();
    await expect(page).toHaveURL(/#\/verwaltung\/gruppen$/);
    await expect(page.getByText('Diesen Tisch gibt es nicht.')).toHaveCount(0);
    const deleted = page.getByRole('status');
    await expect(deleted).toContainText('„Freitagsrunde“ gelöscht');

    // V: "Wiederherstellen" opens exactly the snapshot "Vor Löschen".
    await deleted.getByRole('button', { name: 'Wiederherstellen' }).click();
    const sheet = page.getByRole('dialog', { name: /^Stand von / });
    await expect(sheet.getByText('Vor Löschen')).toBeVisible();
    await expect(sheet.getByText('Tisch: Freitagsrunde')).toBeVisible();
    await sheet.getByRole('button', { name: 'Wiederherstellen' }).click();
    await expect(page.getByRole('status')).toContainText('wiederhergestellt');
    await expect(sheet).toBeHidden();

    await openTable(page);
    await page.getByRole('tab', { name: 'Ergebnisse' }).click();
    await expect(page.getByRole('link', { name: 'Uno, Ben gewinnt' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Uno, Anna gewinnt' })).toBeVisible();
  });

  test('AK-5: locked while its match runs; "Beenden" ends it, then deleting works', async ({
    page,
  }) => {
    await seedMatch(page, { table: TABLE });
    await openTable(page);

    await page.getByRole('button', { name: 'Tisch löschen' }).click();
    const question = page.getByRole('dialog', { name: '„Freitagsrunde“ löschen?' });
    await expect(question.getByText('Partie läuft an diesem Tisch')).toBeVisible();
    await question.getByRole('button', { name: 'Beenden' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Beenden' }).click();

    await page.getByRole('button', { name: 'Tisch löschen' }).click();
    await page
      .getByRole('alertdialog', { name: '„Freitagsrunde“ löschen?' })
      .getByRole('button', { name: /löschen$/ })
      .click();
    await expect(page.getByRole('status')).toContainText('„Freitagsrunde“ gelöscht');
  });
});

test.describe('US-VW-01 archive instead of delete a person (design I5-B)', () => {
  test('AK-2: a person at a table cannot be deleted; "Stattdessen archivieren"', async ({
    page,
  }) => {
    await seedResults(page, TABLE, []);
    await page.goto('/#/verwaltung/personen');
    await page.getByRole('link', { name: /^Anna/ }).click();

    await page.getByRole('button', { name: 'Person löschen' }).click();
    const dialog = page.getByRole('alertdialog', { name: '„Anna“ lässt sich nicht löschen' });
    await expect(dialog.getByRole('link', { name: 'Freitagsrunde' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Stattdessen archivieren' }).click();
    await expect(page.getByRole('status')).toContainText('„Anna“ archiviert');

    // C, N1: the list keeps her folded at the end; her name is taken with a hint.
    await page.goto('/#/verwaltung/personen');
    await expect(
      page.getByRole('list', { name: 'Alle Personen' }).getByRole('link', { name: /^Anna/ }),
    ).toHaveCount(0);
    await page.getByRole('button', { name: 'Archiviert · 1' }).click();
    await expect(
      page.getByRole('list', { name: 'Archiviert' }).getByRole('link', { name: /^Anna/ }),
    ).toBeVisible();
  });
});

test.describe('US-VW-04 archive instead of delete a game (design I5-B)', () => {
  test('AK-2: a game with results cannot be deleted; archived it waits folded', async ({
    page,
  }) => {
    await seedResults(page, TABLE, [{ date: '2026-10-30', game: 'Uno', winners: ['Anna'] }]);
    await page.goto('/#/verwaltung/spiele');
    await page.getByRole('link', { name: /^Uno/ }).click();

    await page.getByRole('button', { name: 'Spiel löschen' }).click();
    const dialog = page.getByRole('alertdialog', { name: '„Uno“ lässt sich nicht löschen' });
    await expect(dialog).toContainText('Hat 1 Ergebnis');
    await dialog.getByRole('button', { name: 'Stattdessen archivieren' }).click();
    await expect(page.getByRole('status')).toContainText('„Uno“ archiviert');
    await expect(page.getByRole('button', { name: 'Wiederbeleben' })).toBeVisible();

    await page.goto('/#/verwaltung/spiele');
    await page.getByRole('button', { name: 'Archiviert · 1' }).click();
    await expect(
      page.getByRole('list', { name: 'Archiviert' }).getByRole('link', { name: /^Uno/ }),
    ).toBeVisible();
  });
});
