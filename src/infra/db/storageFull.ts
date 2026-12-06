/**
 * Whether an error of IndexedDB means the storage of the device is full (R6 of I4-E). Dexie
 * passes it on as `QuotaExceededError` or wraps it in another error, e.g. an `AbortError` of the
 * transaction, as `inner`.
 */
export function isStorageFullError(error: unknown): boolean {
  const seen = new Set<unknown>();
  let current = error;
  while (typeof current === 'object' && current !== null && !seen.has(current)) {
    if ('name' in current && current.name === 'QuotaExceededError') {
      return true;
    }
    seen.add(current);
    current = 'inner' in current ? current.inner : undefined;
  }
  return false;
}
