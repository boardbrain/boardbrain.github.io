/**
 * The part of `document` that tells whether the app is in the foreground. Passed as a parameter
 * so it can be tested without a browser.
 */
export type VisibilityScope = {
  readonly visibilityState: DocumentVisibilityState;
  addEventListener(type: 'visibilitychange', listener: () => void): void;
  removeEventListener(type: 'visibilitychange', listener: () => void): void;
};

/**
 * Calls `callback` each time the app comes back to the foreground, e.g. after switching apps or
 * unlocking the device (snapshot "Täglich", US-DS-01 AK-3, Architecture 9.2). Returns a function
 * that stops it.
 */
export function onReturnToForeground(
  callback: () => void,
  scope: VisibilityScope = document,
): () => void {
  const listener = (): void => {
    if (scope.visibilityState === 'visible') {
      callback();
    }
  };
  scope.addEventListener('visibilitychange', listener);
  return () => {
    scope.removeEventListener('visibilitychange', listener);
  };
}
