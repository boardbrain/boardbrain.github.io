import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { seedResults } from './seedDatabase';

async function createPersons(page: Page, ...names: string[]): Promise<void> {
  await page.goto('/#/verwaltung/personen');
  for (const name of names) {
    await page.getByLabel('Name').fill(name);
    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(
      page.getByRole('list', { name: 'Alle Personen' }).getByRole('link', { name: `${name}:` }),
    ).toBeVisible();
  }
}

// The app suggests no table name (US-PG-02 AK-2, K-19): the tests name a table after its members
// as the earlier suggestion did, "Anna, Ben & Clara".
function tableName(names: readonly string[]): string {
  return names.length < 2
    ? names.join('')
    : `${names.slice(0, -1).join(', ')} & ${names.at(-1) ?? ''}`;
}

async function createTable(page: Page, ...names: string[]): Promise<void> {
  await page.goto('/#/verwaltung/gruppen');
  await page.getByRole('button', { name: 'Neuer Tisch' }).first().click();
  const editor = page.getByRole('dialog', { name: 'Neuer Tisch' });
  for (const name of names) {
    await editor.getByRole('button', { name, exact: true }).click();
  }
  await editor.getByLabel('Name des Tisches').fill(tableName(names));
  await page.getByRole('button', { name: 'Tisch anlegen' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

// Through the app, not with page.goto: the router can only hold back a "back" to entries it made
// itself, like after a typed address.
async function openPerson(page: Page, name: string): Promise<void> {
  await page.getByRole('link', { name: 'Verwaltung' }).click();
  await page.getByRole('link', { name: /^Personen: / }).click();
  await page
    .getByRole('list', { name: 'Alle Personen' })
    .getByRole('link', { name: new RegExp(`^${name}:`) })
    .click();
  await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
}

async function openTable(page: Page, name: string): Promise<void> {
  await page.goto('/#/verwaltung/gruppen');
  await page.getByRole('list', { name: 'Alle Tische' }).getByRole('link', { name }).click();
  await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
}

test.describe('US-VW-06 Rename a person', () => {
  test('AK-1, AK-2: refuses a name from her table and shows the new name everywhere', async ({
    page,
  }) => {
    await createPersons(page, 'Ana', 'Ben', 'Clara');
    await createTable(page, 'Ana', 'Ben');
    await openPerson(page, 'Ana');

    await page.getByRole('button', { name: 'Umbenennen' }).click();
    const field = page.getByLabel('Neuer Name');
    // AK-2: Ben sits at the same table.
    await field.fill('ben');
    await expect(page.getByRole('alert')).toContainText(
      'Es gibt bereits eine Person namens „ben“.',
    );
    await expect(page.getByRole('button', { name: 'Speichern' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );

    // AK-1: the new name everywhere.
    await field.fill('Anna');
    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByRole('heading', { name: 'Anna', level: 1 })).toBeVisible();
    await page.getByRole('list', { name: 'Tische' }).getByRole('link').click();
    await expect(page.getByRole('list', { name: 'Mitglieder' })).toContainText('Anna');
  });

  test('AK-2: the name of any other person is an error while typing', async ({ page }) => {
    await createPersons(page, 'Ana', 'Clara');
    await openPerson(page, 'Ana');

    await page.getByRole('button', { name: 'Umbenennen' }).click();
    await page.getByLabel('Neuer Name').fill('clara');

    await expect(page.getByRole('alert')).toContainText(
      'Es gibt bereits eine Person namens „clara“. Bitte wähle einen anderen Namen.',
    );
    await expect(page.getByRole('button', { name: 'Speichern' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  test('leaving with an unsaved name asks first', async ({ page }) => {
    await createPersons(page, 'Ana');
    await openPerson(page, 'Ana');
    await page.getByRole('button', { name: 'Umbenennen' }).click();
    await page.getByLabel('Neuer Name').fill('Anna');

    await page.getByRole('button', { name: 'Zurück' }).click();
    const question = page.getByRole('alertdialog', { name: 'Änderungen verwerfen?' });
    await expect(question).toContainText('Der neue Name „Anna“ ist noch nicht gespeichert.');
    await question.getByRole('button', { name: 'Weiter bearbeiten' }).click();
    await expect(page.getByLabel('Neuer Name')).toHaveValue('Anna');

    // Like the Android back key.
    await page.goBack();
    await page.getByRole('button', { name: 'Verwerfen' }).click();
    await expect(page.getByRole('heading', { name: 'Personen', level: 1 })).toBeVisible();
  });

  // Found at the acceptance of K-4 on the S26: with a larger system font the field was wider than
  // the screen and the page could be moved sideways.
  test('the field fits the screen also with a larger system font', async ({ page }) => {
    await createPersons(page, 'Ana');
    await openPerson(page, 'Ana');
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '130%';
    });
    await page.getByRole('button', { name: 'Umbenennen' }).click();

    const field = await page.getByLabel('Neuer Name').boundingBox();
    const width = page.viewportSize()?.width ?? 0;
    expect(field).not.toBeNull();
    expect((field?.x ?? 0) + (field?.width ?? 0)).toBeLessThanOrEqual(width);
  });
});

test.describe('US-VW-02 Edit a table', () => {
  test('AK-1, AK-2, AK-6: name and binding change, the members stay', async ({ page }) => {
    await createPersons(page, 'Anna', 'Ben', 'Clara');
    await createTable(page, 'Anna', 'Ben', 'Clara');
    await openTable(page, 'Anna, Ben & Clara');

    await page.getByRole('link', { name: 'Bearbeiten' }).click();
    const editor = page.getByRole('dialog', { name: 'Tisch bearbeiten' });
    // AK-2: no bench to bring or remove persons.
    await expect(
      editor.getByText('Wer am Tisch sitzt, bleibt fest.', { exact: false }),
    ).toBeVisible();
    await expect(editor.getByRole('heading', { name: 'Wer spielt mit?' })).toHaveCount(0);
    // AK-1 and AK-6: new name, Catan excluded, so the Catan colours go.
    await editor.getByLabel('Name des Tisches').fill('Spieleabend');
    await editor.getByRole('switch', { name: /Catan ausschließen/ }).click();
    await expect(editor.getByRole('group', { name: /^Catan-Farbe/ })).toHaveCount(0);
    await editor.getByRole('button', { name: 'Änderungen speichern' }).click();

    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Spieleabend', level: 1 })).toBeVisible();
    await expect(page.getByText('Alle Spiele ohne Catan').first()).toBeVisible();

    // AK-6: allowing Catan again assigns Catan colours.
    await page.getByRole('link', { name: 'Bearbeiten' }).click();
    await editor.getByRole('switch', { name: /Catan ausschließen/ }).click();
    await expect(editor.getByRole('group', { name: /^Catan-Farbe/ })).toBeVisible();
    await editor.getByRole('button', { name: 'Änderungen speichern' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByText('Alle Spiele', { exact: true }).first()).toBeVisible();
  });

  test('AK-1: the name of another table is an error while typing', async ({ page }) => {
    await createPersons(page, 'Anna', 'Ben', 'Clara');
    await createTable(page, 'Anna', 'Ben');
    await createTable(page, 'Anna', 'Clara');
    await openTable(page, 'Anna & Ben');

    await page.getByRole('link', { name: 'Bearbeiten' }).click();
    const editor = page.getByRole('dialog', { name: 'Tisch bearbeiten' });
    await editor.getByLabel('Name des Tisches').fill('anna & clara');

    await expect(editor.getByRole('alert')).toContainText(
      'Es gibt bereits einen Tisch namens „anna & clara“.',
    );
    await expect(editor.getByRole('button', { name: 'Änderungen speichern' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  test('AK-3: Catan is blocked for five persons', async ({ page }) => {
    await createPersons(page, 'A', 'B', 'C', 'D', 'E');
    await createTable(page, 'A', 'B', 'C', 'D', 'E');
    await openTable(page, 'A, B, C, D & E');

    await page.getByRole('link', { name: 'Bearbeiten' }).click();

    const editor = page.getByRole('dialog', { name: 'Tisch bearbeiten' });
    await expect(editor.getByRole('button', { name: 'Nur Catan' })).toBeDisabled();
    await expect(
      editor.getByText('Catan geht nur mit höchstens 4 Personen.', { exact: false }),
    ).toBeVisible();
  });

  test('the back key closes the editor and asks about unsaved changes', async ({ page }) => {
    await createPersons(page, 'Anna', 'Ben');
    await createTable(page, 'Anna', 'Ben');
    await openTable(page, 'Anna & Ben');
    await page.getByRole('link', { name: 'Bearbeiten' }).click();
    await page.getByLabel('Name des Tisches').fill('Zu zweit');

    await page.goBack();
    await page.getByRole('button', { name: 'Verwerfen' }).click();

    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Anna & Ben', level: 1 })).toBeVisible();
  });
});

test.describe('US-VW-07 Edit a custom game', () => {
  test('AK-1, AK-2: unique among all games, Catan is built in', async ({ page }) => {
    for (const name of ['Uno', 'Skyjo']) {
      await page.goto('/#/verwaltung/spiele/neu');
      await page.getByRole('textbox', { name: 'Name des Spiels' }).fill(name);
      await page.getByRole('button', { name: 'Spiel anlegen' }).click();
      await expect(page.getByRole('link', { name })).toBeVisible();
    }
    // AK-2: Catan has no page.
    await expect(page.getByRole('group', { name: 'Catan' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Catan' })).toHaveCount(0);

    await page.getByRole('link', { name: 'Uno' }).click();
    await expect(page.getByRole('heading', { name: 'Uno', level: 1 })).toBeVisible();
    await page.getByRole('link', { name: 'Bearbeiten' }).click();
    const editor = page.getByRole('dialog', { name: 'Spiel bearbeiten' });
    const field = editor.getByRole('textbox', { name: 'Name des Spiels' });
    for (const taken of ['skyjo', 'CATAN']) {
      await field.fill(taken);
      await expect(editor.getByText('Name gibt es schon')).toBeVisible();
      await expect(editor.getByRole('button', { name: 'Änderungen speichern' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    }
    await field.fill('UNO');
    await editor.getByRole('button', { name: 'Änderungen speichern' }).click();

    await expect(page.getByRole('heading', { name: 'UNO', level: 1 })).toBeVisible();
  });

  test('AK-3, K-38: turning the direction asks first, then the best score wins', async ({
    page,
  }) => {
    const table = { name: 'Freitagsrunde', members: ['Anna', 'Ben', 'Clara', 'David'] };
    await seedResults(
      page,
      table,
      [{ date: '2026-11-20', game: 'Skyjo', winners: ['Ben'], scores: [9, 2, 30, 14] }],
      { Skyjo: 'lowest-wins' },
    );
    await page.goto('/#/verwaltung/spiele');
    await page.getByRole('link', { name: /^Skyjo/ }).click();
    await page.getByRole('link', { name: 'Bearbeiten' }).click();
    const editor = page.getByRole('dialog', { name: 'Spiel bearbeiten' });
    await editor.getByRole('radio', { name: /Meiste Punkte gewinnen/ }).click();
    await editor.getByRole('button', { name: 'Änderungen speichern' }).click();

    const question = page.getByRole('alertdialog', { name: 'Wertung umkehren?' });
    await expect(question).toContainText('Sieger und Plätze von 1 Ergebnis werden neu bestimmt');
    await question.getByRole('button', { name: 'Umkehren' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Skyjo', level: 1 })).toBeVisible();

    // Clara has the most points: she wins now.
    await page.goto('/#/verwaltung');
    await page.getByRole('link', { name: /^Letzte Partien/ }).click();
    await expect(page.getByRole('link', { name: /^Skyjo, .*Clara gewinnt$/u })).toBeVisible();
  });
});
