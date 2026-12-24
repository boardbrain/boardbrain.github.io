/**
 * A muted error ("Script error." without error object, file and line) comes from a script of
 * another origin, such as one Safari on the iPad runs when its share menu opens (K-24). The
 * scripts of the app come from its own origin and always report their error object, so such an
 * event is no error of the app.
 */
function isMutedForeignError(event: ErrorEvent): boolean {
  const error: unknown = event.error;
  return (error === null || error === undefined) && event.filename === '' && event.lineno === 0;
}

/**
 * A notice of the browser, not an error: a size changed while a ResizeObserver was answering, so
 * the browser tells it one frame later. Nothing is lost, but the notice arrives as an `error`
 * event without an error object and would put the error screen over the app.
 */
function isResizeObserverNotice(event: ErrorEvent): boolean {
  const error: unknown = event.error;
  return (error === null || error === undefined) && event.message.startsWith('ResizeObserver loop');
}

/**
 * Reports all errors that no error boundary catches: `error` and `unhandledrejection`
 * (Development Guidelines 7.2), except muted errors of foreign scripts and the notice of a
 * ResizeObserver. Returns a function that removes the handlers.
 */
export function installGlobalErrorHandlers(
  target: Window,
  onError: (error: unknown) => void,
): () => void {
  const handleError = (event: ErrorEvent): void => {
    if (isMutedForeignError(event)) return;
    if (isResizeObserverNotice(event)) {
      // Dealt with: it does not belong in the console either.
      event.preventDefault();
      return;
    }
    const error: unknown = event.error;
    onError(error ?? event.message);
  };
  const handleRejection = (event: PromiseRejectionEvent): void => {
    const reason: unknown = event.reason;
    onError(reason);
  };
  target.addEventListener('error', handleError);
  target.addEventListener('unhandledrejection', handleRejection);
  return () => {
    target.removeEventListener('error', handleError);
    target.removeEventListener('unhandledrejection', handleRejection);
  };
}
