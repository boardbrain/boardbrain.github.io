import { CACHE_PREFIX, cacheNameFor, precacheRequests, type PrecacheEntry } from './precache';
import { parseRequest, PROTOCOL, type BuildInfo, type Reply, type StoredBuild } from './protocol';

// The controlled switch of versions (Architecture 11.2, ADR-015, ADR-035). Every build lives in a
// cache of its own; a pointer in the cache "boardbrain-control" names the build that is served.
// Only the app moves the pointer, after the user confirmed (FA-UP-02). The service worker of the
// newest build serves every older build as well, so this module holds no app logic, only loading,
// serving and switching, and every doubt ends in the newest build being served, never in a device
// stuck on an old one (ADR-035).

/** The part of a cache the service worker needs; a fake implements it in the tests. */
export type CacheLike = {
  match(key: string): Promise<Response | undefined>;
  put(key: string, response: Response): Promise<void>;
  addAll(requests: readonly Request[]): Promise<void>;
  keys(): Promise<readonly { readonly url: string }[]>;
};

/** The part of the Cache Storage the service worker needs. */
export type CacheStorageLike = {
  open(name: string): Promise<CacheLike>;
  has(name: string): Promise<boolean>;
  delete(name: string): Promise<boolean>;
  keys(): Promise<readonly string[]>;
  match(key: string): Promise<Response | undefined>;
};

/**
 * Where the pointer lives. Not a build cache: its name does not start with `CACHE_PREFIX`, so no
 * service worker of any version ever removes it as an outdated build.
 */
export const CONTROL_CACHE = 'boardbrain-control';

/** File of every build with its version and identifier (Architecture 11.2, R7). */
export const BUILD_INFO_FILE = 'build-info.json';

/** Name of the meta element in `index.html` that carries the identifier of the build (R2). */
export const BUILD_META_NAME = 'boardbrain-build';

/**
 * The stored pointer: the build that is served, the one before it, and whether the app of the
 * served build has opened the data since the switch. Until then it may go back (ADR-035).
 */
export type Pointer = {
  readonly active: string;
  readonly previous: string | null;
  readonly confirmed: boolean;
};

/** What the service worker of one build needs to know about itself and its surroundings. */
export type WorkerSetup = {
  readonly caches: CacheStorageLike;
  /** Scope of the registration, e.g. `https://boardbrain.github.io/`. */
  readonly scope: string;
  /** Files of this build as vite-plugin-pwa lists them. */
  readonly manifest: readonly PrecacheEntry[];
  /** Identifier of this build, also in `build-info.json` and `index.html`. */
  readonly buildId: string;
  readonly fetch: (request: Request) => Promise<Response>;
  readonly warn: (message: string, error: unknown) => void;
};

/** Result of the request "switch" etc. that changed what is served: all windows learn of it. */
export type Handled = { readonly reply: Reply; readonly isChanged: boolean };

/** The service worker of one build, without the events of the browser (see `sw.ts`). */
export type Controller = {
  /** Name of the cache of this build. */
  readonly ownCache: string;
  /**
   * Stores this build completely and checks it (R2); throws if it is incomplete, so the browser
   * discards this service worker and tries again at the next check. Returns whether the new
   * service worker may take over at once: only if a pointer exists (R1).
   */
  install(): Promise<{ readonly shouldTakeOver: boolean }>;
  /** Sets the pointer if there is none or it is broken, and removes caches nobody needs. */
  activate(): Promise<void>;
  /** Answers a request of the app from the build behind the pointer, else from the network. */
  respond(request: Request, key: string): Promise<Response>;
  /** Answers a message of the app (protocol version 1, never changed, R7). */
  handle(message: unknown): Promise<Handled>;
};

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null;
}

/** Reads a pointer; anything unexpected counts as no pointer. */
export function parsePointer(value: unknown): Pointer | null {
  if (!isRecord(value)) {
    return null;
  }
  const { active, previous, confirmed } = value;
  if (typeof active !== 'string' || !active.startsWith(CACHE_PREFIX)) {
    return null;
  }
  return {
    active,
    previous: typeof previous === 'string' && previous.startsWith(CACHE_PREFIX) ? previous : null,
    confirmed: confirmed !== false,
  };
}

/** Reads `build-info.json`; anything unexpected counts as no information. */
export function parseBuildInfo(value: unknown): BuildInfo | null {
  if (!isRecord(value)) {
    return null;
  }
  const { buildId, version, commit, builtAt, dbVersion } = value;
  if (
    typeof buildId !== 'string' ||
    typeof version !== 'string' ||
    typeof commit !== 'string' ||
    typeof builtAt !== 'string' ||
    typeof dbVersion !== 'number' ||
    !Number.isInteger(dbVersion)
  ) {
    return null;
  }
  return { buildId, version, commit, builtAt, dbVersion };
}

/** Whether `index.html` names this build (R2: a stale copy of an older build names another). */
export function namesBuild(indexHtml: string, buildId: string): boolean {
  const pattern = new RegExp(`<meta\\s+name="${BUILD_META_NAME}"\\s+content="([^"]*)"`);
  return pattern.exec(indexHtml)?.[1] === buildId;
}

async function readJson(response: Response | undefined): Promise<unknown> {
  if (response === undefined) {
    return null;
  }
  try {
    const value: unknown = await response.json();
    return value;
  } catch {
    // A broken file counts as a missing one; the callers then fall back to the newest build.
    return null;
  }
}

/**
 * Creates the controller of one build.
 */
export function createController(setup: WorkerSetup): Controller {
  const { caches, scope, manifest, buildId } = setup;
  const ownCache = cacheNameFor(manifest);
  const pointerKey = new URL('__boardbrain/pointer', scope).href;
  const infoKey = new URL(BUILD_INFO_FILE, scope).href;
  const indexKey = new URL('index.html', scope).href;
  let serving: Promise<string> | null = null;
  let isCleanedUp = false;

  async function readInfo(name: string): Promise<BuildInfo | null> {
    if (!(await caches.has(name))) {
      return null;
    }
    return parseBuildInfo(await readJson(await (await caches.open(name)).match(infoKey)));
  }

  async function storedBuild(name: string | null): Promise<StoredBuild | null> {
    if (name === null) {
      return null;
    }
    const info = await readInfo(name);
    return info === null ? null : { cache: name, ...info };
  }

  // A build counts only with its information: a cache without it is a build of 0.3.x or broken.
  async function isComplete(name: string): Promise<boolean> {
    return (await readInfo(name)) !== null;
  }

  async function readPointer(): Promise<Pointer | null> {
    if (!(await caches.has(CONTROL_CACHE))) {
      return null;
    }
    return parsePointer(await readJson(await (await caches.open(CONTROL_CACHE)).match(pointerKey)));
  }

  async function writePointer(pointer: Pointer): Promise<void> {
    const control = await caches.open(CONTROL_CACHE);
    await control.put(
      pointerKey,
      new Response(JSON.stringify(pointer), { headers: { 'Content-Type': 'application/json' } }),
    );
    serving = null;
  }

  // Whether a cache not named by the pointer can go. A newer build stays: its service worker may be
  // installing it right now, and only it decides (two builds shortly after each other, measured in
  // Chromium 05.12.2026). An empty cache stays as well: `addAll` writes all files at once at the
  // end, so a cache being filled is empty until then. A cache with files but without information
  // is a build of 0.3.x or broken and goes.
  async function isUnneeded(name: string, own: BuildInfo | null): Promise<boolean> {
    const info = await readInfo(name);
    if (info !== null) {
      return own !== null && info.builtAt <= own.builtAt;
    }
    return (await (await caches.open(name)).keys()).length > 0;
  }

  // Order matters if the browser stops the service worker midway: the pointer is written first,
  // so at worst an unneeded cache stays until the next switch.
  async function removeUnneeded(pointer: Pointer): Promise<void> {
    const keep = new Set([pointer.active, pointer.previous, ownCache]);
    const own = await readInfo(ownCache);
    const candidates = (await caches.keys()).filter(
      (name) => name.startsWith(CACHE_PREFIX) && !keep.has(name),
    );
    for (const name of candidates) {
      if (await isUnneeded(name, own)) {
        await caches.delete(name);
      }
    }
  }

  // R2: complete, of this build, and its start page names this build.
  async function problemOf(name: string): Promise<string | null> {
    const info = await readInfo(name);
    if (info?.buildId !== buildId) {
      return `${BUILD_INFO_FILE} does not name build ${buildId}`;
    }
    const cache = await caches.open(name);
    const index = await cache.match(indexKey);
    if (index === undefined || !namesBuild(await index.text(), buildId)) {
      return `index.html does not name build ${buildId}`;
    }
    const stored = new Set((await cache.keys()).map((request) => request.url));
    const missing = precacheRequests(manifest, scope).find((request) => !stored.has(request.url));
    return missing === undefined ? null : `${missing.url} is missing`;
  }

  async function servingCache(): Promise<string> {
    const pointer = await readPointer();
    return pointer !== null && (await isComplete(pointer.active)) ? pointer.active : ownCache;
  }

  // The pointer as an active service worker sees it. The browser may stop the service worker
  // during its activation, e.g. WebKit when the last window closes (05.12.2026), before the
  // pointer was written; the active service worker serves its own build then anyway, so the first
  // request of the app writes that pointer and catches up on cleaning up. Otherwise the next
  // build would take over without confirmation, as without a pointer (R1).
  async function settledPointer(): Promise<Pointer> {
    let pointer = await readPointer();
    if (pointer === null || !(await isComplete(pointer.active))) {
      pointer = { active: ownCache, previous: null, confirmed: true };
      if (await isComplete(ownCache)) {
        await writePointer(pointer);
      }
    }
    if (!isCleanedUp) {
      isCleanedUp = true;
      await removeUnneeded(pointer);
    }
    return pointer;
  }

  async function status(): Promise<Reply> {
    const pointer = await settledPointer();
    return {
      protocol: PROTOCOL,
      type: 'status',
      active: await storedBuild(pointer.active),
      latest: await storedBuild(ownCache),
      rollback: pointer.confirmed ? null : await storedBuild(pointer.previous),
    };
  }

  const refused: Reply = { protocol: PROTOCOL, type: 'refused' };
  const switched: Handled = { reply: { protocol: PROTOCOL, type: 'switched' }, isChanged: true };

  // Only to the build of this service worker, which is always the newest one.
  async function switchTo(cache: string): Promise<Handled> {
    if (cache !== ownCache || !(await isComplete(ownCache))) {
      return { reply: refused, isChanged: false };
    }
    const pointer = await readPointer();
    if (pointer?.active === ownCache) {
      return switched;
    }
    const next: Pointer = { active: ownCache, previous: pointer?.active ?? null, confirmed: false };
    await writePointer(next);
    await removeUnneeded(next);
    return switched;
  }

  async function confirm(confirmedBuildId: string): Promise<Handled> {
    const pointer = await readPointer();
    if (pointer === null || (await readInfo(pointer.active))?.buildId !== confirmedBuildId) {
      return { reply: refused, isChanged: false };
    }
    if (!pointer.confirmed) {
      await writePointer({ ...pointer, confirmed: true });
    }
    return { reply: { protocol: PROTOCOL, type: 'confirmed' }, isChanged: false };
  }

  async function rollback(): Promise<Handled> {
    const pointer = await readPointer();
    if (
      pointer === null ||
      pointer.confirmed ||
      pointer.previous === null ||
      !(await isComplete(pointer.previous))
    ) {
      return { reply: refused, isChanged: false };
    }
    await writePointer({ active: pointer.previous, previous: pointer.active, confirmed: true });
    return switched;
  }

  return {
    ownCache,

    async install() {
      if ((await problemOf(ownCache)) !== null) {
        await caches.delete(ownCache);
        const cache = await caches.open(ownCache);
        try {
          // C-G-2: files without a hash in their name bypass the HTTP cache (precacheRequests).
          await cache.addAll(precacheRequests(manifest, scope));
        } catch (error: unknown) {
          await caches.delete(ownCache);
          throw error;
        }
        const problem = await problemOf(ownCache);
        if (problem !== null) {
          await caches.delete(ownCache);
          throw new Error(`Build ${ownCache} is incomplete: ${problem}`);
        }
      }
      const pointer = await readPointer();
      return { shouldTakeOver: pointer !== null && (await isComplete(pointer.active)) };
    },

    async activate() {
      const stored = await readPointer();
      let pointer: Pointer =
        stored !== null && (await isComplete(stored.active))
          ? stored
          : { active: ownCache, previous: null, confirmed: true };
      if (pointer.previous !== null && !(await isComplete(pointer.previous))) {
        pointer = { ...pointer, previous: null, confirmed: true };
      }
      if (JSON.stringify(pointer) !== JSON.stringify(stored)) {
        await writePointer(pointer);
      }
      await removeUnneeded(pointer);
    },

    async respond(request, key) {
      try {
        serving ??= servingCache();
        const name = await serving;
        const hit = (await (await caches.open(name)).match(key)) ?? (await caches.match(key));
        if (hit !== undefined) {
          return hit;
        }
      } catch (error: unknown) {
        // R4: a failure of the cache never stops the app; the network answers instead.
        serving = null;
        setup.warn('Answering from the cache failed', error);
      }
      return setup.fetch(request);
    },

    async handle(message) {
      const request = parseRequest(message);
      switch (request?.type) {
        case 'status':
          return { reply: await status(), isChanged: false };
        case 'switch':
          return switchTo(request.cache);
        case 'confirm':
          return confirm(request.buildId);
        case 'rollback':
          return rollback();
        case undefined:
          return { reply: { protocol: PROTOCOL, type: 'unknown' }, isChanged: false };
      }
    },
  };
}
