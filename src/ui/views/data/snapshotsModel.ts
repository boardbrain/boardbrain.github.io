import type { RestorePreview } from '@/app/services/backupService';
import type { KindChanges, SnapshotKey, SnapshotReason } from '@/core/backup';
import type { CustomGame, Group, IsoTimestamp, LocalDate, Match } from '@/core/model';
import { t, type TextKey } from '@/i18n/t';
import { daysBetween, localToday } from '@/ui/views/games/dates';
import { gameNameOf } from '@/ui/views/management/GroupResults';
import { dayWord } from '@/ui/views/management/recentMatches';
import { countText, type CountKind } from './dataModel';

/** A snapshot counts as taken "gerade eben" for this long, in ms, before and after now. */
const JUST_NOW_MS = 60_000;
/** The section "Letzte 2 Wochen" covers the days the retention keeps one of each (FA-DS-05). */
const RECENT_DAYS = 14;
/** Up to this many records of one kind are named one by one, more only as a number. */
const NAMED_AT_MOST = 3;

/** The text of each occasion (Specification 3.10). */
export const REASON_TEXT: Readonly<Record<SnapshotReason, TextKey>> = {
  'before-import': 'sicherungspunkte.anlass.vorImport',
  'before-restore': 'sicherungspunkte.anlass.vorWiederherstellung',
  'before-delete': 'sicherungspunkte.anlass.vorLoeschen',
  'before-edit': 'sicherungspunkte.anlass.vorBearbeiten',
  'before-update': 'sicherungspunkte.anlass.vorUpdate',
  daily: 'sicherungspunkte.anlass.taeglich',
  manual: 'sicherungspunkte.anlass.manuell',
};

/** The sections of the list (design I4-C L2). */
export type SnapshotSection = 'heute' | 'zweiWochen' | 'aelter';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function timeOf(at: Date): string {
  return `${pad(at.getHours())}:${pad(at.getMinutes())}`;
}

/**
 * When a snapshot was taken, as the list and the sheet name it: "gerade eben", today the time,
 * otherwise day and time, e.g. "gestern, 21:40" or "Sa, 28.11., 10:15".
 */
export function snapshotWhen(createdAt: IsoTimestamp, now: Date, isInToday = false): string {
  const at = new Date(createdAt);
  const elapsed = now.getTime() - at.getTime();
  // The clock of the view ticks every few seconds: a snapshot taken since then is a bit "later".
  if (Math.abs(elapsed) < JUST_NOW_MS) {
    return t('sicherungspunkte.geradeEben');
  }
  const day = localToday(at);
  const today = localToday(now);
  if (isInToday && day === today) {
    return timeOf(at);
  }
  return t('sicherungspunkte.zeitpunkt', { tag: dayWord(day, today), zeit: timeOf(at) });
}

/**
 * The moment of a snapshot in the sheet and the bar after restoring, always with day and time,
 * e.g. "Stand von heute, 21:47" (design I4-C W1, U1).
 */
export function snapshotMoment(createdAt: IsoTimestamp, now: Date): string {
  const at = new Date(createdAt);
  return t('sicherungspunkte.zeitpunkt', {
    tag: dayWord(localToday(at), localToday(now)),
    zeit: timeOf(at),
  });
}

/**
 * The list of snapshots, newest first, in the sections "Heute", "Letzte 2 Wochen" and "Älter"
 * (US-DS-02 AK-1, design I4-C L2). Under "Heute" the time alone, the day would repeat the
 * heading. A snapshot from a clock set back counts as today.
 */
export function snapshotSections(
  newestFirst: readonly SnapshotKey[],
  now: Date,
): readonly {
  readonly section: SnapshotSection;
  readonly rows: readonly { readonly key: SnapshotKey; readonly when: string }[];
}[] {
  const today = localToday(now);
  const sections: {
    section: SnapshotSection;
    rows: { readonly key: SnapshotKey; readonly when: string }[];
  }[] = [];
  for (const key of newestFirst) {
    const days = daysBetween(localToday(new Date(key.createdAt)), today);
    const section: SnapshotSection =
      days <= 0 ? 'heute' : days < RECENT_DAYS ? 'zweiWochen' : 'aelter';
    const row = { key, when: snapshotWhen(key.createdAt, now, section === 'heute') };
    const last = sections.at(-1);
    if (last?.section === section) {
      last.rows.push(row);
    } else {
      sections.push({ section, rows: [row] });
    }
  }
  return sections;
}

/** A record named in the consequences, e.g. "Person: Person A". */
export type ConsequenceItem = { readonly id: string; readonly text: string };

/** One part of the consequences (design I4-C T1). */
export type ConsequencePart = {
  readonly part: 'lost' | 'back' | 'reset';
  /** Counts per kind, e.g. "6 Partien · 1 Person". */
  readonly summary: string;
  /** The records of the kinds with at most 3, each by name, with its id. */
  readonly items: readonly ConsequenceItem[];
};

type Names = {
  readonly groups: readonly Group[];
  readonly games: readonly CustomGame[];
  readonly today: LocalDate;
};

function matchName(match: Match, names: Names): string {
  const spiel = gameNameOf(match.gameId, names.games);
  const tag = dayWord(match.date, names.today);
  const group = names.groups.find((candidate) => candidate.id === match.groupId);
  return group === undefined
    ? t('sicherungspunkte.folgen.partieOhneTisch', { spiel, tag })
    : t('sicherungspunkte.folgen.partie', { spiel, tag, tisch: group.name });
}

const PARTS = ['lost', 'back', 'reset'] as const;

/**
 * What restoring changes, in the order "Geht verloren", "Kommt zurück", "Wird zurückgesetzt"
 * (US-DS-02 AK-2, FA-DS-08, design I4-C T1); per part the counts of matches, persons, tables and
 * games, up to 3 of a kind by name. Empty if the state is the same as now (AK-5).
 */
export function consequenceParts(preview: RestorePreview, now: Date): readonly ConsequencePart[] {
  const names: Names = { groups: preview.groups, games: preview.games, today: localToday(now) };
  const { changes } = preview;
  return PARTS.flatMap((part) => {
    const all: readonly {
      readonly kind: CountKind;
      readonly records: readonly ConsequenceItem[];
    }[] = [
      {
        kind: 'partien',
        records: pick(changes.matches, part).map((m) => ({ id: m.id, text: matchName(m, names) })),
      },
      {
        kind: 'personen',
        records: pick(changes.persons, part).map((p) => ({
          id: p.id,
          text: t('sicherungspunkte.folgen.person', { name: p.name }),
        })),
      },
      {
        kind: 'tische',
        records: pick(changes.groups, part).map((g) => ({
          id: g.id,
          text: t('sicherungspunkte.folgen.tisch', { name: g.name }),
        })),
      },
      {
        kind: 'spiele',
        records: pick(changes.games, part).map((g) => ({
          id: g.id,
          text: t('sicherungspunkte.folgen.spiel', { name: g.name }),
        })),
      },
    ];
    const kinds = all.filter(({ records }) => records.length > 0);
    if (kinds.length === 0) {
      return [];
    }
    return [
      {
        part,
        summary: kinds
          .map(({ kind, records }) => countText(kind, records.length))
          .join(t('daten.trenner')),
        items: kinds.flatMap(({ records }) => (records.length <= NAMED_AT_MOST ? records : [])),
      },
    ];
  });
}

function pick<T>(changes: KindChanges<T>, part: (typeof PARTS)[number]): readonly T[] {
  return changes[part];
}

/**
 * The used storage, e.g. "1,2 MB" or "840 KB" (design I4-C, sheet "Speicher").
 */
export function storageSize(bytes: number): string {
  if (bytes < 1_000_000) {
    return t('sicherungspunkte.speicher.kilobyte', {
      anzahl: Math.max(1, Math.round(bytes / 1000)),
    });
  }
  const megabytes = bytes / 1_000_000;
  return t('sicherungspunkte.speicher.megabyte', {
    anzahl: megabytes.toLocaleString('de-DE', {
      maximumFractionDigits: megabytes < 10 ? 1 : 0,
    }),
  });
}
