import * as v from 'valibot';
import type { UpdateChannel, UpdateStatus } from '@/app/ports';

// Talking to the service worker (Architecture 11.3, ADR-035) with messages of protocol version 1
// (`tests/fixtures/sw-protocol/v1.json`, never changed). Every answer comes from outside the app and
// is checked with Valibot; whatever does not fit counts as no answer, so the app goes on without
// the update instead of failing.

const PROTOCOL = 1;

/** How long the app waits for an answer; the service worker may have to start first. */
export const ANSWER_TIMEOUT_MS = 5000;

const STORED_BUILD = v.object({
  cache: v.string(),
  buildId: v.string(),
  version: v.string(),
  commit: v.string(),
  builtAt: v.string(),
  dbVersion: v.pipe(v.number(), v.integer()),
});

const STATUS_REPLY = v.object({
  protocol: v.literal(PROTOCOL),
  type: v.literal('status'),
  active: v.nullable(STORED_BUILD),
  latest: v.nullable(STORED_BUILD),
  rollback: v.nullable(STORED_BUILD),
});

const ANY_REPLY = v.object({ protocol: v.literal(PROTOCOL), type: v.string() });

/** The active service worker as far as the app talks to it. */
export type WorkerLike = {
  postMessage(message: unknown, transfer: Transferable[]): void;
};

/** The registration as far as the app needs it. */
export type RegistrationLike = {
  readonly active: WorkerLike | null;
  update(): Promise<unknown>;
};

/** `navigator.serviceWorker` as far as the app needs it. */
export type ContainerLike = {
  readonly controller: unknown;
  getRegistration(): Promise<RegistrationLike | undefined>;
  addEventListener(type: 'message' | 'controllerchange', listener: (event: Event) => void): void;
  removeEventListener(type: 'message' | 'controllerchange', listener: (event: Event) => void): void;
};

/** The part of the browser the channel needs; passed in so it can be tested without one. */
export type ChannelScope = {
  readonly navigator: { readonly serviceWorker?: ContainerLike | undefined };
  readonly location: { reload(): void };
};

/**
 * The service worker of the window, or `undefined` without the interface (e.g. outside a secure
 * context).
 */
function containerOf(scope: ChannelScope): ContainerLike | undefined {
  return scope.navigator.serviceWorker;
}

/**
 * Sends one request to the active service worker and waits for its answer. Always to
 * `registration.active`, not to `controller`: right after a new service worker took over, the
 * controller of the page may still be the old one (measured in Chromium, 05.12.2026).
 */
async function ask(
  scope: ChannelScope,
  request: Readonly<Record<string, unknown>>,
  timeoutMs: number,
): Promise<unknown> {
  const container = containerOf(scope);
  if (container === undefined) {
    return null;
  }
  const worker = (await container.getRegistration())?.active ?? null;
  if (worker === null) {
    return null;
  }
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => {
      channel.port1.close();
      resolve(null);
    }, timeoutMs);
    channel.port1.onmessage = (event: MessageEvent<unknown>) => {
      clearTimeout(timer);
      channel.port1.close();
      resolve(event.data);
    };
    worker.postMessage({ protocol: PROTOCOL, ...request }, [channel.port2]);
  });
}

function typeOf(reply: unknown): string | null {
  const parsed = v.safeParse(ANY_REPLY, reply);
  return parsed.success ? parsed.output.type : null;
}

/**
 * Creates the channel to the service worker (Architecture 11.3). Without a service worker of the
 * new kind, e.g. the one of 0.3.x before the first switch (R1), it reports no builds.
 */
export function createServiceWorkerChannel(
  scope: ChannelScope = window,
  timeoutMs: number = ANSWER_TIMEOUT_MS,
): UpdateChannel {
  async function request(
    type: string,
    fields: Readonly<Record<string, unknown>> = {},
  ): Promise<unknown> {
    return ask(scope, { type, ...fields }, timeoutMs);
  }
  return {
    async status(): Promise<UpdateStatus | null> {
      const parsed = v.safeParse(STATUS_REPLY, await request('status'));
      if (!parsed.success) {
        return null;
      }
      const { active, latest, rollback } = parsed.output;
      return { active, latest, rollback };
    },

    async check() {
      try {
        await (await containerOf(scope)?.getRegistration())?.update();
      } catch (error: unknown) {
        // Without network or while a service worker installs, the browser refuses; it looks
        // again at the next start or return to the foreground.
        console.warn('Looking for a new build failed', error);
      }
    },

    async switchTo(cache) {
      return typeOf(await request('switch', { cache })) === 'switched';
    },

    async confirm(buildId) {
      return typeOf(await request('confirm', { buildId })) === 'confirmed';
    },

    async rollback() {
      return typeOf(await request('rollback')) === 'switched';
    },

    reload() {
      scope.location.reload();
    },

    onChange(listener) {
      return onServiceWorkerChange(listener, scope);
    },
  };
}

/**
 * Calls `listener` whenever the service worker reports that the served build changed (in this or
 * another window) or a new service worker took over (R6). Returns a function that stops it.
 */
export function onServiceWorkerChange(
  listener: () => void,
  scope: ChannelScope = window,
): () => void {
  const container = containerOf(scope);
  if (container === undefined) {
    return () => undefined;
  }
  const onMessage = (event: Event): void => {
    if (event instanceof MessageEvent && typeOf(event.data) === 'changed') {
      listener();
    }
  };
  container.addEventListener('message', onMessage);
  container.addEventListener('controllerchange', listener);
  return () => {
    container.removeEventListener('message', onMessage);
    container.removeEventListener('controllerchange', listener);
  };
}
