import { expect, test, type Page } from '@playwright/test';
import { expectNoProblems, NARROWEST } from '../boundaryChecks';
import {
  ask,
  buildIdOf,
  buildOf,
  findUpdate,
  latestCacheOf,
  openApp,
  openContext,
  reloadInto,
  runningBuild,
  setUnknownScorePad,
  snapshotReasons,
  startPages,
  storedPersons,
  storePerson,
  waitForControl,
  type BuildName,
  type PagesServer,
} from './harness';

// US-UP-01, US-UP-02, ADR-035 (design I4-D): the update as the user sees it, with real builds on a
// server that behaves like GitHub Pages. The raw writes into the database stand for data entered
// before; the app reads them after the next load.

let server: PagesServer;

test.afterEach(async () => {
  await server.close();
});

// The hint, the sheet and the update without backup, as on a phone.
async function updateWithoutBackup(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Neue Version' }).click();
  const sheet = page.getByRole('dialog', { name: /^Update / });
  await sheet.getByRole('button', { name: 'Ohne Backup aktualisieren' }).click();
}

// Opens the app on `from` with a person, deploys `to` and waits until the app offers it.
async function offered(page: Page, to: BuildName): Promise<void> {
  await waitForControl(page);
  await storePerson(page);
  server.deploy(to);
  await findUpdate(page, to);
  await page.reload();
}

test('US-UP-01 to US-UP-03: hint, sheet, "Abbrechen", update with all data, "Was ist neu?"', async ({
  browser,
}) => {
  server = await startPages('a');
  const context = await openContext(browser, server);
  const page = await openApp(context);
  await offered(page, 'b');

  // AK-1: the hint on the start; the sheet names the versions and the last backup.
  await expect(page.getByText('Neue Version')).toBeVisible();
  await page.getByRole('button', { name: 'Neue Version' }).click();
  const sheet = page.getByRole('dialog', { name: /^Update .+ → / });
  await expect(sheet.getByText('Letztes Backup')).toBeVisible();
  await expect(sheet.getByText('noch nie')).toBeVisible();
  // AK-5: "Abbrechen" changes nothing, the hint stays.
  await sheet.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByText('Neue Version')).toBeVisible();
  expect(await buildOf(page)).toBe(await buildIdOf('a'));

  // AK-3, AK-4: the update takes the snapshot, switches and loads anew; nothing gets lost.
  await updateWithoutBackup(page);
  // US-UP-03 AK-1: "Was ist neu?" comes with the new build and tells the update.
  const news = page.getByRole('dialog', { name: 'Was ist neu?' });
  await expect(news.getByText('Aktualisiert auf')).toBeVisible({ timeout: 20_000 });
  expect(await buildOf(page)).toBe(await buildIdOf('b'));
  await expect(page.getByText('Neue Version')).toBeHidden();
  expect(await storedPersons(page)).toEqual(['Person A']);
  expect(await snapshotReasons(page)).toContain('before-update');

  // US-UP-03 AK-1: only once; AK-3: any time from the version in the settings.
  await news.getByRole('button', { name: 'Verstanden' }).click();
  await expect(news).toBeHidden();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Start' })).toBeAttached();
  await expect(news).toBeHidden();
  await page.goto('/#/einstellungen');
  await page.getByRole('button', { name: /Was ist neu\?/ }).click();
  await expect(news.getByText(/^Version .+ · /).first()).toBeVisible();
  await news.getByRole('button', { name: 'Verstanden' }).click();

  // US-UP-03 AK-2: another build of the same version only tells that it runs (E-110).
  await page.goto('/#/');
  server.deploy('c');
  await findUpdate(page, 'c');
  await page.reload();
  await updateWithoutBackup(page);
  await expect(page.getByRole('status')).toContainText('Aktualisiert auf', { timeout: 20_000 });
  expect(await buildOf(page)).toBe(await buildIdOf('c'));
  await expect(news).toBeHidden();
  await context.close();
});

test('US-UP-01 AK-1: on a return to the foreground the hint appears without a reload', async ({
  browser,
}) => {
  server = await startPages('a');
  const context = await openContext(browser, server);
  const page = await openApp(context);
  await waitForControl(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Start' })).toBeAttached();
  server.deploy('b');

  // The app looks for a new build itself; the service worker installs it and tells the window.
  await page.evaluate(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });

  await expect(page.getByText('Neue Version')).toBeVisible({ timeout: 25_000 });
  expect(await buildOf(page)).toBe(await buildIdOf('a'));
  await context.close();
});

test('US-UP-01 AK-2: while a score pad runs, the hint says to end it first', async ({
  browser,
}) => {
  server = await startPages('a');
  const context = await browser.newContext({
    baseURL: server.url,
    serviceWorkers: 'allow',
    viewport: { width: NARROWEST, height: 640 },
  });
  const page = await openApp(context);
  await waitForControl(page);
  await setUnknownScorePad(page, true);
  server.deploy('b');
  await findUpdate(page, 'b');
  await page.reload();

  await expect(page.getByRole('link', { name: /Notizblock/ })).toBeVisible();
  await expect(page.getByText('Zum Aktualisieren Notizblock beenden')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Neue Version', exact: true })).toBeHidden();
  await expectNoProblems(page, 'start with the waiting hint');

  await setUnknownScorePad(page, false);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Neue Version', exact: true })).toBeVisible();
  await expect(page.getByText('Zum Aktualisieren Notizblock beenden')).toBeHidden();
  await context.close();
});

test('H3: a build whose upgrade fails goes back to the previous one, data unchanged', async ({
  browser,
}) => {
  server = await startPages('a');
  const context = await openContext(browser, server);
  const page = await openApp(context);
  await offered(page, 'failing');

  await updateWithoutBackup(page);

  await expect(page.getByRole('heading', { name: 'Update fehlgeschlagen' })).toBeVisible({
    timeout: 20_000,
  });
  await page.getByRole('button', { name: 'Vorige Version starten' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Daten unverändert' })).toBeVisible({
    timeout: 20_000,
  });
  expect(await buildOf(page)).toBe(await buildIdOf('a'));
  expect(await storedPersons(page)).toEqual(['Person A']);
  // US-UP-03 AK-2: nothing is new after the way back.
  await expect(page.getByRole('dialog')).toBeHidden();
  await context.close();
});

test('R8, R5: an older schema is never offered; data of a newer build lead to it', async ({
  browser,
}) => {
  server = await startPages('upgrading');
  const context = await openContext(browser, server);
  const page = await openApp(context);
  await waitForControl(page);
  await storePerson(page);

  // R8: build a cannot open the data of this one, so it is not offered.
  server.deploy('a');
  await findUpdate(page, 'a');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Start' })).toBeAttached();
  await expect(page.getByText('Neue Version')).toBeHidden();

  // R5: should build a still run, e.g. served after the server went back, it touches nothing.
  await ask(page, { type: 'switch', cache: await latestCacheOf(page) });
  await reloadInto(page, 'a');
  await expect(page.getByRole('heading', { name: 'Daten neuer als App' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Neu laden' })).toBeVisible();

  // Once the newer build is there again, the screen leads to it.
  server.deploy('upgrading');
  await findUpdate(page, 'upgrading');
  await page.reload();
  await page.getByRole('button', { name: 'Neueste Version starten' }).click();
  await expect
    .poll(() => runningBuild(page), { timeout: 20_000 })
    .toBe(await buildIdOf('upgrading'));
  await expect(page.getByRole('heading', { level: 1, name: 'Start' })).toBeAttached();
  expect(await storedPersons(page)).toEqual(['Person A']);
  await context.close();
});

test('R6: after the update in one window, the other one loads the new build', async ({
  browser,
}) => {
  server = await startPages('a');
  const context = await openContext(browser, server);
  const page = await openApp(context);
  await offered(page, 'b');
  const other = await context.newPage();
  await other.goto('/');
  expect(await buildOf(other)).toBe(await buildIdOf('a'));

  await updateWithoutBackup(page);

  await expect.poll(() => runningBuild(page), { timeout: 20_000 }).toBe(await buildIdOf('b'));
  await expect.poll(() => runningBuild(other), { timeout: 20_000 }).toBe(await buildIdOf('b'));
  await context.close();
});

test('K-22 boundaries: hint, sheet and the way back on the narrowest phone', async ({
  browser,
}) => {
  server = await startPages('b');
  const context = await browser.newContext({
    baseURL: server.url,
    serviceWorkers: 'allow',
    viewport: { width: NARROWEST, height: 640 },
  });
  const page = await openApp(context);
  await offered(page, 'failing');

  await expect(page.getByText('Neue Version')).toBeVisible();
  await expectNoProblems(page, 'start with the hint');
  await page.getByRole('button', { name: 'Neue Version' }).click();
  // Both test builds share their number, so the title is the long one with the moment.
  const sheet = page.getByRole('dialog', { name: /^Update (.+) → \1 · / });
  await expect(sheet).toBeVisible();
  await expectNoProblems(page, 'sheet before the update');
  const box = await sheet.boundingBox();
  expect(box === null ? Infinity : box.y + box.height).toBeLessThanOrEqual(640 + 1);
  // K-37: the sheet is as wide as the phone, never held by the narrow place of the hint.
  expect(box?.width).toBe(NARROWEST);
  for (const button of await sheet.getByRole('button').all()) {
    const height = (await button.boundingBox())?.height ?? 0;
    // One line each, also the longest label.
    expect(height).toBeLessThanOrEqual(56);
  }

  await sheet.getByRole('button', { name: 'Ohne Backup aktualisieren' }).click();
  await expect(page.getByRole('heading', { name: 'Update fehlgeschlagen' })).toBeVisible({
    timeout: 20_000,
  });
  await expectNoProblems(page, 'update failed');
  await context.close();
});
