import { expect, test } from './fixtures';
import { seedResults } from './seedDatabase';

const TABLE = { name: 'Freitagsrunde', members: ['Anna', 'Ben', 'Clara', 'David'] };

function day(back: number): string {
  const date = new Date();
  date.setDate(date.getDate() - back);
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

test.describe('US-VW-08 recent matches (design K-23)', () => {
  test('AK-1 to AK-5: card, list, search, detail and back, deleting', async ({ page }) => {
    await seedResults(page, TABLE, [
      { date: day(3), time: '20:15', game: 'Skyjo', winners: ['Clara'] },
      { date: day(1), game: 'Uno', winners: ['Anna'] },
      { date: day(0), time: '19:30', game: 'Uno', winners: ['David'] },
    ]);
    await page.goto('/#/verwaltung');

    // AK-1: number and latest match on the card.
    const card = page.getByRole('link', { name: 'Letzte Partien: 3' });
    await expect(card).toContainText('Uno · heute');
    await card.click();

    // AK-2: newest first, with time and table.
    await expect(page.getByRole('heading', { level: 1, name: 'Letzte Partien' })).toBeVisible();
    const rows = page.getByRole('link', { name: /gewinnt/u });
    await expect(rows).toHaveText([
      /Uno.*19:30 · Freitagsrunde/u,
      /Uno.*Freitagsrunde/u,
      /Skyjo.*20:15 · Freitagsrunde/u,
    ]);

    // AK-3: search by game and by person.
    await page.getByRole('button', { name: 'Partien suchen' }).click();
    const field = page.getByRole('searchbox', { name: 'Spiel, Tisch oder Person suchen' });
    await field.fill('skyjo');
    await expect(rows).toHaveCount(1);
    await field.fill('Wizard');
    await expect(page.getByText('Keine Partie gefunden für „Wizard“.')).toBeVisible();
    await page.getByRole('button', { name: 'Suche leeren und schließen' }).click();
    await expect(rows).toHaveCount(3);

    // AK-4: a row opens the result, back leads to the list.
    await page.getByRole('link', { name: 'Uno, 19:30, Freitagsrunde, David gewinnt' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Uno' })).toBeVisible();
    await page.getByRole('button', { name: 'Zurück' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Letzte Partien' })).toBeVisible();

    // AK-5: deleting from the detail updates the list at once.
    await page.getByRole('link', { name: 'Uno, 19:30, Freitagsrunde, David gewinnt' }).click();
    await page.getByRole('button', { name: 'Ergebnis löschen' }).click();
    await page
      .getByRole('alertdialog', { name: 'Ergebnis löschen?' })
      .getByRole('button', { name: 'Löschen' })
      .click();
    await expect(page.getByRole('heading', { level: 1, name: 'Letzte Partien' })).toBeVisible();
    await expect(rows).toHaveCount(2);
    await page.getByRole('button', { name: 'Zurück' }).click();
    await expect(page.getByRole('link', { name: 'Letzte Partien: 2' })).toContainText(
      'Uno · gestern',
    );
  });

  test('AK-5: without results the list says so', async ({ page }) => {
    await seedResults(page, TABLE, []);
    await page.goto('/#/verwaltung');
    await expect(page.getByRole('link', { name: 'Letzte Partien: 0' })).toContainText(
      'noch keine Partien',
    );
    await page.getByRole('link', { name: 'Letzte Partien: 0' }).click();
    await expect(page.getByText('Noch keine Ergebnisse')).toBeVisible();
  });
});
