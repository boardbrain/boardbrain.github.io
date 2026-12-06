import { aGroup, aPerson } from '@tests/support/masterDataFakes';
import { aMatch } from '@tests/support/resultFakes';
import {
  ANNA,
  BEN,
  BUILT_IN_GAME_ID,
  CLARA,
  DAVID,
  DUO,
  DUO_CATAN,
  DUO_UNO,
  OLD_TABLE,
  SKYJO,
  SKYJO_PAD,
  SKYJO_TABLE,
  sampleUserData,
  TEST_CATALOG,
  UNO,
} from '@tests/support/exchangeFakes';
import { describe, expect, it } from 'vitest';
import {
  toGameId,
  toGroupId,
  toMatchId,
  toPersonId,
  type Group,
  type Match,
  type PersonId,
} from '@/core/model';
import { integrityProblems, type UserData } from './index';

const FIVE_CATAN = toMatchId('00000000-0000-4000-8000-0000000000d9');
const UNKNOWN_GAME = toGameId('00000000-0000-4000-8000-0000000000bf');

function personId(suffix: string): PersonId {
  return toPersonId(`00000000-0000-4000-8000-0000000000${suffix}`);
}

function keysOf(data: UserData): string[] {
  return integrityProblems(data, TEST_CATALOG).map((problem) => problem.key);
}

function withGroup(id: string, change: Partial<Group>): UserData {
  const data = sampleUserData();
  return {
    ...data,
    groups: data.groups.map((group) => (group.id === id ? { ...group, ...change } : group)),
  };
}

function withMatch(id: string, change: Partial<Match>): UserData {
  const data = sampleUserData();
  return {
    ...data,
    matches: data.matches.map((match) => (match.id === id ? { ...match, ...change } : match)),
  };
}

describe('R1 of I4-E: every rule of the app on a set of user data', () => {
  it('finds nothing in data the app could have written', () => {
    expect(keysOf(sampleUserData())).toEqual([]);
  });

  it('allows a match whose game no longer fits the binding of its table (E-48)', () => {
    expect(keysOf(withMatch(DUO_UNO, { groupId: SKYJO_TABLE, winnerIds: [BEN] }))).toEqual([]);
  });

  it('finds ids that occur twice in a kind', () => {
    const data = sampleUserData();
    const [person] = data.persons;
    expect(person).toBeDefined();
    if (person === undefined) return;
    expect(keysOf({ ...data, persons: [...data.persons, { ...person, name: 'Zoe' }] })).toContain(
      `person-id:${ANNA}`,
    );
  });

  it('finds a custom game with the id or the name of a supported game', () => {
    const data = sampleUserData();
    const [uno] = data.games;
    if (uno === undefined) throw new Error('a game');
    expect(
      keysOf({ ...data, games: [...data.games, { ...uno, id: BUILT_IN_GAME_ID, name: 'Mau' }] }),
    ).toContain(`game-id-builtin:${BUILT_IN_GAME_ID}`);
    expect(
      keysOf({
        ...data,
        games: data.games.map((g) => (g.id === UNO ? { ...g, name: 'catan' } : g)),
      }),
    ).toEqual([`game-name:${UNO}`]);
  });

  it('E-31: finds names that are empty, not cleaned or taken, ignoring case', () => {
    const data = sampleUserData();
    const renamed = (name: string): UserData => ({
      ...data,
      persons: data.persons.map((person) => (person.id === BEN ? { ...person, name } : person)),
    });
    expect(keysOf(renamed(''))).toEqual([`person-name-form:${BEN}`]);
    expect(keysOf(renamed('  '))).toEqual([`person-name-form:${BEN}`]);
    expect(keysOf(renamed(' Ben'))).toEqual([`person-name-form:${BEN}`]);
    expect(keysOf(renamed('ANNA'))).toEqual([`person-name:${ANNA}`, `person-name:${BEN}`]);
    expect(keysOf(withGroup(SKYJO_TABLE, { name: 'anna & ben' }))).toEqual([
      `group-name:${DUO}`,
      `group-name:${SKYJO_TABLE}`,
    ]);
  });

  it('FA-PG-09: finds tables of fewer than 2 or more than 12 and members twice or unknown', () => {
    const [anna] = aGroup().members;
    if (anna === undefined) throw new Error('a member');
    expect(keysOf(withGroup(DUO, { members: [anna] }))).toContain(`group-size:${DUO}`);
    expect(
      keysOf(
        withGroup(DUO, { members: [anna, { ...anna, groupColor: 'green', catanColor: 'white' }] }),
      ),
    ).toContain(`group-members:${DUO}`);
    const data = sampleUserData();
    expect(
      keysOf({ ...data, persons: data.persons.filter((person) => person.id !== DAVID) }),
    ).toContain(`group-members:${OLD_TABLE}`);
  });

  it('FA-PG-10: finds a binding to an unknown game or one the table is too large for', () => {
    expect(keysOf(withGroup(DUO, { binding: { kind: 'game', gameId: UNKNOWN_GAME } }))).toEqual([
      `group-binding:${DUO}`,
    ]);
    const five = ['a1', 'a2', 'a3', 'a4', 'a5'].map((suffix, index) => ({
      person: aPerson({ id: personId(suffix), name: `P${String(index)}` }),
      color: (['red', 'blue', 'white', 'orange', 'green'] as const)[index] ?? 'red',
    }));
    const big: UserData = {
      persons: five.map((entry) => entry.person),
      games: [],
      matches: [],
      groups: [
        aGroup({
          binding: { kind: 'game', gameId: BUILT_IN_GAME_ID },
          members: five.map((entry) => ({ personId: entry.person.id, groupColor: entry.color })),
        }),
      ],
    };
    expect(keysOf(big)).toContain(`group-binding:${DUO}`);
  });

  it('Specification 3.3: finds colours that do not fit the binding or occur twice', () => {
    const members = aGroup().members;
    expect(
      keysOf(
        withGroup(DUO, {
          members: members.map((m) => ({ personId: m.personId, groupColor: m.groupColor })),
        }),
      ),
    ).toEqual([`group-colors:${DUO}`]);
    expect(
      keysOf(withGroup(DUO, { members: members.map((m) => ({ ...m, groupColor: 'red' })) })),
    ).toEqual([`group-colors:${DUO}`]);
    expect(
      keysOf(withGroup(SKYJO_TABLE, { binding: { kind: 'game', gameId: BUILT_IN_GAME_ID } })),
    ).toContain(`group-colors:${SKYJO_TABLE}`);
    expect(keysOf(withGroup(OLD_TABLE, { binding: { kind: 'global' } }))).toEqual([
      `group-colors:${OLD_TABLE}`,
    ]);
  });

  it('Specification 3.6: finds matches without table or game and results that break a rule', () => {
    expect(keysOf(withMatch(DUO_UNO, { gameId: UNKNOWN_GAME }))).toEqual([`match-ref:${DUO_UNO}`]);
    expect(keysOf(withMatch(DUO_UNO, { groupId: toGroupId(SKYJO) }))).toEqual([
      `match-ref:${DUO_UNO}`,
    ]);
    expect(keysOf(withMatch(DUO_UNO, { winnerIds: [CLARA] }))).toEqual([`match-result:${DUO_UNO}`]);
    expect(keysOf(withMatch(SKYJO_PAD, { winnerIds: [BEN] }))).toEqual([
      `match-result:${SKYJO_PAD}`,
    ]);
  });

  it('R9: marks an unknown edition as written by a newer version', () => {
    expect(integrityProblems(withMatch(DUO_CATAN, { edition: 'seafarers' }), TEST_CATALOG)).toEqual(
      [{ key: `match-result:${DUO_CATAN}`, isUnknownOption: true }],
    );
  });

  it('finds a match of a supported game with a table it cannot be played at', () => {
    const data = sampleUserData();
    const persons = ['b1', 'b2', 'b3', 'b4', 'b5'].map((suffix, index) =>
      aPerson({ id: personId(suffix), name: `Q${String(index)}` }),
    );
    const colors = ['red', 'blue', 'green', 'yellow', 'teal'] as const;
    const big = aGroup({
      id: toGroupId('00000000-0000-4000-8000-0000000000c9'),
      name: 'Fünf',
      members: persons.map((person, index) => ({
        personId: person.id,
        groupColor: colors[index] ?? 'red',
      })),
    });
    const [first] = persons;
    if (first === undefined) throw new Error('a person');
    expect(
      keysOf({
        ...data,
        persons: [...data.persons, ...persons],
        groups: [...data.groups, big],
        matches: [
          ...data.matches,
          aMatch({
            id: FIVE_CATAN,
            groupId: big.id,
            gameId: BUILT_IN_GAME_ID,
            edition: 'base',
            winnerIds: [first.id],
          }),
        ],
      }),
    ).toEqual([`match-players:${FIVE_CATAN}`]);
  });
});
