import type { ImportRecord } from '@/core/backup';
import type { ImportedEntry, ImportedGame, ImportedGroup } from '@/core/exchange';
import type { CustomGame } from '@/core/model';
import { findSupportedGame } from '@/games/registry';
import { t, type TextKey } from '@/i18n/t';
import { bindingLongLabel } from '@/ui/views/management/groupBinding';
import { countText, type CountKind } from './dataModel';
import { fieldWords, scoringText } from './importTexts';
import { snapshotMoment } from './snapshotsModel';

type KindCount = {
  readonly kind: CountKind;
  readonly label: TextKey;
  readonly added: number;
  readonly changed: number;
};

// Matches first: they are what an import is about (E-83).
function kindsOf(record: ImportRecord): readonly KindCount[] {
  const kinds: readonly KindCount[] = [
    {
      kind: 'partien',
      label: 'daten.importieren.verlauf.partien',
      added: record.newMatchIds.length,
      changed: record.changedMatchIds.length,
    },
    {
      kind: 'personen',
      label: 'daten.importieren.verlauf.personen',
      added: record.newPersons,
      changed: record.changedPersons,
    },
    {
      kind: 'tische',
      label: 'daten.importieren.verlauf.tische',
      added: record.newGroups,
      changed: record.changedGroups,
    },
    {
      kind: 'spiele',
      label: 'daten.importieren.verlauf.spiele',
      added: record.newGames,
      changed: record.changedGames,
    },
  ];
  return kinds.filter(({ added, changed }) => added + changed > 0);
}

function joined(parts: readonly string[]): string {
  return parts.join(t('daten.trenner'));
}

/**
 * What an import took over, a row per kind with something new or changed, e.g. "Partien" with
 * "5 neu · 2 geändert" (US-EI-06 AK-3, E-83).
 */
export function takenRows(
  record: ImportRecord,
): readonly { readonly label: string; readonly value: string }[] {
  return kindsOf(record).map(({ label, added, changed }) => ({
    label: t(label),
    value: joined([
      ...(added > 0 ? [t('daten.importieren.verlauf.neu', { anzahl: added })] : []),
      ...(changed > 0 ? [t('daten.importieren.verlauf.geaendert', { anzahl: changed })] : []),
    ]),
  }));
}

/**
 * The title of a row in "Letzte Importe" (US-EI-06 AK-1): day and time, e.g. "Heute, 20:15".
 */
export function importRowTitle(record: ImportRecord, now: Date): string {
  const moment = snapshotMoment(record.importedAt, now);
  return moment.charAt(0).toUpperCase() + moment.slice(1);
}

/**
 * The title of the page of an import, e.g. "Import von heute, 20:15" (US-EI-06 AK-1).
 */
export function importPageTitle(record: ImportRecord, now: Date): string {
  return t('daten.importieren.verlauf.titel', {
    zeitpunkt: snapshotMoment(record.importedAt, now),
  });
}

/**
 * The first line below the title of a row (US-EI-06 AK-3, AK-5): the first kind the import took
 * over, e.g. "5 Partien neu · 2 geändert", or that it no longer takes effect; `null` if there is
 * nothing to name.
 */
export function importNote(record: ImportRecord, isEffective: boolean): string | null {
  if (!isEffective) {
    return t('daten.importieren.verlauf.wirktNichtTitel');
  }
  const first = kindsOf(record)[0];
  if (first === undefined) {
    return null;
  }
  return joined([
    first.added > 0
      ? t('daten.importieren.verlauf.zahlNeu', { was: countText(first.kind, first.added) })
      : t('daten.importieren.verlauf.zahlGeaendert', {
          was: countText(first.kind, first.changed),
        }),
    ...(first.added > 0 && first.changed > 0
      ? [t('daten.importieren.verlauf.geaendert', { anzahl: first.changed })]
      : []),
  ]);
}

/** A person, table or game of an import as a row: its name and what is new or changed. */
export type DetailRow = { readonly id: string; readonly title: string; readonly note: string };

/** The persons, tables or games of an import with something to name (PO 09.12.2026). */
export type DetailSection = { readonly label: string; readonly rows: readonly DetailRow[] };

// What changed at a changed record: the name before first, then each field in words.
function changedNote(
  entry: ImportedEntry,
  named: (field: string) => string | null,
): readonly string[] {
  const fields = entry.fields ?? [];
  const rest = fields.filter((field) => field !== 'name' && named(field) === null);
  return [
    ...(entry.otherName === undefined
      ? []
      : [t('daten.importieren.verlauf.vorher', { name: entry.otherName })]),
    ...fields.flatMap((field) => {
      const text = field === 'name' ? null : named(field);
      return text === null ? [] : [text];
    }),
    ...(rest.length === 0
      ? []
      : [t('daten.importieren.verlauf.felderGeaendert', { felder: fieldWords(rest) })]),
  ];
}

function rowOf(
  entry: ImportedEntry,
  isNewNamed: string | null,
  named: (field: string) => string | null,
): DetailRow {
  const parts =
    entry.change === 'new'
      ? [t('daten.importieren.verlauf.istNeu'), ...(isNewNamed === null ? [] : [isNewNamed])]
      : entry.change === 'mapped'
        ? [t('daten.importieren.verlauf.zugeordnet', { name: entry.otherName ?? entry.name })]
        : changedNote(entry, named);
  return { id: entry.id, title: entry.name, note: joined(parts) };
}

/**
 * What an import took over, record by record (US-EI-06 AK-3, PO 09.12.2026): per kind the new
 * persons, tables and games, the changed ones with what changed, and those of the file assigned to
 * mine under another name.
 * @param games The games here, for the game a table plays; a game deleted since (I5-A) is named
 * as the import brought it.
 */
export function detailSections(
  record: ImportRecord,
  games: readonly CustomGame[],
): readonly DetailSection[] {
  const { details } = record;
  const binding = (group: ImportedGroup): string | null => {
    const bound = group.binding;
    if (bound === undefined) {
      return null;
    }
    // I5-A: a game deleted since keeps the name the import brought; without one nothing is named.
    if (
      bound.kind === 'game' &&
      findSupportedGame(bound.gameId) === undefined &&
      !games.some((game) => game.id === bound.gameId)
    ) {
      const imported = details.games.find((game) => game.id === bound.gameId);
      return imported === undefined ? null : t('gruppen.bindungNur', { spiel: imported.name });
    }
    return bindingLongLabel({ binding: bound }, games);
  };
  const sections: DetailSection[] = [
    {
      label: t('daten.importieren.verlauf.personen'),
      rows: details.persons.map((person) => rowOf(person, null, () => null)),
    },
    {
      label: t('daten.importieren.verlauf.tische'),
      rows: details.groups.map((group) =>
        rowOf(
          group,
          // A new table that plays all games says nothing worth naming.
          group.binding === undefined ||
            (group.binding.kind === 'global' && group.binding.excludesCatan !== true)
            ? null
            : binding(group),
          (field) =>
            field === 'binding'
              ? binding(group)
              : field === 'members'
                ? t('daten.importieren.verlauf.farben')
                : null,
        ),
      ),
    },
    {
      label: t('daten.importieren.verlauf.spiele'),
      rows: details.games.map((game: ImportedGame) =>
        rowOf(game, game.scoring === undefined ? null : scoringText(game.scoring), (field) =>
          field === 'scoring' ? scoringText(game.scoring) : null,
        ),
      ),
    },
  ];
  return sections.filter((section) => section.rows.length > 0);
}

// The fields of a match in the order the result shows them; others last.
const MATCH_FIELD_ORDER = [
  'date',
  'time',
  'winnerIds',
  'scores',
  'places',
  'rounds',
  'target',
  'catanColors',
  'durationMinutes',
  'edition',
  'mode',
  'notes',
];

function rank(field: string): number {
  const index = MATCH_FIELD_ORDER.indexOf(field);
  return index === -1 ? MATCH_FIELD_ORDER.length : index;
}

/**
 * What an import changed at one of my matches, e.g. "Sieger, Punkte geändert"; `null` if it
 * changed no field of it (PO 09.12.2026).
 */
export function matchChangeNote(record: ImportRecord, matchId: string): string | null {
  const fields = record.details.matchFields[matchId];
  if (fields === undefined || fields.length === 0) {
    return null;
  }
  return t('daten.importieren.verlauf.felderGeaendert', {
    felder: fieldWords(fields.toSorted((one, other) => rank(one) - rank(other))),
  });
}
