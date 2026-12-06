import {
  BUILT_IN_GAME_ID,
  CLARA,
  DAVID,
  DUO,
  DUO_CATAN,
  DUO_UNO,
  OLD_TABLE,
  OLD_UNO,
  QUIZ,
  SKYJO,
  SKYJO_PAD,
  SKYJO_TABLE,
  sampleUserData,
  UNO,
} from '@tests/support/exchangeFakes';
import { describe, expect, it } from 'vitest';
import { InvariantError } from '@/core/shared';
import { selectImportData, SELECT_ALL, type UserData } from './index';

function idsOf(data: UserData): Record<keyof UserData, string[]> {
  return {
    persons: data.persons.map((record) => record.id).sort(),
    groups: data.groups.map((record) => record.id).sort(),
    games: data.games.map((record) => record.id).sort(),
    matches: data.matches.map((record) => record.id).sort(),
  };
}

function select(
  groupIds: readonly string[],
  gameIds: readonly string[],
  matchIds: readonly string[],
): Record<keyof UserData, string[]> {
  const data = sampleUserData();
  return idsOf(
    selectImportData(data, {
      kind: 'some',
      groupIds: data.groups.filter((g) => groupIds.includes(g.id)).map((g) => g.id),
      gameIds: [
        ...data.games.filter((g) => gameIds.includes(g.id)).map((g) => g.id),
        ...(gameIds.includes(BUILT_IN_GAME_ID) ? [BUILT_IN_GAME_ID] : []),
      ],
      matchIds: data.matches.filter((m) => matchIds.includes(m.id)).map((m) => m.id),
    }),
  );
}

describe('US-EI-03 AK-11 (F6 of I4-E): choose what of a file to take over', () => {
  it('takes everything by default', () => {
    expect(selectImportData(sampleUserData(), SELECT_ALL)).toEqual(sampleUserData());
  });

  it('a table comes with all its matches, its persons and their games', () => {
    expect(select([DUO], [], [])).toEqual({
      persons: idsOf(sampleUserData()).persons.slice(0, 2),
      groups: [DUO],
      games: [UNO],
      matches: [DUO_UNO, DUO_CATAN].sort(),
    });
  });

  it('a game comes with all its matches across all tables, also without matches', () => {
    expect(select([], [UNO], [])).toMatchObject({
      groups: [DUO, OLD_TABLE].sort(),
      games: [UNO],
      matches: [DUO_UNO, OLD_UNO].sort(),
    });
    expect(select([], [QUIZ], [])).toEqual({ persons: [], groups: [], games: [QUIZ], matches: [] });
    expect(select([], [BUILT_IN_GAME_ID], [])).toMatchObject({ games: [], matches: [DUO_CATAN] });
  });

  it('a single match comes with its table, its persons and the game the table is bound to', () => {
    expect(select([], [], [SKYJO_PAD])).toEqual({
      persons: idsOf(sampleUserData()).persons.slice(1, 3),
      groups: [SKYJO_TABLE],
      games: [SKYJO],
      matches: [SKYJO_PAD],
    });
  });

  it('persons without a chosen table stay out', () => {
    expect(select([], [], [OLD_UNO]).persons).toEqual([CLARA, DAVID].sort());
  });

  it('an empty selection or one of records not in the file is a programming error', () => {
    const data = sampleUserData();
    expect(() =>
      selectImportData(data, { kind: 'some', groupIds: [], gameIds: [], matchIds: [] }),
    ).toThrow(InvariantError);
    const other: UserData = { ...data, groups: [] };
    expect(() =>
      selectImportData(other, { kind: 'some', groupIds: [DUO], gameIds: [], matchIds: [] }),
    ).toThrow(InvariantError);
    expect(() =>
      selectImportData(
        { ...data, matches: [] },
        { kind: 'some', groupIds: [], gameIds: [], matchIds: [DUO_UNO] },
      ),
    ).toThrow(InvariantError);
    expect(() =>
      selectImportData(
        { ...data, games: [], matches: [] },
        { kind: 'some', groupIds: [], gameIds: [UNO], matchIds: [] },
      ),
    ).toThrow(InvariantError);
  });
});
