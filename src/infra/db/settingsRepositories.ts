import type { SettingsRepository, SettingsStore } from '@/app/ports';
import { settingsOf, withSettingsChanges } from '@/core/settings';
import { CURRENT_SESSION_ID } from '@/core/generation';
import type { BoardBrainDb, MetaEntry } from './database';

// C-W-3: every repository returns Dexie's own promises (see `userDataChange.ts`).

function storedOf(entry: MetaEntry | undefined): Readonly<Record<string, unknown>> | undefined {
  return entry?.key === 'settings' ? entry.value : undefined;
}

/**
 * The settings in `meta.settings` (Architecture 7.3). A database before I6 has none, which means
 * the defaults; so the settings need no new version of the database. Reading is tolerant, and a
 * change keeps fields of a newer version (ADR-035). A change of the settings is recorded in
 * `meta.state` in the same transaction (`lastSettingsChangeAt`, Architecture 7.4).
 */
export function settingsRepository(db: BoardBrainDb): SettingsRepository {
  return {
    get: () => db.meta.get('settings').then((entry) => settingsOf(storedOf(entry))),
    change: (changes, at) =>
      db.meta
        .get('settings')
        .then((entry) =>
          db.meta.put({ key: 'settings', value: withSettingsChanges(storedOf(entry), changes) }),
        )
        .then(() => db.meta.get('state'))
        .then((entry) =>
          db.meta.put({
            key: 'state',
            value: { ...(entry?.key === 'state' ? entry.value : {}), lastSettingsChangeAt: at },
          }),
        )
        .then(() => undefined),
  };
}

/**
 * Storage of the settings on IndexedDB (Architecture 7.3). A transaction spans `meta` and, for the
 * lock of "Ich hasse Catan!" during a match (US-SP-05 AK-8), the session.
 */
export function createDexieSettingsStore(db: BoardBrainDb): SettingsStore {
  const repos = {
    settings: settingsRepository(db),
    session: { get: () => db.session.get(CURRENT_SESSION_ID) },
  };
  return {
    transaction: (work) => db.transaction('rw', [db.meta, db.session], () => work(repos)),
  };
}
