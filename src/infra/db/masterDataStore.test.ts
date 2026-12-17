import { aCustomGame, aGroup, aPerson } from '@tests/support/masterDataFakes';
import { aMatch } from '@tests/support/resultFakes';
import { createTestDb } from '@tests/support/testDatabase';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { MasterDataStore } from '@/app/ports';
import { toGameId, toGroupId, toMatchId, toPersonId } from '@/core/model';
import { InvariantError } from '@/core/shared';
import type { BoardBrainDb } from './database';
import { createDexieMasterDataStore } from './masterDataStore';

const EARLIER = '2026-10-07T18:00:00.000Z';
const LATER = '2026-10-08T09:15:00.000Z';

let db: BoardBrainDb;
let store: MasterDataStore;

beforeEach(() => {
  db = createTestDb();
  store = createDexieMasterDataStore(db);
});

afterEach(() => {
  db.close();
});

describe('Architecture 7.3 master data repositories', () => {
  it('adds persons and lists all of them', async () => {
    const anna = aPerson({ name: 'Anna' });

    await store.transaction(({ persons }) => persons.add(anna));

    expect(await store.transaction(({ persons }) => persons.listAll())).toEqual([anna]);
    expect(await db.persons.toArray()).toEqual([anna]);
  });

  it('adds custom games and lists all of them', async () => {
    const uno = aCustomGame({ name: 'Uno' });

    await store.transaction(({ customGames }) => customGames.add(uno));

    expect(await store.transaction(({ customGames }) => customGames.listAll())).toEqual([uno]);
    expect(await db.games.toArray()).toEqual([uno]);
  });

  it('adds groups with members and colours and lists all of them', async () => {
    const group = aGroup({ name: 'Anna & Ben' });

    await store.transaction(({ groups }) => groups.add(group));

    expect(await store.transaction(({ groups }) => groups.listAll())).toEqual([group]);
    expect(await db.groups.toArray()).toEqual([group]);
    expect(await db.meta.get('state')).toMatchObject({
      value: { lastUserDataChangeAt: group.updatedAt },
    });
  });

  it('rejects a second record with the same id', async () => {
    const anna = aPerson();
    await store.transaction(({ persons }) => persons.add(anna));

    await expect(store.transaction(({ persons }) => persons.add(anna))).rejects.toThrow();
  });
});

describe('Architecture 7.4 change of user data', () => {
  it('records the first creation and the last change in the same transaction', async () => {
    await store.transaction(({ persons }) => persons.add(aPerson({ updatedAt: EARLIER })));

    expect(await db.meta.get('state')).toEqual({
      key: 'state',
      value: { lastUserDataChangeAt: EARLIER, firstDataAt: EARLIER },
    });
  });

  it('keeps the first creation and moves the last change forward', async () => {
    await store.transaction(({ persons }) => persons.add(aPerson({ updatedAt: EARLIER })));

    await store.transaction(({ customGames }) =>
      customGames.add(aCustomGame({ updatedAt: LATER })),
    );

    expect((await db.meta.get('state'))?.value).toEqual({
      lastUserDataChangeAt: LATER,
      firstDataAt: EARLIER,
    });
  });
});

describe('Architecture 4.4 transaction boundary', () => {
  it('rolls back everything if the work throws', async () => {
    const work = store.transaction(async ({ persons }) => {
      await persons.add(aPerson());
      throw new Error('unexpected');
    });

    await expect(work).rejects.toThrow('unexpected');
    expect(await db.persons.count()).toBe(0);
    expect(await db.meta.get('state')).toBeUndefined();
  });
});

describe('US-VW-02, US-VW-06, US-VW-07 updating master data', () => {
  it('replaces a stored person and records the change', async () => {
    const anna = aPerson({ name: 'Ana', updatedAt: EARLIER });
    await store.transaction(({ persons }) => persons.add(anna));

    const renamed = { ...anna, name: 'Anna', updatedAt: LATER };
    await store.transaction(({ persons }) => persons.update(renamed));

    expect(await db.persons.toArray()).toEqual([renamed]);
    expect(await db.meta.get('state')).toMatchObject({ value: { lastUserDataChangeAt: LATER } });
  });

  it('replaces a stored group', async () => {
    const group = aGroup({ updatedAt: EARLIER });
    await store.transaction(({ groups }) => groups.add(group));

    const edited = { ...group, name: 'Die Zwei', updatedAt: LATER };
    await store.transaction(({ groups }) => groups.update(edited));

    expect(await db.groups.toArray()).toEqual([edited]);
  });

  it('replaces a stored custom game', async () => {
    const uno = aCustomGame({ name: 'Unno', updatedAt: EARLIER });
    await store.transaction(({ customGames }) => customGames.add(uno));

    const renamed = { ...uno, name: 'Uno', updatedAt: LATER };
    await store.transaction(({ customGames }) => customGames.update(renamed));

    expect(await db.games.toArray()).toEqual([renamed]);
  });

  it.each(['persons', 'groups', 'customGames'] as const)(
    'refuses to update a record of %s that does not exist',
    async (repository) => {
      await expect(
        store.transaction((repositories) => {
          if (repository === 'persons') {
            return repositories.persons.update(aPerson());
          }
          if (repository === 'groups') {
            return repositories.groups.update(aGroup());
          }
          return repositories.customGames.update(aCustomGame());
        }),
      ).rejects.toThrow(InvariantError);
      expect(await db.meta.get('state')).toBeUndefined();
    },
  );
});

describe('I5-A deleting master data (US-VW-01, US-VW-03, US-VW-04)', () => {
  it('removes a person, a group and a custom game and records each change', async () => {
    const anna = aPerson();
    const duo = aGroup();
    const uno = aCustomGame();
    await store.transaction(async ({ persons, groups, customGames }) => {
      await persons.add(anna);
      await groups.add(duo);
      await customGames.add(uno);
    });

    await store.transaction(({ persons }) => persons.delete(anna.id, EARLIER));
    expect(await db.meta.get('state')).toMatchObject({ value: { lastUserDataChangeAt: EARLIER } });
    await store.transaction(({ groups }) => groups.delete(duo.id, LATER));
    await store.transaction(({ customGames }) => customGames.delete(uno.id, LATER));

    expect(await db.persons.count()).toBe(0);
    expect(await db.groups.count()).toBe(0);
    expect(await db.games.count()).toBe(0);
    expect(await db.meta.get('state')).toMatchObject({ value: { lastUserDataChangeAt: LATER } });
  });

  it('US-VW-03 AK-4: removes the matches of a group and tells how many', async () => {
    const other = toGroupId('00000000-0000-4000-8000-0000000000c2');
    const ofOther = aMatch({
      id: toMatchId('00000000-0000-4000-8000-0000000000d3'),
      groupId: other,
    });
    await db.matches.bulkAdd([
      aMatch(),
      aMatch({ id: toMatchId('00000000-0000-4000-8000-0000000000d2') }),
      ofOther,
    ]);

    const count = await store.transaction(({ matches }) =>
      matches.deleteByGroup(aGroup().id, LATER),
    );

    expect(count).toBe(2);
    expect(await db.matches.toArray()).toEqual([ofOther]);
    expect(await db.meta.get('state')).toMatchObject({ value: { lastUserDataChangeAt: LATER } });
  });

  it('US-VW-04 AK-3: counts the matches of a game', async () => {
    const unoId = toGameId('00000000-0000-4000-8000-0000000000b1');
    await db.matches.bulkAdd([
      aMatch({ gameId: unoId }),
      aMatch({ id: toMatchId('00000000-0000-4000-8000-0000000000d2'), gameId: unoId }),
    ]);

    expect(await store.transaction(({ matches }) => matches.countByGame(unoId))).toBe(2);
    expect(
      await store.transaction(({ matches }) =>
        matches.countByGame(toGameId('00000000-0000-4000-8000-0000000000b2')),
      ),
    ).toBe(0);
  });
});

describe('US-VW-07 AK-4 matches with points of a game', () => {
  const unoId = toGameId('00000000-0000-4000-8000-0000000000b1');
  const otherId = toGameId('00000000-0000-4000-8000-0000000000b2');
  const anna = toPersonId('00000000-0000-4000-8000-0000000000a1');
  const ben = toPersonId('00000000-0000-4000-8000-0000000000a2');

  it('tells whether a match of the game has points', async () => {
    await db.matches.bulkAdd([
      aMatch({ gameId: unoId, winnerIds: [ben], places: { [anna]: 2, [ben]: 1 } }),
      aMatch({
        id: toMatchId('00000000-0000-4000-8000-0000000000d2'),
        gameId: otherId,
        scores: { [anna]: 3, [ben]: 5 },
      }),
    ]);
    const hasScores = (gameId: typeof unoId): Promise<boolean> =>
      store.transaction(({ matches }) => matches.hasScores(gameId));

    expect(await hasScores(unoId)).toBe(false);
    expect(await hasScores(otherId)).toBe(true);
  });
});

describe('K-38 new winners after a new direction', () => {
  const unoId = toGameId('00000000-0000-4000-8000-0000000000b1');
  const otherId = toGameId('00000000-0000-4000-8000-0000000000b2');
  const anna = toPersonId('00000000-0000-4000-8000-0000000000a1');
  const ben = toPersonId('00000000-0000-4000-8000-0000000000a2');
  const ofUno = aMatch({ gameId: unoId, scores: { [anna]: 3, [ben]: 5 } });
  const ofOther = aMatch({
    id: toMatchId('00000000-0000-4000-8000-0000000000d2'),
    gameId: otherId,
  });

  it('lists the matches of a game', async () => {
    await db.matches.bulkAdd([ofUno, ofOther]);

    expect(await store.transaction(({ matches }) => matches.listByGame(unoId))).toEqual([ofUno]);
  });

  it('replaces a stored match and records the change', async () => {
    await db.matches.add(ofUno);
    const changed = { ...ofUno, winnerIds: [ben], updatedAt: LATER };

    await store.transaction(({ matches }) => matches.update(changed));

    expect(await db.matches.toArray()).toEqual([changed]);
    expect(await db.meta.get('state')).toMatchObject({
      value: { lastUserDataChangeAt: LATER },
    });
  });

  it('throws for a match that does not exist', async () => {
    await expect(store.transaction(({ matches }) => matches.update(ofUno))).rejects.toThrow(
      InvariantError,
    );
  });

  it('adds a snapshot in the same transaction', async () => {
    await store.transaction(({ snapshots }) =>
      snapshots.add({
        id: 'snapshot-1',
        createdAt: LATER,
        reason: 'before-edit',
        effectiveImports: [],
        sizeBytes: 2,
        payload: {},
      }),
    );

    expect(await db.snapshots.count()).toBe(1);
  });
});
