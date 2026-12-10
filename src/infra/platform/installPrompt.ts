/**
 * The install dialog of the browser (US-IS-02, Architecture 12.1): Chrome, Edge and other
 * Chromium browsers announce with `beforeinstallprompt` that they can install the app, and the
 * app may open their dialog with one tap. Other browsers never announce it; there the hint
 * explains the way through the menu.
 */
export type InstallPrompt = {
  /** Whether the browser offered its install dialog and it can be opened now. */
  readonly canPrompt: () => boolean;
  /**
   * Calls `listener` when `canPrompt` changes; returns a function that stops it. Both work
   * detached, as `useSyncExternalStore` calls them.
   */
  readonly onChange: (listener: () => void) => () => void;
  /**
   * Opens the install dialog of the browser. `unavailable` if it was not offered; a dialog can be
   * opened only once, so `canPrompt` is false afterwards until the browser offers it again.
   */
  prompt(): Promise<'accepted' | 'dismissed' | 'unavailable'>;
};

type PromptEvent = Event & {
  prompt(): Promise<unknown>;
  readonly userChoice: Promise<unknown>;
};

// The event is not part of the standard types (Chromium only).
function isPromptEvent(event: Event): event is PromptEvent {
  return (
    'prompt' in event &&
    typeof event.prompt === 'function' &&
    'userChoice' in event &&
    event.userChoice instanceof Promise
  );
}

function outcomeOf(choice: unknown): 'accepted' | 'dismissed' {
  return typeof choice === 'object' &&
    choice !== null &&
    'outcome' in choice &&
    choice.outcome === 'accepted'
    ? 'accepted'
    : 'dismissed';
}

/**
 * Keeps the offer of the browser from the start of the app on; created in `src/main.tsx` before
 * the first render, because the browser announces it early. The small bar of Chrome under Android
 * is held back: the hint on the start offers the installation instead.
 */
export function createInstallPrompt(target: EventTarget = window): InstallPrompt {
  let offered: PromptEvent | null = null;
  const listeners = new Set<() => void>();
  const changeTo = (next: PromptEvent | null): void => {
    offered = next;
    for (const listener of listeners) {
      listener();
    }
  };
  target.addEventListener('beforeinstallprompt', (event) => {
    if (isPromptEvent(event)) {
      event.preventDefault();
      changeTo(event);
    }
  });
  target.addEventListener('appinstalled', () => {
    changeTo(null);
  });
  return {
    canPrompt: () => offered !== null,
    onChange: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    async prompt() {
      const event = offered;
      if (event === null) {
        return 'unavailable';
      }
      changeTo(null);
      await event.prompt();
      return outcomeOf(await event.userChoice);
    },
  };
}
