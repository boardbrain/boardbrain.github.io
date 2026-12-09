import type { ImportResult, PreparedImport } from '@/app/services/importService';
import { SELECT_ALL, type ImportSelection } from '@/core/exchange';
import type { GameId, Group, Match } from '@/core/model';
import { IMPORT_STEPS, NO_FLOW_ANSWERS, type FlowAnswers, type ImportStep } from './importFlow';

/**
 * The pages of an import in the address `#/daten?reiter=import&schritt=…`, so that the back key
 * goes one page back (B10 of I4-F).
 */
export const IMPORT_SCREENS = [
  'datei',
  'auswahl',
  'spiele',
  'tische',
  'personen',
  'partien',
  'vorschau',
  'fertig',
  'nichts',
] as const;

/** One page of an import. */
export type ImportScreen = (typeof IMPORT_SCREENS)[number];

const STEP_SCREEN: Readonly<Record<ImportStep, ImportScreen>> = {
  games: 'spiele',
  groups: 'tische',
  persons: 'personen',
  matches: 'partien',
};

/**
 * The page of a step of the questions.
 */
export function stepScreen(step: ImportStep): ImportScreen {
  return STEP_SCREEN[step];
}

/**
 * The step a page asks, or `null` for the other pages.
 */
export function screenStep(screen: ImportScreen): ImportStep | null {
  return IMPORT_STEPS.find((step) => STEP_SCREEN[step] === screen) ?? null;
}

/**
 * The page in the address, or `null` outside an import.
 */
export function screenOf(value: string | null): ImportScreen | null {
  return IMPORT_SCREENS.find((screen) => screen === value) ?? null;
}

/**
 * An import in progress, held only in memory (US-EI-05 AK-4): the file read, what to take over,
 * the answers and the pages visited in their order.
 */
export type ImportSession = {
  readonly prepared: PreparedImport;
  readonly selection: ImportSelection;
  /** Marked matches and tables without matches on "Auswählen". */
  readonly marks: ReadonlySet<string>;
  readonly flow: FlowAnswers;
  readonly trail: readonly ImportScreen[];
  /** Set once the import is written. */
  readonly result: ImportResult | null;
};

/**
 * A new import of a file, on its first page.
 */
export function newSession(prepared: PreparedImport, first: ImportScreen): ImportSession {
  return {
    prepared,
    selection: SELECT_ALL,
    marks: new Set(),
    flow: NO_FLOW_ANSWERS,
    trail: [first],
    result: null,
  };
}

/**
 * Whether leaving the import would lose answers (B10 of I4-F).
 */
export function hasAnswers(session: ImportSession): boolean {
  const { answers, drafts, settings } = session.flow;
  return answers.decisions.size + drafts.size + settings.size > 0;
}

/**
 * The tables of the file to mark on "Auswählen" with the ids of their matches.
 */
export type TableMark = { readonly group: Group; readonly matchIds: readonly string[] };

/**
 * The games of the file to mark on "Auswählen": every game its matches are of.
 */
export type GameMark = { readonly gameId: GameId; readonly matchIds: readonly string[] };

/**
 * What can be marked on "Auswählen" (US-EI-03 AK-11): tables, games and single matches, the
 * newest match first.
 */
export function markChoices(prepared: PreparedImport): {
  readonly tables: readonly TableMark[];
  readonly games: readonly GameMark[];
  readonly matches: readonly Match[];
} {
  const { groups, matches } = prepared.file.data;
  const ids = (keep: (match: Match) => boolean): string[] =>
    matches.filter(keep).map((match) => match.id);
  const gameIds = [...new Set(matches.map((match) => match.gameId))];
  return {
    tables: groups.map((group) => ({
      group,
      matchIds: ids((match) => match.groupId === group.id),
    })),
    games: gameIds.map((gameId) => ({
      gameId,
      matchIds: ids((match) => match.gameId === gameId),
    })),
    matches: matches.toSorted((a, b) =>
      `${b.date}T${b.time ?? ''}`.localeCompare(`${a.date}T${a.time ?? ''}`),
    ),
  };
}

/**
 * Marks or unmarks a table, a game or a match: all its matches, or the table itself without any.
 */
export function toggleMarks(marks: ReadonlySet<string>, ids: readonly string[]): Set<string> {
  const next = new Set(marks);
  const isAll = ids.every((id) => next.has(id));
  for (const id of ids) {
    if (isAll) {
      next.delete(id);
    } else {
      next.add(id);
    }
  }
  return next;
}

/** A row of the choice and the marks it stands for: all matches of a table or a game, or one. */
export type MarkRowIds = { readonly id: string; readonly ids: readonly string[] };

/**
 * The rows that count as marked: all their ids are marked. Holding and dragging over the rows
 * works on these (design I4-B Z1).
 */
export function markedRows(rows: readonly MarkRowIds[], marks: ReadonlySet<string>): Set<string> {
  return new Set(rows.filter((row) => row.ids.every((id) => marks.has(id))).map((row) => row.id));
}

/**
 * The marks after holding and dragging over rows (design I4-B Z1): from the marks at the start of
 * the drag, a row that became marked marks all its ids, one that became unmarked unmarks them.
 * Rows share ids (a table and its matches), so the result starts from the start, not from the
 * marks during the drag.
 */
export function marksAfterRowDrag(
  start: ReadonlySet<string>,
  rows: readonly MarkRowIds[],
  rowsBefore: ReadonlySet<string>,
  rowsAfter: ReadonlySet<string>,
): Set<string> {
  const next = new Set(start);
  for (const row of rows) {
    const isMarked = rowsAfter.has(row.id);
    if (isMarked === rowsBefore.has(row.id)) {
      continue;
    }
    for (const id of row.ids) {
      if (isMarked) {
        next.add(id);
      } else {
        next.delete(id);
      }
    }
  }
  return next;
}

/**
 * The part of the file the marks choose; everything marked is everything (F6 of I4-E).
 */
export function selectionOf(prepared: PreparedImport, marks: ReadonlySet<string>): ImportSelection {
  const { groups, matches } = prepared.file.data;
  const emptyTables = groups.filter(
    (group) => !matches.some((match) => match.groupId === group.id),
  );
  const isAll =
    matches.every((match) => marks.has(match.id)) &&
    emptyTables.every((group) => marks.has(group.id));
  if (isAll) {
    return SELECT_ALL;
  }
  return {
    kind: 'some',
    groupIds: emptyTables.filter((group) => marks.has(group.id)).map((group) => group.id),
    gameIds: [],
    matchIds: matches.filter((match) => marks.has(match.id)).map((match) => match.id),
  };
}

/**
 * How many matches the marks choose.
 */
export function markedMatches(prepared: PreparedImport, marks: ReadonlySet<string>): number {
  return prepared.file.data.matches.filter((match) => marks.has(match.id)).length;
}
