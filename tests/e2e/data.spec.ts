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
async function standInForSharing(page: Page, isHomeScreenApp = false): Promise<void> {
  await page.addInitScript((isApp) => {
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
    // Safari on iPhone and iPad tells whether the app runs from the home screen (ADR-034).
    if (isApp) {
      Object.defineProperty(navigator, 'standalone', { value: true, configurable: true });
    }
  }, isHomeScreenApp);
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

// Writes the state of backups and changes straight into the database (Architecture 7.4), as if
// the last backup was long ago; afterwards the page shows it anew.
async function setBackupState(
  page: Page,
  value: { lastFullBackupAt: string; lastUserDataChangeAt: string },
): Promise<void> {
  await page.evaluate(async (state) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('boardbrain');
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = () => {
        reject(new Error(String(request.error)));
      };
    });
    const transaction = db.transaction('meta', 'readwrite');
    transaction.objectStore('meta').put({ key: 'state', value: state });
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => {
        resolve();
      };
      transaction.onerror = () => {
        reject(new Error(String(transaction.error)));
      };
    });
    db.close();
  }, value);
  await page.reload();
}

// The colour of a warning as the browser computes it from the token of the app.
async function warningColour(page: Page): Promise<string> {
  return page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--color-danger-text)';
    document.body.append(probe);
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  });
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
    // Decision 04.12.2026 F1: the warning in the error colour, apart from the orange accent.
    await expect(lastBackup).toHaveCSS('color', await warningColour(page));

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
    // B1: nothing changed since, so the value stays pale like its label.
    const label = await page
      .getByRole('term')
      .first()
      .evaluate((element) => getComputedStyle(element).color);
    await expect(lastBackup).not.toHaveCSS('color', await warningColour(page));
    await expect(page.getByText('keine Änderungen')).toHaveCSS('color', label);
  });

  test('FA-EI-05: the values that make a backup due warn (decision 04.12.2026, N1)', async ({
    page,
  }) => {
    // Ten results recorded on 01.11.2026 after a backup long before.
    await seedResults(
      page,
      TABLE,
      Array.from({ length: 10 }, () => ({ date: '2026-11-01', game: 'Uno', winners: ['Anna'] })),
    );
    await page.goto('/#/daten');
    await setBackupState(page, {
      lastFullBackupAt: '2026-10-01T18:00:00.000Z',
      lastUserDataChangeAt: '2026-11-01T10:10:00.000Z',
    });
    const [lastBackup, since] = [
      page.getByRole('definition').first(),
      page.getByRole('definition').nth(1),
    ];

    await expect(since).toHaveText(/^\d+ neu$/u);
    const warning = await warningColour(page);
    await expect(lastBackup).toHaveCSS('color', warning);
    await expect(since).toHaveCSS('color', warning);
  });

  test('V2: "gerade eben" turns into the time after a minute', async ({ page }) => {
    await page.clock.install();
    await seedResults(page, TABLE, [{ date: day(0), game: 'Uno', winners: ['Anna'] }]);
    await page.goto('/#/daten');
    const lastBackup = page.getByRole('definition').first();

    await page.getByRole('button', { name: 'Backup speichern' }).click();
    await expect(lastBackup).toHaveText('gerade eben');
    await page.clock.runFor(75_000);

    await expect(lastBackup).toHaveText(/^heute, \d{2}:\d{2}$/u);
  });

  test('ADR-034: in the app on the home screen of an iPad one button saves through the menu', async ({
    page,
  }) => {
    await standInForSharing(page, true);
    await seedResults(page, TABLE, [{ date: day(0), game: 'Uno', winners: ['Anna'] }]);
    await page.goto('/#/daten');

    await expect(page.getByRole('button', { name: /teilen$/u })).toHaveCount(0);
    await page.getByRole('button', { name: 'Backup speichern' }).click();

    await expect(page.getByRole('button', { name: 'Gespeichert' })).toBeVisible();
    expect((await sharedFiles(page)).map((file) => file.name)).toEqual([
      expect.stringMatching(/_backup\.json\.txt$/u),
    ]);
    await expect(page.getByRole('definition').first()).toHaveText('gerade eben');

    // The partial export has one button as well.
    await page.getByRole('link', { name: /^Spiele/u }).click();
    await page.getByRole('checkbox', { name: 'Uno' }).click();
    await expect(page.getByRole('button', { name: /speichern$/u })).toHaveCount(0);
    await page.getByRole('button', { name: '1 Spiel teilen' }).click();
    await expect(page.getByRole('button', { name: 'Geteilt' })).toBeVisible();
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

  test('the day headings turn "heute" into "gestern" after midnight', async ({ page }) => {
    const evening = new Date();
    evening.setHours(23, 58, 0, 0);
    await page.clock.install({ time: evening });
    await seedResults(page, TABLE, [{ date: day(0), game: 'Uno', winners: ['Anna'] }]);
    await page.goto('/#/daten/partien');
    await page.getByRole('link', { name: /Freitagsrunde/u }).click();
    await expect(page.getByRole('heading', { name: /^Heute, /u })).toBeVisible();

    await page.clock.runFor(3 * 60_000);

    await expect(page.getByRole('heading', { name: /^Gestern, /u })).toBeVisible();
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

// Real touches through the Chrome DevTools Protocol: Playwright's own touch only taps.
type TouchType = 'touchStart' | 'touchMove' | 'touchEnd';

async function fingerOn(
  page: Page,
): Promise<(type: TouchType, x?: number, y?: number) => Promise<void>> {
  const cdp = await page.context().newCDPSession(page);
  return async (type, x = 0, y = 0) => {
    await cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    });
  };
}

async function centerOf(page: Page, index: number): Promise<{ x: number; y: number }> {
  const box = await page.getByRole('checkbox').nth(index).boundingBox();
  return { x: (box?.x ?? 0) + (box?.width ?? 0) / 2, y: (box?.y ?? 0) + (box?.height ?? 0) / 2 };
}

// The center of a row once the list no longer moves.
async function restingCenterOf(page: Page, index: number): Promise<{ x: number; y: number }> {
  let center = await centerOf(page, index);
  await expect
    .poll(async () => {
      const before = center;
      await page.waitForTimeout(150);
      center = await centerOf(page, index);
      return center.y === before.y;
    })
    .toBe(true);
  return center;
}

test.describe('US-EI-02 marking many by holding and dragging (design I4-B Z1)', () => {
  test('AK-6: marks and loosens rows by dragging, scrolls at the edge', async ({
    page,
    browserName,
  }, testInfo) => {
    test.skip(browserName !== 'chromium', 'touches through the Chrome DevTools Protocol');
    const pad = (value: number): string => String(value).padStart(2, '0');
    await seedResults(
      page,
      TABLE,
      Array.from({ length: 20 }, (_, index) => ({
        date: day(Math.floor(index / 5)),
        time: `19:${pad(index)}`,
        game: 'Uno',
        winners: ['Anna'],
      })),
    );
    await page.goto('/#/daten');
    await page.getByRole('link', { name: /^Partien einzeln wählen/u }).click();
    await page.getByRole('link', { name: /Freitagsrunde/u }).click();
    await expect(page.getByRole('checkbox')).toHaveCount(20);
    const marks = page.getByRole('checkbox');
    const checked = page.getByRole('checkbox', { checked: true });
    const finger = await fingerOn(page);

    // Hold the first row, then drag over the next two.
    const first = await centerOf(page, 0);
    const third = await centerOf(page, 2);
    await finger('touchStart', first.x, first.y);
    await page.waitForTimeout(600);
    for (let step = 1; step <= 6; step += 1) {
      await finger('touchMove', first.x, first.y + ((third.y - first.y) * step) / 6);
    }
    await finger('touchEnd');
    await expect(checked).toHaveCount(3);
    await expect(marks.nth(3)).not.toBeChecked();

    // A tap still marks a single row.
    await marks.nth(3).click();
    await expect(checked).toHaveCount(4);

    // Starting on a marked row loosens the rows dragged over.
    const second = await centerOf(page, 1);
    await finger('touchStart', second.x, second.y);
    await page.waitForTimeout(600);
    for (let step = 1; step <= 4; step += 1) {
      await finger('touchMove', second.x, second.y + ((third.y - second.y) * step) / 4);
    }
    await finger('touchEnd');
    await expect(checked).toHaveCount(2);
    await expect(marks.nth(0)).toBeChecked();
    await expect(marks.nth(3)).toBeChecked();

    // A quick swipe scrolls and marks nothing.
    await finger('touchStart', third.x, third.y);
    for (let step = 1; step <= 4; step += 1) {
      await finger('touchMove', third.x, third.y - 40 * step);
    }
    await finger('touchEnd');
    await expect(checked).toHaveCount(2);

    // On a phone the list is longer than the screen: above the buttons it scrolls along.
    if (testInfo.project.name === 'chromium-phone') {
      const buttons = await page.getByRole('button', { name: /Partien speichern$/u }).boundingBox();
      // The quick swipe glides on, how far depends on the machine: back to the top once it rests.
      await restingCenterOf(page, 4);
      await marks.first().scrollIntoViewIfNeeded();
      const start = await restingCenterOf(page, 4);
      await expect(marks.nth(4)).toBeInViewport();
      const edge = (buttons?.y ?? 0) - 30;
      await finger('touchStart', start.x, start.y);
      await page.waitForTimeout(600);
      await finger('touchMove', start.x, (start.y + edge) / 2);
      await finger('touchMove', start.x, edge);
      await expect(marks.last()).toBeChecked();
      await finger('touchEnd');
      await expect(page.getByRole('button', { name: '18 Partien speichern' })).toBeVisible();
    }
  });

  test('AK-6: marks rows by dragging with the mouse', async ({ page }) => {
    await seedResults(
      page,
      TABLE,
      ['Uno', 'Skyjo', 'Uno', 'Skyjo'].map((game) => ({ date: day(0), game, winners: ['Ben'] })),
    );
    await page.goto('/#/daten');
    await page.getByRole('link', { name: /^Spiele/u }).click();
    await expect(page.getByRole('checkbox')).toHaveCount(2);
    const first = await centerOf(page, 0);
    const second = await centerOf(page, 1);

    await page.mouse.move(first.x, first.y);
    await page.mouse.down();
    await page.waitForTimeout(600);
    await page.mouse.move(second.x, second.y, { steps: 5 });
    await page.mouse.up();

    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(2);
    await expect(page.getByRole('button', { name: '2 Spiele speichern' })).toBeVisible();
  });
});
