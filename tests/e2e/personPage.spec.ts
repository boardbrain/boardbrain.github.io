import { expect, test } from './fixtures';
import { seedResults } from './seedDatabase';

const TABLE = { name: 'Freitagsrunde', members: ['Anna', 'Ben', 'Clara', 'David'] };

function day(back: number): string {
  const date = new Date();
  date.setDate(date.getDate() - back);
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

test.describe('US-VW-09 matches of a person (design I3-E2)', () => {
  test('AK-1 to AK-5: rank at the table, her matches, search, detail and back', async ({
    page,
  }) => {
    await seedResults(
      page,
      TABLE,
      [
        { date: day(3), time: '20:15', game: 'Skyjo', winners: ['Clara'] },
        { date: day(2), game: 'Uno', winners: ['Anna', 'Ben'] },
        { date: day(1), time: '19:30', winners: ['David'], scores: [8, 6, 7, 10] },
        { date: day(0), time: '21:00', game: 'Uno', winners: ['Anna'] },
      ],
      {},
    );
    await page.goto('/#/verwaltung/personen');
    await page.getByRole('link', { name: /^Anna/u }).click();

    // AK-1, AK-2: the page opens on "Tische"; the table shows her rank by wins and her wins.
    await expect(page.getByRole('tab', { name: 'Tische' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByRole('link', { name: /Freitagsrunde/u })).toContainText('Platz 1');
    await expect(page.getByRole('link', { name: /Freitagsrunde/u })).toContainText('1 Sieg');

    // AK-3: her matches, newest first, her result in front.
    await page.getByRole('tab', { name: 'Ergebnisse' }).click();
    const rows = page.getByRole('link', { name: /gewinnt|Unentschieden/u });
    await expect(rows).toHaveText([
      /Uno.*Sieg · 21:00 · Freitagsrunde/u,
      /Catan.*Platz 2 · 19:30 · Freitagsrunde/u,
      /Uno.*Unentschieden · Freitagsrunde/u,
      /Skyjo.*20:15 · Freitagsrunde/u,
    ]);

    // AK-4: search, then a row opens the result and back returns to "Ergebnisse".
    await page.getByRole('button', { name: 'Partien suchen' }).click();
    await page.getByRole('searchbox', { name: 'Spiel, Tisch oder Person suchen' }).fill('skyjo');
    await expect(rows).toHaveCount(1);
    await page.getByRole('button', { name: 'Suche leeren und schließen' }).click();
    await page.getByRole('link', { name: /^Platz 2: Catan/u }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Catan' })).toBeVisible();
    await page.getByRole('button', { name: 'Zurück' }).click();
    await expect(page.getByRole('tab', { name: 'Ergebnisse' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(rows).toHaveCount(4);
  });

  test('AK-5: without matches "Ergebnisse" says so', async ({ page }) => {
    await seedResults(page, TABLE, []);
    await page.goto('/#/verwaltung/personen');
    await page.getByRole('link', { name: /^Anna/u }).click();
    await page.getByRole('tab', { name: 'Ergebnisse' }).click();
    await expect(page.getByText('Noch keine Ergebnisse')).toBeVisible();
  });
});
