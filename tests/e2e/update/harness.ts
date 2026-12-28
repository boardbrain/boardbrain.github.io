import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import {
  chromium,
  expect,
  webkit,
  type Browser,
  type BrowserContext,
  type Page,
} from '@playwright/test';

// End-to-end tests of the update with real builds (Architecture 11.6, ADR-035): a small server
// plays GitHub Pages and hands out one build at a time, as a deployment does.

const ROOT = path.resolve(import.meta.dirname, '../../..');

/** Where builds.setup.ts puts the test builds (in .gitignore). */
export const BUILD_ROOT = path.join(ROOT, '.e2e-builds');

/**
 * The test builds: three ordinary ones, one whose database upgrade works and one whose upgrade
 * fails (BOARDBRAIN_TEST_SCHEMA in vite.config.ts), and release 0.3.1 as frozen.
 */
export const BUILDS = {
  release031: path.join(ROOT, 'tests/fixtures/builds/0.3.1'),
  a: path.join(BUILD_ROOT, 'a'),
  b: path.join(BUILD_ROOT, 'b'),
  c: path.join(BUILD_ROOT, 'c'),
  upgrading: path.join(BUILD_ROOT, 'upgrading'),
  failing: path.join(BUILD_ROOT, 'failing'),
} as const;

/** Name of a test build. */
export type BuildName = keyof typeof BUILDS;

const TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

/** The server of a test, playing GitHub Pages. */
export type PagesServer = {
  readonly url: string;
  /** Hands out `build` from now on, as after a deployment. */
  deploy(build: BuildName): void;
  /** Hands out `index.html` of `build` instead of the deployed one (R2: a stale copy). */
  serveIndexOf(build: BuildName | null): void;
  close(): Promise<void>;
};

/**
 * The highest port browsers refuse to open ("restricted network port", Fetch Standard "bad port").
 */
const HIGHEST_RESTRICTED_PORT = 10_080;

/**
 * Lets `server` listen on a free port the browsers open and returns it. The system chooses the
 * port; on Windows it may be any from 1024 on, once it was the restricted 6000 (27.12.2026).
 */
async function listenOnOpenPort(server: http.Server): Promise<number> {
  for (;;) {
    await new Promise<void>((resolve) => server.listen(0, 'localhost', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address !== null ? address.port : 0;
    if (port > HIGHEST_RESTRICTED_PORT) {
      return port;
    }
    await new Promise((resolve) => server.close(resolve));
  }
}

/**
 * Starts the server with `build` deployed. Like GitHub Pages it lets the browser keep every file
 * for 10 minutes (`Cache-Control: max-age=600`), so a test sees the HTTP cache of C-G-2.
 */
export async function startPages(build: BuildName): Promise<PagesServer> {
  let deployed: BuildName = build;
  let staleIndex: BuildName | null = null;
  const server = http.createServer((request, response) => {
    const pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
    const file = pathname === '/' ? 'index.html' : decodeURIComponent(pathname.slice(1));
    const from = file === 'index.html' && staleIndex !== null ? staleIndex : deployed;
    const target = path.join(BUILDS[from], file);
    readFile(target).then(
      (body) => {
        response.writeHead(200, {
          'Content-Type': TYPES[path.extname(target)] ?? 'application/octet-stream',
          'Cache-Control': 'max-age=600',
        });
        response.end(body);
      },
      () => {
        response.writeHead(404);
        response.end();
      },
    );
  });
  const port = await listenOnOpenPort(server);
  return {
    url: `http://localhost:${String(port)}/`,
    deploy(next) {
      deployed = next;
    },
    serveIndexOf(next) {
      staleIndex = next;
    },
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(() => {
          resolve();
        });
      }),
  };
}

/** A browser profile that survives closing all windows, as an app that was closed completely. */
export type Device = {
  context: BrowserContext;
  /** Closes all windows and opens the browser again with the same profile (AK-4, R1). */
  restart(): Promise<void>;
  close(): Promise<void>;
};

/** Opens a browser with its own profile on the server. */
export async function openDevice(
  browserName: string,
  server: PagesServer,
  profile: string,
): Promise<Device> {
  const type = browserName === 'webkit' ? webkit : chromium;
  const launch = (): Promise<BrowserContext> =>
    type.launchPersistentContext(profile, { baseURL: server.url, serviceWorkers: 'allow' });
  const device: Device = {
    context: await launch(),
    async restart() {
      await device.context.close();
      device.context = await launch();
    },
    close: () => device.context.close(),
  };
  return device;
}

/** A fresh browser context on the server, for tests without a restart. */
export function openContext(browser: Browser, server: PagesServer): Promise<BrowserContext> {
  return browser.newContext({ baseURL: server.url, serviceWorkers: 'allow' });
}

/** The page of the context, opened on the start. */
export async function openApp(context: BrowserContext): Promise<Page> {
  const page = context.pages()[0] ?? (await context.newPage());
  await page.goto('/');
  return page;
}

/** Identifier of the build the page runs, from its `index.html`; empty for 0.3.x. */
export function buildOf(page: Page): Promise<string> {
  return page.evaluate(
    () => document.querySelector('meta[name="boardbrain-build"]')?.getAttribute('content') ?? '',
  );
}

/**
 * The build a page runs; empty while it loads anew, which the app does on its own after a switch
 * or when a new service worker takes over (R6). Read it with `expect.poll` where that can happen.
 */
export async function runningBuild(page: Page): Promise<string> {
  try {
    return await buildOf(page);
  } catch {
    // Still loading: no build yet.
    return '';
  }
}

/**
 * Loads the page anew and waits until it runs `build`. The app loads anew by itself once the
 * service worker serves another build (R6), so the reload of the test may be cut off by it; then
 * the page is checked until the load of the app is through.
 */
export async function reloadInto(page: Page, build: BuildName): Promise<void> {
  try {
    await page.reload();
  } catch {
    // The app loaded anew at the same moment; what counts is the build that runs afterwards.
  }
  const expected = await buildIdOf(build);
  await expect.poll(() => runningBuild(page), { timeout: 20_000 }).toBe(expected);
}

/** Identifier of a test build as written into its `build-info.json`. */
export async function buildIdOf(build: BuildName): Promise<string> {
  const info: unknown = JSON.parse(
    await readFile(path.join(BUILDS[build], 'build-info.json'), 'utf8'),
  );
  return typeof info === 'object' && info !== null && 'buildId' in info ? String(info.buildId) : '';
}

/** Sends one message of protocol version 1 to the active service worker and returns the answer. */
export function ask(page: Page, request: Readonly<Record<string, unknown>>): Promise<unknown> {
  return page.evaluate(async (message) => {
    const registration = await navigator.serviceWorker.getRegistration();
    const worker = registration?.active ?? null;
    if (worker === null) {
      return null;
    }
    return new Promise((resolve) => {
      const channel = new MessageChannel();
      const timer = setTimeout(() => {
        resolve(null);
      }, 5000);
      channel.port1.onmessage = (event: MessageEvent<unknown>) => {
        clearTimeout(timer);
        resolve(event.data);
      };
      worker.postMessage({ protocol: 1, ...message }, [channel.port2]);
    });
  }, request);
}

type StatusBuilds = {
  readonly active: string | null;
  readonly latest: string | null;
  readonly rollback: string | null;
};

// One field of an answer that came from the page.
function fieldOf(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null
    ? Object.entries(value).find(([name]) => name === key)?.[1]
    : undefined;
}

/** Which builds the service worker reports, by identifier. */
export async function statusOf(page: Page): Promise<StatusBuilds | null> {
  const reply = await ask(page, { type: 'status' });
  if (fieldOf(reply, 'type') !== 'status') {
    return null;
  }
  const idOf = (key: string): string | null => {
    const id = fieldOf(fieldOf(reply, key), 'buildId');
    return typeof id === 'string' ? id : null;
  };
  return { active: idOf('active'), latest: idOf('latest'), rollback: idOf('rollback') };
}

/** Cache name of the build the service worker reports as newest. */
export async function latestCacheOf(page: Page): Promise<string> {
  const cache = fieldOf(fieldOf(await ask(page, { type: 'status' }), 'latest'), 'cache');
  return typeof cache === 'string' ? cache : '';
}

/** Waits until the page is controlled by a service worker. */
export async function waitForControl(page: Page): Promise<void> {
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

/**
 * Asks the browser to look for a new build, as the app does on return to the foreground, and
 * waits until it installed it or gave up. A request while another installation runs is joined to
 * that one in Chromium and looks for nothing new; the app asks again at its next start anyway.
 */
export async function lookForUpdate(page: Page): Promise<void> {
  await page.evaluate(async () => {
    try {
      await (await navigator.serviceWorker.getRegistration())?.update();
    } catch {
      // A failed installation rejects; the test checks what the service worker reports.
    }
  });
  await waitUntilSettled(page);
}

/**
 * Waits until no service worker installs or waits and the active one finished its activation. A
 * new build found while the previous one still activates is joined to that work in Chromium and
 * may stay unseen for a long time under load (measured 05.12.2026).
 */
async function waitUntilSettled(page: Page): Promise<void> {
  await expect
    .poll(() => workerStates(page), { timeout: 20_000, intervals: [250] })
    .toEqual({ installing: null, waiting: null, active: 'activated' });
}

/** Waits until a new service worker is installed and waits for the app to be closed (0.3.x). */
export async function waitUntilInstalled(page: Page): Promise<void> {
  await expect
    .poll(() => workerStates(page), { timeout: 20_000, intervals: [250] })
    .toMatchObject({ installing: null, waiting: 'installed' });
}

type WorkerStates = {
  readonly installing: string | null;
  readonly waiting: string | null;
  readonly active: string | null;
};

// The states of the service workers; null while the page loads anew. Read with `expect.poll`:
// `page.waitForFunction` does not await an asynchronous condition, its promise counts as true at
// once (measured 27.12.2026).
async function workerStates(page: Page): Promise<WorkerStates | null> {
  try {
    return await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      return registration === undefined
        ? null
        : {
            installing: registration.installing?.state ?? null,
            waiting: registration.waiting?.state ?? null,
            active: registration.active?.state ?? null,
          };
    });
  } catch {
    // Still loading: nothing to read yet.
    return null;
  }
}

/** Waits until the service worker reports `expected` builds. */
export async function expectStatus(page: Page, expected: Partial<StatusBuilds>): Promise<void> {
  // Asking once a second: a service worker busy with messages all the time delays the activation
  // of the next one in Chromium (measured 05.12.2026).
  await expect
    .poll(() => statusOf(page), { timeout: 20_000, intervals: [1000] })
    .toMatchObject(expected);
}

/**
 * Looks for a new build until the service worker reports `build` as the newest one, as the app
 * looks again at every start and return to the foreground. Right after a failed installation
 * Chromium compares a moment longer with the failed script and finds nothing new.
 */
export async function findUpdate(page: Page, build: BuildName): Promise<void> {
  const expected = await buildIdOf(build);
  await expect
    .poll(
      async () => {
        await lookForUpdate(page);
        return (await statusOf(page))?.latest;
      },
      { timeout: 20_000, intervals: [1000] },
    )
    .toBe(expected);
  await waitUntilSettled(page);
}

/**
 * Waits until the app keeps the files of exactly `builds` builds besides the pointer. Empty caches
 * do not count: the service worker of 0.3.1 creates its cache again, empty, when it answers one
 * more request after the switch (`caches.open`, WebKit 05.12.2026), and cleaning up leaves empty
 * caches alone, since a newer service worker may be filling them (ADR-035).
 */
export async function expectCaches(page: Page, builds: number): Promise<void> {
  await expect.poll(() => filledBuildCaches(page), { timeout: 10_000 }).toHaveLength(builds);
  expect(await cachesOf(page)).toContain('boardbrain-control');
}

/** Names of the build caches that hold files. */
export function filledBuildCaches(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const names = (await caches.keys()).filter((name) => name.startsWith('boardbrain-build-'));
    const counts = await Promise.all(
      names.map(async (name) => (await (await caches.open(name)).keys()).length),
    );
    return names.filter((_, index) => (counts[index] ?? 0) > 0);
  });
}

/** Names of the caches of the app. */
export function cachesOf(page: Page): Promise<string[]> {
  return page.evaluate(() => caches.keys());
}

/** A person written straight into the database of the app, to see that no data get lost. */
export async function storePerson(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('boardbrain');
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = () => {
        reject(new Error(String(request.error)));
      };
    });
    const transaction = db.transaction(['persons', 'meta'], 'readwrite');
    // The hint on data loss has its own tests; read, it keeps the update in front (K-37).
    transaction.objectStore('meta').put({
      key: 'state',
      value: { dataLossNoticeSeenAt: '2026-12-01T18:00:00.000Z' },
    });
    transaction.objectStore('persons').put({
      id: '00000000-0000-4000-8000-000000000001',
      name: 'Person A',
      archived: false,
      createdAt: '2026-12-01T18:00:00.000Z',
      updatedAt: '2026-12-01T18:00:00.000Z',
    });
    await new Promise<void>((resolve) => {
      transaction.oncomplete = () => {
        resolve();
      };
    });
    db.close();
  });
}

/** Names of the persons in the database of the app. */
export async function storedPersons(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('boardbrain');
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = () => {
        reject(new Error(String(request.error)));
      };
    });
    const names = await new Promise<string[]>((resolve) => {
      const request = db.transaction('persons').objectStore('persons').getAll();
      request.onsuccess = () => {
        resolve(request.result.map((person: { name: string }) => person.name));
      };
    });
    db.close();
    return names;
  });
}

/** Reasons of the snapshots in the database of the app, e.g. `before-update`. */
export async function snapshotReasons(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('boardbrain');
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = () => {
        reject(new Error(String(request.error)));
      };
    });
    const reasons = await new Promise<string[]>((resolve) => {
      const request = db.transaction('snapshots').objectStore('snapshots').getAll();
      request.onsuccess = () => {
        resolve(request.result.map((snapshot: { reason: string }) => snapshot.reason));
      };
    });
    db.close();
    return reasons;
  });
}

/**
 * Puts a score pad of a version this app does not know into the database, or takes it away: like
 * a running one, it holds every update back (US-UP-01 AK-2).
 */
export async function setUnknownScorePad(page: Page, isThere: boolean): Promise<void> {
  await page.evaluate(async (shouldPut) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('boardbrain');
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = () => {
        reject(new Error(String(request.error)));
      };
    });
    const transaction = db.transaction('scorePad', 'readwrite');
    const store = transaction.objectStore('scorePad');
    if (shouldPut) {
      store.put({ id: 'current', schemaVersion: 999 });
    } else {
      store.clear();
    }
    await new Promise<void>((resolve) => {
      transaction.oncomplete = () => {
        resolve();
      };
    });
    db.close();
  }, isThere);
}
