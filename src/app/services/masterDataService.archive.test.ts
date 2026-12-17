import {
  aCustomGame,
  aGroup,
  aPerson,
  fixedClock,
  InMemoryMasterDataStore,
  sequentialIds,
  TEST_NOW,
} from '@tests/support/masterDataFakes';
import { TEST_APP_VERSION } from '@tests/support/backupFakes';
import { aCatanSetup } from '@tests/support/catanGeneration';
import { aMatch } from '@tests/support/resultFakes';
import { describe, expect, it } from 'vitest';
import type { MasterDataStore, StoredSession } from '@/app/ports';
import { startGeneration } from '@/core/generation';
import {
  toGameId,
  toGroupId,
  toMatchId,
  toPersonId,
  type Group,
  type GroupId,
  type Person,
} from '@/core/model';
import { createScorePad, DEFAULT_SCORE_PAD_SETTINGS, type ScorePad } from '@/core/scorepad';
import { InvariantError } from '@/core/shared';
import { CATAN_GAME_ID, CATAN_INITIAL_GAME_STATE } from '@/games/catan';
import { canGroupPlay } from '@/games/registry';
import { createMasterDataService, type MasterDataService } from './masterDataService';

// I5-A: archiving, reviving and deleting persons, tables and custom games (US-VW-01, US-VW-03,
// US-VW-04), with the locks of Specification 3.5 and the snapshot "Vor Löschen".

const LATER = '2026-12-14T20:00:00.000Z';
const ANNA = toPersonId('00000000-0000-4000-8000-0000000000a1');
const BEN = toPersonId('00000000-0000-4000-8000-0000000000a2');
const CLARA = toPersonId('00000000-0000-4000-8000-0000000000a3');
const DORA = toPersonId('00000000-0000-4000-8000-0000000000a4');
const UNO = toGameId('00000000-0000-4000-8000-0000000000b1');
const SKYJO = toGameId('00000000-0000-4000-8000-0000000000b2');
const UNKNOWN = '00000000-0000-4000-8000-0000000000ff';

const DUO = aGroup();
const SKYJO_TABLE = aGroup({
  id: toGroupId('00000000-0000-4000-8000-0000000000c2'),
  name: 'Skyjo-Runde',
  binding: { kind: 'game', gameId: SKYJO },
  members: [
    { personId: BEN, groupColor: 'green' },
    { personId: CLARA, groupColor: 'teal' },
  ],
});

/** Anna, Ben, Clara and Dora (at no table); Uno and Skyjo; the duo and the Skyjo table. */
function sampleStore(): InMemoryMasterDataStore {
  const store = new InMemoryMasterDataStore();
  store.persons = [
    aPerson({ id: ANNA, name: 'Anna' }),
    aPerson({ id: BEN, name: 'Ben' }),
    aPerson({ id: CLARA, name: 'Clara' }),
    aPerson({ id: DORA, name: 'Dora' }),
  ];
  store.customGames = [
    aCustomGame({ id: UNO, name: 'Uno' }),
    aCustomGame({ id: SKYJO, name: 'Skyjo', scoring: 'lowest-wins' }),
  ];
  store.groups = [DUO, SKYJO_TABLE];
  return store;
}

function serviceOf(store: MasterDataStore): MasterDataService {
  return createMasterDataService({
    store,
    ids: sequentialIds(),
    clock: fixedClock(LATER),
    supportedGameNames: ['Catan'],
    appVersion: TEST_APP_VERSION,
  });
}

function matchOf(index: number, group: Group, gameId = UNO): ReturnType<typeof aMatch> {
  const [winner] = group.members;
  return aMatch({
    id: toMatchId(`00000000-0000-4000-8000-0000000000d${String(index)}`),
    groupId: group.id,
    gameId,
    winnerIds: winner === undefined ? [] : [winner.personId],
  });
}

function sessionOf(groupId: GroupId): StoredSession {
  return {
    id: 'current',
    schemaVersion: 1,
    gameId: CATAN_GAME_ID,
    groupId,
    setup: aCatanSetup(2),
    generation: startGeneration(CATAN_INITIAL_GAME_STATE),
    startedAt: TEST_NOW,
  };
}

function scorePadOf(group: Group, gameId = UNO): ScorePad {
  return createScorePad({
    gameId,
    groupId: group.id,
    participants: group.members.map((member) => member.personId),
    startedAt: TEST_NOW,
    settings: DEFAULT_SCORE_PAD_SETTINGS,
  });
}

// The content of a snapshot holds a record of this kind with this id.
function containing(kind: 'persons' | 'groups' | 'games', id: string): object {
  const records: unknown = expect.arrayContaining([expect.objectContaining({ id })]);
  return { data: { [kind]: records } };
}

function personOf(store: InMemoryMasterDataStore, id: string): Person | undefined {
  return store.persons.find((person) => person.id === id);
}

describe('US-VW-01 Archive and delete a person', () => {
  it('AK-4: archives a person with a new change time and keeps everything else', async () => {
    const store = sampleStore();

    const result = await serviceOf(store).archivePerson(ANNA);

    const archived = aPerson({ id: ANNA, name: 'Anna', archived: true, updatedAt: LATER });
    expect(result).toEqual({ ok: true, value: archived });
    expect(personOf(store, ANNA)).toEqual(archived);
    expect(store.groups).toEqual([DUO, SKYJO_TABLE]);
  });

  it('AK-4: her tables can still play, also while a match of the table runs', async () => {
    const store = sampleStore();
    store.session = sessionOf(DUO.id);

    expect(await serviceOf(store).archivePerson(ANNA)).toMatchObject({ ok: true });
    const duo = store.groups.find((group) => group.id === DUO.id);
    expect(duo !== undefined && canGroupPlay(duo, UNO)).toBe(true);
  });

  it('AK-4: revives an archived person', async () => {
    const store = sampleStore();
    const service = serviceOf(store);
    await service.archivePerson(ANNA);

    const result = await service.revivePerson(ANNA);

    expect(result).toEqual({
      ok: true,
      value: aPerson({ id: ANNA, name: 'Anna', updatedAt: LATER }),
    });
  });

  it('writes nothing when archiving an archived person or reviving an active one', async () => {
    const store = sampleStore();
    const archived = aPerson({ id: DORA, name: 'Dora', archived: true });
    store.persons = [archived];
    const service = serviceOf(store);

    expect(await service.archivePerson(DORA)).toEqual({ ok: true, value: archived });
    expect(await service.revivePerson(ANNA)).toEqual({ ok: false, error: 'not-found' });
    expect(store.persons).toEqual([archived]);
  });

  it('AK-2: keeps a person who sits at a table', async () => {
    const store = sampleStore();

    const result = await serviceOf(store).deletePerson(BEN);

    expect(result).toEqual({ ok: false, error: 'person-in-groups' });
    expect(personOf(store, BEN)).toBeDefined();
    expect(store.snapshots).toEqual([]);
  });

  it('AK-2: an archived table counts as well', async () => {
    const store = sampleStore();
    store.groups = [{ ...DUO, archived: true }];

    expect(await serviceOf(store).deletePerson(ANNA)).toEqual({
      ok: false,
      error: 'person-in-groups',
    });
  });

  it('AK-3: deletes a person at no table after the snapshot "Vor Löschen" with her', async () => {
    const store = sampleStore();

    const result = await serviceOf(store).deletePerson(DORA);

    expect(personOf(store, DORA)).toBeUndefined();
    expect(store.snapshots).toHaveLength(1);
    // Design I5-B: the message after deleting restores exactly this snapshot.
    expect(result).toEqual({
      ok: true,
      value: {
        snapshot: { id: store.snapshots[0]?.id, createdAt: LATER, reason: 'before-delete' },
        deletedMatches: 0,
      },
    });
    expect(store.snapshots[0]).toMatchObject({ reason: 'before-delete', createdAt: LATER });
    expect(store.snapshots[0]?.payload).toMatchObject(containing('persons', DORA));
  });

  it('AK-3: deletes an archived person as well', async () => {
    const store = sampleStore();
    store.persons = [aPerson({ id: DORA, name: 'Dora', archived: true })];

    expect(await serviceOf(store).deletePerson(DORA)).toMatchObject({ ok: true });
    expect(store.persons).toEqual([]);
  });

  it('a second delete or a person that does not exist gives not-found', async () => {
    const store = sampleStore();
    const service = serviceOf(store);
    await service.deletePerson(DORA);

    expect(await service.deletePerson(DORA)).toEqual({ ok: false, error: 'not-found' });
    expect(await service.archivePerson(DORA)).toEqual({ ok: false, error: 'not-found' });
    expect(await service.revivePerson(DORA)).toEqual({ ok: false, error: 'not-found' });
    expect(store.snapshots).toHaveLength(1);
  });
});

describe('US-VW-03 Archive, revive and delete a table', () => {
  it('AK-1: archives a table; it can play no more, its matches stay', async () => {
    const store = sampleStore();
    store.matches = [matchOf(1, DUO)];

    const result = await serviceOf(store).archiveGroup(DUO.id);

    const archived = { ...DUO, archived: true, updatedAt: LATER };
    expect(result).toEqual({ ok: true, value: archived });
    expect(store.groups).toEqual([archived, SKYJO_TABLE]);
    expect(canGroupPlay(archived, UNO)).toBe(false);
    expect(store.matches).toEqual([matchOf(1, DUO)]);
  });

  it('AK-2: revives an archived table', async () => {
    const store = sampleStore();
    store.groups = [{ ...DUO, archived: true }];

    const result = await serviceOf(store).reviveGroup(DUO.id);

    expect(result).toEqual({ ok: true, value: { ...DUO, updatedAt: LATER } });
    expect(result.ok && canGroupPlay(result.value, UNO)).toBe(true);
  });

  it('AK-2 (PO 14.12.2026): revives a table whose bound game is archived', async () => {
    const store = sampleStore();
    store.customGames = [aCustomGame({ id: SKYJO, name: 'Skyjo', archived: true })];
    store.groups = [{ ...SKYJO_TABLE, archived: true }];

    const result = await serviceOf(store).reviveGroup(SKYJO_TABLE.id);

    expect(result).toEqual({ ok: true, value: { ...SKYJO_TABLE, updatedAt: LATER } });
  });

  it('writes nothing when archiving an archived table or reviving an active one', async () => {
    const store = sampleStore();
    const archived = { ...DUO, archived: true };
    store.groups = [archived, SKYJO_TABLE];
    const service = serviceOf(store);

    expect(await service.archiveGroup(DUO.id)).toEqual({ ok: true, value: archived });
    expect(await service.reviveGroup(SKYJO_TABLE.id)).toEqual({ ok: true, value: SKYJO_TABLE });
    expect(store.groups).toEqual([archived, SKYJO_TABLE]);
  });

  it('AK-3, AK-4: deletes a table with all its matches after "Vor Löschen"; the persons stay', async () => {
    const store = sampleStore();
    const others = matchOf(3, SKYJO_TABLE, SKYJO);
    store.matches = [matchOf(1, DUO), others, matchOf(2, DUO)];

    const result = await serviceOf(store).deleteGroup(DUO.id);

    expect(result).toEqual({
      ok: true,
      value: {
        snapshot: { id: store.snapshots[0]?.id, createdAt: LATER, reason: 'before-delete' },
        deletedMatches: 2,
      },
    });
    expect(store.groups).toEqual([SKYJO_TABLE]);
    expect(store.matches).toEqual([others]);
    expect(store.persons).toHaveLength(4);
    const [snapshot] = store.snapshots;
    expect(snapshot).toMatchObject({ reason: 'before-delete', createdAt: LATER });
    expect(snapshot?.payload).toMatchObject(containing('groups', DUO.id));
    expect(JSON.stringify(snapshot?.payload)).toContain(matchOf(2, DUO).id);
  });

  it('AK-3: deletes an archived table and one without matches', async () => {
    const store = sampleStore();
    store.groups = [{ ...DUO, archived: true }, SKYJO_TABLE];
    const service = serviceOf(store);

    expect(await service.deleteGroup(DUO.id)).toMatchObject({
      ok: true,
      value: { deletedMatches: 0 },
    });
    expect(await service.deleteGroup(SKYJO_TABLE.id)).toMatchObject({
      ok: true,
      value: { deletedMatches: 0 },
    });
    expect(store.groups).toEqual([]);
  });

  it('AK-4: afterwards a person of only that table can be deleted', async () => {
    const store = sampleStore();
    const service = serviceOf(store);
    await service.deleteGroup(DUO.id);

    expect(await service.deletePerson(ANNA)).toMatchObject({ ok: true });
  });

  it.each([
    ['a match', (store: InMemoryMasterDataStore) => (store.session = sessionOf(DUO.id))],
    ['a score pad', (store: InMemoryMasterDataStore) => (store.scorePad = scorePadOf(DUO))],
  ])('AK-5: archiving and deleting are locked while the table plays %s', async (_, start) => {
    const store = sampleStore();
    store.matches = [matchOf(1, DUO)];
    start(store);
    const service = serviceOf(store);

    expect(await service.archiveGroup(DUO.id)).toEqual({ ok: false, error: 'group-in-session' });
    expect(await service.deleteGroup(DUO.id)).toEqual({ ok: false, error: 'group-in-session' });
    expect(store.groups).toEqual([DUO, SKYJO_TABLE]);
    expect(store.matches).toEqual([matchOf(1, DUO)]);
    expect(store.snapshots).toEqual([]);
  });

  it('AK-5: another table stays free while one plays', async () => {
    const store = sampleStore();
    store.session = sessionOf(DUO.id);
    store.scorePad = scorePadOf(DUO);
    const service = serviceOf(store);

    expect(await service.archiveGroup(SKYJO_TABLE.id)).toMatchObject({ ok: true });
    expect(await service.deleteGroup(SKYJO_TABLE.id)).toMatchObject({ ok: true });
  });

  it('a second delete or a table that does not exist gives not-found', async () => {
    const store = sampleStore();
    const service = serviceOf(store);
    await service.deleteGroup(DUO.id);

    expect(await service.deleteGroup(DUO.id)).toEqual({ ok: false, error: 'not-found' });
    expect(await service.archiveGroup(DUO.id)).toEqual({ ok: false, error: 'not-found' });
    expect(await service.reviveGroup(toGroupId(UNKNOWN))).toEqual({
      ok: false,
      error: 'not-found',
    });
  });
});

describe('US-VW-04 Archive and delete a custom game', () => {
  it('AK-4: archives a game and revives it', async () => {
    const store = sampleStore();
    const service = serviceOf(store);

    const archived = await service.archiveCustomGame(UNO);
    expect(archived).toEqual({
      ok: true,
      value: aCustomGame({ id: UNO, name: 'Uno', archived: true, updatedAt: LATER }),
    });

    const revived = await service.reviveCustomGame(UNO);
    expect(revived).toEqual({
      ok: true,
      value: aCustomGame({ id: UNO, name: 'Uno', updatedAt: LATER }),
    });
  });

  it('AK-4: archives a game with results; they stay', async () => {
    const store = sampleStore();
    store.matches = [matchOf(1, DUO)];

    expect(await serviceOf(store).archiveCustomGame(UNO)).toMatchObject({ ok: true });
    expect(store.matches).toEqual([matchOf(1, DUO)]);
  });

  it('AK-6: archives a game a table is bound to; the table stays bound', async () => {
    const store = sampleStore();

    expect(await serviceOf(store).archiveCustomGame(SKYJO)).toMatchObject({ ok: true });
    expect(store.groups).toEqual([DUO, SKYJO_TABLE]);
  });

  it('writes nothing when archiving an archived game or reviving an active one', async () => {
    const store = sampleStore();
    const archived = aCustomGame({ id: UNO, name: 'Uno', archived: true });
    store.customGames = [archived];
    const service = serviceOf(store);

    expect(await service.archiveCustomGame(UNO)).toEqual({ ok: true, value: archived });
    expect(store.customGames).toEqual([archived]);
  });

  it('AK-2: deletes a game without results after the snapshot "Vor Löschen" with it', async () => {
    const store = sampleStore();

    const result = await serviceOf(store).deleteCustomGame(UNO);

    expect(result).toEqual({
      ok: true,
      value: {
        snapshot: { id: store.snapshots[0]?.id, createdAt: LATER, reason: 'before-delete' },
        deletedMatches: 0,
      },
    });
    expect(store.customGames.map((game) => game.id)).toEqual([SKYJO]);
    expect(store.snapshots[0]).toMatchObject({ reason: 'before-delete', createdAt: LATER });
    expect(store.snapshots[0]?.payload).toMatchObject(containing('games', UNO));
  });

  it('AK-2: deletes an archived game as well', async () => {
    const store = sampleStore();
    store.customGames = [aCustomGame({ id: UNO, name: 'Uno', archived: true })];

    expect(await serviceOf(store).deleteCustomGame(UNO)).toMatchObject({ ok: true });
    expect(store.customGames).toEqual([]);
  });

  it('AK-3: keeps a game with results, also of an archived table', async () => {
    const store = sampleStore();
    store.groups = [{ ...DUO, archived: true }, SKYJO_TABLE];
    store.matches = [matchOf(1, DUO)];

    expect(await serviceOf(store).deleteCustomGame(UNO)).toEqual({
      ok: false,
      error: 'game-has-results',
    });
    expect(store.customGames).toHaveLength(2);
    expect(store.snapshots).toEqual([]);
  });

  it('AK-6: keeps a game a table is bound to', async () => {
    const store = sampleStore();

    expect(await serviceOf(store).deleteCustomGame(SKYJO)).toEqual({
      ok: false,
      error: 'game-bound',
    });
    expect(store.customGames).toHaveLength(2);
  });

  it('AK-6: an archived bound table counts as well', async () => {
    const store = sampleStore();
    store.groups = [{ ...SKYJO_TABLE, archived: true }];

    expect(await serviceOf(store).deleteCustomGame(SKYJO)).toEqual({
      ok: false,
      error: 'game-bound',
    });
  });

  it('AK-6: once the bound table is deleted, the game can be deleted', async () => {
    const store = sampleStore();
    store.matches = [matchOf(1, SKYJO_TABLE, SKYJO)];
    const service = serviceOf(store);

    await service.deleteGroup(SKYJO_TABLE.id);

    expect(await service.deleteCustomGame(SKYJO)).toMatchObject({ ok: true });
  });

  it('AK-7: archiving and deleting are locked while a score pad of the game runs', async () => {
    const store = sampleStore();
    store.scorePad = scorePadOf(DUO, UNO);
    const service = serviceOf(store);

    expect(await service.archiveCustomGame(UNO)).toEqual({
      ok: false,
      error: 'game-in-score-pad',
    });
    expect(await service.deleteCustomGame(UNO)).toEqual({
      ok: false,
      error: 'game-in-score-pad',
    });
    expect(store.customGames).toHaveLength(2);
    expect(store.customGames.every((game) => !game.archived)).toBe(true);
  });

  it('AK-7: another game stays free while a score pad runs', async () => {
    const store = sampleStore();
    store.scorePad = scorePadOf(SKYJO_TABLE, SKYJO);

    expect(await serviceOf(store).archiveCustomGame(UNO)).toMatchObject({ ok: true });
  });

  it('AK-5: Catan is neither archived, revived nor deleted', () => {
    const service = serviceOf(sampleStore());

    expect(() => service.archiveCustomGame(CATAN_GAME_ID)).toThrow(InvariantError);
    expect(() => service.reviveCustomGame(CATAN_GAME_ID)).toThrow(InvariantError);
    expect(() => service.deleteCustomGame(CATAN_GAME_ID)).toThrow(InvariantError);
  });

  it('a second delete or a game that does not exist gives not-found', async () => {
    const store = sampleStore();
    const service = serviceOf(store);
    await service.deleteCustomGame(UNO);

    expect(await service.deleteCustomGame(UNO)).toEqual({ ok: false, error: 'not-found' });
    expect(await service.archiveCustomGame(UNO)).toEqual({ ok: false, error: 'not-found' });
    expect(await service.reviveCustomGame(UNO)).toEqual({ ok: false, error: 'not-found' });
  });
});

describe('US-VW-01 AK-4, US-VW-04 AK-4 archived records for nothing new', () => {
  it('a new table refuses an archived person', async () => {
    const store = sampleStore();
    store.persons = store.persons.map((person) =>
      person.id === DORA ? { ...person, archived: true } : person,
    );

    const result = await serviceOf(store).createGroup({
      name: 'Neu',
      binding: { kind: 'global' },
      personIds: [ANNA, DORA],
      colors: [
        { groupColor: 'red', catanColor: 'red' },
        { groupColor: 'blue', catanColor: 'blue' },
      ],
    });

    expect(result).toEqual({ ok: false, error: 'person-archived' });
    expect(store.groups).toHaveLength(2);
  });

  it('a new table refuses a binding to an archived game', async () => {
    const store = sampleStore();
    store.customGames = [aCustomGame({ id: UNO, name: 'Uno', archived: true })];

    const result = await serviceOf(store).createGroup({
      name: 'Neu',
      binding: { kind: 'game', gameId: UNO },
      personIds: [ANNA, DORA],
      colors: [{ groupColor: 'red' }, { groupColor: 'blue' }],
    });

    expect(result).toEqual({ ok: false, error: 'game-archived' });
  });

  it('a table refuses a new binding to an archived game', async () => {
    const store = sampleStore();
    store.customGames = [aCustomGame({ id: UNO, name: 'Uno', archived: true })];

    const result = await serviceOf(store).editGroup({
      groupId: DUO.id,
      name: DUO.name,
      binding: { kind: 'game', gameId: UNO },
      colors: [{ groupColor: 'red' }, { groupColor: 'blue' }],
    });

    expect(result).toEqual({ ok: false, error: 'game-archived' });
    expect(store.groups).toEqual([DUO, SKYJO_TABLE]);
  });

  it('a table bound to a game archived since keeps its binding and can be renamed', async () => {
    const store = sampleStore();
    const service = serviceOf(store);
    await service.archiveCustomGame(SKYJO);

    const result = await service.editGroup({
      groupId: SKYJO_TABLE.id,
      name: 'Alte Skyjo-Runde',
      binding: SKYJO_TABLE.binding,
      colors: [{ groupColor: 'green' }, { groupColor: 'teal' }],
    });

    expect(result).toMatchObject({ ok: true, value: { name: 'Alte Skyjo-Runde' } });
  });
});

describe('Architecture 4.4 a failed deletion changes nothing', () => {
  it('passes on a storage error after the snapshot and keeps table, matches and snapshots', async () => {
    const store = sampleStore();
    store.matches = [matchOf(1, DUO)];
    const failing: MasterDataStore = {
      transaction: (work) =>
        store.transaction((repositories) =>
          work({
            ...repositories,
            groups: {
              ...repositories.groups,
              delete: () => Promise.reject(new Error('disk full')),
            },
          }),
        ),
    };

    await expect(serviceOf(failing).deleteGroup(DUO.id)).rejects.toThrow('disk full');
    expect(store.groups).toEqual([DUO, SKYJO_TABLE]);
    expect(store.matches).toEqual([matchOf(1, DUO)]);
    expect(store.snapshots).toEqual([]);
  });
});
