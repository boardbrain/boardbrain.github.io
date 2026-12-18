import type { SessionRepositories, SessionStore } from '@/app/ports';
import { CURRENT_SESSION_ID } from '@/core/generation';
import { SCORE_PAD_ID } from '@/core/scorepad';
import type { BoardBrainDb } from './database';
import { settingsRepository } from './settingsRepositories';

// C-W-3: every repository returns Dexie's own promises (see `userDataChange.ts`).
function repositories(db: BoardBrainDb): SessionRepositories {
  return {
    session: {
      get: () => db.session.get(CURRENT_SESSION_ID),
      put: (session) => db.session.put(session).then(() => undefined),
      delete: () => db.session.delete(CURRENT_SESSION_ID),
    },
    scorePad: {
      get: () => db.scorePad.get(SCORE_PAD_ID),
    },
    groups: {
      listAll: () => db.groups.toArray(),
    },
    settings: settingsRepository(db),
  };
}

/**
 * Storage of the running match on IndexedDB (Architecture 7.3, 10.2). A transaction spans the
 * session, the score pad, the groups and `meta` for the settings (US-SP-05 AK-3); with strict durability a step is written durably before the
 * transaction completes, so it can be shown afterwards (ADR-014).
 */
export function createDexieSessionStore(db: BoardBrainDb): SessionStore {
  const repos = repositories(db);
  return {
    transaction: (work) =>
      db.transaction('rw', [db.session, db.scorePad, db.groups, db.meta], () => work(repos)),
  };
}
