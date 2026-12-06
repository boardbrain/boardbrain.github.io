import { defined } from '@tests/support/defined';
import { BUILT_IN_GAME_ID } from '@tests/support/exchangeFakes';
import { aCustomGame, aGroup, aPerson } from '@tests/support/masterDataFakes';
import { aMatch } from '@tests/support/resultFakes';
import { createTestDb, createTestIndexedDb } from '@tests/support/testDatabase';
import { Dexie } from 'dexie';
import { IDBKeyRange } from 'fake-indexeddb';
import { afterEach, describe, expect, it } from 'vitest';
import { toGameId, toMatchId, type Match } from '@/core/model';
import { assert } from '@/core/shared';
import type { BoardBrainDb } from './database';
import { SCHEMA_VERSIONS } from './schema';

const openDbs: BoardBrainDb[] = [];

function track(db: BoardBrainDb): BoardBrainDb {
  openDbs.push(db);
  return db;
}

afterEach(() => {
  for (const db of openDbs.splice(0)) {
    db.close();
  }
});

describe('Architecture 7.3 database', () => {
  it('opens with schema version 4, the stores of version 1 and the score pad (10.5)', async () => {
    const db = track(createTestDb());

    await db.open();

    expect(db.verno).toBe(4);
    const schema = Object.fromEntries(
      db.tables.map((table) => [
        table.name,
        {
          key: table.schema.primKey.keyPath,
          indexes: table.schema.indexes.map((index) => index.name),
        },
      ]),
    );
    expect(schema).toEqual({
      persons: { key: 'id', indexes: ['name'] },
      groups: { key: 'id', indexes: [] },
      games: { key: 'id', indexes: [] },
      matches: { key: 'id', indexes: ['groupId', 'gameId', '[groupId+date]'] },
      snapshots: { key: 'id', indexes: ['createdAt', 'reason'] },
      session: { key: 'id', indexes: [] },
      scorePad: { key: 'id', indexes: [] },
      meta: { key: 'key', indexes: [] },
    });
  });

  it('lists schema versions in strictly ascending order', () => {
    const versions = SCHEMA_VERSIONS.map((schema) => schema.version);

    expect(versions).toEqual(versions.toSorted((a, b) => a - b));
    expect(new Set(versions).size).toBe(versions.length);
  });

  it('K-25: the database converts no session of an older format, it stays as it is', async () => {
    const indexedDB = createTestIndexedDb();
    const old = new Dexie('boardbrain', { indexedDB, IDBKeyRange });
    old.version(1).stores(defined(SCHEMA_VERSIONS[0], 'version 1').stores);
    await old.table('session').put({ id: 'current', schemaVersion: 4, clock: { pausedMs: 0 } });
    old.close();

    const db = track(createTestDb(indexedDB));

    expect(await db.session.get('current')).toEqual({
      id: 'current',
      schemaVersion: 4,
      clock: { pausedMs: 0 },
    });
  });

  it('K-38: version 4 gives results whose winners contradict their points the best (E-81)', async () => {
    const indexedDB = createTestIndexedDb();
    const old = new Dexie('boardbrain', { indexedDB, IDBKeyRange });
    for (const schema of SCHEMA_VERSIONS.filter((version) => version.version <= 3)) {
      old.version(schema.version).stores(schema.stores);
    }
    const [anna, ben] = aGroup().members.map((member) => member.personId);
    assert(anna !== undefined && ben !== undefined, 'the table has two members');
    const lowest = aCustomGame({
      id: toGameId('00000000-0000-4000-8000-0000000000b1'),
      scoring: 'lowest-wins',
    });
    const none = aCustomGame({
      id: toGameId('00000000-0000-4000-8000-0000000000b2'),
      name: 'Kniffel',
    });
    const scores = { [anna]: 3, [ben]: 5 };
    const match = (id: string, fields: Partial<Match>): Match =>
      aMatch({ id: toMatchId(`00000000-0000-4000-8000-0000000000${id}`), ...fields });
    // Turned from "Meiste" to "Wenigste" in 0.3.x: Ben kept the win with 5 points.
    const contradicting = match('d1', { gameId: lowest.id, winnerIds: [ben], scores });
    const fitting = match('d2', { gameId: lowest.id, winnerIds: [anna], scores });
    const tieByHand = match('d3', {
      gameId: lowest.id,
      winnerIds: [ben],
      scores: { [anna]: 4, [ben]: 4 },
    });
    const ranking = match('d4', {
      gameId: lowest.id,
      winnerIds: [ben],
      places: { [anna]: 2, [ben]: 1 },
    });
    const catan = match('d5', {
      gameId: BUILT_IN_GAME_ID,
      winnerIds: [ben],
      scores: { [anna]: 3, [ben]: 10 },
    });
    const otherGame = match('d6', { gameId: none.id, winnerIds: [ben] });
    await old.transaction('rw', old.tables, async () => {
      await old.table('games').bulkAdd([lowest, none]);
      await old.table('groups').add(aGroup());
      await old
        .table('matches')
        .bulkAdd([contradicting, fitting, tieByHand, ranking, catan, otherGame]);
    });
    old.close();

    const db = track(createTestDb(indexedDB));

    expect(await db.matches.orderBy('id').toArray()).toEqual([
      { ...contradicting, winnerIds: [anna] },
      fitting,
      tieByHand,
      ranking,
      catan,
      otherGame,
    ]);
  });

  it('keeps data when the app is opened again (reload)', async () => {
    const indexedDB = createTestIndexedDb();
    const first = track(createTestDb(indexedDB));
    await first.persons.add(aPerson({ name: 'Anna' }));
    first.close();

    const second = track(createTestDb(indexedDB));

    expect(await second.persons.toArray()).toEqual([aPerson({ name: 'Anna' })]);
  });
});
