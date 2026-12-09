import type { ImportRecord } from '@/core/backup';
import { t, type TextKey } from '@/i18n/t';
import { countText, type CountKind } from './dataModel';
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
