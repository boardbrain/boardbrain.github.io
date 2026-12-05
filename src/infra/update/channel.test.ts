import protocolV1 from '@tests/fixtures/sw-protocol/v1.json';
import { describe, expect, it, vi } from 'vitest';
import {
  createServiceWorkerChannel,
  onServiceWorkerChange,
  type ChannelScope,
  type ContainerLike,
  type RegistrationLike,
} from './channel';

type Answer = (request: unknown) => unknown;

type FakeBrowser = {
  readonly scope: ChannelScope;
  readonly sent: unknown[];
  readonly listeners: Map<string, (event: Event) => void>;
  readonly reload: () => void;
};

/** A browser with a service worker that answers each request with `answer`. */
function browser(
  answer: Answer | null,
  update: () => Promise<unknown> = () => Promise.resolve(),
): FakeBrowser {
  const sent: unknown[] = [];
  const listeners = new Map<string, (event: Event) => void>();
  const registration: RegistrationLike = {
    active:
      answer === null
        ? null
        : {
            postMessage(message, transfer) {
              sent.push(message);
              const [port] = transfer;
              if (port instanceof MessagePort) {
                const reply = answer(message);
                if (reply !== undefined) {
                  port.postMessage(reply);
                }
              }
            },
          },
    update,
  };
  const container: ContainerLike = {
    controller: null,
    getRegistration: () => Promise.resolve(registration),
    addEventListener: (type, listener) => listeners.set(type, listener),
    removeEventListener: (type) => listeners.delete(type),
  };
  const reload = vi.fn();
  const scope: ChannelScope = { navigator: { serviceWorker: container }, location: { reload } };
  return { scope, sent, listeners, reload };
}

const replies = protocolV1.replies;

describe('ADR-035 the app reads protocol version 1 (R7)', () => {
  it('reads the frozen status reply', async () => {
    const { scope, sent } = browser(() => replies.status);

    const status = await createServiceWorkerChannel(scope).status();

    expect(status).toEqual({
      active: replies.status.active,
      latest: replies.status.latest,
      rollback: null,
    });
    expect(sent).toEqual([protocolV1.requests.status]);
  });

  it('sends the frozen requests and reads the frozen replies', async () => {
    const answers: Record<string, unknown> = {
      switch: replies.switched,
      confirm: replies.confirmed,
      rollback: replies.switched,
    };
    const { scope, sent } = browser((request) =>
      typeof request === 'object' && request !== null && 'type' in request
        ? answers[String(request.type)]
        : undefined,
    );
    const channel = createServiceWorkerChannel(scope);

    await expect(channel.switchTo(protocolV1.requests.switch.cache)).resolves.toBe(true);
    await expect(channel.confirm(protocolV1.requests.confirm.buildId)).resolves.toBe(true);
    await expect(channel.rollback()).resolves.toBe(true);
    expect(sent).toEqual([
      protocolV1.requests.switch,
      protocolV1.requests.confirm,
      protocolV1.requests.rollback,
    ]);
  });

  it('takes "refused" and "unknown" as a no', async () => {
    const channel = createServiceWorkerChannel(browser(() => replies.refused).scope);
    await expect(channel.switchTo('x')).resolves.toBe(false);
    const older = createServiceWorkerChannel(browser(() => replies.unknown).scope);
    await expect(older.rollback()).resolves.toBe(false);
  });

  it('takes a status that does not fit as no answer', async () => {
    const { scope } = browser(() => ({ ...replies.status, active: { cache: 1 } }));
    await expect(createServiceWorkerChannel(scope).status()).resolves.toBeNull();
  });
});

describe('ADR-035 without a service worker of the new kind the app goes on', () => {
  it('R1: the service worker of 0.3.x does not answer; the channel waits only so long', async () => {
    const { scope } = browser(() => undefined);

    await expect(createServiceWorkerChannel(scope, 10).status()).resolves.toBeNull();
  });

  it('reports nothing without an active service worker or without the interface', async () => {
    await expect(createServiceWorkerChannel(browser(null).scope).status()).resolves.toBeNull();
    const none: ChannelScope = { navigator: {}, location: { reload: vi.fn() } };
    await expect(createServiceWorkerChannel(none).switchTo('x')).resolves.toBe(false);
    await expect(createServiceWorkerChannel(none).check()).resolves.toBeUndefined();
  });

  it('asks the browser to look for a new build and survives a refusal', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const update = vi.fn(() => Promise.reject(new Error('offline')));
    const { scope } = browser(() => undefined, update);

    await createServiceWorkerChannel(scope).check();

    expect(update).toHaveBeenCalledOnce();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('loads the app anew', () => {
    const { scope, reload } = browser(null);
    createServiceWorkerChannel(scope).reload();
    expect(reload).toHaveBeenCalledOnce();
  });
});

describe('ADR-035 every window learns of a switch (R6)', () => {
  it('reacts to "changed" and to a new controller, not to other messages', () => {
    const { scope, listeners } = browser(null);
    const listener = vi.fn();
    const stop = onServiceWorkerChange(listener, scope);

    listeners.get('message')?.(new MessageEvent('message', { data: protocolV1.events.changed }));
    listeners.get('message')?.(new MessageEvent('message', { data: { type: 'other' } }));
    listeners.get('controllerchange')?.(new Event('controllerchange'));
    stop();

    expect(listener).toHaveBeenCalledTimes(2);
    expect(listeners.size).toBe(0);
  });

  it('the channel passes it on', () => {
    const { scope, listeners } = browser(null);
    const listener = vi.fn();
    const stop = createServiceWorkerChannel(scope).onChange(listener);

    listeners.get('controllerchange')?.(new Event('controllerchange'));
    stop();

    expect(listener).toHaveBeenCalledOnce();
    expect(listeners.size).toBe(0);
  });

  it('does nothing without the interface', () => {
    const listener = vi.fn();
    const stop = onServiceWorkerChange(listener, { navigator: {}, location: { reload: vi.fn() } });
    stop();
    expect(listener).not.toHaveBeenCalled();
  });
});
