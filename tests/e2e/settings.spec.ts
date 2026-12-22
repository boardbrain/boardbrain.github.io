import type { Page } from '@playwright/test';
import { DEFAULT_SETTINGS } from '@/core/settings';
import { expect, test } from './fixtures';
import {
  importFileOf,
  ownFileOf,
  seedDatabase,
  seedMatch,
  seedResults,
  type SeedResult,
  type SeedTable,
} from './seedDatabase';

const TABLE: SeedTable = { name: 'Freitagsrunde', members: ['Anna', 'Ben', 'Clara', 'David'] };
const CATAN_RESULT: SeedResult = { date: '2026-11-10', winners: ['Anna'] };
const HIDING = { ...DEFAULT_SETTINGS, hidesCatan: true };

function catanSwitch(page: Page): ReturnType<Page['getByRole']> {
  return page.getByRole('switch', { name: /Ich hasse Catan!/u });
}

async function hideCatan(page: Page): Promise<void> {
  await page.goto('/#/einstellungen');
  await catanSwitch(page).click();
  await page
    .getByRole('alertdialog', { name: 'Catan ausblenden?' })
    .getByRole('button', { name: 'Ausblenden' })
    .click();
  await expect(catanSwitch(page)).toHaveAttribute('aria-checked', 'true');
}

test.describe('US-SP-05 "Ich hasse Catan!" (design I6-B)', () => {
  test('AK-2, AK-3, AK-6: on after the warning, Catan gone, its results stay, off again', async ({
    page,
  }) => {
    await seedResults(page, TABLE, [CATAN_RESULT]);
    // The fifth card of the hand leads to the settings (design I6-B).
    await page
      .getByRole('navigation', { name: 'Hauptnavigation' })
      .getByRole('link', { name: 'Einstellungen' })
      .click();
    await expect(page.getByRole('heading', { level: 1, name: 'Einstellungen' })).toBeVisible();
    await catanSwitch(page).click();
    const warning = page.getByRole('alertdialog', { name: 'Catan ausblenden?' });
    await expect(warning.getByText('Nicht mehr in Spielliste und an Tischen')).toBeVisible();
    await warning.getByRole('button', { name: 'Ausblenden' }).click();
    await expect(catanSwitch(page)).toHaveAttribute('aria-checked', 'true');

    // AK-3: the game list without Catan; its hint leads back to the switch (N2).
    await page.goto('/#/partie/neu');
    await expect(page.getByText('Catan ausgeblendet')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Catan' })).toHaveCount(0);
    await page.getByRole('link', { name: 'Einstellungen', exact: true }).last().click();
    await expect(catanSwitch(page)).toBeInViewport();

    // AK-6: the Catan result so far stays in the statistics.
    await page.goto('/#/statistik');
    await expect(page.getByRole('link', { name: /^Freitagsrunde, 1 Partie/u })).toBeVisible();

    // Off again needs no question.
    await page.goto('/#/einstellungen');
    await catanSwitch(page).click();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(catanSwitch(page)).toHaveAttribute('aria-checked', 'false');
    await page.goto('/#/partie/neu');
    await expect(page.getByRole('button', { name: 'Catan' })).toBeVisible();
  });

  test('AK-8: during a Catan match the switch asks to end it first (S2)', async ({ page }) => {
    await seedMatch(page, { table: TABLE });
    await page.goto('/#/einstellungen');

    await catanSwitch(page).click();
    const lock = page.getByRole('alertdialog', { name: 'Erst Partie beenden' });
    await expect(lock.getByText('Catan-Partie läuft · Freitagsrunde')).toBeVisible();
    await lock.getByRole('button', { name: 'Partie beenden' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Beenden' }).click();

    // The match is over; the switch stays off until tapped again.
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(catanSwitch(page)).toHaveAttribute('aria-checked', 'false');
    await catanSwitch(page).click();
    await expect(page.getByRole('alertdialog', { name: 'Catan ausblenden?' })).toBeVisible();
  });

  test('V4: with Catan hidden no page offers Catan, only the hints name it', async ({ page }) => {
    // Without any result, nothing stored may name Catan either.
    await seedDatabase(page, [TABLE]);
    await hideCatan(page);
    const allowed = [
      /Ich hasse Catan!/u,
      /Catan-Funktionen/u,
      /Catan ausgeblendet/u,
      /Catan ausschließen/u,
      /ohne Catan/u,
      // The editor shows the binding blocked, as the design I6-B shows it.
      /^Nur Catan$/u,
    ];
    for (const hash of [
      '/',
      '/partie/neu',
      '/notizblock/neu',
      '/statistik',
      '/verwaltung',
      '/verwaltung/spiele',
      '/verwaltung/gruppen',
      '/verwaltung/gruppen/00000000-0000-4000-8000-000000000101',
      '/verwaltung/gruppen/00000000-0000-4000-8000-000000000101/bearbeiten',
      '/daten',
      '/daten?reiter=import',
      '/einstellungen',
    ]) {
      await page.goto(`/#${hash}`);
      await page.locator('main').first().waitFor();
      await expect
        .poll(
          async () =>
            (await page.locator('body').innerText())
              .split('\n')
              .filter((line) => line.includes('Catan'))
              .filter((line) => !allowed.some((pattern) => pattern.test(line))),
          { message: hash },
        )
        .toEqual([]);
    }
  });
});

test.describe('FA-EI-10 the settings of a full backup (design I6-B I1)', () => {
  test('are asked in "Das passiert"; taken over, undoing the import keeps them', async ({
    page,
  }) => {
    await seedResults(page, TABLE, [CATAN_RESULT]);
    await page.goto('/#/daten?reiter=import');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Datei wählen' }).click();
    await (
      await chooser
    ).setFiles(
      ownFileOf(
        TABLE,
        [CATAN_RESULT, { date: '2026-11-15', winners: ['Clara'] }],
        {},
        (records) => records,
        HIDING,
      ),
    );
    await page.getByRole('button', { name: 'Alles übernehmen' }).click();

    // L5: with data here, mine stay unless chosen.
    await expect(page.getByText('Ich hasse Catan!: an statt aus')).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Meine behalten' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await page.getByRole('radio', { name: 'Übernehmen' }).click();
    await expect(page.getByText('Catan wird dann ausgeblendet')).toBeVisible();
    await page.getByRole('button', { name: 'Importieren' }).click();

    await expect(page.getByText('Übernommen · Catan ausgeblendet')).toBeVisible();
    await expect(
      page.getByText('Rückgängig unter „Letzte Importe“ · Einstellungen bleiben'),
    ).toBeVisible();
    await page.goto('/#/partie/neu');
    await expect(page.getByText('Catan ausgeblendet')).toBeVisible();
  });

  test('L5: into empty data the settings of the file are chosen', async ({ page }) => {
    await page.goto('/#/daten?reiter=import');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Datei wählen' }).click();
    await (await chooser).setFiles(importFileOf(TABLE, [CATAN_RESULT], {}, HIDING));
    await page.getByRole('button', { name: 'Alles übernehmen' }).click();

    await expect(page.getByRole('radio', { name: 'Übernehmen' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });
});
