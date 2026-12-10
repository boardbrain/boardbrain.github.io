/** The part of the browser that reloading needs; passed in so it can be tested without one. */
export type ReloadScope = {
  readonly sessionStorage: Pick<Storage, 'getItem' | 'setItem'>;
  readonly location: { reload(): void };
};

const RELOADED_KEY = 'boardbrain-reloaded-build';

/**
 * Loads the window anew if it runs another build than the service worker serves (R5 after a
 * reload past the service worker, R6 after a switch in another window), at most once per build of
 * this window and browser tab: if the reload does not help, the window goes on as it is instead of
 * reloading forever. Returns whether it reloads.
 */
export async function reloadIfOutdated(
  isOutdated: () => Promise<boolean>,
  buildId: string,
  scope: ReloadScope = window,
): Promise<boolean> {
  if (!(await isOutdated())) {
    return false;
  }
  try {
    if (scope.sessionStorage.getItem(RELOADED_KEY) === buildId) {
      return false;
    }
    scope.sessionStorage.setItem(RELOADED_KEY, buildId);
  } catch (error: unknown) {
    // Without the storage of the tab there is no guard against a loop; then do not reload.
    console.warn('Reading the storage of the tab failed', error);
    return false;
  }
  scope.location.reload();
  return true;
}
