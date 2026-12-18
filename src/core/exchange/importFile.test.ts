import {
  BUILT_IN_GAME_ID,
  DUO_CATAN,
  sampleUserData,
  TEST_CATALOG,
  UNO,
} from '@tests/support/exchangeFakes';
import { describe, expect, it } from 'vitest';
import { buildFullBackup, MAX_IMPORT_BYTES, parseImportText, type UserData } from './index';
import { DEFAULT_SETTINGS } from '@/core/settings';

const CONTEXT = { appVersion: '0.4.0', exportedAt: '2026-12-03T20:15:00.000Z' };

function textOf(data: UserData = sampleUserData()): string {
  return JSON.stringify(buildFullBackup(data, CONTEXT, {}, DEFAULT_SETTINGS), null, 2);
}

describe('US-EI-03 Import data: phase 1, reading the file', () => {
  it('reads a full backup', () => {
    const read = parseImportText(textOf(), TEST_CATALOG);
    expect(read.ok && read.value.data).toEqual(
      buildFullBackup(sampleUserData(), CONTEXT, {}, DEFAULT_SETTINGS).data,
    );
  });

  it('R10: reads a file with a byte order mark at the start', () => {
    const byteOrderMark = String.fromCodePoint(0xfeff);
    expect(parseImportText(`${byteOrderMark}${textOf()}`, TEST_CATALOG).ok).toBe(true);
  });

  it('AK-10: rejects text that is no JSON, e.g. another file', () => {
    expect(parseImportText('Hallo', TEST_CATALOG)).toEqual({ ok: false, error: 'not-an-export' });
    expect(parseImportText('', TEST_CATALOG)).toEqual({ ok: false, error: 'not-an-export' });
  });

  it('R10: rejects a text over the limit without parsing it', () => {
    expect(parseImportText(' '.repeat(MAX_IMPORT_BYTES + 1), TEST_CATALOG)).toEqual({
      ok: false,
      error: 'file-too-large',
    });
  });

  it('AK-10: rejects a file whose data break a rule of the app, completely', () => {
    const data = sampleUserData();
    const broken: UserData = {
      ...data,
      persons: data.persons.map((person, index) =>
        index === 1 ? { ...person, name: 'Anna' } : person,
      ),
    };
    expect(parseImportText(textOf(broken), TEST_CATALOG)).toEqual({
      ok: false,
      error: 'file-invalid',
    });
  });

  it('AK-10: rejects a custom game with the id of a supported game', () => {
    const data = sampleUserData();
    const broken: UserData = {
      ...data,
      games: data.games.map((game) => (game.id === UNO ? { ...game, id: BUILT_IN_GAME_ID } : game)),
      matches: data.matches.map((match) =>
        match.gameId === UNO ? { ...match, gameId: BUILT_IN_GAME_ID } : match,
      ),
    };
    expect(parseImportText(textOf(broken), TEST_CATALOG).ok).toBe(false);
  });

  it('AK-4, R9: asks to update the app for an edition it does not know', () => {
    const data = sampleUserData();
    const newer: UserData = {
      ...data,
      matches: data.matches.map((match) =>
        match.id === DUO_CATAN ? { ...match, edition: 'seafarers' } : match,
      ),
    };
    expect(parseImportText(textOf(newer), TEST_CATALOG)).toEqual({
      ok: false,
      error: 'format-newer',
    });
  });

  it('AK-4: passes the errors of reading the format on', () => {
    expect(
      parseImportText('{"format":"boardbrain-export","formatVersion":99}', TEST_CATALOG),
    ).toEqual({ ok: false, error: 'format-newer' });
    expect(parseImportText('{"a":1}', TEST_CATALOG)).toEqual({ ok: false, error: 'not-an-export' });
  });
});
