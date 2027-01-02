import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { fingerOn } from './fingers';
import { expect, test } from './fixtures';
import { importFileOf, ownFileOf, seedResults } from './seedDatabase';

// Your table and a friend's file of the same evening: Emil is your David, Skyjo has points there.
const LOCAL = { name: 'Freitagsrunde', members: ['Anna', 'Ben', 'Clara', 'David'] };
const FILE = { name: 'Freitagsrunde', members: ['Anna', 'Ben', 'Clara', 'Emil'] };

async function openFile(page: Page): Promise<void> {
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
}

async function chooseFile(page: Page): Promise<void> {
  await openFile(page);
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

    // Step 4: the match of the same evening is perhaps already yours (P3); the card asks, and
    // your match stays as it is (M1, W1 of round 7).
    await expect(page.getByText('Schritt 4 von 4 · Partien')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Aus der Datei' })).toBeVisible();
    await expect(page.getByText('Dieselbe Partie bei dir?')).toBeVisible();
    const mine = page.getByRole('radio', { name: 'Skyjo · 20:00: Deine von 20:00' });
    await expect(mine).toContainText(/^Deine von 20:00gleiche Uhrzeit · .+ · deine bleibt$/u);
    await page.getByRole('button', { name: 'Skyjo · 20:00: Andere …' }).click();
    const same = page.getByRole('dialog', { name: 'Skyjo · 20:00: Dieselbe Partie bei dir?' });
    await expect(same.getByRole('radio', { name: /^Nein · neue Partie/u })).toBeVisible();
    await same.getByRole('radio', { name: /^Deine von 20:00/u }).click();
    await expect(same).toBeHidden();
    await expect(mine).toBeChecked();
    await next.click();

    // The summary names what changes at your place before anything is written.
    await expect(page.getByRole('heading', { name: 'Das passiert' })).toBeVisible();
    await expect(page.getByText('Spiel „Skyjo“ zählt ab jetzt Punkte')).toBeVisible();
    await expect(page.getByText('1 neu · 1 schon da')).toBeVisible();
    await page.getByRole('button', { name: 'Importieren' }).click();

    await expect(page.getByRole('heading', { name: 'Import fertig' })).toBeVisible();
    // The import is the news; the snapshot is a note below it.
    await expect(page.getByRole('heading', { name: 'Übernommen' })).toBeVisible();
    await expect(page.getByText(/^Backup vom /u)).toBeVisible();
    await expect(page.getByText('Rückgängig unter „Letzte Importe“')).toBeVisible();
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

  test('K4 (PO 09.12.2026): your result entered after midnight is asked, its day marked', async ({
    page,
  }) => {
    // You entered the Skyjo of the evening by hand after midnight: the next day, without a time.
    await seedResults(page, LOCAL, [{ date: '2026-11-11', game: 'Skyjo', winners: ['Anna'] }]);
    await page.goto('/#/daten?reiter=import');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Datei wählen' }).click();
    await (
      await chooser
    ).setFiles(
      importFileOf(FILE, [{ date: '2026-11-10', time: '23:30', game: 'Skyjo', winners: ['Anna'] }]),
    );
    await page.getByRole('button', { name: 'Alles übernehmen' }).click();
    const next = page.getByRole('button', { name: /^(Weiter|Noch \d+ offen)/u });
    await page.getByRole('radio', { name: 'Skyjo: Skyjo' }).click();
    await next.click();
    await page.getByRole('radio', { name: 'Freitagsrunde: Freitagsrunde' }).click();
    for (const name of ['Anna', 'Ben', 'Clara']) {
      await page.getByRole('radio', { name: `${name}: ${name}` }).click();
    }
    await page.getByRole('button', { name: 'Emil: Wählen …' }).click();
    await page
      .getByRole('dialog', { name: 'Emil zuordnen' })
      .getByRole('button', { name: 'David Freitagsrunde' })
      .click();
    await next.click();

    // Another day is only asked, not suggested; its day stands first in the hint. It is a day of
    // 2026, so the app names its year since 2027.
    await expect(page.getByText('Schritt 4 von 4 · Partien')).toBeVisible();
    await page.getByRole('button', { name: 'Skyjo · 23:30: Partie wählen …' }).click();
    const same = page.getByRole('dialog', { name: 'Skyjo · 23:30: Dieselbe Partie bei dir?' });
    const mine = same.getByRole('radio', { name: /^Deine ohne Uhrzeit/u });
    await expect(mine).toContainText('Mi, 11.11.2026 · eine ohne Uhrzeit · deine bleibt');
    await mine.click();
    await expect(same).toBeHidden();
    await expect(
      page.getByRole('radio', { name: 'Skyjo · 23:30: Deine ohne Uhrzeit' }),
    ).toContainText('Mi, 11.11.2026 · deine bleibt · ändern');
    await expect(next).toHaveText('Weiter');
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

  test('L6 of PO 08.12.2026: forward after a changed answer stays at the change', async ({
    page,
  }) => {
    await chooseFile(page);
    await page.getByRole('radio', { name: 'Skyjo: Skyjo' }).click();
    await page.getByRole('button', { name: 'Punkte einschalten' }).click();
    await page.getByRole('button', { name: 'Weiter' }).click();
    await expect(page.getByText('Schritt 2 von 4 · Tische')).toBeVisible();

    // Back, Skyjo anew: the tables may ask anew, so forward does not pass them.
    await page.goBack();
    await expect(page.getByText('Schritt 1 von 4 · Spiele')).toBeVisible();
    await page.getByRole('button', { name: 'Skyjo: Andere …' }).click();
    await page.getByRole('button', { name: /^Neu anlegen/u }).click();
    await page
      .getByRole('dialog', { name: 'Neues Spiel' })
      .getByRole('button', { name: 'Spiel anlegen' })
      .click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await page.goForward();
    await expect(page.getByText('Schritt 1 von 4 · Spiele')).toBeVisible();
    await expect(page.getByText('Schritt 2 von 4 · Tische')).toBeHidden();
    await page.getByRole('button', { name: 'Weiter' }).click();
    await expect(page.getByText('Schritt 2 von 4 · Tische')).toBeVisible();
    // One back leads to the games again, not to a copy of the tables.
    await page.goBack();
    await expect(page.getByText('Schritt 1 von 4 · Spiele')).toBeVisible();
  });

  test('PO 08.12.2026: a changed table names its values, frames the more open one, and turns blue', async ({
    page,
  }) => {
    const pair = { name: 'Zu zweit', members: ['Anna', 'Ben'] };
    const results = [
      { date: '2026-11-16', time: '19:00', game: 'Kniffel', winners: ['Ben'], scores: [212, 245] },
    ];
    await seedResults(page, pair, results, { Kniffel: 'highest-wins' });
    await page.goto('/#/daten?reiter=import');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Datei wählen' }).click();
    // On your tablet the table plays only Kniffel and has other colours; colours never count.
    const file = ownFileOf(pair, results, { Kniffel: 'highest-wins' }, (records) => {
      const [kniffel] = records.games;
      if (kniffel === undefined) {
        throw new Error('no Kniffel');
      }
      return {
        ...records,
        groups: records.groups.map((group) => ({
          ...group,
          binding: { kind: 'game', gameId: kniffel.id },
          members: [...group.members].reverse().map(({ personId }, seat) => ({
            personId,
            groupColor: group.members[seat]?.groupColor ?? 'red',
          })),
        })),
      };
    });
    await (await chooser).setFiles(file);
    await page.getByRole('button', { name: 'Alles übernehmen' }).click();

    await expect(page.getByText('Bei dir anders: Was gespielt wird')).toBeVisible();
    // H5 of round 6: the more open answer is framed like a suggestion, the other one is not.
    const keep = page.getByRole('radio', { name: 'Zu zweit: Meine behalten · lässt mehr offen' });
    const take = page.getByRole('radio', { name: 'Zu zweit: Übernehmen', exact: true });
    await expect(keep).toContainText('Alle Spiele');
    await expect(take).toContainText('Nur Kniffel');
    const frame = (radio: typeof keep): Promise<string> =>
      radio.evaluate((box) => getComputedStyle(box).borderTopStyle);
    expect(await frame(keep)).toBe('dashed');
    expect(await frame(take)).toBe('solid');
    await expect(keep).not.toBeChecked();

    await take.click();
    await page.getByRole('button', { name: 'Weiter' }).click();
    await expect(page.getByRole('heading', { name: 'Das passiert' })).toBeVisible();
    const tables = page.getByText('Tische', { exact: true }).locator('..');
    await expect(tables).toContainText('Zu zweit · Nur Kniffel');
    const stripe = await tables.evaluate((part) => getComputedStyle(part).borderLeftColor);
    const info = await page.evaluate(() => {
      const probe = document.createElement('i');
      probe.style.color = 'var(--color-status-info)';
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
    expect(stripe).toBe(info);

    // US-EI-06 AK-3 (PO 09.12.2026): the page of the import names what changed at the table.
    await page.getByRole('button', { name: 'Importieren' }).click();
    await page.getByRole('button', { name: 'Fertig' }).click();
    await page.getByRole('link', { name: /^Heute, \d{2}:\d{2}/u }).click();
    const changed = page.getByRole('list', { name: 'Tische' });
    await expect(changed).toContainText('Zu zweit');
    await expect(changed).toContainText('Nur Kniffel');
  });

  test('US-EI-05: a new person of "Wer ist wer?" leads to a new table', async ({ page }) => {
    await chooseFile(page);
    await page.getByRole('radio', { name: 'Skyjo: Skyjo' }).click();
    await page.getByRole('button', { name: 'Punkte einschalten' }).click();
    await page.getByRole('button', { name: /^(Weiter|Noch \d+ offen)/u }).click();
    await page.getByRole('radio', { name: 'Freitagsrunde: Freitagsrunde' }).click();
    await page.getByRole('button', { name: 'Emil: Wählen …' }).click();
    const sheet = page.getByRole('dialog', { name: 'Emil zuordnen' });
    await expect(sheet.getByText('Neue Person?')).toBeVisible();
    await sheet.getByRole('button', { name: 'Tisch neu anlegen' }).click();
    const create = page.getByRole('dialog', { name: 'Neuer Tisch' });
    await create.getByRole('button', { name: 'Tisch anlegen' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
    // The table is answered; its persons are asked in their own step.
    await expect(page.getByRole('button', { name: 'Weiter' })).toBeEnabled();
  });

  test('PO 08.12.2026: a new table shows every person, also those known here', async ({ page }) => {
    // Your own backup, changed on another device: a table of its own, David is Emil there.
    await seedResults(page, LOCAL, [{ date: '2026-11-12', winners: ['David'] }]);
    await page.goto('/#/daten');
    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Backup speichern' }).click();
    const backup = readFileSync(await (await downloading).path(), 'utf8');
    const groupId = /"groupId": ?"([^"]+)"/u.exec(backup)?.[1] ?? '';
    const davidId = /"id": ?"([^"]+)",\s*"name": ?"David"/u.exec(backup)?.[1] ?? '';
    expect(groupId).not.toBe('');
    expect(davidId).not.toBe('');
    const changed = backup
      .replaceAll(groupId, '00000000-0000-4000-8000-0000000000a1')
      .replaceAll(davidId, '00000000-0000-4000-8000-0000000000e1')
      .replace(/"name": ?"David"/u, '"name": "Emil"');
    await page.goto('/#/daten?reiter=import');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Datei wählen' }).click();
    await (
      await chooser
    ).setFiles({
      name: 'changed.json',
      mimeType: 'application/json',
      buffer: Buffer.from(changed),
    });
    await page.getByRole('button', { name: 'Alles übernehmen' }).click();

    await page.getByRole('radio', { name: 'Freitagsrunde: Freitagsrunde' }).click();
    await page.getByRole('button', { name: 'Emil: Wählen …' }).click();
    await page.getByRole('button', { name: 'Tisch neu anlegen' }).click();
    const create = page.getByRole('dialog', { name: 'Neuer Tisch' });
    await create.getByRole('textbox').fill('Freitagsrunde 2');
    // K-57: the cards of its persons close and the page gets short; "Weiter" stays in its place
    // meanwhile instead of sliding up over the empty page.
    const places = page.evaluate(async () => {
      const seen: number[] = [];
      const isClosing = (): boolean =>
        [...document.querySelectorAll('h3')].some((head) =>
          head.textContent.startsWith('Wer ist wer?'),
        );
      while (isClosing()) {
        const button = [...document.querySelectorAll('main button')].find((one) =>
          /^(?:Weiter|Noch \d+ offen)/u.test(one.textContent),
        );
        seen.push(Math.round(button?.getBoundingClientRect().top ?? -1));
        await new Promise(requestAnimationFrame);
      }
      return seen;
    });
    await create.getByRole('button', { name: 'Tisch anlegen' }).click();
    await page.getByRole('button', { name: 'Weiter' }).click();
    const tops = await places;
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(2);

    await expect(page.getByText('Schritt 3 von 4 · Personen')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Am Tisch „Freitagsrunde“' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Emil: Wählen …' })).toBeVisible();
    const known = page.getByRole('listitem').filter({ hasText: 'schon bei dir' });
    await expect(known).toHaveCount(3);
    for (const name of ['Anna', 'Ben', 'Clara']) {
      await expect(known.filter({ hasText: name })).toHaveCount(1);
    }
  });

  test('US-EI-04 AK-6, AK-7: taking the points of the file for your own game asks first', async ({
    page,
  }) => {
    // Your own backup, changed on another device: Skyjo counts points there.
    await seedResults(page, LOCAL, [
      { date: '2026-11-10', time: '20:00', game: 'Skyjo', winners: ['Anna'] },
    ]);
    await page.goto('/#/daten');
    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Backup speichern' }).click();
    const backup = readFileSync(await (await downloading).path(), 'utf8');
    const changed = backup.replace(/"name": ?"Skyjo",/u, '$&"scoring":"lowest-wins",');
    expect(changed).not.toBe(backup);
    await page.goto('/#/daten?reiter=import');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Datei wählen' }).click();
    await (
      await chooser
    ).setFiles({ name: 'backup.json.txt', mimeType: 'text/plain', buffer: Buffer.from(changed) });
    await page.getByRole('button', { name: 'Alles übernehmen' }).click();

    const take = page.getByRole('radio', { name: 'Skyjo: Punkte: Wenigste Punkte gewinnen' });
    const change = page.getByRole('dialog', { name: 'Dein Spiel „Skyjo“ ändert sich' });
    await take.click();
    await expect(change.getByText('Deine Partie ohne Punkte behält ihre Sieger')).toBeVisible();
    await change.getByRole('button', { name: 'Abbrechen' }).click();
    await expect(take).not.toBeChecked();

    await take.click();
    await change.getByRole('button', { name: 'Punkte übernehmen' }).click();
    await expect(change).toBeHidden();
    await expect(take).toBeChecked();
    // Keeping your own rule needs no question.
    await page.getByRole('radio', { name: 'Skyjo: Punkte: Keine Punkte' }).click();
    await expect(change).toBeHidden();
  });

  test('US-EI-04 AK-8: your game in the file may be another game', async ({ page }) => {
    // Your own backup, changed on another device: Skyjo was renamed there.
    await seedResults(page, LOCAL, [
      { date: '2026-11-10', time: '20:00', game: 'Skyjo', winners: ['Anna'] },
    ]);
    await page.goto('/#/daten');
    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Backup speichern' }).click();
    const backup = readFileSync(await (await downloading).path(), 'utf8');
    const changed = backup.replace(/"name": ?"Skyjo",/u, '"name": "Skyjo Action",');
    expect(changed).not.toBe(backup);
    await page.goto('/#/daten?reiter=import');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Datei wählen' }).click();
    await (
      await chooser
    ).setFiles({ name: 'backup.json.txt', mimeType: 'text/plain', buffer: Buffer.from(changed) });
    await page.getByRole('button', { name: 'Alles übernehmen' }).click();

    await page.getByRole('button', { name: 'Eigenes Spiel wählen' }).click();
    const sheet = page.getByRole('dialog', { name: 'Skyjo Action zuordnen' });
    await expect(sheet.getByText('Nur Partien, die du noch nicht hast')).toBeVisible();
    await sheet.getByRole('button', { name: /^Neu anlegen/u }).click();
    const create = page.getByRole('dialog', { name: 'Neues Spiel' });
    await expect(create.getByRole('textbox')).toHaveValue('Skyjo Action');
    await create.getByRole('button', { name: 'Spiel anlegen' }).click();
    await expect(page.getByText('Dein „Skyjo“ bleibt, wie es ist')).toBeVisible();

    // Back to the same game: the settings are asked again.
    await page.getByRole('radio', { name: 'Skyjo Action: Skyjo Action · ändern' }).click();
    await page.getByRole('button', { name: 'Wie dein „Skyjo“' }).click();
    await expect(
      page.getByRole('radio', { name: 'Skyjo Action: Name: Skyjo', exact: true }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Eigenes Spiel wählen' }).click();
    await sheet.getByRole('button', { name: /^Neu anlegen/u }).click();
    await create.getByRole('button', { name: 'Spiel anlegen' }).click();
    await page.getByRole('button', { name: 'Weiter' }).click();
    await expect(page.getByRole('heading', { name: 'Das passiert' })).toBeVisible();
    await expect(page.getByText('Skyjo Action · neu')).toBeVisible();
    await page.getByRole('button', { name: 'Importieren' }).click();
    await expect(page.getByRole('heading', { name: 'Übernommen' })).toBeVisible();
  });

  test('design I4-B Z1: holding and dragging marks a table and a game with their matches', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'touches through the Chrome DevTools Protocol');
    await openFile(page);
    await page.getByRole('button', { name: 'Auswählen' }).click();
    const table = page.getByRole('checkbox', { name: /^Freitagsrunde/u });
    const skyjo = page.getByRole('checkbox', { name: /^Skyjo/u }).first();
    await expect(table).not.toBeChecked();
    const box = async (index: number): Promise<{ x: number; y: number }> => {
      const found = await page.getByRole('checkbox').nth(index).boundingBox();
      return {
        x: (found?.x ?? 0) + (found?.width ?? 0) / 2,
        y: (found?.y ?? 0) + (found?.height ?? 0) / 2,
      };
    };
    const first = await box(0);
    const second = await box(1);
    const finger = await fingerOn(page);
    await finger('touchStart', first.x, first.y);
    await page.waitForTimeout(600);
    for (let step = 1; step <= 4; step += 1) {
      await finger('touchMove', first.x, first.y + ((second.y - first.y) * step) / 4);
    }
    await finger('touchEnd');
    await expect(table).toBeChecked();
    await expect(skyjo).toBeChecked();
    // The table marked every one of its matches, so all matches are marked too.
    await expect(page.getByRole('checkbox', { checked: false })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Weiter · 2 Partien' })).toBeEnabled();
  });
});

test.describe('US-EI-06 the last imports (E-83, E-86)', () => {
  test('AK-1 to AK-3, AK-5: shows what an import took over, undoes it and undoes that', async ({
    page,
  }) => {
    // Your own backup from another device with one match more: it comes in without a question.
    const kept = { date: '2026-11-12', winners: ['Ben'] };
    await seedResults(page, LOCAL, [kept]);
    await page.goto('/#/daten?reiter=import');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Datei wählen' }).click();
    await (
      await chooser
    ).setFiles(ownFileOf(LOCAL, [kept, { date: '2026-11-15', winners: ['Clara'] }], {}, (r) => r));
    await page.getByRole('button', { name: 'Alles übernehmen' }).click();
    await page.getByRole('button', { name: 'Importieren' }).click();
    await expect(page.getByText('Rückgängig unter „Letzte Importe“')).toBeVisible();
    await page.getByRole('button', { name: 'Fertig' }).click();

    // AK-1: the import with day and time, what it took over first, and the file.
    await expect(page.getByRole('heading', { name: 'Letzte Importe' })).toBeVisible();
    const row = page.getByRole('link', { name: /^Heute, \d{2}:\d{2}/u });
    await expect(row).toContainText('1 Partie neu');
    await expect(row).toContainText('boardbrain_2026-11-20_2000_backup.json.txt');
    await row.click();

    // AK-3: the file, the counts and the new match, which opens its result.
    await expect(page.getByRole('heading', { name: /^Import von heute, /u })).toBeVisible();
    await expect(page.getByText('boardbrain_2026-11-20_2000_backup.json.txt')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Neue Partien' })).toBeVisible();
    await page.getByRole('link', { name: /Clara gewinnt$/u }).click();
    await expect(page.getByRole('link', { name: 'Bearbeiten' })).toBeVisible();
    await page.goBack();

    // AK-2: "Rückgängig" warns first, then restores the state before the import.
    await page.getByRole('button', { name: 'Rückgängig' }).click();
    const sheet = page.getByRole('dialog', { name: 'Import rückgängig machen?' });
    await expect(sheet.getByText('Alles seit dem Import geht verloren')).toBeVisible();
    await sheet.getByRole('button', { name: 'Rückgängig' }).click();
    const bar = page.getByRole('status');
    await expect(bar).toContainText('Import rückgängig gemacht');

    // AK-5: it no longer takes effect, without "Rückgängig" and without its matches.
    await expect(page.getByText('Wirkt nicht mehr')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Neue Partien' })).toBeHidden();
    await expect(
      page.getByText('Rückgängig gemacht oder älterer Stand wiederhergestellt'),
    ).toBeVisible();
    // Only the bar still offers "Rückgängig".
    await expect(page.getByRole('button', { name: 'Rückgängig', exact: true })).toHaveCount(1);

    // AK-5: undoing that brings it back.
    await bar.getByRole('button', { name: 'Rückgängig' }).click();
    await expect(page.getByRole('status')).toHaveText('Rückgängig gemacht');
    await expect(page.getByText('Wirkt nicht mehr')).toBeHidden();
    await expect(page.getByRole('link', { name: /Clara gewinnt$/u })).toBeVisible();
    await page.goBack();
    await expect(row).toContainText('1 Partie neu');
  });
});
