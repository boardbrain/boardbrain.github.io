import { FakeCacheStorage, type FakeServer } from '@tests/support/cacheStorageFake';
import { describe, expect, it, vi } from 'vitest';
import protocolV1 from '@tests/fixtures/sw-protocol/v1.json';
import {
  BUILD_INFO_FILE,
  CONTROL_CACHE,
  createController,
  namesBuild,
  parseBuildInfo,
  parsePointer,
  type Controller,
} from './control';
import { CACHE_PREFIX, cacheNameFor, type PrecacheEntry } from './precache';
import { CHANGED_EVENT, parseRequest, PROTOCOL, type Reply } from './protocol';

const SCOPE = 'https://boardbrain.github.io/';

type Build = {
  readonly name: string;
  readonly buildId: string;
  readonly manifest: readonly PrecacheEntry[];
  readonly files: FakeServer;
  readonly cache: string;
};

// A build as vite.config.ts writes it: start page naming the build, its information, one hashed
// script and one file without a hash.
function build(name: string, dbVersion = 3): Build {
  const buildId = `2026-12-05T12:00:00.000Z-${name}`;
  const script = `assets/index-${name}.js`;
  const manifest: PrecacheEntry[] = [
    { url: 'index.html', revision: `index-${name}` },
    { url: BUILD_INFO_FILE, revision: `info-${name}` },
    { url: script, revision: null },
    { url: 'icons/icon-192.png', revision: 'icon' },
  ];
  const files: FakeServer = new Map([
    [
      'index.html',
      `<html><head><meta name="boardbrain-build" content="${buildId}"><script src="/${script}"></script></head></html>`,
    ],
    [
      BUILD_INFO_FILE,
      JSON.stringify({
        buildId,
        version: `0.4.${name}`,
        commit: name,
        // Builds of later names are built later: a < b < c.
        builtAt: `2026-12-05T12:00:00.000Z-${name}`,
        dbVersion,
      }),
    ],
    [script, `console.log('${name}')`],
    ['icons/icon-192.png', 'png'],
  ]);
  return { name, buildId, manifest, files, cache: cacheNameFor(manifest) };
}

function workerOf(storage: FakeCacheStorage, of: Build, network = vi.fn()): Controller {
  return createController({
    caches: storage,
    scope: SCOPE,
    manifest: of.manifest,
    buildId: of.buildId,
    fetch: (request) => {
      network(request.url);
      return Promise.resolve(new Response(`network ${request.url}`));
    },
    warn: () => undefined,
  });
}

/** Deploys a build on the server and runs its service worker through install and activation. */
async function deploy(storage: FakeCacheStorage, of: Build): Promise<Controller> {
  storage.server = of.files;
  const worker = workerOf(storage, of);
  await worker.install();
  await worker.activate();
  return worker;
}

async function servedPage(worker: Controller): Promise<string> {
  return (await worker.respond(new Request(SCOPE), `${SCOPE}index.html`)).text();
}

async function pointerOf(storage: FakeCacheStorage): Promise<unknown> {
  const stored = await storage.cache(CONTROL_CACHE).match(`${SCOPE}__boardbrain/pointer`);
  return stored === undefined ? undefined : stored.json();
}

async function statusOf(worker: Controller): Promise<Reply> {
  return (await worker.handle({ protocol: 1, type: 'status' })).reply;
}

const A = build('a');
const B = build('b');
const C = build('c');

describe('ADR-035 first start and the build of 0.3.x', () => {
  it('stores the build, waits as browsers do and points at it once active', async () => {
    const storage = new FakeCacheStorage(A.files);
    const worker = workerOf(storage, A);

    await expect(worker.install()).resolves.toEqual({ shouldTakeOver: false });
    await worker.activate();

    expect(await pointerOf(storage)).toEqual({ active: A.cache, previous: null, confirmed: true });
    expect(await servedPage(worker)).toContain(A.buildId);
  });

  it('R1: after a build of 0.3.x it does not take over, then points at itself and removes the old', async () => {
    const storage = new FakeCacheStorage();
    const legacy = `${CACHE_PREFIX}1e9ac700`;
    await storage.cache(legacy).put(`${SCOPE}index.html`, new Response('0.3.1'));
    storage.server = A.files;
    const worker = workerOf(storage, A);

    // Without a pointer the app of 0.3.x keeps running until all windows are closed.
    await expect(worker.install()).resolves.toEqual({ shouldTakeOver: false });
    await worker.activate();

    expect(await pointerOf(storage)).toEqual({ active: A.cache, previous: null, confirmed: true });
    expect([...storage.caches.keys()].sort()).toEqual([A.cache, CONTROL_CACHE].sort());
  });
});

describe('US-UP-01 a new build waits for the confirmation', () => {
  it('AK-4: takes over the service worker at once but keeps serving the confirmed build', async () => {
    const storage = new FakeCacheStorage();
    await deploy(storage, A);
    storage.server = B.files;
    const newer = workerOf(storage, B);

    await expect(newer.install()).resolves.toEqual({ shouldTakeOver: true });
    await newer.activate();

    expect(await servedPage(newer)).toContain(A.buildId);
    expect(await statusOf(newer)).toMatchObject({
      protocol: 1,
      type: 'status',
      active: { cache: A.cache, buildId: A.buildId, dbVersion: 3 },
      latest: { cache: B.cache, buildId: B.buildId, version: '0.4.b' },
      rollback: null,
    });
  });

  it('AK-4: a restart of the service worker, as after closing the app, changes nothing', async () => {
    const storage = new FakeCacheStorage();
    await deploy(storage, A);
    await deploy(storage, B);

    const restarted = workerOf(storage, B);

    expect(await servedPage(restarted)).toContain(A.buildId);
  });

  it('serves the new build only after "switch", and every window learns of it', async () => {
    const storage = new FakeCacheStorage();
    await deploy(storage, A);
    const newer = await deploy(storage, B);

    const handled = await newer.handle({ protocol: 1, type: 'switch', cache: B.cache });

    expect(handled).toEqual({ reply: { protocol: 1, type: 'switched' }, isChanged: true });
    expect(await servedPage(newer)).toContain(B.buildId);
    expect(await pointerOf(storage)).toEqual({
      active: B.cache,
      previous: A.cache,
      confirmed: false,
    });
  });

  it('switches only to its own complete build, and a repeated switch changes nothing', async () => {
    const storage = new FakeCacheStorage();
    await deploy(storage, A);
    const newer = await deploy(storage, B);

    expect((await newer.handle({ protocol: 1, type: 'switch', cache: A.cache })).reply.type).toBe(
      'refused',
    );
    await newer.handle({ protocol: 1, type: 'switch', cache: B.cache });
    await newer.handle({ protocol: 1, type: 'confirm', buildId: B.buildId });
    await newer.handle({ protocol: 1, type: 'switch', cache: B.cache });

    expect(await pointerOf(storage)).toEqual({
      active: B.cache,
      previous: A.cache,
      confirmed: true,
    });
  });

  it('a third build replaces the second one that was never confirmed', async () => {
    const storage = new FakeCacheStorage();
    await deploy(storage, A);
    await deploy(storage, B);
    const newest = await deploy(storage, C);

    expect(await servedPage(newest)).toContain(A.buildId);
    expect([...storage.caches.keys()].sort()).toEqual([A.cache, C.cache, CONTROL_CACHE].sort());
    expect((await newest.handle({ protocol: 1, type: 'switch', cache: B.cache })).reply.type).toBe(
      'refused',
    );
  });
});

describe('ADR-035 cleaning up never hurts a newer build', () => {
  it('keeps a newer build that its service worker is installing while the older one switches', async () => {
    const storage = new FakeCacheStorage();
    await deploy(storage, A);
    const older = await deploy(storage, B);
    // Two deployments shortly after each other: C is stored, its service worker not yet active.
    storage.server = C.files;
    await workerOf(storage, C).install();
    // An empty cache: a service worker has opened it and fills it right now.
    storage.cache(`${CACHE_PREFIX}0000fill`);

    await older.handle({ protocol: 1, type: 'switch', cache: B.cache });
    await older.activate();

    expect([...storage.caches.keys()].sort()).toEqual(
      [A.cache, B.cache, C.cache, `${CACHE_PREFIX}0000fill`, CONTROL_CACHE].sort(),
    );
  });

  it('writes the pointer and cleans up at the first request if the activation was cut short', async () => {
    const storage = new FakeCacheStorage();
    const legacy = `${CACHE_PREFIX}1e9ac700`;
    await storage.cache(legacy).put(`${SCOPE}index.html`, new Response('0.3.1'));
    storage.server = A.files;
    await workerOf(storage, A).install();
    // WebKit stopped the service worker after opening the control cache, before the pointer.
    storage.cache(CONTROL_CACHE);

    await workerOf(storage, A).handle({ protocol: 1, type: 'status' });

    expect(await pointerOf(storage)).toEqual({ active: A.cache, previous: null, confirmed: true });
    expect([...storage.caches.keys()].sort()).toEqual([A.cache, CONTROL_CACHE].sort());
    // The next build waits for the confirmation instead of taking over at the next start.
    storage.server = B.files;
    await expect(workerOf(storage, B).install()).resolves.toEqual({ shouldTakeOver: true });
  });

  it('the newer service worker removes the older builds once it is active', async () => {
    const storage = new FakeCacheStorage();
    await deploy(storage, A);
    await deploy(storage, B);

    await deploy(storage, C);

    expect([...storage.caches.keys()].sort()).toEqual([A.cache, C.cache, CONTROL_CACHE].sort());
  });
});

describe('ADR-035 going back while the new build has not opened the data', () => {
  async function switchedToB(): Promise<{ storage: FakeCacheStorage; worker: Controller }> {
    const storage = new FakeCacheStorage();
    await deploy(storage, A);
    const worker = await deploy(storage, B);
    await worker.handle({ protocol: 1, type: 'switch', cache: B.cache });
    return { storage, worker };
  }

  it('offers the previous build and goes back to it', async () => {
    const { worker } = await switchedToB();

    expect(await statusOf(worker)).toMatchObject({ rollback: { cache: A.cache } });
    const handled = await worker.handle({ protocol: 1, type: 'rollback' });

    expect(handled.isChanged).toBe(true);
    expect(await servedPage(worker)).toContain(A.buildId);
    expect(await statusOf(worker)).toMatchObject({
      active: { cache: A.cache },
      latest: { cache: B.cache },
      rollback: null,
    });
  });

  it('no longer goes back once the new build confirmed that it opened the data', async () => {
    const { worker } = await switchedToB();

    const confirmed = await worker.handle({ protocol: 1, type: 'confirm', buildId: B.buildId });

    expect(confirmed.reply.type).toBe('confirmed');
    expect(await statusOf(worker)).toMatchObject({ rollback: null });
    expect((await worker.handle({ protocol: 1, type: 'rollback' })).reply.type).toBe('refused');
  });

  it('accepts the confirmation only from the build behind the pointer', async () => {
    const { worker } = await switchedToB();

    const handled = await worker.handle({ protocol: 1, type: 'confirm', buildId: A.buildId });

    expect(handled.reply.type).toBe('refused');
  });

  it('R6: keeps the previous build, so a window still running it finds its files', async () => {
    const { storage, worker } = await switchedToB();
    await worker.handle({ protocol: 1, type: 'confirm', buildId: B.buildId });

    const response = await worker.respond(
      new Request(`${SCOPE}assets/index-a.js`),
      `${SCOPE}assets/index-a.js`,
    );

    expect(await response.text()).toBe("console.log('a')");
    expect(storage.caches.has(A.cache)).toBe(true);
  });
});

describe('ADR-035 a build is stored only complete (R2, C-G-2)', () => {
  it('C-G-2: loads files without a hash past the HTTP cache, hashed files normally', async () => {
    const storage = new FakeCacheStorage(A.files);

    await workerOf(storage, A).install();

    expect(storage.sent).toEqual(
      expect.arrayContaining([
        { url: `${SCOPE}index.html`, cache: 'reload' },
        { url: `${SCOPE}${BUILD_INFO_FILE}`, cache: 'reload' },
        { url: `${SCOPE}assets/index-a.js`, cache: 'default' },
      ]),
    );
  });

  it('R2: rejects a start page of another build and keeps serving the confirmed one', async () => {
    const storage = new FakeCacheStorage();
    const worker = await deploy(storage, A);
    // GitHub Pages still hands out the start page of A, the rest is B.
    storage.server = new Map([...B.files, ['index.html', A.files.get('index.html') ?? '']]);

    await expect(workerOf(storage, B).install()).rejects.toThrow('index.html does not name build');

    expect(storage.caches.has(B.cache)).toBe(false);
    expect(await servedPage(worker)).toContain(A.buildId);
  });

  it('R2: rejects a build whose information belongs to another build', async () => {
    const storage = new FakeCacheStorage(
      new Map([...B.files, [BUILD_INFO_FILE, A.files.get(BUILD_INFO_FILE) ?? '']]),
    );

    await expect(workerOf(storage, B).install()).rejects.toThrow(BUILD_INFO_FILE);
  });

  it('fails the installation if a file is missing, so the browser tries again later', async () => {
    const storage = new FakeCacheStorage(
      new Map([...B.files].filter(([file]) => file !== 'icons/icon-192.png')),
    );

    await expect(workerOf(storage, B).install()).rejects.toThrow('404');
    expect(storage.caches.has(B.cache)).toBe(false);
  });

  it('loads nothing again if its build is already stored completely', async () => {
    const storage = new FakeCacheStorage();
    await deploy(storage, A);
    storage.sent.length = 0;

    await workerOf(storage, A).install();

    expect(storage.sent).toEqual([]);
  });

  it('replaces an incomplete earlier attempt of its own build', async () => {
    const storage = new FakeCacheStorage(A.files);
    await storage.cache(A.cache).put(`${SCOPE}index.html`, new Response('half'));

    await workerOf(storage, A).install();

    expect(await servedPage(workerOf(storage, A))).toContain(A.buildId);
  });
});

describe('ADR-035 every doubt ends in the newest build being served (R4)', () => {
  it('serves its own build if the pointer names a cache that is gone, and repairs it', async () => {
    const storage = new FakeCacheStorage();
    await deploy(storage, A);
    const worker = await deploy(storage, B);
    storage.caches.delete(A.cache);

    expect(await servedPage(workerOf(storage, B))).toContain(B.buildId);
    await worker.activate();
    expect(await pointerOf(storage)).toEqual({ active: B.cache, previous: null, confirmed: true });
  });

  it('treats a broken pointer as none', async () => {
    const storage = new FakeCacheStorage();
    await deploy(storage, A);
    await storage.cache(CONTROL_CACHE).put(`${SCOPE}__boardbrain/pointer`, new Response('{'));
    storage.server = B.files;

    await expect(workerOf(storage, B).install()).resolves.toEqual({ shouldTakeOver: false });
    expect(await servedPage(workerOf(storage, B))).toContain(B.buildId);
  });

  it('forgets a previous build that is gone', async () => {
    const storage = new FakeCacheStorage();
    await deploy(storage, A);
    const worker = await deploy(storage, B);
    await worker.handle({ protocol: 1, type: 'switch', cache: B.cache });
    storage.caches.delete(A.cache);

    await worker.activate();

    expect(await pointerOf(storage)).toEqual({ active: B.cache, previous: null, confirmed: true });
  });

  it('answers from the network what no build has', async () => {
    const storage = new FakeCacheStorage();
    const network = vi.fn();
    storage.server = A.files;
    const worker = workerOf(storage, A, network);
    await worker.install();
    await worker.activate();

    const response = await worker.respond(new Request(`${SCOPE}other.txt`), `${SCOPE}other.txt`);

    expect(await response.text()).toBe(`network ${SCOPE}other.txt`);
    expect(network).toHaveBeenCalledOnce();
  });

  it('answers from the network if the cache fails', async () => {
    const storage = new FakeCacheStorage();
    const worker = await deploy(storage, A);
    vi.spyOn(storage, 'open').mockRejectedValue(new Error('broken'));

    const response = await worker.respond(new Request(SCOPE), `${SCOPE}index.html`);

    expect(await response.text()).toBe(`network ${SCOPE}`);
  });
});

describe('ADR-035 protocol version 1 stays as it is (R7)', () => {
  it('reads every request of the frozen messages', () => {
    for (const [type, request] of Object.entries(protocolV1.requests)) {
      expect(parseRequest(request)?.type).toBe(type);
    }
  });

  it('answers with exactly the fields of the frozen replies', async () => {
    const storage = new FakeCacheStorage();
    await deploy(storage, A);
    const worker = await deploy(storage, B);

    const status = await statusOf(worker);
    const switched = (await worker.handle({ protocol: 1, type: 'switch', cache: B.cache })).reply;
    const confirmed = (await worker.handle({ protocol: 1, type: 'confirm', buildId: B.buildId }))
      .reply;
    const refused = (await worker.handle({ protocol: 1, type: 'rollback' })).reply;
    const unknown = (await worker.handle({ protocol: 1, type: 'later' })).reply;

    const keysOf = (value: unknown): string[] =>
      typeof value === 'object' && value !== null ? Object.keys(value).sort() : [];
    const replies = protocolV1.replies;
    expect(keysOf(status)).toEqual(keysOf(replies.status));
    expect(status.type === 'status' && keysOf(status.active)).toEqual(
      keysOf(replies.status.active),
    );
    expect(switched).toEqual(replies.switched);
    expect(confirmed).toEqual(replies.confirmed);
    expect(refused).toEqual(replies.refused);
    expect(unknown).toEqual(replies.unknown);
    expect(CHANGED_EVENT).toEqual(protocolV1.events.changed);
    expect(PROTOCOL).toBe(1);
  });

  it('reads requests of a later version as far as they go, older or broken ones not', () => {
    expect(parseRequest({ protocol: 2, type: 'status', extra: true })).toEqual({ type: 'status' });
    expect(parseRequest({ protocol: 0, type: 'status' })).toBeNull();
    expect(parseRequest({ type: 'status' })).toBeNull();
    expect(parseRequest({ protocol: 1, type: 'switch' })).toBeNull();
    expect(parseRequest({ protocol: 1, type: 'confirm', buildId: 3 })).toBeNull();
    expect(parseRequest('status')).toBeNull();
  });
});

describe('ADR-035 reading stored values', () => {
  it('reads a pointer and leaves out what does not belong to BoardBrain', () => {
    expect(parsePointer({ active: A.cache, previous: B.cache, confirmed: false })).toEqual({
      active: A.cache,
      previous: B.cache,
      confirmed: false,
    });
    expect(parsePointer({ active: A.cache, previous: 'other' })).toEqual({
      active: A.cache,
      previous: null,
      confirmed: true,
    });
    expect(parsePointer({ active: 'other' })).toBeNull();
    expect(parsePointer(null)).toBeNull();
  });

  it('reads the information of a build only if complete', () => {
    const info = { buildId: 'x', version: '0.4.0', commit: '', builtAt: '', dbVersion: 3 };

    expect(parseBuildInfo(info)).toEqual(info);
    expect(parseBuildInfo({ ...info, dbVersion: 3.5 })).toBeNull();
    expect(parseBuildInfo({ ...info, version: 4 })).toBeNull();
    expect(parseBuildInfo('x')).toBeNull();
  });

  it('R2: finds the identifier of the build in the start page', () => {
    expect(namesBuild('<meta name="boardbrain-build" content="id-1">', 'id-1')).toBe(true);
    expect(namesBuild('<meta name="boardbrain-build" content="id-1">', 'id-2')).toBe(false);
    expect(namesBuild('<html></html>', 'id-1')).toBe(false);
  });
});
