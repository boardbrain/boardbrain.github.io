import type { MasterDataRepositories, MasterDataStore } from '@/app/ports';
import { CURRENT_SESSION_ID } from '@/core/generation';
import { SCORE_PAD_ID } from '@/core/scorepad';
import { assert } from '@/core/shared';
import {
  appStateRepository,
  importHistoryRepository,
  snapshotRepository,
  userDataRepository,
} from './backupRepositories';
import type { BoardBrainDb } from './database';
import { settingsRepository } from './settingsRepositories';
import { recordUserDataChange } from './userDataChange';

// C-W-3: every repository returns Dexie's own promises (see `userDataChange.ts`).
function repositories(db: BoardBrainDb): MasterDataRepositories {
  return {
    persons: {
      listAll: () => db.persons.toArray(),
      add: (person) =>
        db.persons.add(person).then(() => recordUserDataChange(db, person.updatedAt)),
      update: (person) =>
        db.persons
          .get(person.id)
          .then((stored) => {
            assert(stored !== undefined, `the person ${person.id} exists`);
            return db.persons.put(person);
          })
          .then(() => recordUserDataChange(db, person.updatedAt)),
      delete: (id, at) => db.persons.delete(id).then(() => recordUserDataChange(db, at)),
    },
    groups: {
      listAll: () => db.groups.toArray(),
      add: (group) => db.groups.add(group).then(() => recordUserDataChange(db, group.updatedAt)),
      update: (group) =>
        db.groups
          .get(group.id)
          .then((stored) => {
            assert(stored !== undefined, `the group ${group.id} exists`);
            return db.groups.put(group);
          })
          .then(() => recordUserDataChange(db, group.updatedAt)),
      delete: (id, at) => db.groups.delete(id).then(() => recordUserDataChange(db, at)),
    },
    customGames: {
      listAll: () => db.games.toArray(),
      add: (game) => db.games.add(game).then(() => recordUserDataChange(db, game.updatedAt)),
      update: (game) =>
        db.games
          .get(game.id)
          .then((stored) => {
            assert(stored !== undefined, `the game ${game.id} exists`);
            return db.games.put(game);
          })
          .then(() => recordUserDataChange(db, game.updatedAt)),
      delete: (id, at) => db.games.delete(id).then(() => recordUserDataChange(db, at)),
    },
    matches: {
      // A Dexie promise, so the transaction stays open (Architecture 7.3).
      hasScores: (gameId) =>
        db.matches
          .where('gameId')
          .equals(gameId)
          .filter((match) => match.scores !== undefined)
          .count()
          .then((count) => count > 0),
      listByGame: (gameId) => db.matches.where('gameId').equals(gameId).toArray(),
      countByGame: (gameId) => db.matches.where('gameId').equals(gameId).count(),
      // US-VW-03 AK-4: over the index `groupId`, which exists since version 1 of the schema.
      deleteByGroup: (groupId, at) =>
        db.matches
          .where('groupId')
          .equals(groupId)
          .delete()
          .then((count) => recordUserDataChange(db, at).then(() => count)),
      update: (match) =>
        db.matches
          .get(match.id)
          .then((stored) => {
            assert(stored !== undefined, `the match ${match.id} exists`);
            return db.matches.put(match);
          })
          .then(() => recordUserDataChange(db, match.updatedAt)),
    },
    // K-38: the snapshot "Vor Bearbeiten" before new winners (FA-DS-04); I5-A: "Vor Löschen".
    userData: userDataRepository(db),
    snapshots: snapshotRepository(db),
    appState: appStateRepository(db),
    importHistory: importHistoryRepository(db),
    session: {
      get: () => db.session.get(CURRENT_SESSION_ID),
    },
    scorePad: {
      get: () => db.scorePad.get(SCORE_PAD_ID),
    },
    settings: settingsRepository(db),
  };
}

/**
 * Master data storage on IndexedDB (Architecture 7.3). A transaction spans persons, groups, custom
 * games, `meta`, the matches (FA-SP-07, new winners after a new direction, K-38, the matches of a
 * deleted table, US-VW-03 AK-4), the snapshots ("Vor Bearbeiten" before new winners, "Vor Löschen"
 * before a deletion) and, for the locks during a match, the session and the score pad; Dexie rolls
 * it back completely if `work` throws.
 */
export function createDexieMasterDataStore(db: BoardBrainDb): MasterDataStore {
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
          db.meta,
          db.session,
          db.scorePad,
          db.snapshots,
        ],
        () => work(repos),
      ),
  };
}
