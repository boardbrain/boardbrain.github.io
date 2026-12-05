import { createController } from './control';
import { cacheKeyFor, type PrecacheEntry } from './precache';
import { CHANGED_EVENT, PROTOCOL } from './protocol';

// Service worker with versioned caches and a pointer (Architecture 11.2, ADR-015, ADR-035): it
// stores every build in a cache of its own and serves the build behind the pointer offline-first
// (NFA-PL-03). A new build is loaded in the background and served only after the app confirmed the
// switch (FA-UP-02). The logic lives in control.ts; here only the events of the browser.
// Rules that keep updates possible forever (Development Guidelines 8.5): the address stays
// `/sw.js`, the protocol stays compatible, and a new service worker takes over at once whenever
// a pointer exists, so a later build can repair every mistake of this one.

// The name of the list is fixed by vite-plugin-pwa; Record keeps it out of the naming rules.
declare const self: ServiceWorkerGlobalScope &
  Readonly<Record<'__WB_MANIFEST', readonly PrecacheEntry[]>>;

// vite-plugin-pwa replaces self.__WB_MANIFEST with the list of files of the build.
const manifest = self.__WB_MANIFEST;
const scope = self.registration.scope;
const controller = createController({
  caches: self.caches,
  scope,
  manifest,
  buildId: __BUILD_ID__,
  fetch: (request) => fetch(request),
  warn: (message, error) => {
    console.warn(message, error);
  },
});

async function tellWindows(): Promise<void> {
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const client of windows) {
    client.postMessage(CHANGED_EVENT);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    controller.install().then(async ({ shouldTakeOver }) => {
      // R1: without a pointer (first start after a build of 0.3.x) wait as browsers do by default,
      // until all windows are closed; the app of 0.3.x cannot confirm a switch.
      if (shouldTakeOver) {
        await self.skipWaiting();
      }
    }),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    controller
      .activate()
      .then(() => self.clients.claim())
      .then(tellWindows),
  );
});

self.addEventListener('fetch', (event) => {
  const key = cacheKeyFor(event.request, scope);
  if (key === null) {
    return;
  }
  event.respondWith(controller.respond(event.request, key));
});

self.addEventListener('message', (event) => {
  const port = event.ports[0];
  event.waitUntil(
    controller
      .handle(event.data)
      .then(async ({ reply, isChanged }) => {
        port?.postMessage(reply);
        if (isChanged) {
          await tellWindows();
        }
      })
      .catch((error: unknown) => {
        // The app waits for an answer; without one it would only notice after its time-out.
        console.warn('Answering a message of the app failed', error);
        port?.postMessage({ protocol: PROTOCOL, type: 'refused' });
      }),
  );
});
