// Messages between the app and the service worker, version 1 (Architecture 11.2, ADR-035, R7).
// The service worker of the newest build talks to the app of every older build, so version 1
// stays as it is forever: a later version may add requests and fields, never change or remove
// them. `tests/fixtures/sw-protocol/v1.json` holds the messages; never change it.

/** Version of the protocol; requests name it, replies repeat it. */
export const PROTOCOL = 1;

/** Content of `build-info.json`, written by the build (vite.config.ts). */
export type BuildInfo = {
  /** Unique per build; also in `index.html` (R2). */
  readonly buildId: string;
  /** Version number of the app, e.g. `0.4.0`; only shown, never compared (R8). */
  readonly version: string;
  readonly commit: string;
  readonly builtAt: string;
  /** Version of the database schema (R8). */
  readonly dbVersion: number;
};

/** A stored build: its cache and its information. */
export type StoredBuild = BuildInfo & { readonly cache: string };

/** A request of the app. */
export type AppRequest =
  | { readonly type: 'status' }
  | { readonly type: 'switch'; readonly cache: string }
  | { readonly type: 'confirm'; readonly buildId: string }
  | { readonly type: 'rollback' };

/** A reply of the service worker. */
export type Reply =
  | {
      readonly protocol: typeof PROTOCOL;
      readonly type: 'status';
      /** The build behind the pointer, which the app runs. */
      readonly active: StoredBuild | null;
      /** The build of the newest service worker. */
      readonly latest: StoredBuild | null;
      /** The build to go back to, while the app of the active one has not opened the data. */
      readonly rollback: StoredBuild | null;
    }
  | { readonly protocol: typeof PROTOCOL; readonly type: 'switched' }
  | { readonly protocol: typeof PROTOCOL; readonly type: 'confirmed' }
  | { readonly protocol: typeof PROTOCOL; readonly type: 'refused' }
  | { readonly protocol: typeof PROTOCOL; readonly type: 'unknown' };

/** Sent to every window once the served build changed. */
export const CHANGED_EVENT = { protocol: PROTOCOL, type: 'changed' } as const;

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null;
}

/**
 * Reads a request of the app. Requests of a later protocol version count as version 1 as far as
 * they go; anything unknown is `null`.
 */
export function parseRequest(value: unknown): AppRequest | null {
  if (!isRecord(value) || typeof value.protocol !== 'number' || value.protocol < PROTOCOL) {
    return null;
  }
  switch (value.type) {
    case 'status':
    case 'rollback':
      return { type: value.type };
    case 'switch':
      return typeof value.cache === 'string' ? { type: 'switch', cache: value.cache } : null;
    case 'confirm':
      return typeof value.buildId === 'string' ? { type: 'confirm', buildId: value.buildId } : null;
    default:
      return null;
  }
}
