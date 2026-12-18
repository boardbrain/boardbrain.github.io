import {
  ANNA,
  BEN,
  BUILT_IN_GAME_ID,
  BUILT_IN_GAME_IDS,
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
  UNO,
  sampleUserData,
} from '@tests/support/exchangeFakes';
import { describe, expect, it } from 'vitest';
import { toGameId, toGroupId, toMatchId } from '@/core/model';
import type { Result } from '@/core/shared';
import {
  buildFullBackup,
  buildPartialExport,
  buildSnapshotContent,
  readExportFile,
  type DataOnlyFile,
  type ExportContext,
  type PartialScope,
  type UserData,
} from './index';
import { DEFAULT_SETTINGS } from '@/core/settings';

const CONTEXT: ExportContext = { appVersion: '0.4.0', exportedAt: '2026-12-03T20:15:00.000Z' };

function ids(data: UserData): Record<keyof UserData, string[]> {
  return {
    persons: data.persons.map((person) => person.id).toSorted(),
    groups: data.groups.map((group) => group.id).toSorted(),
    games: data.games.map((game) => game.id).toSorted(),
    matches: data.matches.map((match) => match.id).toSorted(),
  };
}

function partial(scope: PartialScope): Result<DataOnlyFile, 'scope-not-found'> {
  return buildPartialExport(sampleUserData(), scope, CONTEXT, BUILT_IN_GAME_IDS);
}

function exported(scope: PartialScope): DataOnlyFile {
  const file = partial(scope);
  if (!file.ok) {
    throw new Error(`the scope ${scope.type} exists`);
  }
  return file.value;
}

describe('US-EI-01 full backup', () => {
  it('AK-1: contains every record, the settings, the state of reminders and the format version', () => {
    const data = sampleUserData();
    const file = buildFullBackup(
      data,
      CONTEXT,
      { lastFullBackupAt: '2026-11-01T10:00:00.000Z' },
      DEFAULT_SETTINGS,
    );

    expect(file).toMatchObject({
      format: 'boardbrain-export',
      formatVersion: 1,
      appVersion: '0.4.0',
      exportedAt: CONTEXT.exportedAt,
      scope: { type: 'full' },
      settings: DEFAULT_SETTINGS,
      appState: { lastFullBackupAt: '2026-11-01T10:00:00.000Z' },
    });
    expect(ids(file.data)).toEqual(ids(data));
    expect(file.data.matches).toEqual(expect.arrayContaining([...data.matches]));
  });

  it('AK-2: holds only user data, never snapshots or a running match', () => {
    const file = buildFullBackup(sampleUserData(), CONTEXT, {}, DEFAULT_SETTINGS);

    expect(Object.keys(file).toSorted()).toEqual(
      [
        'appState',
        'appVersion',
        'data',
        'exportedAt',
        'format',
        'formatVersion',
        'scope',
        'settings',
      ].toSorted(),
    );
    expect(Object.keys(file.data).toSorted()).toEqual(['games', 'groups', 'matches', 'persons']);
  });

  it('orders persons, tables and games by name and matches oldest first', () => {
    const file = buildFullBackup(sampleUserData(), CONTEXT, {}, DEFAULT_SETTINGS);

    expect(file.data.persons.map((person) => person.name)).toEqual([
      'Anna',
      'Ben',
      'Clara',
      'David',
    ]);
    expect(file.data.groups.map((group) => group.name)).toEqual([
      'Alte Runde',
      'Anna & Ben',
      'Skyjo-Runde',
    ]);
    expect(file.data.games.map((game) => game.name)).toEqual(['Quiz', 'Skyjo', 'Uno']);
    expect(file.data.matches.map((match) => match.id)).toEqual([
      OLD_UNO,
      SKYJO_PAD,
      DUO_CATAN,
      DUO_UNO,
    ]);
  });

  it('is read back unchanged (NFA-DH-04)', () => {
    const file = buildFullBackup(
      sampleUserData(),
      CONTEXT,
      {
        reminderSnoozedUntil: CONTEXT.exportedAt,
      },
      DEFAULT_SETTINGS,
    );

    expect(
      readExportFile(JSON.parse(JSON.stringify(file)), { builtInGameIds: BUILT_IN_GAME_IDS }),
    ).toEqual({
      ok: true,
      value: file,
    });
  });
});

describe('US-DS-01 AK-4 content of a snapshot', () => {
  it('holds all user data but no settings and no state of reminders', () => {
    const data = sampleUserData();
    const file = buildSnapshotContent(data, CONTEXT);

    expect(file.scope).toEqual({ type: 'snapshot' });
    expect(ids(file.data)).toEqual(ids(data));
    expect(file).not.toHaveProperty('settings');
    expect(file).not.toHaveProperty('appState');
  });
});

describe('US-EI-02 partial export', () => {
  it('AK-1, AK-2: tables come with all their matches, their persons and the games they need', () => {
    const file = exported({ type: 'groups', ids: [SKYJO_TABLE, OLD_TABLE] });

    expect(ids(file.data)).toEqual({
      persons: [BEN, CLARA, DAVID].toSorted(),
      groups: [SKYJO_TABLE, OLD_TABLE].toSorted(),
      games: [UNO, SKYJO].toSorted(),
      matches: [SKYJO_PAD, OLD_UNO].toSorted(),
    });
    expect(file.scope).toEqual({ type: 'groups', ids: [SKYJO_TABLE, OLD_TABLE] });
  });

  it('AK-2: a table bound to a game takes the game along even without matches', () => {
    const data = { ...sampleUserData(), matches: [] };
    const file = buildPartialExport(
      data,
      { type: 'groups', ids: [SKYJO_TABLE] },
      CONTEXT,
      BUILT_IN_GAME_IDS,
    );

    expect(file.ok && ids(file.value.data).games).toEqual([SKYJO]);
  });

  it('AK-1, AK-2: games come with their matches across all tables and the tables and persons of them', () => {
    const file = exported({ type: 'games', ids: [UNO] });

    expect(ids(file.data)).toEqual({
      persons: [ANNA, BEN, CLARA, DAVID].toSorted(),
      groups: [DUO, OLD_TABLE].toSorted(),
      games: [UNO],
      matches: [DUO_UNO, OLD_UNO].toSorted(),
    });
  });

  it('never exports Catan: its matches refer to the id in the code (Architecture 8.1)', () => {
    const file = exported({ type: 'games', ids: [BUILT_IN_GAME_ID] });

    expect(ids(file.data)).toEqual({
      persons: [ANNA, BEN].toSorted(),
      groups: [DUO],
      games: [],
      matches: [DUO_CATAN],
    });
  });

  it('exports a chosen game without matches', () => {
    expect(ids(exported({ type: 'games', ids: [QUIZ] }).data)).toEqual({
      persons: [],
      groups: [],
      games: [QUIZ],
      matches: [],
    });
  });

  it('AK-1, AK-2: selected matches of one table come with the table, its persons and their games', () => {
    const file = exported({ type: 'matches', groupId: DUO, ids: [DUO_CATAN] });

    expect(ids(file.data)).toEqual({
      persons: [ANNA, BEN].toSorted(),
      groups: [DUO],
      games: [],
      matches: [DUO_CATAN],
    });
  });

  it('AK-4: holds no settings and no state of reminders', () => {
    const file = exported({ type: 'groups', ids: [DUO] });

    expect(file).not.toHaveProperty('settings');
    expect(file).not.toHaveProperty('appState');
  });

  it.each<[string, PartialScope]>([
    [
      'an unknown table',
      { type: 'groups', ids: [DUO, toGroupId('00000000-0000-4000-8000-0000000000cf')] },
    ],
    [
      'an unknown game',
      { type: 'games', ids: [UNO, toGameId('00000000-0000-4000-8000-0000000000bf')] },
    ],
    [
      'an unknown match',
      { type: 'matches', groupId: DUO, ids: [toMatchId('00000000-0000-4000-8000-0000000000df')] },
    ],
    ['a match of another table', { type: 'matches', groupId: DUO, ids: [DUO_UNO, SKYJO_PAD] }],
    [
      'an unknown table of matches',
      {
        type: 'matches',
        groupId: toGroupId('00000000-0000-4000-8000-0000000000cf'),
        ids: [DUO_UNO],
      },
    ],
  ])('rejects %s, e.g. after a change in another window', (_, scope) => {
    expect(partial(scope)).toEqual({ ok: false, error: 'scope-not-found' });
  });

  it('names at least one record', () => {
    expect(() => partial({ type: 'groups', ids: [] })).toThrow();
  });

  it('is read back unchanged', () => {
    const file = exported({ type: 'matches', groupId: SKYJO_TABLE, ids: [SKYJO_PAD] });

    expect(
      readExportFile(JSON.parse(JSON.stringify(file)), { builtInGameIds: BUILT_IN_GAME_IDS }),
    ).toEqual({
      ok: true,
      value: file,
    });
  });
});
