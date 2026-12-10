import { describe, expect, it, vi } from 'vitest';
import { createStorageProtection, type StorageManagerLike } from './storage';

function aStorage(overrides: Partial<StorageManagerLike> = {}): StorageManagerLike {
  return {
    persisted: () => Promise.resolve(false),
    persist: () => Promise.resolve(true),
    estimate: () => Promise.resolve({ usage: 1_234_567, quota: 9_999_999 }),
    ...overrides,
  };
}

describe('US-IS-03 AK-1 asking for persistent storage at the start (Architecture 12.2)', () => {
  it('asks if the storage is not yet persistent and returns the answer', async () => {
    const persist = vi.fn(() => Promise.resolve(true));

    expect(await createStorageProtection(aStorage({ persist })).request()).toBe(true);
    expect(persist).toHaveBeenCalledOnce();
  });

  it('does not ask again if it is granted already', async () => {
    const persist = vi.fn(() => Promise.resolve(true));
    const storage = aStorage({ persisted: () => Promise.resolve(true), persist });

    expect(await createStorageProtection(storage).request()).toBe(true);
    expect(persist).not.toHaveBeenCalled();
  });

  it('asks at most once, however often it is called', async () => {
    const persist = vi.fn(() => Promise.resolve(false));
    const protection = createStorageProtection(aStorage({ persist }));

    await Promise.all([protection.request(), protection.request()]);
    expect(await protection.request()).toBe(false);
    expect(persist).toHaveBeenCalledOnce();
  });

  it('counts a failed request as refused', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const storage = aStorage({ persist: () => Promise.reject(new Error('blocked')) });

    expect(await createStorageProtection(storage).request()).toBe(false);
  });

  it('cannot tell without the interface, e.g. outside a secure context', async () => {
    expect(await createStorageProtection(undefined).request()).toBeUndefined();
    expect(await createStorageProtection({}).request()).toBeUndefined();
  });
});

describe('US-IS-03 AK-2 state of the storage', () => {
  it('reads whether it is persistent and the usage, without the quota', async () => {
    const storage = aStorage({ persisted: () => Promise.resolve(true) });

    expect(await createStorageProtection(storage).read()).toEqual({
      isPersisted: true,
      usage: 1_234_567,
    });
  });

  it('waits for a running request, so it does not warn for nothing', async () => {
    let isGranted = false;
    let answerWith: (value: boolean) => void = () => undefined;
    const answer = new Promise<boolean>((resolve) => {
      answerWith = resolve;
    });
    const storage = aStorage({
      persisted: () => Promise.resolve(isGranted),
      persist: () => answer,
    });
    const protection = createStorageProtection(storage);

    const requested = protection.request();
    const read = protection.read();
    await Promise.resolve();
    isGranted = true;
    answerWith(true);

    expect(await requested).toBe(true);
    expect(await read).toMatchObject({ isPersisted: true });
  });

  it('never asks when only reading', async () => {
    const persist = vi.fn(() => Promise.resolve(true));

    expect(await createStorageProtection(aStorage({ persist })).read()).toMatchObject({
      isPersisted: false,
    });
    expect(persist).not.toHaveBeenCalled();
  });

  it('treats failing queries as unknown', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const storage = aStorage({
      persisted: () => Promise.reject(new Error('no')),
      estimate: () => Promise.reject(new Error('no')),
    });

    expect(await createStorageProtection(storage).read()).toEqual({
      isPersisted: undefined,
      usage: undefined,
    });
  });
});
