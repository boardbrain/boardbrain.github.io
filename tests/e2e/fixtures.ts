import { test as base, expect, type Page } from '@playwright/test';
import { markDataLossNoticeSeen } from './seedDatabase';

/**
 * Test function with network guard (Development Guidelines 8.3, NFA-DH-01): every request to a
 * foreign origin is blocked and fails the test. In addition, the console must not contain
 * errors, including Content Security Policy violations. A test that provokes an error on purpose
 * names the expected messages as one pattern with `test.use({ expectedConsoleErrors: /…/ })`
 * (K-5); a list would be read as value and options.
 */
export const test = base.extend<{
  networkGuard: undefined;
  consoleGuard: undefined;
  expectedConsoleErrors: RegExp | undefined;
  dataLossNoticeGuard: undefined;
  isDataLossNoticeShown: boolean;
}>({
  expectedConsoleErrors: [undefined, { option: true }],
  isDataLossNoticeShown: [false, { option: true }],
  // US-DS-04: the hint on data loss covers the start once there are data and waits 15 s. Tests
  // that create data in the user interface note it as seen when it shows; seeded data count as
  // seen already. Its own tests show it with `test.use({ isDataLossNoticeShown: true })`.
  dataLossNoticeGuard: [
    async ({ page, isDataLossNoticeShown }, run) => {
      if (!isDataLossNoticeShown) {
        await page.addLocatorHandler(
          page.getByRole('dialog', { name: 'Deine Daten liegen nur auf diesem Gerät' }),
          () => markDataLossNoticeSeen(page),
        );
      }
      await run(undefined);
    },
    { auto: true },
  ],
  networkGuard: [
    async ({ page, baseURL }, run) => {
      const ownOrigin = new URL(baseURL ?? 'http://localhost').origin;
      const foreignRequests: string[] = [];
      await page.context().route('**/*', async (route) => {
        const url = new URL(route.request().url());
        if (url.origin === ownOrigin || url.protocol === 'data:' || url.protocol === 'blob:') {
          await route.continue();
          return;
        }
        foreignRequests.push(url.href);
        await route.abort('blockedbyclient');
      });

      await run(undefined);

      expect(foreignRequests, 'requests to foreign origins (NFA-DH-01)').toEqual([]);
    },
    { auto: true },
  ],
  consoleGuard: [
    async ({ page, expectedConsoleErrors }, run) => {
      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') {
          errors.push(message.text());
        }
      });
      page.on('pageerror', (error) => {
        errors.push(error.message);
      });

      await run(undefined);

      const unexpected = errors.filter((error) => expectedConsoleErrors?.test(error) !== true);
      expect(unexpected, 'errors in the browser console').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/**
 * The browser of the test does not protect the storage of the app (US-IS-03 AK-3); call before
 * the first page is opened.
 */
export async function storageNotProtected(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Object.defineProperty(StorageManager.prototype, 'persisted', {
      value: () => Promise.resolve(false),
    });
    Object.defineProperty(StorageManager.prototype, 'persist', {
      value: () => Promise.resolve(false),
    });
  });
}
