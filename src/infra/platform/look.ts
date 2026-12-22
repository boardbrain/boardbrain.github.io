import type { AppSettings } from '@/core/settings';

/** The settings that decide how the app looks (US-GB-01). */
export type Look = Pick<AppSettings, 'theme' | 'accent' | 'showsPattern'>;

/** Key of the copy in `localStorage`; `public/look.js` reads it before the first frame. */
export const LOOK_KEY = 'boardbrain-look';

/** Part of the browser the painter changes; a parameter so it can be tested without one. */
export type LookScope = {
  readonly document: Document;
  readonly localStorage: Pick<Storage, 'setItem'>;
  readonly getComputedStyle: (element: Element) => Pick<CSSStyleDeclaration, 'getPropertyValue'>;
};

/** Shows a look in the whole app (US-GB-01 AK-1, AK-2, AK-5). */
export type LookPainter = {
  /** Whether the document already shows this look, e.g. after the first frame. */
  isShown(look: Look): boolean;
  /**
   * Sets the attributes the design tokens react to and the colour of the status bar, and keeps the
   * copy for the next start (AK-3). The settings in the database stay the source.
   */
  show(look: Look): void;
};

/**
 * Creates the painter of the look for a browser window.
 */
export function createLookPainter(scope: LookScope = window): LookPainter {
  const root = scope.document.documentElement;
  return {
    isShown: ({ theme, accent, showsPattern: hasPattern }) =>
      root.getAttribute('data-theme') === theme &&
      root.getAttribute('data-accent') === accent &&
      root.hasAttribute('data-pattern') === hasPattern,
    show({ theme, accent, showsPattern: hasPattern }) {
      root.setAttribute('data-theme', theme);
      if (accent === null) {
        root.removeAttribute('data-accent');
      } else {
        root.setAttribute('data-accent', accent);
      }
      root.toggleAttribute('data-pattern', hasPattern);
      const surface = scope.getComputedStyle(root).getPropertyValue('--color-surface').trim();
      scope.document.querySelector('meta[name="theme-color"]')?.setAttribute('content', surface);
      try {
        scope.localStorage.setItem(
          LOOK_KEY,
          JSON.stringify({ theme, accent, showsPattern: hasPattern, surface }),
        );
      } catch (error: unknown) {
        // Full or blocked storage: only the next start shows the default for a moment.
        console.warn('Keeping the design for the next start failed', error);
      }
    },
  };
}
