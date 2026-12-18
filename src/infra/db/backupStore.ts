import type { BackupRepositories, BackupStore } from '@/app/ports';
import { CURRENT_SESSION_ID } from '@/core/generation';
import { SCORE_PAD_ID } from '@/core/scorepad';
import {
  appStateRepository,
  importHistoryRepository,
  snapshotRepository,
  userDataRepository,
} from './backupRepositories';
import type { BoardBrainDb } from './database';
import { settingsRepository } from './settingsRepositories';

function repositories(db: BoardBrainDb): BackupRepositories {
  return {
    userData: userDataRepository(db),
    snapshots: snapshotRepository(db),
    appState: appStateRepository(db),
    importHistory: importHistoryRepository(db),
    session: { get: () => db.session.get(CURRENT_SESSION_ID) },
    scorePad: { get: () => db.scorePad.get(SCORE_PAD_ID) },
    settings: settingsRepository(db),
  };
}

/**
 * Storage of snapshots and source of exports on IndexedDB (Architecture 7.3, 8, 9). A
 * transaction spans all user data, the snapshots, `meta` and, for the lock during a match, the
 * session and the score pad; a restore and its snapshot are written together or not at all.
 */
export function createDexieBackupStore(db: BoardBrainDb): BackupStore {
  const repos = repositories(db);
  return {
    transaction: (work) =>
      db.transaction(
        'rw',
        [
          db.persons,
          db.groups,
          db.games,
          db.matches,
          db.snapshots,
          db.meta,
          db.session,
          db.scorePad,
        ],
        () => work(repos),
      ),
  };
}
