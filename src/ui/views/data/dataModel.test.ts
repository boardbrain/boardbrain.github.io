import { aCustomGame, aGroup, aPerson } from '@tests/support/masterDataFakes';
import { aMatch } from '@tests/support/resultFakes';
import { describe, expect, it } from 'vitest';
import {
  parseLocalDate,
  toGameId,
  toGroupId,
  toMatchId,
  type GroupId,
  type LocalDate,
  type Match,
} from '@/core/model';
import { CATAN_GAME_ID } from '@/games/catan';
import {
  backupWhen,
  countText,
  daysText,
  gameChoices,
  gameFilterOptions,
  groupChoices,
  lastEnteredRow,
  markedText,
  sinceBackup,
  tableChoices,
} from './dataModel';

function day(text: string): LocalDate {
  const parsed = parseLocalDate(text);
  if (!parsed.ok) throw new Error(text);
  return parsed.value;
}

const TODAY = day('2026-12-03');
const EVENING = aGroup({ id: toGroupId('00000000-0000-4000-8000-0000000000c1'), name: 'Abend' });
const FAMILY = aGroup({ id: toGroupId('00000000-0000-4000-8000-0000000000c2'), name: 'Familie' });
const EMPTY = aGroup({ id: toGroupId('00000000-0000-4000-8000-0000000000c3'), name: 'Leer' });
const OLD = aGroup({
  id: toGroupId('00000000-0000-4000-8000-0000000000c4'),
  name: 'Alt',
  archived: true,
});
const UNO = aCustomGame({ id: toGameId('00000000-0000-4000-8000-0000000000b1'), name: 'Uno' });
const SKYJO = aCustomGame({ id: toGameId('00000000-0000-4000-8000-0000000000b2'), name: 'Skyjo' });
const QUIZ = aCustomGame({
  id: toGameId('00000000-0000-4000-8000-0000000000b3'),
  name: 'Quiz',
  archived: true,
});

let next = 0;
function played(groupId: GroupId, date: string, time: string, fields: Partial<Match> = {}): Match {
  next += 1;
  return aMatch({
    id: toMatchId(`00000000-0000-4000-8000-${String(next).padStart(12, '0')}`),
    groupId,
    date: day(date),
    recordedAt: `${date}T${time}:00.000Z`,
    updatedAt: `${date}T${time}:00.000Z`,
    ...fields,
  });
}

// A moment at the place of the device, so the tests hold in every time zone.
function local(year: number, month: number, date: number, hours: number, minutes: number): Date {
  return new Date(year, month - 1, date, hours, minutes);
}

describe('design I4-B counts', () => {
  it('names one and many', () => {
    expect(countText('partien', 1)).toBe('1 Partie');
    expect(countText('tische', 3)).toBe('3 Tische');
    expect(countText('spiele', 1)).toBe('1 Spiel');
    expect(countText('personen', 12)).toBe('12 Personen');
  });

  it('S5: names only the noun on a button without a mark', () => {
    expect(markedText('partien', 0)).toBe('Partien');
    expect(markedText('tische', 2)).toBe('2 Tische');
    expect(markedText('spiele', 0)).toBe('Spiele');
  });
});

describe('US-EI-01 AK-5 the last backup (design I4-B V2)', () => {
  const now = local(2026, 12, 3, 20, 0);

  it('warns that there was none', () => {
    expect(backupWhen(undefined, now)).toEqual({ text: 'noch nie', isNever: true });
  });

  it('R1: shows "gerade eben" right after an export', () => {
    const at = new Date(now.getTime() - 30_000).toISOString();

    expect(backupWhen(at, now)).toEqual({ text: 'gerade eben', isNever: false });
  });

  it('names day and time at the place of the device', () => {
    expect(backupWhen(local(2026, 12, 3, 18, 30).toISOString(), now).text).toBe('heute, 18:30');
    expect(backupWhen(local(2026, 12, 2, 9, 5).toISOString(), now).text).toBe('gestern, 09:05');
    expect(backupWhen(local(2026, 11, 27, 21, 14).toISOString(), now).text).toBe(
      'Fr, 27.11., 21:14',
    );
  });

  it('counts what was added and what was changed since, in one short line', () => {
    const backup = '2026-12-01T20:00:00.000Z';
    const after = '2026-12-02T10:00:00.000Z';
    const matches = [
      played(EVENING.id, '2026-12-01', '19:00'),
      played(EVENING.id, '2026-12-02', '19:00'),
      played(EVENING.id, '2026-12-02', '20:00'),
    ];
    const none = { matches: [], persons: [], groups: [], customGames: [] };
    const state = { lastFullBackupAt: backup };

    expect(sinceBackup({}, { ...none, matches })).toBeNull();
    expect(sinceBackup(state, { ...none, matches })?.text).toBe('2 neu');
    expect(sinceBackup(state, { ...none, matches: matches.slice(0, 1) })).toEqual({
      text: 'keine Änderungen',
      isQuiet: true,
    });
    // New: two results and a person. Changed: an older result, an older person, a table.
    expect(
      sinceBackup(state, {
        matches: [...matches, played(EVENING.id, '2026-11-30', '19:00', { updatedAt: after })],
        persons: [
          aPerson({ createdAt: after, updatedAt: after }),
          aPerson({ createdAt: backup, updatedAt: after }),
          aPerson({ createdAt: backup, updatedAt: backup }),
        ],
        groups: [{ ...EVENING, createdAt: backup, updatedAt: after }],
        customGames: [{ ...UNO, createdAt: backup, updatedAt: backup }],
      }),
    ).toEqual({ text: '3 neu · 3 geändert', isQuiet: false });
    expect(
      sinceBackup(state, { ...none, persons: [aPerson({ createdAt: backup, updatedAt: after })] })
        ?.text,
    ).toBe('1 geändert');
  });

  it('says that data changed when only something was deleted', () => {
    expect(
      sinceBackup(
        {
          lastFullBackupAt: '2026-12-01T20:00:00.000Z',
          lastUserDataChangeAt: '2026-12-02T10:00:00.000Z',
        },
        { matches: [], persons: [], groups: [], customGames: [] },
      ),
    ).toEqual({ text: 'Daten geändert', isQuiet: false });
  });
});

describe('US-EI-02 AK-5 the row "Zuletzt eingetragen"', () => {
  it('names table, count and day of the matches', () => {
    const matches = [
      played(FAMILY.id, '2026-12-01', '18:00'),
      played(EVENING.id, '2026-12-02', '20:00'),
      played(EVENING.id, '2026-12-03', '00:10'),
    ];

    const row = lastEnteredRow(matches, [EVENING, FAMILY], TODAY);

    expect(row?.groupId).toBe(EVENING.id);
    expect(row?.matchIds).toEqual([matches[1]?.id, matches[2]?.id]);
    expect(row?.note).toBe('Abend · 2 Partien · gestern');
  });

  it('is missing without matches', () => {
    expect(lastEnteredRow([], [EVENING], TODAY)).toBeNull();
  });

  it('names the span of days further apart', () => {
    const matches = [
      played(EVENING.id, '2026-11-26', '20:00', { recordedAt: '2026-12-03T17:05:00.000Z' }),
      played(EVENING.id, '2026-12-03', '16:00'),
    ];

    expect(daysText(matches, TODAY)).toBe('26.11.–03.12.');
    expect(daysText([], TODAY)).toBe('');
  });
});

describe('design I4-B choosing a table for single matches', () => {
  it('puts the table played last first, then empty and archived ones', () => {
    const matches = [
      played(FAMILY.id, '2026-11-29', '19:00'),
      played(EVENING.id, '2026-12-02', '19:00'),
      played(EVENING.id, '2026-12-01', '19:00'),
      played(OLD.id, '2026-12-03', '19:00'),
    ];

    const rows = tableChoices([OLD, EVENING, FAMILY, EMPTY], matches, TODAY);

    expect(rows.map((row) => row.group.name)).toEqual(['Abend', 'Familie', 'Leer', 'Alt']);
    expect(rows.map((row) => row.note)).toEqual([
      'zuletzt gestern · 2 Partien',
      'zuletzt So, 29.11. · 1 Partie',
      'noch keine Partien',
      'zuletzt heute · 1 Partie',
    ]);
    expect(rows.map((row) => [row.isEmpty, row.isArchived])).toEqual([
      [false, false],
      [false, false],
      [true, false],
      [false, true],
    ]);
  });
});

describe('US-EI-02 AK-1 tables and games to mark (design I4-B H3)', () => {
  it('lists tables with persons and matches, archived ones at the end', () => {
    const rows = groupChoices([OLD, EVENING], [played(EVENING.id, '2026-12-02', '19:00')]);

    expect(rows.map((row) => [row.name, row.note, row.isArchived])).toEqual([
      ['Abend', '2 Personen · 1 Partie', false],
      ['Alt', 'archiviert · 2 Personen · keine Partien', true],
    ]);
  });

  it('lists custom games and Catan only with matches', () => {
    const uno = played(EVENING.id, '2026-12-02', '19:00', { gameId: UNO.id });
    const unoFamily = played(FAMILY.id, '2026-12-02', '19:00', { gameId: UNO.id });

    expect(gameChoices([QUIZ, SKYJO, UNO], [uno, unoFamily]).map((row) => row.name)).toEqual([
      'Skyjo',
      'Uno',
      'Quiz',
    ]);

    const catan = played(EVENING.id, '2026-12-02', '20:00', { gameId: CATAN_GAME_ID });
    const rows = gameChoices([QUIZ, SKYJO, UNO], [uno, unoFamily, catan]);

    expect(rows.map((row) => [row.name, row.note])).toEqual([
      ['Catan', '1 Partie · an einem Tisch'],
      ['Skyjo', 'keine Partien'],
      ['Uno', '2 Partien · an 2 Tischen'],
      ['Quiz', 'archiviert · keine Partien'],
    ]);
  });
});

describe('design I4-B P1 game filter on the matches of a table', () => {
  const nameOf = (gameId: string): string => (gameId === UNO.id ? 'Uno' : 'Skyjo');

  it('has no filter with one game', () => {
    expect(gameFilterOptions([played(EVENING.id, '2026-12-02', '19:00')], nameOf)).toEqual([]);
  });

  it('offers all games and every game, the most played first', () => {
    const matches = [
      played(EVENING.id, '2026-12-02', '19:00', { gameId: SKYJO.id }),
      played(EVENING.id, '2026-12-02', '20:00', { gameId: UNO.id }),
      played(EVENING.id, '2026-12-02', '21:00', { gameId: UNO.id }),
    ];

    expect(gameFilterOptions(matches, nameOf)).toEqual([
      { key: 'all', label: 'Alle', note: '3' },
      { key: UNO.id, label: 'Uno', note: '2' },
      { key: SKYJO.id, label: 'Skyjo', note: '1' },
    ]);
  });
});
