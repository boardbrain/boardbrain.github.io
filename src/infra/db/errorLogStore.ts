import type { ErrorLogEntry, ErrorLogStore } from '@/app/ports';
import type { BoardBrainDb } from './database';

/**
 * Reads the stored errors inside or outside a transaction; none if nothing was recorded yet.
 */
export function readErrorLog(db: BoardBrainDb): Promise<readonly ErrorLogEntry[]> {
  return db.meta.get('errors').then((entry) => (entry?.key === 'errors' ? entry.value : []));
}

/**
 * Storage of the recent unexpected errors in `meta` under the key `errors` (K-9). It records no
 * change of user data (Architecture 7.4).
 */
export function createDexieErrorLogStore(db: BoardBrainDb): ErrorLogStore {
  return {
    update: (change) =>
      db.transaction('rw', db.meta, () =>
        readErrorLog(db)
          .then((entries) => db.meta.put({ key: 'errors', value: change(entries) }))
          .then(() => undefined),
      ),
  };
}
