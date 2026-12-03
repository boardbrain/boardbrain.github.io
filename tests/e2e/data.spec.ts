import { readFileSync } from 'node:fs';
import type { Download, Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { seedResults } from './seedDatabase';

const TABLE = { name: 'Freitagsrunde', members: ['Anna', 'Ben', 'Clara', 'David'] };
const STAMP = String.raw`\d{4}-\d{2}-\d{2}_\d{4}`;

function day(back: number): string {
  const date = new Date();
  date.setDate(date.getDate() - back);
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// The share menu of the system cannot be operated in a test: a stand-in keeps the name and text of
// every shared file on the page (Architecture 8.3). Like Chromium, it only works when called on
// the navigator itself ("Illegal invocation" otherwise) and refuses files other than `.txt` with
// `text/plain`, although `canShare` says yes (ADR-033).
async function standInForSharing(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const shared: { name: string; text: string }[] = [];
    function canShare(this: unknown): boolean {
      if (this !== navigator) {
        throw new TypeError('Illegal invocation');
      }
      return true;
    }
    async function share(this: unknown, { files }: { files: File[] }): Promise<void> {
      if (this !== navigator) {
        throw new TypeError('Illegal invocation');
      }
      if (files.some((file) => !file.name.endsWith('.txt') || file.type !== 'text/plain')) {
        throw new DOMException('Permission denied', 'NotAllowedError');
      }
      for (const file of files) {
        shared.push({ name: file.name, text: await file.text() });
      }
    }
    Object.defineProperty(window, 'sharedFiles', { value: shared });
    Object.defineProperty(navigator, 'canShare', { value: canShare, configurable: true });
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
  });
}

async function sharedFiles(page: Page): Promise<{ name: string; text: string }[]> {
  const raw: unknown = JSON.parse(
    await page.evaluate(() => JSON.stringify(Reflect.get(window, 'sharedFiles') ?? [])),
  );
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.flatMap((entry: unknown) =>
    typeof entry === 'object' &&
    entry !== null &&
    'name' in entry &&
    'text' in entry &&
    typeof entry.name === 'string' &&
    typeof entry.text === 'string'
      ? [{ name: entry.name, text: entry.text }]
      : [],
  );
}

async function textOf(download: Download): Promise<string> {
  return readFileSync(await download.path(), 'utf8');
}

test.describe('US-EI-01 backup (design I4-B)', () => {
  test('AK-4, AK-5: saves the backup as a file and notes it as the last one', async ({ page }) => {
    await seedResults(page, TABLE, [
      { date: day(1), game: 'Uno', winners: ['Anna'] },
      { date: day(0), time: '19:30', game: 'Skyjo', winners: ['Ben'] },
    ]);
    await page.getByRole('link', { name: 'Daten' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Daten' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Export' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const lastBackup = page.getByRole('definition').first();
    await expect(lastBackup).toHaveText('noch nie');

    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Backup speichern' }).click();
    const download = await downloading;

    expect(download.suggestedFilename()).toMatch(
      new RegExp(`^boardbrain_${STAMP}_backup\\.json\\.txt$`),
    );
    const file: unknown = JSON.parse(await textOf(download));
    expect(file).toMatchObject({ format: 'boardbrain-export', scope: { type: 'full' } });
    await expect(page.getByRole('button', { name: 'Gespeichert' })).toBeVisible();
    await expect(lastBackup).toHaveText('gerade eben');
    await expect(page.getByText('keine Änderungen')).toBeVisible();
  });

  test('explains the backup in a sheet', async ({ page }) => {
    await page.goto('/#/daten');

    await expect(page.getByText('Noch keine Daten')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Backup speichern' })).toBeDisabled();
    await page.getByRole('button', { name: 'So funktioniert das Backup' }).click();

    await expect(page.getByRole('heading', { name: 'Vertraulich' })).toBeVisible();
  });
});

test.describe('US-EI-02 partial export (design I4-B)', () => {
  test('AK-1, AK-3, AK-5: shares the last entered matches, a table and saves a game', async ({
    page,
  }) => {
    await standInForSharing(page);
    await seedResults(page, TABLE, [
      { date: day(3), time: '20:15', game: 'Skyjo', winners: ['Clara'] },
      { date: day(1), game: 'Uno', winners: ['Anna'] },
      { date: day(0), time: '19:30', game: 'Uno', winners: ['David'] },
    ]);
    await page.goto('/#/daten');

    // AK-5: the newest entries of the table, all marked.
    await page
      .getByRole('link', { name: /Zuletzt eingetragen.*Freitagsrunde · 3 Partien/u })
      .click();
    await expect(page.getByRole('heading', { level: 1, name: 'Freitagsrunde' })).toBeVisible();
    const marks = page.getByRole('checkbox');
    await expect(marks).toHaveCount(3);
    for (const mark of await marks.all()) {
      await expect(mark).toBeChecked();
    }

    // P1: the game filter only shows, the marks stay.
    await page.getByRole('radio', { name: /Skyjo/u }).click();
    await expect(marks).toHaveCount(1);
    await marks.first().click();
    await expect(page.getByRole('button', { name: '2 Partien teilen' })).toBeVisible();
    await page.getByRole('button', { name: '2 Partien teilen' }).click();

    await expect(page.getByRole('button', { name: 'Geteilt' })).toBeVisible();
    const [matches] = await sharedFiles(page);
    expect(matches?.name).toMatch(
      new RegExp(`^boardbrain_${STAMP}_matches-freitagsrunde\\.json\\.txt$`),
    );
    expect(JSON.parse(matches?.text ?? '{}')).toMatchObject({
      scope: { type: 'matches' },
      data: { matches: [{ date: day(1) }, { date: day(0) }] },
    });

    // AK-1: whole tables.
    await page.goto('/#/daten');
    await page.getByRole('link', { name: /^Tische/u }).click();
    await expect(page.getByRole('button', { name: 'Tische teilen' })).toBeDisabled();
    await page.getByRole('checkbox', { name: 'Freitagsrunde' }).click();
    await page.getByRole('button', { name: '1 Tisch teilen' }).click();
    await expect(page.getByRole('button', { name: 'Geteilt' })).toBeVisible();
    expect((await sharedFiles(page)).at(-1)?.name).toMatch(/_table-freitagsrunde\.json\.txt$/u);

    // AK-1: whole games, saved instead of shared.
    await page.goto('/#/daten');
    await page.getByRole('link', { name: /^Spiele/u }).click();
    await page.getByRole('checkbox', { name: 'Uno' }).click();
    await page.getByRole('checkbox', { name: 'Skyjo' }).click();
    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: '2 Spiele speichern' }).click();
    expect((await downloading).suggestedFilename()).toMatch(/_2-games\.json\.txt$/u);
  });

  test('AK-1: chooses the table of single matches', async ({ page }) => {
    await seedResults(page, TABLE, [{ date: day(0), game: 'Uno', winners: ['Anna'] }]);
    await page.goto('/#/daten');

    await page.getByRole('link', { name: /^Partien einzeln wählen/u }).click();
    await expect(page.getByText('Von welchem Tisch?')).toBeVisible();
    await page.getByRole('link', { name: /Freitagsrunde.*zuletzt heute · 1 Partie/u }).click();

    await expect(page.getByRole('checkbox', { name: /Uno, Anna gewinnt/u })).not.toBeChecked();
    // Without file sharing in the browser of the test only saving is offered.
    await expect(
      page.getByRole('button', { name: /^Partien (teilen|speichern)$/u }),
    ).toBeDisabled();
  });
});
