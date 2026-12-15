import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';

// The number of errors stored in the database (K-9: `meta` under the key `errors`).
function storedErrors(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((resolve, reject) => {
        const request = indexedDB.open('boardbrain');
        request.onerror = () => {
          reject(new Error(String(request.error)));
        };
        request.onsuccess = () => {
          const db = request.result;
          const read = db.transaction('meta').objectStore('meta').get('errors');
          read.onerror = () => {
            reject(new Error(String(read.error)));
          };
          read.onsuccess = () => {
            const entry: unknown = read.result;
            db.close();
            resolve(
              typeof entry === 'object' &&
                entry !== null &&
                'value' in entry &&
                Array.isArray(entry.value)
                ? entry.value.length
                : 0,
            );
          };
        };
      }),
  );
}

// K-46: the groups fold; opens one by its head and returns its region.
async function openGroup(page: Page, title: string): Promise<Locator> {
  const region = page.getByRole('region', { name: title });
  await region.getByRole('button', { expanded: false }).click();
  return region;
}

test.describe('Architecture 13.1, K-9 diagnostics view', () => {
  test('is reachable via #/diagnose but not part of the navigation', async ({ page }) => {
    await page.goto('/#/diagnose');

    await expect(page.getByRole('heading', { name: 'Diagnose' })).toBeVisible();
    const navigation = page.getByRole('navigation', { name: 'Hauptnavigation' });
    await expect(navigation.getByRole('link', { name: 'Diagnose' })).toHaveCount(0);
  });

  test('shows summary, version, device and all requirements as available', async ({ page }) => {
    await page.goto('/#/diagnose');

    await expect(page.getByRole('region', { name: 'Zusammenfassung' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Bericht kopieren' })).toBeVisible();
    const app = await openGroup(page, 'App und Update');
    await expect(app.getByText(/^\d+\.\d+\.\d+$/)).toBeVisible();
    const device = await openGroup(page, 'Gerät');
    await expect(device.getByText(/^\d+ × \d+ px · [\d,]+-fach$/)).toBeVisible();
    // K-46: closed, the head says all are there.
    const checks = page.getByRole('region', { name: 'Voraussetzungen' });
    await expect(checks.getByRole('button', { expanded: false })).toContainText('alle 6 vorhanden');
    await checks.getByRole('button', { expanded: false }).click();
    await expect(checks.getByText('vorhanden', { exact: true })).toHaveCount(6);
    await expect(checks.getByText('fehlt')).toHaveCount(0);
  });

  test('K-46: errors stand above the groups, and a group opens and closes', async ({ page }) => {
    await page.goto('/#/diagnose');

    const errors = page.getByRole('region', { name: 'Letzte Fehler' });
    const data = page.getByRole('region', { name: 'Daten' });
    await expect(data).toBeVisible();
    const errorsBox = await errors.boundingBox();
    const dataBox = await data.boundingBox();
    expect(errorsBox?.y ?? 0).toBeLessThan(dataBox?.y ?? 0);
    // The storage, looked at most often, stands in the head of its group.
    await expect(
      page.getByRole('region', { name: 'Speicher und Backup' }).getByRole('button'),
    ).toContainText(/[\d,]+ (B|KB|MB|GB) belegt$/);

    await data.getByRole('button', { expanded: false }).click();
    await expect(data.getByRole('heading', { name: 'Inhalt' })).toBeVisible();

    await data.getByRole('button', { expanded: true }).click();
    await expect(data.getByRole('heading', { name: 'Inhalt' })).toHaveCount(0);
  });

  test('K-9 dice test: rolls with the random source of the device', async ({ page }) => {
    await page.goto('/#/diagnose');
    await openGroup(page, 'Werkzeuge');

    await page.getByRole('button', { name: 'Würfeltest starten' }).click();

    const bars = page.getByRole('list', { name: 'Häufigkeit je Augenzahl' });
    await expect(bars.getByRole('listitem')).toHaveCount(6);
    await expect(page.getByText(/^60\.000 Würfe mit dem Zufall dieses Geräts · χ² /)).toBeVisible();
  });

  test('NFA-PL-04: content fits the screen without horizontal scrolling', async ({ page }) => {
    await page.goto('/#/diagnose');
    await expect(page.getByRole('heading', { name: 'Diagnose' })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );

    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe('K-9 recorded errors in the diagnostics', () => {
  // As in errorScreen.spec.ts: the blocked request and the error view's own log line.
  test.use({
    expectedConsoleErrors:
      /^(Failed to load resource|Unexpected error in a view [\s\S]*matchViews)/,
  });

  test('lists an error after the error screen and clears the list', async ({ page }) => {
    await page.route('**/*matchViews*', (route) => route.abort());
    await page.goto('/#/partie/neu');
    await expect(page.getByRole('heading', { name: 'Etwas ist schiefgelaufen' })).toBeVisible();
    await page.unroute('**/*matchViews*');
    // The error screen stores the error after it is drawn; the test leaves only once it is kept.
    await expect.poll(() => storedErrors(page)).toBe(1);

    await page.goto('/#/diagnose');
    await page.reload();

    const summary = page.getByRole('region', { name: 'Zusammenfassung' });
    await expect(summary.getByText('1 Fehler aufgezeichnet')).toBeVisible();
    const errors = page.getByRole('region', { name: 'Letzte Fehler' });
    await expect(errors.getByText(/#\/partie\/neu · Version/)).toBeVisible();

    await errors.getByRole('button', { name: 'Liste leeren' }).click();

    await expect(errors.getByText('Keine Fehler aufgezeichnet')).toBeVisible();
  });
});
