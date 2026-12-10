import { describe, expect, it, vi, type Mock } from 'vitest';
import type { FileDelivery } from '@/app/ports';
import { createFileDelivery, type DeliveryScope } from './fileDelivery';

type FakeBrowser = {
  readonly delivery: FileDelivery;
  readonly shared: File[];
  readonly link: { href: string; download: string; click: Mock<() => void> };
  readonly revoked: string[];
  readonly timers: (() => void)[];
};

const BACKUP = { name: 'boardbrain_2026-12-03_1830_backup.json.txt', text: '{\n  "a": 1\n}' };

// Chromium shares only files with certain endings and types (e.g. `.txt`, `text/plain`), never
// `.json`; `canShare` still says yes, only `share` refuses (ADR-033).
function chromiumRefuses(files: readonly File[]): boolean {
  return files.some((file) => !file.name.endsWith('.txt') || file.type !== 'text/plain');
}

type Options = {
  readonly hasMouse?: boolean;
  readonly canShareFiles?: boolean;
  readonly shareError?: Error;
  readonly hasShare?: boolean;
  /** The app on the home screen of an iPhone or iPad. */
  readonly isHomeScreenApp?: boolean;
};

function browser({
  hasMouse = false,
  canShareFiles = true,
  shareError,
  hasShare = true,
  isHomeScreenApp = false,
}: Options): FakeBrowser {
  const shared: File[] = [];
  const link = { href: '', download: '', click: vi.fn() };
  const revoked: string[] = [];
  const timers: (() => void)[] = [];
  // Like the browser, both methods only work when called on the navigator itself.
  const navigator = {
    standalone: isHomeScreenApp,
    share(this: unknown, { files }: { readonly files: File[] }): Promise<void> {
      if (this !== navigator) {
        throw new TypeError('Illegal invocation');
      }
      if (chromiumRefuses(files)) {
        return Promise.reject(new DOMException('Permission denied', 'NotAllowedError'));
      }
      shared.push(...files);
      return shareError === undefined ? Promise.resolve() : Promise.reject(shareError);
    },
    canShare(this: unknown): boolean {
      if (this !== navigator) {
        throw new TypeError('Illegal invocation');
      }
      return canShareFiles;
    },
  };
  const scope: DeliveryScope = {
    navigator: hasShare ? navigator : {},
    matchMedia: (query) => ({ matches: hasMouse && query === '(pointer: fine)' }),
    document: { createElement: () => link },
    urls: {
      createObjectURL: () => 'blob:file',
      revokeObjectURL: (url) => {
        revoked.push(url);
      },
    },
    setTimeout: (run) => {
      timers.push(run);
    },
  };
  return { delivery: createFileDelivery(scope), shared, link, revoked, timers };
}

describe('US-EI-01 AK-4 passing a file on (Architecture 8.3)', () => {
  it('ADR-033: shares the JSON content as a text file that Chromium accepts', async () => {
    const { delivery, shared, link } = browser({});

    expect(delivery.canShareFiles()).toBe(true);
    expect(await delivery.deliver(BACKUP, 'share')).toBe('shared');
    expect(shared.map((file) => [file.name, file.type])).toEqual([[BACKUP.name, 'text/plain']]);
    expect(await shared[0]?.text()).toBe(BACKUP.text);
    expect(link.click).not.toHaveBeenCalled();
  });

  it('saves through a download link and frees it later', async () => {
    const { delivery, shared, link, revoked, timers } = browser({});

    expect(await delivery.deliver(BACKUP, 'save')).toBe('saved');

    expect(shared).toEqual([]);
    expect(link).toMatchObject({ href: 'blob:file', download: BACKUP.name });
    expect(link.click).toHaveBeenCalledOnce();
    expect(revoked).toEqual([]);
    timers.forEach((run) => {
      run();
    });
    expect(revoked).toEqual(['blob:file']);
  });

  it('only saves with a mouse or trackpad, decision of the Product Owner', async () => {
    const { delivery, shared } = browser({ hasMouse: true });

    expect(delivery.canShareFiles()).toBe(false);
    expect(await delivery.deliver(BACKUP, 'share')).toBe('saved');
    expect(shared).toEqual([]);
  });

  it('saves where the browser cannot share files', async () => {
    expect(browser({ canShareFiles: false }).delivery.canShareFiles()).toBe(false);
    expect(browser({ hasShare: false }).delivery.canShareFiles()).toBe(false);
    expect(await browser({ hasShare: false }).delivery.deliver(BACKUP, 'share')).toBe('saved');
  });

  it('a closed share menu is cancelled and saves nothing', async () => {
    const { delivery, link } = browser({ shareError: new DOMException('closed', 'AbortError') });

    expect(await delivery.deliver(BACKUP, 'share')).toBe('cancelled');
    expect(link.click).not.toHaveBeenCalled();
  });

  it('saves instead if sharing fails otherwise', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { delivery, link } = browser({
      shareError: new DOMException('no gesture', 'NotAllowedError'),
    });

    expect(await delivery.deliver(BACKUP, 'share')).toBe('saved');
    expect(link.click).toHaveBeenCalledOnce();
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});

describe('ADR-034 saving in the app on the home screen of an iPhone or iPad', () => {
  it('saves through the share menu, because downloads only open a preview there', async () => {
    const { delivery, shared, link } = browser({ isHomeScreenApp: true });

    expect(delivery.savesThroughShareMenu()).toBe(true);
    expect(await delivery.deliver(BACKUP, 'save')).toBe('saved');
    expect(shared.map((file) => file.name)).toEqual([BACKUP.name]);
    expect(link.click).not.toHaveBeenCalled();
  });

  it('notes nothing when the menu is closed', async () => {
    const { delivery } = browser({
      isHomeScreenApp: true,
      shareError: new DOMException('closed', 'AbortError'),
    });

    expect(await delivery.deliver(BACKUP, 'save')).toBe('cancelled');
  });

  it('also with a trackpad on the iPad', async () => {
    const { delivery } = browser({ isHomeScreenApp: true, hasMouse: true });

    expect(delivery.canShareFiles()).toBe(true);
    expect(await delivery.deliver(BACKUP, 'share')).toBe('shared');
  });

  it('downloads as before in a browser tab', () => {
    expect(browser({}).delivery.savesThroughShareMenu()).toBe(false);
    expect(
      browser({ isHomeScreenApp: true, hasShare: false }).delivery.savesThroughShareMenu(),
    ).toBe(false);
  });
});
