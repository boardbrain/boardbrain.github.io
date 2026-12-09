import { aCustomGame, aGroup, aPerson } from '@tests/support/masterDataFakes';
import { aMatch } from '@tests/support/resultFakes';
import {
  ANNA,
  BEN,
  CLARA,
  DUO,
  DUO_UNO,
  SKYJO,
  SKYJO_TABLE,
  sampleUserData,
  UNO,
} from '@tests/support/exchangeFakes';
import { describe, expect, it } from 'vitest';
import { toGameId, toGroupId, toMatchId, toPersonId } from '@/core/model';
import { importDetails, type ImportMappings, type UserData } from './index';

const EMPTY: UserData = { persons: [], groups: [], games: [], matches: [] };
const NONE: ImportMappings = { persons: [], groups: [], games: [] };
const LATER = '2026-12-06T18:00:00.000Z';

describe('US-EI-06 AK-3: what an import took over, record by record', () => {
  it('names new records with what a game counts and what a table plays', () => {
    const emil = toPersonId('00000000-0000-4000-8000-0000000000e1');
    const dice = toGameId('00000000-0000-4000-8000-0000000000e2');
    const table = toGroupId('00000000-0000-4000-8000-0000000000e3');
    const written: UserData = {
      ...EMPTY,
      persons: [aPerson({ id: emil, name: 'Emil' })],
      games: [
        aCustomGame({ id: dice, name: 'Würfeln', scoring: 'highest-wins' }),
        aCustomGame({ id: toGameId('00000000-0000-4000-8000-0000000000e4'), name: 'Mau' }),
      ],
      groups: [aGroup({ id: table, name: 'Würfelrunde', binding: { kind: 'game', gameId: dice } })],
    };

    const details = importDetails(sampleUserData(), written, NONE);

    expect(details.persons).toEqual([{ id: emil, name: 'Emil', change: 'new' }]);
    expect(details.games).toEqual([
      { id: '00000000-0000-4000-8000-0000000000e4', name: 'Mau', change: 'new' },
      { id: dice, name: 'Würfeln', change: 'new', scoring: 'highest-wins' },
    ]);
    expect(details.groups).toEqual([
      {
        id: table,
        name: 'Würfelrunde',
        change: 'new',
        binding: { kind: 'game', gameId: dice },
      },
    ]);
    expect(details.matchFields).toEqual({});
  });

  it('names what changed: the name before, the points, what a table plays', () => {
    const local = sampleUserData();
    const written: UserData = {
      ...EMPTY,
      persons: [aPerson({ id: BEN, name: 'Benjamin', updatedAt: LATER })],
      games: [aCustomGame({ id: UNO, name: 'Uno', scoring: 'highest-wins', updatedAt: LATER })],
      groups: [
        aGroup({
          id: SKYJO_TABLE,
          name: 'Skyjo-Runde',
          binding: { kind: 'global' },
          members: [
            { personId: BEN, groupColor: 'green' },
            { personId: CLARA, groupColor: 'teal' },
          ],
          updatedAt: LATER,
        }),
      ],
    };

    const details = importDetails(local, written, NONE);

    expect(details.persons).toEqual([
      { id: BEN, name: 'Benjamin', change: 'changed', otherName: 'Ben', fields: ['name'] },
    ]);
    expect(details.games).toEqual([
      { id: UNO, name: 'Uno', change: 'changed', fields: ['scoring'], scoring: 'highest-wins' },
    ]);
    expect(details.groups).toEqual([
      {
        id: SKYJO_TABLE,
        name: 'Skyjo-Runde',
        change: 'changed',
        fields: ['binding'],
        binding: { kind: 'global' },
      },
    ]);
  });

  it('a game that counts no points from now on names no points', () => {
    const written: UserData = {
      ...EMPTY,
      games: [aCustomGame({ id: SKYJO, name: 'Skyjo', updatedAt: LATER })],
    };

    expect(importDetails(sampleUserData(), written, NONE).games).toEqual([
      { id: SKYJO, name: 'Skyjo', change: 'changed', fields: ['scoring'] },
    ]);
  });

  it('a record written unchanged is not named', () => {
    const local = sampleUserData();
    const written: UserData = { ...EMPTY, persons: local.persons.map((p) => ({ ...p })) };

    expect(importDetails(local, written, NONE).persons).toEqual([]);
  });

  it('names records of the file assigned to mine only under another name, after the rest', () => {
    const emil = toPersonId('00000000-0000-4000-8000-0000000000e1');
    const written: UserData = { ...EMPTY, persons: [aPerson({ id: emil, name: 'Emil' })] };

    const details = importDetails(sampleUserData(), written, {
      persons: [
        { to: ANNA, name: 'Anna B.' },
        { to: BEN, name: 'Ben' },
      ],
      groups: [{ to: DUO, name: 'Zu zweit' }],
      games: [],
    });

    expect(details.persons).toEqual([
      { id: emil, name: 'Emil', change: 'new' },
      { id: ANNA, name: 'Anna', change: 'mapped', otherName: 'Anna B.' },
    ]);
    expect(details.groups).toEqual([
      { id: DUO, name: 'Anna & Ben', change: 'mapped', otherName: 'Zu zweit' },
    ]);
  });

  it('a game of mine that takes the points of the file is named once, as changed (E-84)', () => {
    const written: UserData = {
      ...EMPTY,
      games: [aCustomGame({ id: UNO, name: 'Uno', scoring: 'lowest-wins', updatedAt: LATER })],
    };

    const details = importDetails(sampleUserData(), written, {
      ...NONE,
      games: [{ to: UNO, name: 'UNO' }],
    });

    expect(details.games).toEqual([
      { id: UNO, name: 'Uno', change: 'changed', fields: ['scoring'], scoring: 'lowest-wins' },
    ]);
  });

  it('names the fields of each changed match, a new match none', () => {
    const local = sampleUserData();
    const mine = local.matches.find((match) => match.id === DUO_UNO);
    if (mine === undefined) throw new Error('a match');
    const written: UserData = {
      ...EMPTY,
      matches: [
        { ...mine, winnerIds: [BEN], notes: 'Sehr knapp', updatedAt: LATER },
        aMatch({ id: toMatchId('00000000-0000-4000-8000-0000000000e5'), groupId: DUO }),
      ],
    };

    expect(importDetails(local, written, NONE).matchFields).toEqual({
      [DUO_UNO]: ['notes', 'winnerIds'],
    });
  });
});
