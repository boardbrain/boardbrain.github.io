import { test as base, expect, type Page } from '@playwright/test';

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
  isInstalledApp: boolean;
  appWindow: undefined;
}>({
  expectedConsoleErrors: [undefined, { option: true }],
  // US-IS-01, US-IS-02 (decision of the Product Owner 10.12.2026): the tests run as the installed
  // app, the only way to use BoardBrain on iPhone and iPad, whose user agents the WebKit projects
  // carry; a browser tab would show only the guide to install there. Tests of the tab set
  // `test.use({ isInstalledApp: false })`.
  isInstalledApp: [true, { option: true }],
  appWindow: [
    async ({ page, isInstalledApp }, run) => {
      if (isInstalledApp) {
        // Only the reading of the platform asks for it (Architecture 12.1); the layout of the
        // app on the home screen of iOS (navigator.standalone) stays that of the tab.
        await page.addInitScript(() => {
          const original = window.matchMedia.bind(window);
          window.matchMedia = (query) => {
            const list = original(query);
            if (query === '(display-mode: standalone)') {
              Object.defineProperty(list, 'matches', { value: true });
            }
            return list;
          };
        });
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
