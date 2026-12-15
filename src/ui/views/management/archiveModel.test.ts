import { aGroup, aPerson, TEST_NOW } from '@tests/support/masterDataFakes';
import { aStoredSession } from '@tests/support/sessionFakes';
import { describe, expect, it } from 'vitest';
import { toGameId, toGroupId } from '@/core/model';
import { createScorePad, DEFAULT_SCORE_PAD_SETTINGS } from '@/core/scorepad';
import type { CurrentScorePad, CurrentSession } from '@/infra/db/readHooks';
import {
  archivedNamed,
  archiveQuestion,
  deleteQuestion,
  gameLock,
  tableHref,
  tableLock,
} from './archiveModel';

const FRIDAY = aGroup({ id: toGroupId('00000000-0000-4000-8000-0000000000c1'), name: 'Freitag' });
const HOLIDAY = aGroup({
  id: toGroupId('00000000-0000-4000-8000-0000000000c2'),
  name: 'Urlaub',
  archived: true,
});
const DUO = aGroup({ id: toGroupId('00000000-0000-4000-8000-0000000000c3'), name: 'Duo' });
const SKYJO = toGameId('00000000-0000-4000-8000-0000000000b1');

const NO_SESSION: CurrentSession = { status: 'none' };
const NO_PAD: CurrentScorePad = { status: 'none' };

function padAt(groupId = FRIDAY.id, gameId = SKYJO): CurrentScorePad {
  return {
    status: 'active',
    pad: createScorePad({
      gameId,
      groupId,
      participants: FRIDAY.members.map((member) => member.personId),
      startedAt: TEST_NOW,
      settings: DEFAULT_SCORE_PAD_SETTINGS,
    }),
  };
}

describe('US-VW-01, US-VW-03, US-VW-04 questions before archiving (design I5-B D1)', () => {
  it('US-VW-03 AK-1: a table takes nothing new, its results stay', () => {
    expect(archiveQuestion({ kind: 'table', name: 'Freitag', matches: 3 })).toEqual({
      title: '„Freitag“ archivieren?',
      lines: ['Keine neuen Partien und Ergebnisse', 'Ergebnisse und Statistik bleiben'],
    });
  });

  it('US-VW-01 AK-4: a person plays on at her active tables', () => {
    const lines = (tables: (typeof FRIDAY)[]): readonly string[] =>
      archiveQuestion({ kind: 'person', name: 'Anna', tables }).lines;
    expect(lines([])).toEqual(['Für neue Tische nicht mehr wählbar', 'Ergebnisse bleiben']);
    expect(lines([HOLIDAY])).toEqual(['Für neue Tische nicht mehr wählbar', 'Ergebnisse bleiben']);
    expect(lines([FRIDAY, HOLIDAY])[1]).toBe('Spielt weiter an einem Tisch · Ergebnisse bleiben');
    expect(lines([FRIDAY, DUO])[1]).toBe('Spielt weiter an 2 Tischen · Ergebnisse bleiben');
  });

  it('US-VW-04 AK-4, AK-6: a game names the active tables that play nothing new', () => {
    const lines = (tables: (typeof FRIDAY)[]): readonly string[] =>
      archiveQuestion({ kind: 'game', name: 'Skyjo', results: 2, tables }).lines;
    expect(lines([])).toEqual(['Für neue Ergebnisse nicht mehr wählbar · Ergebnisse bleiben']);
    expect(lines([HOLIDAY])).toHaveLength(1);
    expect(lines([FRIDAY, HOLIDAY])[1]).toBe('Tisch „Freitag“ spielt danach nichts mehr');
    expect(lines([FRIDAY, DUO])[1]).toBe('Diese Tische spielen danach nichts mehr: Freitag, Duo');
  });
});

describe('US-VW-01, US-VW-03, US-VW-04 questions before deleting (design I5-B W1, T2)', () => {
  it('US-VW-03 AK-3: a table names its matches in the button and the snapshot', () => {
    const question = (matches: number): ReturnType<typeof deleteQuestion> =>
      deleteQuestion({ kind: 'table', name: 'Freitag', matches });
    expect(question(0)).toEqual({
      isPossible: true,
      title: '„Freitag“ löschen?',
      loss: null,
      lines: [
        'Noch keine Partien · Personen bleiben',
        'Zurückholbar über Sicherungspunkt „Vor Löschen“',
      ],
      confirm: 'Tisch löschen',
    });
    expect(question(1)).toMatchObject({
      loss: 'Auch 1 Partie geht verloren',
      lines: ['Personen bleiben', expect.any(String)],
      confirm: 'Tisch löschen',
    });
    expect(question(23)).toMatchObject({
      loss: 'Auch 23 Partien gehen verloren',
      lines: ['Personen bleiben', expect.any(String)],
      confirm: 'Tisch löschen',
    });
  });

  it('US-VW-01 AK-3: a person at no table can be deleted', () => {
    expect(deleteQuestion({ kind: 'person', name: 'Anna', tables: [] })).toEqual({
      isPossible: true,
      title: '„Anna“ löschen?',
      loss: null,
      lines: ['Sitzt an keinem Tisch', 'Zurückholbar über Sicherungspunkt „Vor Löschen“'],
      confirm: 'Person löschen',
    });
  });

  it('US-VW-01 AK-2: a person at a table, an archived one too, cannot, with links to them', () => {
    const question = deleteQuestion({ kind: 'person', name: 'Anna', tables: [FRIDAY, HOLIDAY] });
    expect(question).toEqual({
      isPossible: false,
      title: '„Anna“ lässt sich nicht löschen',
      lines: ['Sitzt an 2 Tischen, auch archivierten'],
      links: [
        { name: 'Freitag', href: tableHref(FRIDAY.id), isArchived: false },
        { name: 'Urlaub', href: tableHref(HOLIDAY.id), isArchived: true },
      ],
    });
    const line = (tables: (typeof FRIDAY)[]): string | undefined =>
      deleteQuestion({ kind: 'person', name: 'Anna', tables }).lines[0];
    expect(line([FRIDAY])).toBe('Sitzt an einem Tisch');
    expect(line([HOLIDAY])).toBe('Sitzt an einem archivierten Tisch');
    expect(line([FRIDAY, DUO])).toBe('Sitzt an 2 Tischen');
  });

  it('US-VW-04 AK-2: a game never played and bound to no table can be deleted', () => {
    expect(deleteQuestion({ kind: 'game', name: 'Skyjo', results: 0, tables: [] })).toEqual({
      isPossible: true,
      title: '„Skyjo“ löschen?',
      loss: null,
      lines: [
        'Noch nie gespielt, an keinem Tisch',
        'Zurückholbar über Sicherungspunkt „Vor Löschen“',
      ],
      confirm: 'Spiel löschen',
    });
  });

  it('US-VW-04 AK-3, AK-6: a game with results or bound tables cannot', () => {
    expect(deleteQuestion({ kind: 'game', name: 'Skyjo', results: 1, tables: [] })).toEqual({
      isPossible: false,
      title: '„Skyjo“ lässt sich nicht löschen',
      lines: ['Hat 1 Ergebnis'],
      links: [],
    });
    expect(
      deleteQuestion({ kind: 'game', name: 'Skyjo', results: 4, tables: [FRIDAY, HOLIDAY] }),
    ).toMatchObject({
      isPossible: false,
      lines: ['Hat 4 Ergebnisse', '2 Tische spielen nur dieses Spiel:'],
      links: [{ name: 'Freitag' }, { name: 'Urlaub', isArchived: true }],
    });
    expect(
      deleteQuestion({ kind: 'game', name: 'Skyjo', results: 0, tables: [FRIDAY] }).lines,
    ).toEqual(['Ein Tisch spielt nur dieses Spiel:']);
  });
});

describe('US-VW-03 AK-5, US-VW-04 AK-7 locks', () => {
  const session = (groupId = FRIDAY.id): CurrentSession => ({
    status: 'active',
    session: aStoredSession({ groupId }),
  });

  it('a table is locked by its own match or score pad only', () => {
    expect(tableLock(FRIDAY.id, NO_SESSION, NO_PAD, false)).toBeNull();
    expect(tableLock(FRIDAY.id, session(), NO_PAD, false)).toBe('match');
    expect(tableLock(FRIDAY.id, session(DUO.id), NO_PAD, false)).toBeNull();
    expect(tableLock(FRIDAY.id, NO_SESSION, padAt(), false)).toBe('score-pad');
    expect(tableLock(FRIDAY.id, NO_SESSION, padAt(DUO.id), false)).toBeNull();
  });

  it('one of an unknown version locks its table, or once the service reported it', () => {
    const unknown = (groupId: typeof FRIDAY.id | null): CurrentSession => ({
      status: 'unsupported',
      groupId,
    });
    expect(tableLock(FRIDAY.id, unknown(FRIDAY.id), NO_PAD, false)).toBe('match');
    expect(tableLock(FRIDAY.id, unknown(null), NO_PAD, false)).toBeNull();
    expect(tableLock(FRIDAY.id, unknown(null), NO_PAD, true)).toBe('match');
    expect(tableLock(FRIDAY.id, NO_SESSION, { status: 'unsupported' }, false)).toBeNull();
    expect(tableLock(FRIDAY.id, NO_SESSION, { status: 'unsupported' }, true)).toBe('score-pad');
  });

  it('a game is locked by a score pad of it', () => {
    expect(gameLock(SKYJO, NO_PAD, false)).toBeNull();
    expect(gameLock(SKYJO, padAt(), false)).toBe('score-pad');
    expect(
      gameLock(SKYJO, padAt(FRIDAY.id, toGameId('00000000-0000-4000-8000-0000000000b9')), false),
    ).toBeNull();
    expect(gameLock(SKYJO, { status: 'unsupported' }, false)).toBeNull();
    expect(gameLock(SKYJO, { status: 'unsupported' }, true)).toBe('score-pad');
  });
});

describe('design I5-B N1 a name of an archived one', () => {
  it('finds the archived one with the name, whatever the case and spaces', () => {
    const frieda = aPerson({ name: 'Frieda', archived: true });
    const anna = aPerson({ name: 'Anna' });
    expect(archivedNamed([anna, frieda], ' frieda ')).toBe(frieda);
    expect(archivedNamed([anna, frieda], 'Anna')).toBeUndefined();
    expect(archivedNamed([anna, frieda], 'Ben')).toBeUndefined();
  });
});
