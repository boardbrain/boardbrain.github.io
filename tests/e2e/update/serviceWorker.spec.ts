import { expect, test, type Page } from '@playwright/test';
import {
  ask,
  buildIdOf,
  buildOf,
  cachesOf,
  expectCaches,
  expectStatus,
  findUpdate,
  latestCacheOf,
  lookForUpdate,
  openApp,
  openContext,
  openDevice,
  startPages,
  waitForControl,
  type PagesServer,
} from './harness';

// Architecture 11.6, ADR-035: the service worker with pointer in a real browser, with real builds
// on a server that behaves like GitHub Pages. Without the views of the update: the messages are
// sent as the app sends them (tests/fixtures/sw-protocol/v1.json).

let server: PagesServer;

test.afterEach(async () => {
  await server.close();
});

// A person written straight into the database of the app, to see that no data get lost.
async function storePerson(page: Page): Promise<void> {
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
    const transaction = db.transaction('persons', 'readwrite');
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

async function storedPersons(page: Page): Promise<string[]> {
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

test('R1: from 0.3.1 the new build waits until the app was closed, then runs with pointer', async ({
  browserName,
}, testInfo) => {
  server = await startPages('release031');
  const device = await openDevice(browserName, server, testInfo.outputPath('profile'));
  let page = await openApp(device.context);
  await waitForControl(page);
  await page.getByRole('heading', { level: 1, name: 'Start' }).waitFor({ state: 'attached' });
  await storePerson(page);

  server.deploy('a');
  await page.evaluate(async () => {
    await (await navigator.serviceWorker.getRegistration())?.update();
  });
  // Closing the app while the new build is still installing drops the installation; the browser
  // installs it again at the next start (WebKit, 05.12.2026). Here it waits until installed.
  await page.waitForFunction(
    async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      return registration?.installing === null && registration.waiting?.state === 'installed';
    },
    undefined,
    { polling: 250 },
  );
  await page.reload();
  // The service worker of 0.3.1 cannot switch on command; the new one waits as before.
  expect(await buildOf(page)).toBe('');

  // Closed completely, the next start runs the new build. WebKit sometimes drops the waiting
  // build when it closes and installs it again at the next start (05.12.2026); then it takes
  // one more start, as it did with the service worker of 0.3.x.
  const newBuild = await buildIdOf('a');
  for (let start = 1; start <= 3 && (await buildOf(page)) !== newBuild; start += 1) {
    await device.restart();
    page = await openApp(device.context);
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await page.waitForTimeout(1000);
    await page.reload();
  }
  expect(await buildOf(page)).toBe(newBuild);
  await expectStatus(page, { active: await buildIdOf('a'), latest: await buildIdOf('a') });
  expect(await storedPersons(page)).toEqual(['Person A']);
  // The cache of 0.3.1 is gone, the one of the new build and the pointer stay.
  await expectCaches(page, 1);

  // From now on every build waits for the confirmation, also after closing the app.
  server.deploy('b');
  await findUpdate(page, 'b');
  await device.restart();
  page = await openApp(device.context);
  expect(await buildOf(page)).toBe(newBuild);
  await device.close();
});

test('US-UP-01 AK-4: a new build waits for the confirmation, also after closing the app', async ({
  browserName,
}, testInfo) => {
  server = await startPages('a');
  const device = await openDevice(browserName, server, testInfo.outputPath('profile'));
  let page = await openApp(device.context);
  await waitForControl(page);
  await expectStatus(page, { active: await buildIdOf('a') });

  server.deploy('b');
  await lookForUpdate(page);
  await expectStatus(page, { active: await buildIdOf('a'), latest: await buildIdOf('b') });
  await page.reload();
  expect(await buildOf(page)).toBe(await buildIdOf('a'));

  await device.restart();
  page = await openApp(device.context);
  expect(await buildOf(page)).toBe(await buildIdOf('a'));
  await expectStatus(page, { active: await buildIdOf('a'), latest: await buildIdOf('b') });

  // After the switch the next load runs the new build, the previous one waits as the way back.
  expect(await ask(page, { type: 'switch', cache: await latestCacheOf(page) })).toEqual({
    protocol: 1,
    type: 'switched',
  });
  await page.reload();
  expect(await buildOf(page)).toBe(await buildIdOf('b'));
  await expectStatus(page, { rollback: await buildIdOf('a') });
  await device.close();
});

test('C-G-2: the new build gets its own start page although the browser keeps the old one', async ({
  browser,
}) => {
  server = await startPages('a');
  const context = await openContext(browser, server);
  const page = await openApp(context);
  await waitForControl(page);
  // Loading the build stored the old start page in the HTTP cache of the browser as well, valid
  // for 10 minutes (max-age=600): without C-G-2 the new build would take it from there.

  server.deploy('b');
  await findUpdate(page, 'b');
  await ask(page, { type: 'switch', cache: await latestCacheOf(page) });
  await page.reload();

  expect(await buildOf(page)).toBe(await buildIdOf('b'));
  await context.close();
});

test('R2: a start page of the old build on the server keeps the new build out, until fixed', async ({
  browser,
}) => {
  server = await startPages('a');
  const context = await openContext(browser, server);
  const page = await openApp(context);
  await waitForControl(page);
  await expectStatus(page, { active: await buildIdOf('a') });

  server.deploy('b');
  server.serveIndexOf('a');
  await lookForUpdate(page);
  // The installation fails; the old build keeps running and nothing is offered.
  await expectStatus(page, { active: await buildIdOf('a'), latest: await buildIdOf('a') });

  server.serveIndexOf(null);
  await findUpdate(page, 'b');
  await context.close();
});

test('a third build replaces a second one that was never confirmed', async ({ browser }) => {
  server = await startPages('a');
  const context = await openContext(browser, server);
  const page = await openApp(context);
  await waitForControl(page);
  server.deploy('b');
  await findUpdate(page, 'b');

  server.deploy('c');
  await findUpdate(page, 'c');
  await expectStatus(page, { active: await buildIdOf('a') });

  // The second build goes, the served one stays.
  await expectCaches(page, 2);
  await page.reload();
  expect(await buildOf(page)).toBe(await buildIdOf('a'));
  await context.close();
});

test('H3: goes back to the previous build until the new one opened the data', async ({
  browser,
}) => {
  server = await startPages('a');
  const context = await openContext(browser, server);
  const page = await openApp(context);
  await waitForControl(page);
  server.deploy('b');
  await findUpdate(page, 'b');
  await ask(page, { type: 'switch', cache: await latestCacheOf(page) });

  expect(await ask(page, { type: 'rollback' })).toEqual({ protocol: 1, type: 'switched' });
  await page.reload();

  expect(await buildOf(page)).toBe(await buildIdOf('a'));
  await context.close();
});

test('R4: if the cache of the served build is gone, the newest build runs', async ({ browser }) => {
  server = await startPages('a');
  const context = await openContext(browser, server);
  const page = await openApp(context);
  await waitForControl(page);
  server.deploy('b');
  await findUpdate(page, 'b');
  const names = await cachesOf(page);
  const latest = await latestCacheOf(page);
  const served = names.find((name) => name.startsWith('boardbrain-build-') && name !== latest);

  await page.evaluate((name) => caches.delete(name ?? ''), served);
  await page.reload();

  expect(await buildOf(page)).toBe(await buildIdOf('b'));
  await context.close();
});
