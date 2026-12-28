import { aGroup, aPerson } from '@tests/support/masterDataFakes';
import { aMatch } from '@tests/support/resultFakes';
import { sampleUserData } from '@tests/support/exchangeFakes';
import { describe, expect, it } from 'vitest';
import type { PreparedImport } from '@/app/services/importService';
import { buildFullBackup, SELECT_ALL } from '@/core/exchange';
import {
  parseLocalDate,
  toGameId,
  toGroupId,
  toMatchId,
  toPersonId,
  type LocalDate,
} from '@/core/model';
import { answered } from './importFlow';
import {
  hasAnswers,
  markChoices,
  markedMatches,
  newSession,
  screenOf,
  screenStep,
  selectionOf,
  stepScreen,
  marksAfterRowDrag,
  markedRows,
  toggleMarks,
} from './importSession';
import { DEFAULT_SETTINGS } from '@/core/settings';

const ANNA = toPersonId('00000000-0000-4000-8000-0000000000f1');
const TABLE = toGroupId('00000000-0000-4000-8000-0000000000f3');
const EMPTY_TABLE = toGroupId('00000000-0000-4000-8000-0000000000f4');
const UNO = toGameId('00000000-0000-4000-8000-0000000000f5');
const SKYJO = toGameId('00000000-0000-4000-8000-0000000000f6');
const OLD = toMatchId('00000000-0000-4000-8000-0000000000e1');
const NEW = toMatchId('00000000-0000-4000-8000-0000000000e2');

function date(value: string): LocalDate {
  const parsed = parseLocalDate(value);
  if (!parsed.ok) throw new Error(`${value} is no calendar day`);
  return parsed.value;
}

function prepared(): PreparedImport {
  return {
    fileName: 'boardbrain_backup.json.txt',
    local: sampleUserData(),
    differingSettings: null,
    file: buildFullBackup(
      {
        persons: [aPerson({ id: ANNA, name: 'Anna' })],
        groups: [aGroup({ id: TABLE, name: 'Freitagsrunde' }), aGroup({ id: EMPTY_TABLE })],
        games: [],
        matches: [
          aMatch({ id: OLD, groupId: TABLE, gameId: UNO, date: date('2026-10-01') }),
          aMatch({ id: NEW, groupId: TABLE, gameId: SKYJO, date: date('2026-11-01') }),
        ],
      },
      { appVersion: '0.3.1', exportedAt: '2026-11-20T20:00:00.000Z' },
      {},
      DEFAULT_SETTINGS,
    ),
  };
}

describe('B10 of I4-F: pages in the address', () => {
  it('every step has its page and back', () => {
    expect(stepScreen('groups')).toBe('tische');
    expect(screenStep('tische')).toBe('groups');
    expect(screenStep('vorschau')).toBeNull();
    expect(screenOf('partien')).toBe('partien');
    expect(screenOf('unbekannt')).toBeNull();
    expect(screenOf(null)).toBeNull();
  });

  it('a new import takes everything and has no answers', () => {
    const session = newSession(prepared(), 'datei');
    expect(session.selection).toBe(SELECT_ALL);
    expect(session.trail).toEqual(['datei']);
    expect(hasAnswers(session)).toBe(false);
    const flow = answered(session.flow, 'game:x', { kind: 'create', name: 'Uno' });
    expect(hasAnswers({ ...session, flow })).toBe(true);
  });
});

describe('US-EI-03 AK-11 of I4-F: "Auswählen"', () => {
  it('offers tables and games with their matches, the newest match first', () => {
    const choices = markChoices(prepared());
    expect(choices.tables.map((mark) => [mark.group.id, mark.matchIds])).toEqual([
      [EMPTY_TABLE, []],
      [TABLE, [OLD, NEW]],
    ]);
    expect(choices.games.map((mark) => [mark.gameId, mark.matchIds])).toEqual([
      [UNO, [OLD]],
      [SKYJO, [NEW]],
    ]);
    expect(choices.matches.map((match) => match.id)).toEqual([NEW, OLD]);
  });

  it('marks all of a table, and unmarks them when all are marked', () => {
    let marks = toggleMarks(new Set(), [OLD]);
    marks = toggleMarks(marks, [OLD, NEW]);
    expect([...marks]).toEqual([OLD, NEW]);
    expect(toggleMarks(marks, [OLD, NEW]).size).toBe(0);
  });

  it('design I4-B Z1: dragging over a table marks its matches, the match rows follow', () => {
    const rows = [
      { id: TABLE, ids: [OLD, NEW] },
      { id: UNO, ids: [OLD] },
      { id: OLD, ids: [OLD] },
      { id: NEW, ids: [NEW] },
    ];
    const start = new Set<string>();
    const before = markedRows(rows, start);
    // The drag marks the table and Uno; the row of NEW is marked by the table, not by the drag.
    const marks = marksAfterRowDrag(start, rows, before, new Set([TABLE, UNO]));
    expect([...marks].toSorted()).toEqual([NEW, OLD].toSorted());
    expect([...markedRows(rows, marks)].toSorted()).toEqual([TABLE, UNO, OLD, NEW].toSorted());
    // Dragging back from Uno unmarks only its own match.
    expect([
      ...marksAfterRowDrag(marks, rows, markedRows(rows, marks), new Set([TABLE, OLD, NEW])),
    ]).toEqual([NEW]);
  });

  it('everything marked is everything; otherwise the marked matches and empty tables', () => {
    const file = prepared();
    expect(selectionOf(file, new Set([OLD, NEW, EMPTY_TABLE]))).toBe(SELECT_ALL);
    expect(selectionOf(file, new Set([NEW]))).toEqual({
      kind: 'some',
      groupIds: [],
      gameIds: [],
      matchIds: [NEW],
    });
    expect(selectionOf(file, new Set([OLD, NEW]))).toEqual({
      kind: 'some',
      groupIds: [],
      gameIds: [],
      matchIds: [OLD, NEW],
    });
    expect(selectionOf(file, new Set([EMPTY_TABLE]))).toEqual({
      kind: 'some',
      groupIds: [EMPTY_TABLE],
      gameIds: [],
      matchIds: [],
    });
    expect(markedMatches(file, new Set([NEW, EMPTY_TABLE]))).toBe(1);
  });
});
