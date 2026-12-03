import type { IsoTimestamp } from '@/core/model';
import type { BoardBrainDb } from './database';

// C-W-3: the repositories in this folder return Dexie's own promises and chain them with `then`,
// never native async functions. Awaiting a native promise that itself awaited Dexie can let the
// transaction commit early, so a further write in the same transaction fails
// (PrematureCommitError). ESLint enforces this for the stores (Development Guidelines 13).

/**
 * Records a change of user data in `meta.state` (Architecture 7.4). Called by every
 * repository write inside the same transaction, so no change can be forgotten.
 */
export function recordUserDataChange(db: BoardBrainDb, at: IsoTimestamp): Promise<void> {
  return db.meta.get('state').then((entry) => {
    const state = entry?.key === 'state' ? entry.value : {};
    return db.meta
      .put({
        key: 'state',
        value: { ...state, lastUserDataChangeAt: at, firstDataAt: state.firstDataAt ?? at },
      })
      .then(() => undefined);
  });
}
