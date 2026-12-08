import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { importFileOf, seedResults } from './seedDatabase';

// Your table and a friend's file of the same evening: Emil is your David, Skyjo has points there.
const LOCAL = { name: 'Freitagsrunde', members: ['Anna', 'Ben', 'Clara', 'David'] };
const FILE = { name: 'Freitagsrunde', members: ['Anna', 'Ben', 'Clara', 'Emil'] };

async function chooseFile(page: Page): Promise<void> {
  await seedResults(page, LOCAL, [
    { date: '2026-11-10', time: '20:00', game: 'Skyjo', winners: ['Anna'] },
    { date: '2026-11-12', winners: ['Ben'] },
  ]);
  await page.goto('/#/daten?reiter=import');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Datei wählen' }).click();
  await (
    await chooser
  ).setFiles(
    importFileOf(
      FILE,
      [
        {
          date: '2026-11-10',
          time: '20:00',
          game: 'Skyjo',
          winners: ['Anna'],
          scores: [10, 20, 30, 40],
        },
        { date: '2026-11-15', winners: ['Emil'] },
      ],
      { Skyjo: 'lowest-wins' },
    ),
  );
  await page.getByRole('button', { name: 'Alles übernehmen' }).click();
}

test.describe('US-EI-03 importing a file step by step (design I4-F)', () => {
  test('games, tables with "Wer ist wer?", matches, the summary and the done page', async ({
    page,
  }) => {
    await chooseFile(page);

    // Step 1: your Skyjo has no points yet; taking it asks before it changes (A4).
    await expect(page.getByText('Schritt 1 von 4 · Spiele')).toBeVisible();
    const next = page.getByRole('button', { name: /^(Weiter|Noch \d+ offen)/u });
    await expect(next).toBeDisabled();
    await page.getByRole('radio', { name: 'Skyjo: Skyjo' }).click();
    const change = page.getByRole('dialog', { name: 'Dein Spiel „Skyjo“ ändert sich' });
    await expect(change.getByText('Deine Partie ohne Punkte behält ihre Sieger')).toBeVisible();
    await change.getByRole('button', { name: 'Punkte einschalten' }).click();
    await expect(change).toBeHidden();
    await expect(page.getByRole('radio', { name: 'Skyjo: Skyjo' })).toBeChecked();
    await next.click();

    // Step 2: the table and who is who; nothing is preset (N1), Emil is your David (E1).
    await expect(page.getByText('Schritt 2 von 4 · Tische')).toBeVisible();
    await page.getByRole('radio', { name: 'Freitagsrunde: Freitagsrunde' }).click();
    await expect(page.getByText(/^Wer ist wer\?/u)).toBeVisible();
    for (const name of ['Anna', 'Ben', 'Clara']) {
      await page.getByRole('radio', { name: `${name}: ${name}` }).click();
    }
    await expect(next).toHaveText('Noch 1 offen');
    await page.getByRole('button', { name: 'Emil: Wählen …' }).click();
    const sheet = page.getByRole('dialog', { name: 'Emil zuordnen' });
    await expect(sheet.getByRole('button', { name: /^Anna schon zugeordnet/u })).toBeVisible();
    await sheet.getByRole('button', { name: 'David Freitagsrunde' }).click();
    await expect(sheet).toBeHidden();
    await next.click();

    // Step 4: the match of the same evening is perhaps already yours (P3).
    await expect(page.getByText('Schritt 4 von 4 · Partien')).toBeVisible();
    await page.getByRole('radio', { name: 'Skyjo · 20:00: Partie von 20:00' }).click();
    await next.click();

    // The summary names what changes at your place before anything is written.
    await expect(page.getByRole('heading', { name: 'Das passiert' })).toBeVisible();
    await expect(page.getByText('Spiel „Skyjo“ zählt ab jetzt Punkte')).toBeVisible();
    await expect(page.getByText('1 neu · 1 übersprungen')).toBeVisible();
    await page.getByRole('button', { name: 'Importieren' }).click();

    await expect(page.getByRole('heading', { name: 'Import fertig' })).toBeVisible();
    await expect(page.getByText('Sicherungspunkt „Vor Import“ angelegt')).toBeVisible();
    await page.getByRole('button', { name: 'Fertig' }).click();
    await expect(page.getByRole('button', { name: 'Datei wählen' })).toBeVisible();

    // Emil's win is David's now; the snapshot before the import waits in "Sicherung".
    await page.goto('/#/verwaltung/gruppen');
    await page
      .getByRole('link', { name: /Freitagsrunde/u })
      .first()
      .click();
    await page.getByRole('tab', { name: 'Ergebnisse' }).click();
    await expect(page.getByRole('link', { name: /David gewinnt$/u })).toBeVisible();
    await page.goto('/#/daten?reiter=sicherung');
    await expect(page.getByRole('button', { name: /^Vor Import/u })).toBeVisible();
  });

  test('leaving with answers asks first; "Import abbrechen" changes nothing', async ({ page }) => {
    await chooseFile(page);
    await page.getByRole('radio', { name: 'Skyjo: Skyjo' }).click();
    await page
      .getByRole('dialog', { name: 'Dein Spiel „Skyjo“ ändert sich' })
      .getByRole('button', { name: 'Punkte einschalten' })
      .click();

    await page.getByRole('link', { name: 'Start' }).click();
    const ask = page.getByRole('alertdialog', { name: 'Import abbrechen?' });
    await ask.getByRole('button', { name: 'Weiter importieren' }).click();
    await expect(ask).toBeHidden();
    await expect(page.getByRole('radio', { name: 'Skyjo: Skyjo' })).toBeChecked();

    await page.getByRole('link', { name: 'Start' }).click();
    await ask.getByRole('button', { name: 'Import abbrechen' }).click();
    await expect(page.getByRole('heading', { name: 'Import', exact: true })).toBeHidden();
    await page.goto('/#/daten?reiter=sicherung');
    await expect(page.getByRole('button', { name: /^Vor Import/u })).toHaveCount(0);
  });
});
