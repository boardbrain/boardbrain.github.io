/**
 * The part of `navigator.storage` the app uses. Passed as a parameter so it can be tested
 * without a browser; `undefined` where the browser does not offer it.
 */
export type StorageManagerLike = {
  persisted?(): Promise<boolean>;
  persist?(): Promise<boolean>;
  estimate?(): Promise<{ readonly usage?: number; readonly quota?: number }>;
};

/**
 * Whether the browser keeps the data even when the device runs short of space (US-IS-03), and
 * how much the app uses. `undefined` where the browser cannot tell. The quota is left out: Brave
 * reports a made-up one (K-9).
 */
export type StorageStatus = {
  readonly isPersisted: boolean | undefined;
  /** Bytes used by the app, snapshots included. */
  readonly usage: number | undefined;
};

/**
 * Asking for persistent storage and reading its state (FA-IS-03, Architecture 12.2).
 */
export type StorageProtection = {
  /**
   * Asks the browser for persistent storage unless it is granted already (US-IS-03 AK-1); called
   * at the start. Asks at most once, later calls get the same answer.
   */
  request(): Promise<boolean | undefined>;
  /** The current state, after a running request (US-IS-03 AK-2). */
  read(): Promise<StorageStatus>;
};

/**
 * Whether the storage is persistent; `undefined` if the browser cannot tell or the query fails.
 * Never asks for it.
 */
export async function readPersisted(
  storage: StorageManagerLike | undefined,
): Promise<boolean | undefined> {
  if (storage?.persisted === undefined) {
    return undefined;
  }
  try {
    return await storage.persisted();
  } catch (error: unknown) {
    // Reading the state must never abort; the value is then treated as unknown.
    console.warn('navigator.storage.persisted() failed', error);
    return undefined;
  }
}

/**
 * Usage and quota as the browser estimates them; `undefined` if unknown.
 */
export async function readEstimate(
  storage: StorageManagerLike | undefined,
): Promise<{ readonly usage: number; readonly quota: number } | undefined> {
  if (storage?.estimate === undefined) {
    return undefined;
  }
  try {
    const { usage, quota } = await storage.estimate();
    return usage === undefined || quota === undefined ? undefined : { usage, quota };
  } catch (error: unknown) {
    console.warn('navigator.storage.estimate() failed', error);
    return undefined;
  }
}

async function ask(storage: StorageManagerLike | undefined): Promise<boolean | undefined> {
  const isPersisted = await readPersisted(storage);
  if (isPersisted !== false || storage?.persist === undefined) {
    return isPersisted;
  }
  try {
    return await storage.persist();
  } catch (error: unknown) {
    // A refused or failed request leaves the storage as it was; the page "Daten" warns then.
    console.warn('navigator.storage.persist() failed', error);
    return false;
  }
}

/**
 * Persistent storage of the browser (Architecture 12.2). Some browsers grant it only to the
 * installed app or after the page was used for a while, without asking; Firefox asks the user.
 */
export function createStorageProtection(
  storage: StorageManagerLike | undefined = navigator.storage,
): StorageProtection {
  let request: Promise<boolean | undefined> | undefined;
  return {
    request() {
      request ??= ask(storage);
      return request;
    },
    async read() {
      // A request still running decides the state; reading before it ends would warn for nothing.
      await request;
      const [isPersisted, estimate] = await Promise.all([
        readPersisted(storage),
        readEstimate(storage),
      ]);
      return { isPersisted, usage: estimate?.usage };
    },
  };
}
