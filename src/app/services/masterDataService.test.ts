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
import { defaultColors } from '@tests/support/groupColors';
import { aMatch } from '@tests/support/resultFakes';
import { aCatanSetup } from '@tests/support/catanGeneration';
import { describe, expect, it } from 'vitest';
import type { MasterDataStore, StoredSession } from '@/app/ports';
import { startGeneration } from '@/core/generation';
import {
  toGameId,
  toGroupId,
  toMatchId,
  toPersonId,
  type GroupId,
  type PersonId,
} from '@/core/model';
import { createScorePad, DEFAULT_SCORE_PAD_SETTINGS } from '@/core/scorepad';
import { DEFAULT_SETTINGS } from '@/core/settings';
import { InvariantError } from '@/core/shared';
import { CATAN_GAME_ID, CATAN_INITIAL_GAME_STATE } from '@/games/catan';
import {
  createMasterDataService,
  type CreateGroupInput,
  type MasterDataService,
} from './masterDataService';

const FIRST_ID = '00000000-0000-4000-8000-000000000001';

function setUp(store: MasterDataStore = new InMemoryMasterDataStore()): {
  service: MasterDataService;
} {
  const service = createMasterDataService({
    store,
    ids: sequentialIds(),
    clock: fixedClock(),
    supportedGameNames: ['Catan'],
    appVersion: TEST_APP_VERSION,
  });
  return { service };
}

describe('US-PG-01 Create a person', () => {
  it('AK-1: saves the person with id, cleaned name and timestamps', async () => {
    const store = new InMemoryMasterDataStore();
    const { service } = setUp(store);

    const result = await service.createPerson({ name: ' Anna ' });

    const anna = {
      id: FIRST_ID,
      name: 'Anna',
      archived: false,
      createdAt: TEST_NOW,
      updatedAt: TEST_NOW,
    };
    expect(result).toEqual({ ok: true, value: anna });
    expect(store.persons).toEqual([anna]);
  });

  it.each(['', '   '])('AK-2: does not save the blank name %j', async (name) => {
    const store = new InMemoryMasterDataStore();
    const { service } = setUp(store);

    const result = await service.createPerson({ name });

    expect(result).toEqual({ ok: false, error: 'name-empty' });
    expect(store.persons).toEqual([]);
  });

  it('AK-3: refuses a same-named person ignoring case and spaces', async () => {
    const store = new InMemoryMasterDataStore();
    store.persons = [aPerson({ name: 'Anna' })];
    const { service } = setUp(store);

    const result = await service.createPerson({ name: ' aNNa' });

    expect(result).toEqual({ ok: false, error: 'name-duplicate' });
    expect(store.persons).toHaveLength(1);
  });

  it('AK-3: also refuses the name of an archived person', async () => {
    const store = new InMemoryMasterDataStore();
    store.persons = [aPerson({ name: 'Anna', archived: true })];
    const { service } = setUp(store);

    const result = await service.createPerson({ name: 'Anna' });

    expect(result).toEqual({ ok: false, error: 'name-duplicate' });
  });

  it('does not report a duplicate for a different name', async () => {
    const store = new InMemoryMasterDataStore();
    store.persons = [aPerson({ name: 'Anna' })];
    const { service } = setUp(store);

    const result = await service.createPerson({ name: 'Ben' });

    expect(result.ok).toBe(true);
    expect(store.persons).toHaveLength(2);
  });
});

describe('US-SP-02 Create a custom game', () => {
  it('AK-1: saves the custom game with id, cleaned name and timestamps', async () => {
    const store = new InMemoryMasterDataStore();
    const { service } = setUp(store);

    const result = await service.createCustomGame(' Uno ');

    const uno = {
      id: FIRST_ID,
      name: 'Uno',
      archived: false,
      createdAt: TEST_NOW,
      updatedAt: TEST_NOW,
    };
    expect(result).toEqual({ ok: true, value: uno });
    expect(store.customGames).toEqual([uno]);
  });

  it('does not save a blank name', async () => {
    const store = new InMemoryMasterDataStore();
    const { service } = setUp(store);

    const result = await service.createCustomGame('  ');

    expect(result).toEqual({ ok: false, error: 'name-empty' });
    expect(store.customGames).toEqual([]);
  });

  it('AK-2: rejects the name of an existing custom game ignoring case', async () => {
    const store = new InMemoryMasterDataStore();
    store.customGames = [aCustomGame({ name: 'Uno' })];
    const { service } = setUp(store);

    const result = await service.createCustomGame('UNO');

    expect(result).toEqual({ ok: false, error: 'name-duplicate' });
    expect(store.customGames).toHaveLength(1);
  });

  it('AK-2: rejects the name of an archived custom game', async () => {
    const store = new InMemoryMasterDataStore();
    store.customGames = [aCustomGame({ name: 'Uno', archived: true })];
    const { service } = setUp(store);

    expect(await service.createCustomGame('Uno')).toEqual({ ok: false, error: 'name-duplicate' });
  });

  it('AK-2: rejects the name of the supported game Catan ignoring case', async () => {
    const store = new InMemoryMasterDataStore();
    const { service } = setUp(store);

    const result = await service.createCustomGame(' catan ');

    expect(result).toEqual({ ok: false, error: 'name-duplicate' });
    expect(store.customGames).toEqual([]);
  });
});

describe('US-SP-02 AK-4 Create a custom game that counts points', () => {
  it('FA-SP-07: saves the direction of the points', async () => {
    const store = new InMemoryMasterDataStore();
    const { service } = setUp(store);

    const result = await service.createCustomGame('Skyjo', 'lowest-wins');

    expect(result.ok && result.value.scoring).toBe('lowest-wins');
    expect(store.customGames[0]?.scoring).toBe('lowest-wins');
  });
});

describe('Architecture 4.4 transaction boundary', () => {
  it('passes on an unexpected storage error and saves nothing', async () => {
    const store = new InMemoryMasterDataStore();
    const failing: MasterDataStore = {
      transaction: (work) =>
        store.transaction((repositories) =>
          work({
            ...repositories,
            persons: {
              listAll: () => repositories.persons.listAll(),
              add: () => Promise.reject(new Error('disk full')),
              update: () => Promise.reject(new Error('disk full')),
              delete: () => Promise.reject(new Error('disk full')),
            },
          }),
        ),
    };
    const { service } = setUp(failing);

    await expect(service.createPerson({ name: 'Anna' })).rejects.toThrow('disk full');
    expect(store.persons).toEqual([]);
  });
});

describe('US-PG-02 Create a group', () => {
  const catanId = toGameId('c47a0000-0000-4000-8000-000000000001');
  const annaId = toPersonId('00000000-0000-4000-8000-0000000000a1');
  const benId = toPersonId('00000000-0000-4000-8000-0000000000a2');
  const claraId = toPersonId('00000000-0000-4000-8000-0000000000a3');

  function storeWith(...names: string[]): InMemoryMasterDataStore {
    const store = new InMemoryMasterDataStore();
    store.persons = names.map((name, index) =>
      aPerson({
        id: toPersonId(`00000000-0000-4000-8000-0000000000a${String(index + 1)}`),
        name,
      }),
    );
    return store;
  }

  it('AK-1: saves a global group with id, members, colours and timestamps', async () => {
    const store = storeWith('Anna', 'Ben');
    const { service } = setUp(store);

    const result = await service.createGroup({
      name: ' Anna & Ben ',
      binding: { kind: 'global' },
      personIds: [annaId, benId],
      colors: defaultColors(2, 'both'),
    });

    expect(result).toEqual({
      ok: true,
      value: {
        id: FIRST_ID,
        name: 'Anna & Ben',
        archived: false,
        binding: { kind: 'global' },
        members: [
          { personId: annaId, groupColor: 'red', catanColor: 'red' },
          { personId: benId, groupColor: 'blue', catanColor: 'blue' },
        ],
        createdAt: TEST_NOW,
        updatedAt: TEST_NOW,
      },
    });
    expect(store.groups).toHaveLength(1);
  });

  it('AK-3: refuses fewer than two members and saves nothing', async () => {
    const store = storeWith('Anna');
    const { service } = setUp(store);

    const result = await service.createGroup({
      name: 'Anna',
      binding: { kind: 'global' },
      personIds: [annaId],
      colors: defaultColors(1, 'both'),
    });

    expect(result).toEqual({ ok: false, error: 'member-count-invalid' });
    expect(store.groups).toEqual([]);
  });

  it('AK-4: refuses a group of 5 bound to Catan', async () => {
    const store = storeWith('A', 'B', 'C', 'D', 'E');
    const { service } = setUp(store);

    const result = await service.createGroup({
      name: 'Fünf',
      binding: { kind: 'game', gameId: catanId },
      personIds: store.persons.map((person) => person.id),
      colors: defaultColors(5, 'group-only'),
    });

    expect(result).toEqual({ ok: false, error: 'binding-too-many-members' });
  });

  it('US-PG-03 AK-3: a group bound to Catan keeps one colour for both purposes', async () => {
    const store = storeWith('Anna', 'Ben', 'Clara');
    const { service } = setUp(store);

    const result = await service.createGroup({
      name: 'Catan',
      binding: { kind: 'game', gameId: catanId },
      personIds: [annaId, benId, claraId],
      colors: defaultColors(3, 'catan-only'),
    });

    expect(result.ok && result.value.members.map((m) => [m.groupColor, m.catanColor])).toEqual([
      ['red', 'red'],
      ['blue', 'blue'],
      ['white', 'white'],
    ]);
  });

  it('US-PG-03 AK-4: a group bound to a custom game has only group colours', async () => {
    const store = storeWith('A', 'B', 'C', 'D', 'E');
    const uno = aCustomGame();
    store.customGames = [uno];
    const { service } = setUp(store);

    const result = await service.createGroup({
      name: 'Uno-Runde',
      binding: { kind: 'game', gameId: uno.id },
      personIds: store.persons.map((person) => person.id),
      colors: defaultColors(5, 'group-only'),
    });

    expect(result.ok && result.value.members.every((member) => !('catanColor' in member))).toBe(
      true,
    );
  });

  it('AK-5: a person can be member of several groups', async () => {
    const store = storeWith('Anna', 'Ben', 'Clara');
    const { service } = setUp(store);
    const input = (personIds: PersonId[], name: string): CreateGroupInput => ({
      name,
      binding: { kind: 'global' },
      personIds,
      colors: defaultColors(personIds.length, 'both'),
    });

    const first = await service.createGroup(input([annaId, benId], 'Erste'));
    const second = await service.createGroup(input([annaId, claraId], 'Zweite'));

    expect(first.ok && second.ok).toBe(true);
    expect(store.groups).toHaveLength(2);
  });

  it('AK-6: refuses same-named persons', async () => {
    const store = storeWith('Anna', 'anna');
    const { service } = setUp(store);

    const result = await service.createGroup({
      name: 'Doppelt',
      binding: { kind: 'global' },
      personIds: [annaId, benId],
      colors: defaultColors(2, 'both'),
    });

    expect(result).toEqual({ ok: false, error: 'same-named-members' });
    expect(store.groups).toEqual([]);
  });

  it('throws for a person that does not exist', async () => {
    const { service } = setUp(storeWith('Anna'));

    await expect(
      service.createGroup({
        name: 'Gruppe',
        binding: { kind: 'global' },
        personIds: [annaId, benId],
        colors: defaultColors(2, 'both'),
      }),
    ).rejects.toThrow(InvariantError);
  });

  it('throws for a game that does not exist', async () => {
    const { service } = setUp(storeWith('Anna', 'Ben'));

    await expect(
      service.createGroup({
        name: 'Gruppe',
        binding: { kind: 'game', gameId: toGameId('00000000-0000-4000-8000-0000000000ff') },
        personIds: [annaId, benId],
        colors: defaultColors(2, 'group-only'),
      }),
    ).rejects.toThrow(InvariantError);
  });
});

describe('E-27 Create a global group that excludes Catan', () => {
  it('US-PG-02 AK-7: saves the exclusion and only group colours', async () => {
    const store = new InMemoryMasterDataStore();
    store.persons = [
      aPerson({ id: toPersonId('00000000-0000-4000-8000-0000000000a1'), name: 'Anna' }),
      aPerson({ id: toPersonId('00000000-0000-4000-8000-0000000000a2'), name: 'Ben' }),
    ];
    const { service } = setUp(store);

    const result = await service.createGroup({
      name: 'Ohne Catan',
      binding: { kind: 'global', excludesCatan: true },
      personIds: [
        toPersonId('00000000-0000-4000-8000-0000000000a1'),
        toPersonId('00000000-0000-4000-8000-0000000000a2'),
      ],
      colors: defaultColors(2, 'group-only'),
    });

    expect(result.ok && result.value.binding).toEqual({ kind: 'global', excludesCatan: true });
    expect(store.groups[0]?.members.map((member) => member.groupColor)).toEqual(['red', 'blue']);
    expect(store.groups[0]?.members.every((member) => !('catanColor' in member))).toBe(true);
  });
});

const LATER = '2026-10-26T20:00:00.000Z';
const ANNA_ID = toPersonId('00000000-0000-4000-8000-0000000000a1');
const BEN_ID = toPersonId('00000000-0000-4000-8000-0000000000a2');
const CLARA_ID = toPersonId('00000000-0000-4000-8000-0000000000a3');
const DORA_ID = toPersonId('00000000-0000-4000-8000-0000000000a4');

function editSetUp(store: InMemoryMasterDataStore): MasterDataService {
  return createMasterDataService({
    store,
    ids: sequentialIds(),
    clock: fixedClock(LATER),
    supportedGameNames: ['Catan'],
    appVersion: TEST_APP_VERSION,
  });
}

describe('US-VW-06 Rename a person', () => {
  function storeWithTable(): InMemoryMasterDataStore {
    const store = new InMemoryMasterDataStore();
    store.persons = [
      aPerson({ id: ANNA_ID, name: 'Ana' }),
      aPerson({ id: BEN_ID, name: 'Ben' }),
      aPerson({ id: CLARA_ID, name: 'Clara' }),
    ];
    // Anna and Ben share a table; Clara sits at none.
    store.groups = [aGroup()];
    return store;
  }

  it('AK-1: saves the cleaned new name with a new change time', async () => {
    const store = storeWithTable();
    const service = editSetUp(store);

    const result = await service.renamePerson({
      personId: ANNA_ID,
      name: ' Anna ',
    });

    const anna = aPerson({ id: ANNA_ID, name: 'Anna', updatedAt: LATER });
    expect(result).toEqual({ ok: true, value: anna });
    expect(store.persons[0]).toEqual(anna);
  });

  it('does not save a blank name', async () => {
    const store = storeWithTable();
    const service = editSetUp(store);

    const result = await service.renamePerson({
      personId: ANNA_ID,
      name: '  ',
    });

    expect(result).toEqual({ ok: false, error: 'name-empty' });
    expect(store.persons[0]?.name).toBe('Ana');
  });

  it('AK-2: refuses the name of another member of one of her groups', async () => {
    const store = storeWithTable();
    const service = editSetUp(store);

    const result = await service.renamePerson({ personId: ANNA_ID, name: 'ben' });

    expect(result).toEqual({ ok: false, error: 'name-duplicate' });
    expect(store.persons[0]?.name).toBe('Ana');
  });

  it('AK-2: refuses the name of a person outside her groups as well', async () => {
    const store = storeWithTable();
    const service = editSetUp(store);

    const result = await service.renamePerson({
      personId: ANNA_ID,
      name: 'Clara',
    });

    expect(result).toEqual({ ok: false, error: 'name-duplicate' });
    expect(store.persons[0]?.name).toBe('Ana');
  });

  it('AK-2: refuses the name of an archived person', async () => {
    const store = storeWithTable();
    store.persons = [...store.persons, aPerson({ id: DORA_ID, name: 'Dora', archived: true })];
    const service = editSetUp(store);

    const result = await service.renamePerson({ personId: ANNA_ID, name: 'DORA' });

    expect(result).toEqual({ ok: false, error: 'name-duplicate' });
  });

  it('allows changing only the case of her own name', async () => {
    const store = storeWithTable();
    const service = editSetUp(store);

    const result = await service.renamePerson({
      personId: ANNA_ID,
      name: 'ANA',
    });

    expect(result.ok && result.value.name).toBe('ANA');
  });

  it('throws for a person that does not exist', async () => {
    const service = editSetUp(new InMemoryMasterDataStore());

    await expect(service.renamePerson({ personId: ANNA_ID, name: 'Anna' })).rejects.toThrow(
      InvariantError,
    );
  });
});

describe('US-VW-02 Edit a group', () => {
  const catanId = toGameId('c47a0000-0000-4000-8000-000000000001');

  function storeWithGroup(memberCount = 2): InMemoryMasterDataStore {
    const store = new InMemoryMasterDataStore();
    const members = defaultColors(memberCount, memberCount <= 4 ? 'both' : 'group-only').map(
      (colors, index) => ({
        personId: toPersonId(`00000000-0000-4000-8000-0000000000a${String(index + 1)}`),
        ...colors,
      }),
    );
    store.persons = members.map(({ personId }, index) =>
      aPerson({ id: personId, name: `P${String(index)}` }),
    );
    store.groups = [aGroup({ members })];
    return store;
  }

  it('AK-1: saves name and colours with a new change time', async () => {
    const store = storeWithGroup();
    const service = editSetUp(store);
    const group = aGroup();

    const result = await service.editGroup({
      groupId: group.id,
      name: ' Die Zwei ',
      binding: { kind: 'global' },
      colors: [
        { groupColor: 'green', catanColor: 'blue' },
        { groupColor: 'red', catanColor: 'red' },
      ],
    });

    expect(result.ok && result.value).toEqual({
      ...group,
      name: 'Die Zwei',
      members: [
        { personId: ANNA_ID, groupColor: 'green', catanColor: 'blue' },
        { personId: BEN_ID, groupColor: 'red', catanColor: 'red' },
      ],
      updatedAt: LATER,
    });
    expect(store.groups).toHaveLength(1);
    expect(store.groups[0]?.name).toBe('Die Zwei');
  });

  function sessionOf(groupId: GroupId): StoredSession {
    return {
      id: 'current',
      schemaVersion: 1,
      gameId: catanId,
      groupId,
      setup: aCatanSetup(2),
      generation: startGeneration(CATAN_INITIAL_GAME_STATE),
      startedAt: TEST_NOW,
    };
  }

  it('AK-5: refuses changing the binding while the group is in a match', async () => {
    const store = storeWithGroup();
    store.session = sessionOf(aGroup().id);
    const service = editSetUp(store);

    const result = await service.editGroup({
      groupId: aGroup().id,
      name: 'Anna & Ben',
      binding: { kind: 'global', excludesCatan: true },
      colors: [{ groupColor: 'red' }, { groupColor: 'blue' }],
    });

    expect(result).toEqual({ ok: false, error: 'group-in-session' });
    expect(store.groups).toEqual([aGroup()]);
  });

  it('AK-5, US-NB-01: refuses changing the binding while the group writes in a score pad', async () => {
    const store = storeWithGroup();
    store.scorePad = createScorePad({
      gameId: toGameId('00000000-0000-4000-8000-0000000000b1'),
      groupId: aGroup().id,
      participants: aGroup().members.map((member) => member.personId),
      startedAt: TEST_NOW,
      settings: DEFAULT_SCORE_PAD_SETTINGS,
    });
    const service = editSetUp(store);

    const result = await service.editGroup({
      groupId: aGroup().id,
      name: 'Anna & Ben',
      binding: { kind: 'global', excludesCatan: true },
      colors: [{ groupColor: 'red' }, { groupColor: 'blue' }],
    });

    expect(result).toEqual({ ok: false, error: 'group-in-session' });
  });

  it('AK-5: keeps name and colours changeable while the group is in a match', async () => {
    const store = storeWithGroup();
    store.session = sessionOf(aGroup().id);
    const service = editSetUp(store);

    const result = await service.editGroup({
      groupId: aGroup().id,
      name: 'Die Zwei',
      binding: { kind: 'global' },
      colors: [
        { groupColor: 'blue', catanColor: 'blue' },
        { groupColor: 'red', catanColor: 'red' },
      ],
    });

    expect(result.ok).toBe(true);
  });

  it('AK-5: a match of another group does not lock the binding', async () => {
    const store = storeWithGroup();
    store.session = sessionOf(toGroupId('00000000-0000-4000-8000-0000000000c9'));
    const service = editSetUp(store);

    const result = await service.editGroup({
      groupId: aGroup().id,
      name: 'Anna & Ben',
      binding: { kind: 'game', gameId: catanId },
      colors: [
        { groupColor: 'red', catanColor: 'red' },
        { groupColor: 'blue', catanColor: 'blue' },
      ],
    });

    expect(result.ok).toBe(true);
  });

  it('AK-3: refuses binding a group of 5 to Catan and saves nothing', async () => {
    const store = storeWithGroup(5);
    const service = editSetUp(store);
    const before = store.groups[0];

    const result = await service.editGroup({
      groupId: aGroup().id,
      name: 'Fünf',
      binding: { kind: 'game', gameId: catanId },
      colors: defaultColors(5, 'group-only'),
    });

    expect(result).toEqual({ ok: false, error: 'binding-too-many-members' });
    expect(store.groups[0]).toBe(before);
  });

  it('AK-3: binds a group of 2 to a custom game', async () => {
    const store = storeWithGroup();
    const uno = aCustomGame();
    store.customGames = [uno];
    const service = editSetUp(store);

    const result = await service.editGroup({
      groupId: aGroup().id,
      name: 'Uno-Runde',
      binding: { kind: 'game', gameId: uno.id },
      colors: defaultColors(2, 'group-only'),
    });

    expect(result.ok && result.value.binding).toEqual({ kind: 'game', gameId: uno.id });
  });

  it('AK-6: saves the exclusion of Catan without Catan colours', async () => {
    const store = storeWithGroup();
    const service = editSetUp(store);

    const result = await service.editGroup({
      groupId: aGroup().id,
      name: 'Ohne Catan',
      binding: { kind: 'global', excludesCatan: true },
      colors: defaultColors(2, 'group-only'),
    });

    expect(result.ok).toBe(true);
    expect(store.groups[0]?.members.every((member) => !('catanColor' in member))).toBe(true);
  });

  it('throws for a group that does not exist', async () => {
    const service = editSetUp(new InMemoryMasterDataStore());

    await expect(
      service.editGroup({
        groupId: aGroup().id,
        name: 'Gruppe',
        binding: { kind: 'global' },
        colors: defaultColors(2, 'both'),
      }),
    ).rejects.toThrow(InvariantError);
  });
});

describe('US-VW-07 Rename a custom game', () => {
  const unoId = toGameId('00000000-0000-4000-8000-0000000000b1');
  const kniffelId = toGameId('00000000-0000-4000-8000-0000000000b2');

  function storeWithGames(): InMemoryMasterDataStore {
    const store = new InMemoryMasterDataStore();
    store.customGames = [
      aCustomGame({ id: unoId, name: 'Unno' }),
      aCustomGame({ id: kniffelId, name: 'Kniffel', archived: true }),
    ];
    return store;
  }

  it('AK-1: saves the cleaned new name with a new change time', async () => {
    const store = storeWithGames();
    const service = editSetUp(store);

    const result = await service.renameCustomGame({ gameId: unoId, name: ' Uno ' });

    const uno = aCustomGame({ id: unoId, name: 'Uno', updatedAt: LATER });
    expect(result).toEqual({ ok: true, value: uno });
    expect(store.customGames[0]).toEqual(uno);
  });

  it('does not save a blank name', async () => {
    const store = storeWithGames();
    const service = editSetUp(store);

    expect(await service.renameCustomGame({ gameId: unoId, name: ' ' })).toEqual({
      ok: false,
      error: 'name-empty',
    });
  });

  it.each(['kniffel', ' CATAN '])('AK-1: refuses the name %j of another game', async (name) => {
    const store = storeWithGames();
    const service = editSetUp(store);

    const result = await service.renameCustomGame({ gameId: unoId, name });

    expect(result).toEqual({ ok: false, error: 'name-duplicate' });
    expect(store.customGames[0]?.name).toBe('Unno');
  });

  it('AK-1: allows changing only the case of its own name', async () => {
    const store = storeWithGames();
    const service = editSetUp(store);

    const result = await service.renameCustomGame({ gameId: unoId, name: 'UNNO' });

    expect(result.ok && result.value.name).toBe('UNNO');
  });

  it('AK-2: throws for Catan, which is not a custom game', async () => {
    const service = editSetUp(storeWithGames());

    await expect(
      service.renameCustomGame({
        gameId: toGameId('c47a0000-0000-4000-8000-000000000001'),
        name: 'Siedler',
      }),
    ).rejects.toThrow(InvariantError);
  });
});

describe('US-VW-07 Change the points of a custom game', () => {
  const unoId = toGameId('00000000-0000-4000-8000-0000000000b1');
  const anna = toPersonId('00000000-0000-4000-8000-0000000000a1');
  const ben = toPersonId('00000000-0000-4000-8000-0000000000a2');

  function storeWith(scoring?: 'highest-wins' | 'lowest-wins'): InMemoryMasterDataStore {
    const store = new InMemoryMasterDataStore();
    store.customGames = [aCustomGame({ id: unoId, ...(scoring === undefined ? {} : { scoring }) })];
    store.groups = [aGroup()];
    return store;
  }

  it('AK-3: switches points on with a new change time', async () => {
    const store = storeWith();
    const service = editSetUp(store);

    const result = await service.changeCustomGameScoring({
      gameId: unoId,
      scoring: 'highest-wins',
    });

    const counting = aCustomGame({ id: unoId, scoring: 'highest-wins', updatedAt: LATER });
    expect(result).toEqual({ ok: true, value: { game: counting, snapshot: null } });
    expect(store.customGames).toEqual([counting]);
  });

  it('AK-3: changes the direction even if results have points (the form warns, FA-SP-07)', async () => {
    const store = storeWith('highest-wins');
    store.matches = [aMatch({ gameId: unoId, scores: { [anna]: 3, [ben]: 5 } })];
    const service = editSetUp(store);

    const result = await service.changeCustomGameScoring({ gameId: unoId, scoring: 'lowest-wins' });

    expect(result.ok && result.value.game.scoring).toBe('lowest-wins');
  });

  it('AK-3, K-38: the winners follow the points in the new direction (E-81)', async () => {
    const store = storeWith('highest-wins');
    const anna3ben5 = aMatch({ gameId: unoId, winnerIds: [ben], scores: { [anna]: 3, [ben]: 5 } });
    store.matches = [anna3ben5];
    const service = editSetUp(store);

    await service.changeCustomGameScoring({ gameId: unoId, scoring: 'lowest-wins' });

    expect(store.matches).toEqual([{ ...anna3ben5, winnerIds: [anna], updatedAt: LATER }]);
  });

  it('AK-3, K-38: turning the direction back gives the winners from before', async () => {
    const store = storeWith('highest-wins');
    const anna3ben5 = aMatch({ gameId: unoId, winnerIds: [ben], scores: { [anna]: 3, [ben]: 5 } });
    store.matches = [anna3ben5];
    const service = editSetUp(store);

    await service.changeCustomGameScoring({ gameId: unoId, scoring: 'lowest-wins' });
    await service.changeCustomGameScoring({ gameId: unoId, scoring: 'highest-wins' });

    expect(store.matches).toEqual([{ ...anna3ben5, updatedAt: LATER }]);
  });

  it('K-38, FA-DS-04: takes the snapshot "Vor Bearbeiten" with the winners before', async () => {
    const store = storeWith('highest-wins');
    const anna3ben5 = aMatch({ gameId: unoId, winnerIds: [ben], scores: { [anna]: 3, [ben]: 5 } });
    store.matches = [anna3ben5];
    const service = editSetUp(store);

    const result = await service.changeCustomGameScoring({ gameId: unoId, scoring: 'lowest-wins' });

    expect(store.snapshots).toHaveLength(1);
    const [snapshot] = store.snapshots;
    expect(snapshot?.reason).toBe('before-edit');
    // I5-C: the message after saving offers this snapshot.
    expect(result.ok && result.value.snapshot).toEqual({
      id: snapshot?.id,
      createdAt: snapshot?.createdAt,
      reason: 'before-edit',
    });
    expect(JSON.stringify(snapshot?.payload)).toContain(`"winnerIds":["${ben}"]`);
  });

  it('K-38: keeps winners among the best, other games and results without points, without a snapshot', async () => {
    const store = storeWith('highest-wins');
    const tie = aMatch({ gameId: unoId, winnerIds: [ben], scores: { [anna]: 4, [ben]: 4 } });
    const ranking = aMatch({
      id: toMatchId('00000000-0000-4000-8000-0000000000d2'),
      gameId: unoId,
      winnerIds: [ben],
      places: { [anna]: 2, [ben]: 1 },
    });
    const otherGame = aMatch({
      id: toMatchId('00000000-0000-4000-8000-0000000000d3'),
      gameId: toGameId('00000000-0000-4000-8000-0000000000b9'),
      winnerIds: [ben],
      scores: { [anna]: 3, [ben]: 5 },
    });
    store.matches = [tie, ranking, otherGame];
    const service = editSetUp(store);

    const result = await service.changeCustomGameScoring({ gameId: unoId, scoring: 'lowest-wins' });

    expect(store.matches).toEqual([tie, ranking, otherGame]);
    expect(store.snapshots).toEqual([]);
    expect(result.ok && result.value.snapshot).toBeNull();
  });

  it('AK-4: switches points off only while no result of the game has points', async () => {
    const store = storeWith('highest-wins');
    // A ranking by hand of this game and points of another game do not count.
    store.matches = [
      aMatch({ gameId: unoId, winnerIds: [ben], places: { [anna]: 2, [ben]: 1 } }),
      aMatch({
        gameId: toGameId('00000000-0000-4000-8000-0000000000b9'),
        scores: { [anna]: 3, [ben]: 5 },
      }),
    ];
    const service = editSetUp(store);

    const off = await service.changeCustomGameScoring({ gameId: unoId, scoring: null });

    expect(off.ok && 'scoring' in off.value).toBe(false);
  });

  it('AK-4, FA-AB-09: refuses to switch points off while a score pad of the game runs', async () => {
    const store = storeWith('highest-wins');
    store.scorePad = createScorePad({
      gameId: unoId,
      groupId: aGroup().id,
      participants: [anna, ben],
      startedAt: TEST_NOW,
      settings: DEFAULT_SCORE_PAD_SETTINGS,
    });
    const service = editSetUp(store);

    expect(await service.changeCustomGameScoring({ gameId: unoId, scoring: null })).toEqual({
      ok: false,
      error: 'scoring-in-use',
    });
  });

  it('AK-4: refuses to switch points off while a result of the game has points', async () => {
    const store = storeWith('highest-wins');
    store.matches = [aMatch({ gameId: unoId, scores: { [anna]: 3, [ben]: 5 } })];
    const service = editSetUp(store);

    expect(await service.changeCustomGameScoring({ gameId: unoId, scoring: null })).toEqual({
      ok: false,
      error: 'scoring-in-use',
    });
    expect(store.customGames[0]?.scoring).toBe('highest-wins');
  });

  it('throws for Catan, which is not a custom game', async () => {
    const service = editSetUp(storeWith());

    await expect(
      service.changeCustomGameScoring({
        gameId: toGameId('c47a0000-0000-4000-8000-000000000001'),
        scoring: null,
      }),
    ).rejects.toThrow(InvariantError);
  });
});

describe('E-31 Unique group names', () => {
  const otherGroupId = toGroupId('00000000-0000-4000-8000-0000000000c2');

  function storeWithTwoGroups(): InMemoryMasterDataStore {
    const store = new InMemoryMasterDataStore();
    store.persons = [aPerson({ id: ANNA_ID, name: 'Anna' }), aPerson({ id: BEN_ID, name: 'Ben' })];
    store.groups = [
      aGroup({ name: 'Freitagsrunde' }),
      aGroup({ id: otherGroupId, name: 'Familie', archived: true }),
    ];
    return store;
  }

  it('US-PG-02 AK-8: refuses a new group with the name of an archived group', async () => {
    const store = storeWithTwoGroups();
    const service = editSetUp(store);

    const result = await service.createGroup({
      name: ' familie ',
      binding: { kind: 'global' },
      personIds: [ANNA_ID, BEN_ID],
      colors: defaultColors(2, 'both'),
    });

    expect(result).toEqual({ ok: false, error: 'name-duplicate' });
    expect(store.groups).toHaveLength(2);
  });

  it('US-VW-02 AK-1: refuses renaming a group to the name of another group', async () => {
    const store = storeWithTwoGroups();
    const service = editSetUp(store);

    const result = await service.editGroup({
      groupId: aGroup().id,
      name: 'FAMILIE',
      binding: { kind: 'global' },
      colors: defaultColors(2, 'both'),
    });

    expect(result).toEqual({ ok: false, error: 'name-duplicate' });
    expect(store.groups[0]?.name).toBe('Freitagsrunde');
  });

  it('US-VW-02 AK-1: allows changing only the case of its own name', async () => {
    const store = storeWithTwoGroups();
    const service = editSetUp(store);

    const result = await service.editGroup({
      groupId: aGroup().id,
      name: 'FREITAGSRUNDE',
      binding: { kind: 'global' },
      colors: defaultColors(2, 'both'),
    });

    expect(result.ok && result.value.name).toBe('FREITAGSRUNDE');
  });
});

describe('US-SP-05 Tables with "Ich hasse Catan!" (service)', () => {
  const HIDDEN = { ...DEFAULT_SETTINGS, hidesCatan: true };
  const UNO = aCustomGame();
  const ONLY_CATAN = { kind: 'game', gameId: CATAN_GAME_ID } as const;
  const WITHOUT_CATAN = { kind: 'global', excludesCatan: true } as const;

  function hiddenStore(): InMemoryMasterDataStore {
    const store = new InMemoryMasterDataStore();
    store.persons = [aPerson({ id: ANNA_ID, name: 'Anna' }), aPerson({ id: BEN_ID, name: 'Ben' })];
    store.customGames = [UNO];
    store.settings = HIDDEN;
    return store;
  }

  function newTable(fields: Partial<CreateGroupInput>): CreateGroupInput {
    return {
      name: 'Neu',
      binding: WITHOUT_CATAN,
      personIds: [ANNA_ID, BEN_ID],
      colors: defaultColors(2, 'group-only'),
      ...fields,
    };
  }

  it('AK-4: a new table excludes Catan or plays another game', async () => {
    const store = hiddenStore();
    const service = editSetUp(store);

    const without = await service.createGroup(newTable({}));
    const uno = await service.createGroup(
      newTable({ name: 'Uno', binding: { kind: 'game', gameId: UNO.id } }),
    );

    expect(without.ok && without.value.binding).toEqual(WITHOUT_CATAN);
    expect(uno.ok && uno.value.binding).toEqual({ kind: 'game', gameId: UNO.id });
    expect(store.groups).toHaveLength(2);
  });

  it('AK-4: a new table cannot let Catan in or be "Nur Catan"', async () => {
    const store = hiddenStore();
    const service = editSetUp(store);
    const both = defaultColors(2, 'both');

    for (const binding of [{ kind: 'global' }, { kind: 'global', excludesCatan: false }] as const) {
      expect(await service.createGroup(newTable({ binding, colors: both }))).toEqual({
        ok: false,
        error: 'catan-hidden',
      });
    }
    expect(await service.createGroup(newTable({ binding: ONLY_CATAN, colors: both }))).toEqual({
      ok: false,
      error: 'catan-hidden',
    });
    expect(store.groups).toEqual([]);
  });

  it('AK-7: a table that plays Catan keeps its stored binding when edited', async () => {
    const store = hiddenStore();
    const table = aGroup();
    const catanTable = aGroup({
      id: toGroupId('00000000-0000-4000-8000-0000000000c6'),
      name: 'Nur Catan',
      binding: ONLY_CATAN,
    });
    store.groups = [table, catanTable];
    const service = editSetUp(store);
    const colors = defaultColors(2, 'both');

    const renamed = await service.editGroup({
      groupId: table.id,
      name: 'Umbenannt',
      binding: table.binding,
      colors,
    });
    const renamedCatan = await service.editGroup({
      groupId: catanTable.id,
      name: 'Immer noch Catan',
      binding: ONLY_CATAN,
      colors,
    });

    expect(renamed.ok && renamed.value.binding).toEqual(table.binding);
    expect(renamedCatan.ok && renamedCatan.value.binding).toEqual(ONLY_CATAN);
    expect(store.groups.map((group) => group.binding)).toEqual([table.binding, ONLY_CATAN]);
  });

  it('AK-4, US-VW-02 AK-7: a changed binding cannot let Catan in again', async () => {
    const store = hiddenStore();
    const without = aGroup({
      binding: WITHOUT_CATAN,
      members: aGroup().members.map(({ personId, groupColor }) => ({ personId, groupColor })),
    });
    store.groups = [without];
    const service = editSetUp(store);
    const both = defaultColors(2, 'both');

    expect(
      await service.editGroup({
        groupId: without.id,
        name: without.name,
        binding: { kind: 'global' },
        colors: both,
      }),
    ).toEqual({ ok: false, error: 'catan-hidden' });
    expect(
      await service.editGroup({
        groupId: without.id,
        name: without.name,
        binding: ONLY_CATAN,
        colors: both,
      }),
    ).toEqual({ ok: false, error: 'catan-hidden' });
    expect(store.groups).toEqual([without]);
  });

  it('AK-4: a table may still give up Catan or change to another game', async () => {
    const store = hiddenStore();
    const table = aGroup();
    store.groups = [table];
    const service = editSetUp(store);

    const result = await service.editGroup({
      groupId: table.id,
      name: table.name,
      binding: { kind: 'game', gameId: UNO.id },
      colors: defaultColors(2, 'group-only'),
    });

    expect(result.ok && result.value.binding).toEqual({ kind: 'game', gameId: UNO.id });
  });

  it('AK-7: after switching off, a table created meanwhile keeps "Catan ausschließen" and can let Catan in (US-VW-02 AK-6)', async () => {
    const store = hiddenStore();
    const service = editSetUp(store);
    const created = await service.createGroup(newTable({}));
    if (!created.ok) throw new Error(created.error);
    store.settings = DEFAULT_SETTINGS;

    expect(store.groups[0]?.binding).toEqual(WITHOUT_CATAN);
    const readmitted = await service.editGroup({
      groupId: created.value.id,
      name: created.value.name,
      binding: { kind: 'global' },
      colors: defaultColors(2, 'both'),
    });

    expect(readmitted.ok && readmitted.value.binding).toEqual({ kind: 'global' });
  });
});
