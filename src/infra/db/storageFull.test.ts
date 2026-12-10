import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { isStorageFullError } from './storageFull';

describe('R6 of I4-E: recognising a full storage', () => {
  it('recognises the quota error of the browser', () => {
    expect(isStorageFullError(new DOMException('full', 'QuotaExceededError'))).toBe(true);
  });

  it('recognises the quota error wrapped by Dexie', () => {
    const quota = new DOMException('full', 'QuotaExceededError');
    expect(isStorageFullError(new Dexie.QuotaExceededError(quota))).toBe(true);
    expect(isStorageFullError(new Dexie.AbortError('aborted', quota))).toBe(true);
  });

  it('takes other errors and values for what they are', () => {
    expect(isStorageFullError(new Error('broken'))).toBe(false);
    expect(isStorageFullError(new Dexie.AbortError('aborted'))).toBe(false);
    expect(isStorageFullError('QuotaExceededError')).toBe(false);
    expect(isStorageFullError(null)).toBe(false);
    expect(isStorageFullError(undefined)).toBe(false);
  });

  it('ends on an error that wraps itself', () => {
    const error = { name: 'AbortError', inner: {} };
    error.inner = error;
    expect(isStorageFullError(error)).toBe(false);
  });
});
