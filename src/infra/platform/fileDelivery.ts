import type { DeliveryMode, DeliveryOutcome, ExportDocument, FileDelivery } from '@/app/ports';

type ShareFiles = { readonly files: File[] };

/**
 * Part of the browser that passing files on uses. Passed as a parameter so it can be tested
 * without a browser. Browser functions are methods, so ESLint (`unbound-method`) reports a call
 * detached from its object, which Chromium rejects with "Illegal invocation".
 */
export type DeliveryScope = {
  readonly navigator: {
    share?(data: ShareFiles): Promise<void>;
    canShare?(data: ShareFiles): boolean;
    /** Only Safari on iPhone and iPad: true in the app installed on the home screen. */
    readonly standalone?: boolean;
  };
  matchMedia(query: string): { readonly matches: boolean };
  readonly document: {
    createElement(tag: 'a'): { href: string; download: string; click(): void };
  };
  /** Object URLs of files, `URL` in the browser. */
  readonly urls: {
    createObjectURL(blob: Blob): string;
    revokeObjectURL(url: string): void;
  };
  readonly setTimeout: (run: () => void, ms: number) => unknown;
};

// The browser reads the file after the click; Safari needs a moment longer than the others.
const REVOKE_AFTER_MS = 60_000;
// Decision of the Product Owner 03.12.2026: with a mouse or trackpad the app only saves.
const FINE_POINTER_QUERY = '(pointer: fine)';

// ADR-033: shared and saved as text; Chromium refuses to share `application/json` files.
const FILE_TYPE = 'text/plain';

function fileOf(document: ExportDocument): File {
  return new File([document.text], document.name, { type: FILE_TYPE });
}

function isCancel(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError'
  );
}

/**
 * Passing export files on (Architecture 8.3): shares through the share menu of the system or
 * saves through a download link. Some browsers cannot share JSON files at all or refuse it in
 * the moment, e.g. after the user gesture ran out; then the file is saved instead.
 */
export function createFileDelivery(scope: DeliveryScope): FileDelivery {
  function save(file: File): DeliveryOutcome {
    const url = scope.urls.createObjectURL(file);
    const link = scope.document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.click();
    scope.setTimeout(() => {
      scope.urls.revokeObjectURL(url);
    }, REVOKE_AFTER_MS);
    return 'saved';
  }

  function canHandOn(file: File): boolean {
    // Called as a method: Chromium throws "Illegal invocation" for a detached `canShare`.
    const { navigator } = scope;
    return navigator.share !== undefined && navigator.canShare?.({ files: [file] }) === true;
  }

  // ADR-034: the app on the home screen of an iPhone or iPad ignores downloads and only shows a
  // preview; there the share menu with "In Dateien sichern" saves, also with a trackpad.
  function isMenuForSaving(file: File): boolean {
    return scope.navigator.standalone === true && canHandOn(file);
  }

  function canShare(file: File): boolean {
    return (
      isMenuForSaving(file) || (!scope.matchMedia(FINE_POINTER_QUERY).matches && canHandOn(file))
    );
  }

  const probe = (): File => fileOf({ name: 'boardbrain.json.txt', text: '{}' });

  return {
    canShareFiles() {
      return canShare(probe());
    },

    savesThroughShareMenu() {
      return isMenuForSaving(probe());
    },

    async deliver(document: ExportDocument, mode: DeliveryMode) {
      const file = fileOf(document);
      const { navigator } = scope;
      const isMenu = mode === 'share' ? canShare(file) : isMenuForSaving(file);
      if (navigator.share === undefined || !isMenu) {
        return save(file);
      }
      try {
        await navigator.share({ files: [file] });
        return mode === 'share' ? 'shared' : 'saved';
      } catch (error: unknown) {
        if (isCancel(error)) {
          return 'cancelled';
        }
        console.warn('Sharing the file failed, saving it instead', error);
        return save(file);
      }
    },
  };
}

/**
 * Passing files on in the browser of the app (composition in `src/main.tsx`).
 */
export function createBrowserFileDelivery(): FileDelivery {
  return createFileDelivery({
    navigator: window.navigator,
    matchMedia: (query) => window.matchMedia(query),
    document: window.document,
    urls: URL,
    setTimeout: (run, ms) => window.setTimeout(run, ms),
  });
}
