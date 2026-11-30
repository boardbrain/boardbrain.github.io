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
 * Reports all errors that no error boundary catches: `error` and `unhandledrejection`
 * (Development Guidelines 7.2), except muted errors of foreign scripts. Returns a function that
 * removes the handlers.
 */
export function installGlobalErrorHandlers(
  target: Window,
  onError: (error: unknown) => void,
): () => void {
  const handleError = (event: ErrorEvent): void => {
    if (isMutedForeignError(event)) return;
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
