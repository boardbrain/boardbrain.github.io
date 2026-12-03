import type { DeliveryMode, DeliveryOutcome, ExportDocument, FileDelivery } from '@/app/ports';

type ShareFiles = { readonly files: File[] };

/**
 * Part of the browser that passing files on uses. Passed as a parameter so it can be tested
 * without a browser.
 */
export type DeliveryScope = {
  readonly navigator: {
    readonly share?: (data: ShareFiles) => Promise<void>;
    readonly canShare?: (data: ShareFiles) => boolean;
  };
  readonly matchMedia: (query: string) => { readonly matches: boolean };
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

function fileOf(document: ExportDocument): File {
  return new File([document.text], document.name, { type: 'application/json' });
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

  function canShare(file: File): boolean {
    const { share, canShare: canShareData } = scope.navigator;
    return (
      share !== undefined &&
      canShareData !== undefined &&
      !scope.matchMedia(FINE_POINTER_QUERY).matches &&
      canShareData({ files: [file] })
    );
  }

  return {
    canShareFiles() {
      return canShare(fileOf({ name: 'boardbrain.json', text: '{}' }));
    },

    async deliver(document: ExportDocument, mode: DeliveryMode) {
      const file = fileOf(document);
      const { share } = scope.navigator;
      if (mode === 'save' || share === undefined || !canShare(file)) {
        return save(file);
      }
      try {
        await share.call(scope.navigator, { files: [file] });
        return 'shared';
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
