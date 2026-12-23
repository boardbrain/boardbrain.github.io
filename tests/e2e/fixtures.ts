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
  isLeavingPageShown: boolean;
  appWindow: undefined;
  leavingPage: undefined;
  freezeProbe: undefined;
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
  // Design I6-D S1: after a change of page the old one fades away on top of the new one for a
  // moment, out of reach for finger, keyboard and screen reader. A search by text would still find
  // it and see everything twice, so it is taken out at once. Tests of the change of page set
  // `test.use({ isLeavingPageShown: true })`.
  isLeavingPageShown: [false, { option: true }],
  leavingPage: [
    async ({ page, isLeavingPageShown }, run) => {
      if (!isLeavingPageShown) {
        await page.addInitScript(() => {
          new MutationObserver((records) => {
            for (const node of records.flatMap((record) => [...record.addedNodes])) {
              if (node instanceof HTMLElement && node.dataset.page === 'leaving') {
                node.remove();
              }
            }
          }).observe(document, { childList: true, subtree: true });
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
  // K-50: when a test runs out of time, the page is asked what still works, so that a frozen
  // browser can be told apart from a slow or wrong test (WebKit under Windows, 17.12.2026). The
  // answer is attached to the report as "freeze-probe".
  freezeProbe: [
    async ({ page }, run, testInfo) => {
      await run(undefined);
      if (testInfo.status === 'timedOut' && !page.isClosed()) {
        await testInfo.attach('freeze-probe', {
          body: JSON.stringify(await probePage(page), null, 2),
          contentType: 'application/json',
        });
      }
    },
    { auto: true },
  ],
});

export { expect };

const NO_ANSWER = 'no answer';

// Waits at most `ms` for the promise. A later result or error is dropped: the race handles it.
async function within<T>(promise: Promise<T>, ms: number): Promise<T | typeof NO_ANSWER> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<typeof NO_ANSWER>((resolve) => {
    timer = setTimeout(() => {
      resolve(NO_ANSWER);
    }, ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

// How many frames the page draws in one second, measured inside the page with its own timer.
function framesInOneSecond(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let frames = 0;
        const count = (): void => {
          frames += 1;
          requestAnimationFrame(count);
        };
        requestAnimationFrame(count);
        setTimeout(() => {
          resolve(frames);
        }, 1000);
      }),
  );
}

// Script runs at all (an answer), timers and frames run (frames in one second), the page can
// still be painted (a screenshot), and whether painting started the frames again.
async function probePage(page: Page): Promise<Record<string, unknown>> {
  const step = async <T>(promise: Promise<T>, ms: number): Promise<T | string> => {
    try {
      return await within(promise, ms);
    } catch (error) {
      return `error: ${error instanceof Error ? (error.message.split('\n')[0] ?? '') : String(error)}`;
    }
  };
  const visibility = await step(
    page.evaluate(() => ({ state: document.visibilityState, focus: document.hasFocus() })),
    3000,
  );
  const framesBefore = await step(framesInOneSecond(page), 3000);
  const screenshot = await step(
    page.screenshot({ timeout: 5000 }).then((image) => `${String(image.length)} bytes`),
    6000,
  );
  const framesAfter = await step(framesInOneSecond(page), 3000);
  return { visibility, framesBefore, screenshot, framesAfter };
}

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
