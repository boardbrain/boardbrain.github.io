import { describe, expect, it, vi } from 'vitest';
import { reloadIfOutdated, type ReloadScope } from './reload';

type FakeTab = {
  readonly scope: ReloadScope;
  readonly reload: () => void;
  readonly stored: Map<string, string>;
};

function tab(stored = new Map<string, string>()): FakeTab {
  const reload = vi.fn();
  const scope: ReloadScope = {
    sessionStorage: {
      getItem: (key) => stored.get(key) ?? null,
      setItem: (key, value) => {
        stored.set(key, value);
      },
    },
    location: { reload },
  };
  return { scope, reload, stored };
}

describe('ADR-035 a window of another build loads anew, once (R5, R6)', () => {
  it('loads anew if the service worker serves another build', async () => {
    const { scope, reload } = tab();

    await expect(reloadIfOutdated(() => Promise.resolve(true), 'id-a', scope)).resolves.toBe(true);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('does nothing for the served build', async () => {
    const { scope, reload } = tab();

    await expect(reloadIfOutdated(() => Promise.resolve(false), 'id-a', scope)).resolves.toBe(
      false,
    );
    expect(reload).not.toHaveBeenCalled();
  });

  it('does not load anew a second time for the same build, so it never loops', async () => {
    const { scope, reload, stored } = tab();
    await reloadIfOutdated(() => Promise.resolve(true), 'id-a', scope);

    const again = tab(stored);
    await expect(reloadIfOutdated(() => Promise.resolve(true), 'id-a', again.scope)).resolves.toBe(
      false,
    );
    await expect(reloadIfOutdated(() => Promise.resolve(true), 'id-b', again.scope)).resolves.toBe(
      true,
    );
    expect(reload).toHaveBeenCalledOnce();
  });

  it('does not load anew without the storage of the tab', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const reload = vi.fn();
    const scope: ReloadScope = {
      sessionStorage: {
        getItem: () => {
          throw new Error('blocked');
        },
        setItem: () => undefined,
      },
      location: { reload },
    };

    await expect(reloadIfOutdated(() => Promise.resolve(true), 'id-a', scope)).resolves.toBe(false);
    expect(reload).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
