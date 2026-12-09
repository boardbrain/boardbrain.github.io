import { Dexie } from 'dexie';
import type {
  AppStateRepository,
  ImportHistoryRepository,
  SnapshotRepository,
  UserDataRepository,
} from '@/app/ports';
import {
  EMPTY_IMPORT_HISTORY,
  SNAPSHOT_REASONS,
  type AppState,
  type ImportHistory,
  type SnapshotKey,
} from '@/core/backup';
import { assert } from '@/core/shared';
import type { BoardBrainDb, MetaEntry } from './database';
import { recordUserDataChange } from './userDataChange';

// C-W-3: every repository returns Dexie's own promises (see `userDataChange.ts`).

function stateOf(entry: MetaEntry | undefined): AppState {
  return entry?.key === 'state' ? entry.value : {};
}

/**
 * The history of the last imports from its entry; empty before the first import.
 */
export function importHistoryOf(entry: MetaEntry | undefined): ImportHistory {
  return entry?.key === 'imports' ? entry.value : EMPTY_IMPORT_HISTORY;
}

/**
 * All user data at once (Architecture 9.1, 9.4). A transaction using it spans persons, groups,
 * games, matches and `meta`.
 */
export function userDataRepository(db: BoardBrainDb): UserDataRepository {
  return {
    readAll: () =>
      Dexie.Promise.all([
        db.persons.toArray(),
        db.groups.toArray(),
        db.games.toArray(),
        db.matches.toArray(),
      ]).then(([persons, groups, games, matches]) => ({ persons, groups, games, matches })),
    replaceAll: (data, at) =>
      Dexie.Promise.all([
        db.persons.clear(),
        db.groups.clear(),
        db.games.clear(),
        db.matches.clear(),
      ])
        .then(() =>
          Dexie.Promise.all([
            db.persons.bulkAdd([...data.persons]),
            db.groups.bulkAdd([...data.groups]),
            db.games.bulkAdd([...data.games]),
            db.matches.bulkAdd([...data.matches]),
          ]),
        )
        .then(() => recordUserDataChange(db, at)),
    putAll: (records, at) =>
      Dexie.Promise.all([
        db.persons.bulkPut([...records.persons]),
        db.groups.bulkPut([...records.groups]),
        db.games.bulkPut([...records.games]),
        db.matches.bulkPut([...records.matches]),
      ]).then(() => recordUserDataChange(db, at)),
  };
}

function reasonOf(key: unknown): SnapshotKey['reason'] {
  const reason = SNAPSHOT_REASONS.find((known) => known === key);
  assert(reason !== undefined, `the occasion ${String(key)} of a snapshot is known`);
  return reason;
}

/**
 * The snapshots (Architecture 9). `keys` walks the indexes only, so the retention never reads the
 * contents of up to 29 snapshots (Architecture 7.6).
 */
export function snapshotRepository(db: BoardBrainDb): SnapshotRepository {
  return {
    get: (id) => db.snapshots.get(id),
    keys: () => {
      const createdAt = new Map<string, string>();
      const reasons = new Map<string, SnapshotKey['reason']>();
      return db.snapshots
        .orderBy('createdAt')
        .eachKey((key, cursor) => {
          assert(typeof key === 'string', 'the moment of a snapshot is a timestamp');
          createdAt.set(cursor.primaryKey, key);
        })
        .then(() =>
          db.snapshots.orderBy('reason').eachKey((key, cursor) => {
            reasons.set(cursor.primaryKey, reasonOf(key));
          }),
        )
        .then(() =>
          [...createdAt].map(([id, at]): SnapshotKey => {
            const reason = reasons.get(id);
            assert(reason !== undefined, `the snapshot ${id} has an occasion`);
            return { id, createdAt: at, reason };
          }),
        );
    },
    add: (snapshot) => db.snapshots.add(snapshot).then(() => undefined),
    delete: (ids) => db.snapshots.bulkDelete([...ids]),
  };
}

/**
 * The state data in `meta.state` (Architecture 7.4).
 */
export function appStateRepository(db: BoardBrainDb): AppStateRepository {
  return {
    get: () => db.meta.get('state').then(stateOf),
    update: (changes) =>
      db.meta
        .get('state')
        .then((entry) => db.meta.put({ key: 'state', value: { ...stateOf(entry), ...changes } }))
        .then(() => undefined),
  };
}

/**
 * The history of the last imports in `meta.imports` (Architecture 8.4, E-86). No export reads
 * `meta`, so it comes into no backup (US-EI-06 AK-4).
 */
export function importHistoryRepository(db: BoardBrainDb): ImportHistoryRepository {
  return {
    get: () => db.meta.get('imports').then(importHistoryOf),
    put: (history) => db.meta.put({ key: 'imports', value: history }).then(() => undefined),
  };
}
