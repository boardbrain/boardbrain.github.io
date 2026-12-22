import {
  ANNA,
  BUILT_IN_GAME_IDS,
  CLARA,
  DUO,
  SKYJO,
  sampleUserData,
} from '@tests/support/exchangeFakes';
import type * as v from 'valibot';
import { object as vObject, safeParse } from 'valibot';
import { describe, expect, expectTypeOf, it } from 'vitest';
import type { CustomGame, Group, Match, Person } from '@/core/model';
import { buildFullBackup, buildSnapshotContent, readExportFile, type FormatChain } from './index';
import type { CUSTOM_GAME_SCHEMA, GROUP_SCHEMA, MATCH_SCHEMA, PERSON_SCHEMA } from './schema';
import { DEFAULT_SETTINGS } from '@/core/settings';

const CONTEXT = { appVersion: '0.4.0', exportedAt: '2026-12-03T20:15:00.000Z' };
const READ = { builtInGameIds: BUILT_IN_GAME_IDS };

type Json = Record<string, unknown>;

// A file as JSON.parse returns it, to change it like a damaged or manipulated file.
function snapshotJson(): Json {
  const parsed: unknown = JSON.parse(
    JSON.stringify(buildSnapshotContent(sampleUserData(), CONTEXT)),
  );
  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('a file is an object');
  }
  return { ...parsed };
}

function fullJson(): Json {
  const parsed: unknown = JSON.parse(
    JSON.stringify(buildFullBackup(sampleUserData(), CONTEXT, {}, DEFAULT_SETTINGS)),
  );
  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('a file is an object');
  }
  return { ...parsed };
}

// Replaces fields of a record of `kind` in the data of a snapshot; the first match is the oldest,
// at the table of Clara and David.
function withRecord(
  kind: 'persons' | 'groups' | 'games' | 'matches',
  change: Json,
  index = 0,
): Json {
  const file = buildSnapshotContent(sampleUserData(), CONTEXT);
  const records: Json[] = file.data[kind].map((record) => ({ ...record }));
  records[index] = { ...records[index], ...change };
  return { ...snapshotJson(), data: { ...file.data, [kind]: records } };
}

describe('Architecture 8.2 schema fits the model', () => {
  it('has exactly the fields of the entities', () => {
    expectTypeOf<keyof v.InferOutput<typeof PERSON_SCHEMA>>().toEqualTypeOf<keyof Person>();
    expectTypeOf<keyof v.InferOutput<typeof CUSTOM_GAME_SCHEMA>>().toEqualTypeOf<
      keyof CustomGame
    >();
    expectTypeOf<keyof v.InferOutput<typeof GROUP_SCHEMA>>().toEqualTypeOf<keyof Group>();
    expectTypeOf<keyof v.InferOutput<typeof MATCH_SCHEMA>>().toEqualTypeOf<keyof Match>();
  });
});

describe('US-EI-03 AK-4, AK-10 reading an export file', () => {
  it('reads a file of the current version', () => {
    expect(readExportFile(fullJson(), READ).ok).toBe(true);
  });

  it.each([
    ['no object', 'boardbrain'],
    ['null', null],
    ['a list', []],
    ['another JSON file', { name: 'package', version: '1.0.0' }],
    ['another marker', { ...snapshotJson(), format: 'other-export' }],
  ])('rejects %s as no export file', (_, raw) => {
    expect(readExportFile(raw, READ)).toEqual({ ok: false, error: 'not-an-export' });
  });

  it('AK-4: rejects a newer format version, so the app asks for an update', () => {
    expect(readExportFile({ ...snapshotJson(), formatVersion: 2 }, READ)).toEqual({
      ok: false,
      error: 'format-newer',
    });
  });

  it.each([
    ['without a format version', { formatVersion: undefined }],
    ['a format version 0', { formatVersion: 0 }],
    ['a broken format version', { formatVersion: 1.5 }],
    ['a format version as text', { formatVersion: '1' }],
    ['without data', { data: undefined }],
    ['an unknown scope', { scope: { type: 'everything' } }],
    ['an empty partial scope', { scope: { type: 'groups', ids: [] } }],
    ['settings in a snapshot', { settings: {} }],
    ['an unknown field', { comment: 'hand-written' }],
    ['a broken export time', { exportedAt: 'yesterday' }],
  ])('AK-10: rejects a file with %s', (_, change) => {
    expect(readExportFile({ ...snapshotJson(), ...change }, READ)).toEqual({
      ok: false,
      error: 'file-invalid',
    });
  });

  it('AK-10: rejects a full backup without settings', () => {
    expect(readExportFile({ ...fullJson(), settings: undefined }, READ)).toEqual({
      ok: false,
      error: 'file-invalid',
    });
  });

  it.each<[string, 'persons' | 'groups' | 'games' | 'matches', Json]>([
    ['a person without a name', 'persons', { name: '' }],
    ['a person id that is no UUID', 'persons', { id: 'anna' }],
    ['a person with an unknown field', 'persons', { nickname: 'Anni' }],
    ['a game with an unknown scoring', 'games', { scoring: 'random' }],
    ['a table with one member', 'groups', { members: [{ personId: ANNA, groupColor: 'red' }] }],
    [
      'a table with an unknown colour',
      'groups',
      {
        members: [
          { personId: ANNA, groupColor: 'gold' },
          { personId: CLARA, groupColor: 'red' },
        ],
      },
    ],
    ['a match on a day that does not exist', 'matches', { date: '2026-02-30' }],
    ['a match at a broken time', 'matches', { time: '25:00' }],
    ['a match without winners', 'matches', { winnerIds: [] }],
    ['points as text', 'matches', { scores: { [ANNA]: '8' } }],
    ['points of someone without a UUID', 'matches', { scores: { anna: 8 } }],
    ['a duration of zero minutes', 'matches', { durationMinutes: 0 }],
    ['an empty optional field', 'matches', { notes: null }],
  ])('AK-10: rejects a file with %s', (_, kind, change) => {
    expect(readExportFile(withRecord(kind, change), READ)).toEqual({
      ok: false,
      error: 'file-invalid',
    });
  });

  it.each<[string, 'persons' | 'groups' | 'games' | 'matches', Json, number?]>([
    ['two persons with the same id', 'persons', { id: ANNA }, 1],
    ['a member without the person', 'persons', { id: '00000000-0000-4000-8000-0000000000af' }],
    [
      'a member twice in one table',
      'groups',
      {
        members: [
          { personId: ANNA, groupColor: 'red' },
          { personId: ANNA, groupColor: 'blue' },
        ],
      },
    ],
    [
      'a binding to a game not in the file',
      'groups',
      { binding: { kind: 'game', gameId: '00000000-0000-4000-8000-0000000000bf' } },
      1,
    ],
    [
      'a match of a table not in the file',
      'matches',
      { groupId: '00000000-0000-4000-8000-0000000000cf' },
    ],
    [
      'a match of a game not in the file',
      'matches',
      { gameId: '00000000-0000-4000-8000-0000000000bf' },
    ],
    ['a winner who is no member', 'matches', { winnerIds: [ANNA] }],
    ['points of someone who is no member', 'matches', { scores: { [ANNA]: 3 } }],
    ['a round of someone who is no member', 'matches', { rounds: [{ [ANNA]: 3 }] }],
  ])('AK-10: rejects a file with %s', (_, kind, change, index) => {
    expect(readExportFile(withRecord(kind, change, index), READ)).toEqual({
      ok: false,
      error: 'file-invalid',
    });
  });

  it('accepts matches of a supported game without a record in the file (Architecture 8.1)', () => {
    expect(readExportFile(snapshotJson(), READ).ok).toBe(true);
    expect(readExportFile(snapshotJson(), { builtInGameIds: new Set() })).toEqual({
      ok: false,
      error: 'file-invalid',
    });
  });

  it('ignores unknown fields of the settings and the state of reminders (I6 adds settings)', () => {
    const file = {
      ...fullJson(),
      settings: { soundEnabled: true },
      appState: { reminderSnoozedUntil: CONTEXT.exportedAt, hints: { install: true } },
    };

    expect(readExportFile(file, READ)).toMatchObject({
      ok: true,
      value: { settings: {}, appState: { reminderSnoozedUntil: CONTEXT.exportedAt } },
    });
  });

  it('FA-EI-09: reads the settings of a full backup', () => {
    const settings = {
      theme: 'glass',
      accent: null,
      showsPattern: true,
      hidesCatan: true,
      keepsScreenOn: false,
      friendlyStatistics: true,
    };

    expect(readExportFile({ ...fullJson(), settings }, READ)).toMatchObject({
      ok: true,
      value: { settings },
    });
  });

  it('Architecture 8.2: leaves out settings with values of a newer version instead of rejecting the backup', () => {
    const file = {
      ...fullJson(),
      settings: { theme: 'neon', accent: 'indigo', hidesCatan: 'yes', keepsScreenOn: true },
    };

    expect(readExportFile(file, READ)).toMatchObject({
      ok: true,
      value: { settings: { keepsScreenOn: true } },
    });
  });

  it('reads a full backup of a version before I6 without settings', () => {
    expect(readExportFile({ ...fullJson(), settings: {} }, READ)).toMatchObject({
      ok: true,
      value: { settings: {} },
    });
  });

  it('FA-EI-09: a full backup with settings passes the check of 0.5.0 (frozen copy)', () => {
    // Release 0.5.0 checks the settings of a full backup with this schema only; everything else
    // of format 1 is unchanged. A once-off check with the code of the tag v0.5.0 confirmed it.
    const settingsOf050 = vObject({});
    const backup: unknown = JSON.parse(
      JSON.stringify(
        buildFullBackup(sampleUserData(), CONTEXT, {}, { ...DEFAULT_SETTINGS, hidesCatan: true }),
      ),
    );
    const read = readExportFile(backup, READ);

    expect(read.ok && read.value.scope.type).toBe('full');
    expect(
      safeParse(
        settingsOf050,
        typeof backup === 'object' && backup !== null && 'settings' in backup
          ? backup.settings
          : null,
      ).success,
    ).toBe(true);
  });

  it('reads the binding of a table to a game in the file', () => {
    const file = readExportFile(snapshotJson(), READ);

    expect(file.ok && file.value.data.groups.map((group) => group.binding)).toContainEqual({
      kind: 'game',
      gameId: SKYJO,
    });
  });
});

describe('NFA-DH-04 migration chain', () => {
  // A chain one version ahead: version 1 is the older format, its step renames a field.
  const chain: FormatChain = {
    currentVersion: 2,
    migrations: {
      1: (file) => ({
        ...file,
        formatVersion: 2,
        appVersion: `migrated ${String(file.appVersion)}`,
      }),
    },
  };

  it('brings an older format version step by step to the current one', () => {
    const file = readExportFile(snapshotJson(), READ, chain);

    expect(file).toMatchObject({
      ok: true,
      value: { formatVersion: 2, appVersion: 'migrated 0.4.0' },
    });
  });

  it('checks the result of the chain completely', () => {
    const broken: FormatChain = {
      ...chain,
      migrations: { 1: () => ({ format: 'boardbrain-export' }) },
    };

    expect(readExportFile(snapshotJson(), READ, broken)).toEqual({
      ok: false,
      error: 'file-invalid',
    });
  });

  it('rejects a step that returns no object', () => {
    const broken: FormatChain = {
      currentVersion: 3,
      migrations: { 1: () => 'nothing', 2: (file) => file },
    };

    expect(readExportFile(snapshotJson(), READ, broken)).toEqual({
      ok: false,
      error: 'file-invalid',
    });
  });

  it('a missing step is a programming error', () => {
    expect(() =>
      readExportFile(snapshotJson(), READ, { currentVersion: 2, migrations: {} }),
    ).toThrow();
  });

  it('a step that forgets the format version is a programming error', () => {
    const forgetful: FormatChain = { currentVersion: 2, migrations: { 1: (file) => file } };

    expect(() => readExportFile(snapshotJson(), READ, forgetful)).toThrow();
  });

  it('keeps the table of the sample in a match (DUO)', () => {
    const file = readExportFile(snapshotJson(), READ, chain);

    expect(file.ok && file.value.data.matches.some((match) => match.groupId === DUO)).toBe(true);
  });
});
