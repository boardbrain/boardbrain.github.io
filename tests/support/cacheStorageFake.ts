import type { CacheLike, CacheStorageLike } from '@/sw/control';

// In-memory Cache Storage for the tests of the service worker (Architecture 11.2): bodies are kept
// as text, so a response can be read any number of times. `addAll` fetches from a fake server and
// stores all files or none, as browsers do.

type Stored = { readonly body: string; readonly type: string };

/** A fake server: path relative to the scope → content; a missing path answers 404. */
export type FakeServer = Map<string, string>;

/** One request `addAll` sent, with its cache mode (C-G-2). */
export type SentRequest = { readonly url: string; readonly cache: RequestCache };

class FakeCache implements CacheLike {
  readonly entries = new Map<string, Stored>();
  private readonly storage: FakeCacheStorage;

  constructor(storage: FakeCacheStorage) {
    this.storage = storage;
  }

  match(key: string): Promise<Response | undefined> {
    const stored = this.entries.get(key);
    return Promise.resolve(
      stored === undefined
        ? undefined
        : new Response(stored.body, { headers: { 'Content-Type': stored.type } }),
    );
  }

  async put(key: string, response: Response): Promise<void> {
    this.entries.set(key, {
      body: await response.text(),
      type: response.headers.get('Content-Type') ?? '',
    });
  }

  addAll(requests: readonly Request[]): Promise<void> {
    const fetched: [string, Stored][] = [];
    for (const request of requests) {
      this.storage.sent.push({ url: request.url, cache: request.cache });
      const body = this.storage.server.get(new URL(request.url).pathname.slice(1));
      if (body === undefined) {
        return Promise.reject(new TypeError(`404 ${request.url}`));
      }
      fetched.push([request.url, { body, type: '' }]);
    }
    for (const [url, stored] of fetched) {
      this.entries.set(url, stored);
    }
    return Promise.resolve();
  }

  keys(): Promise<readonly { readonly url: string }[]> {
    return Promise.resolve([...this.entries.keys()].map((url) => ({ url })));
  }
}

/** The fake Cache Storage, with the fake server behind `addAll`. */
export class FakeCacheStorage implements CacheStorageLike {
  readonly caches = new Map<string, FakeCache>();
  readonly sent: SentRequest[] = [];
  /** What the fake server hands out; a test deploys a build by replacing it. */
  server: FakeServer;

  constructor(server: FakeServer = new Map()) {
    this.server = server;
  }

  open(name: string): Promise<CacheLike> {
    return Promise.resolve(this.cache(name));
  }

  has(name: string): Promise<boolean> {
    return Promise.resolve(this.caches.has(name));
  }

  delete(name: string): Promise<boolean> {
    return Promise.resolve(this.caches.delete(name));
  }

  keys(): Promise<readonly string[]> {
    return Promise.resolve([...this.caches.keys()]);
  }

  async match(key: string): Promise<Response | undefined> {
    for (const cache of this.caches.values()) {
      const hit = await cache.match(key);
      if (hit !== undefined) {
        return hit;
      }
    }
    return undefined;
  }

  /** The cache of this name, created if missing, as `caches.open` does. */
  cache(name: string): FakeCache {
    const existing = this.caches.get(name);
    if (existing !== undefined) {
      return existing;
    }
    const created = new FakeCache(this);
    this.caches.set(name, created);
    return created;
  }
}
