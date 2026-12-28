import {
  compareNames,
  type CustomGame,
  type GameId,
  type Group,
  type GroupId,
  type IsoTimestamp,
  type LocalDate,
  type Match,
  type MatchId,
  type Person,
} from '@/core/model';
import { lastEnteredMatches, playedSpan } from '@/core/results';
import { SUPPORTED_GAMES } from '@/games/registry';
import { t, type TextKey } from '@/i18n/t';
import { daysBetween, localToday, shortDate } from '@/ui/views/games/dates';
import { dayWord } from '@/ui/views/management/recentMatches';

/** How long after an export the backup counts as made "gerade eben" (design I4-B R1), in ms. */
const JUST_NOW_MS = 60_000;

/** What is counted in the notes and on the buttons of the area "Daten". */
export type CountKind = 'partien' | 'tische' | 'spiele' | 'personen';

const COUNT_KEYS: Readonly<Record<CountKind, readonly [TextKey, TextKey]>> = {
  partien: ['daten.anzahl.partie', 'daten.anzahl.partien'],
  tische: ['daten.anzahl.tisch', 'daten.anzahl.tische'],
  spiele: ['daten.anzahl.spiel', 'daten.anzahl.spiele'],
  personen: ['daten.anzahl.person', 'daten.anzahl.personen'],
};

const COUNT_WORDS: Readonly<Record<Exclude<CountKind, 'personen'>, TextKey>> = {
  partien: 'daten.anzahl.partienWort',
  tische: 'daten.anzahl.tischeWort',
  spiele: 'daten.anzahl.spieleWort',
};

/**
 * A count with its noun, e.g. "1 Partie", "3 Tische".
 */
export function countText(kind: CountKind, count: number): string {
  const [one, many] = COUNT_KEYS[kind];
  return count === 1 ? t(one) : t(many, { anzahl: count });
}

/**
 * What the buttons of a selection export, e.g. "3 Partien"; without a mark only the noun, e.g.
 * "Partien teilen" on the disabled button (design I4-B S5).
 */
export function markedText(kind: Exclude<CountKind, 'personen'>, count: number): string {
  return count === 0 ? t(COUNT_WORDS[kind]) : countText(kind, count);
}

function joined(parts: readonly (string | null)[]): string {
  return parts.filter((part) => part !== null).join(t('daten.trenner'));
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Day and time of a moment at the place of the device.
 */
function localMoment(at: IsoTimestamp): { readonly date: LocalDate; readonly time: string } {
  const moment = new Date(at);
  return {
    date: localToday(moment),
    time: `${pad(moment.getHours())}:${pad(moment.getMinutes())}`,
  };
}

/**
 * When the last backup was made (design I4-B V2): "noch nie" (always a warning), "gerade eben" for a
 * moment after an export, otherwise day and time, e.g. "heute, 18:30" or "Fr, 27.11., 21:14".
 */
export function backupWhen(
  lastFullBackupAt: IsoTimestamp | undefined,
  now: Date,
): { readonly text: string; readonly isNever: boolean } {
  if (lastFullBackupAt === undefined) {
    return { text: t('daten.backup.nochNie'), isNever: true };
  }
  if (now.getTime() - Date.parse(lastFullBackupAt) < JUST_NOW_MS) {
    return { text: t('daten.backup.geradeEben'), isNever: false };
  }
  const { date, time } = localMoment(lastFullBackupAt);
  return {
    text: t('daten.backup.zeitpunkt', { tag: dayWord(date, localToday(now)), zeit: time }),
    isNever: false,
  };
}

/**
 * What happened since the last backup (design I4-B V2, decisions of the Product Owner
 * 04.12.2026), short enough for one line at 320 px: "2 neu · 3 geändert". New are the results
 * recorded and the persons, tables and games created since; changed are older ones edited since.
 * Deleted records leave nothing to count: after only deleting it says "Daten geändert". Without
 * any change "keine Änderungen" is quiet and shown pale (decision 04.12.2026, B1). `null` before
 * the first backup.
 */
export function sinceBackup(
  state: {
    readonly lastFullBackupAt?: IsoTimestamp | undefined;
    readonly lastUserDataChangeAt?: IsoTimestamp | undefined;
  },
  records: {
    readonly matches: readonly Match[];
    readonly persons: readonly Person[];
    readonly groups: readonly Group[];
    readonly customGames: readonly CustomGame[];
  },
): { readonly text: string; readonly isQuiet: boolean } | null {
  const { lastFullBackupAt, lastUserDataChangeAt } = state;
  if (lastFullBackupAt === undefined) {
    return null;
  }
  const backup = Date.parse(lastFullBackupAt);
  const isAfter = (at: IsoTimestamp): boolean => Date.parse(at) > backup;
  const all = [
    ...records.matches.map((match) => ({
      createdAt: match.recordedAt,
      updatedAt: match.updatedAt,
    })),
    ...records.persons,
    ...records.groups,
    ...records.customGames,
  ];
  const added = all.filter((record) => isAfter(record.createdAt)).length;
  const changed = all.filter(
    (record) => !isAfter(record.createdAt) && isAfter(record.updatedAt),
  ).length;
  if (added === 0 && changed === 0) {
    return lastUserDataChangeAt !== undefined && isAfter(lastUserDataChangeAt)
      ? { text: t('daten.backup.datenGeaendert'), isQuiet: false }
      : { text: t('daten.backup.keineAenderungen'), isQuiet: true };
  }
  return {
    text: joined([
      added === 0 ? null : t('daten.backup.neu', { anzahl: added }),
      changed === 0 ? null : t('daten.backup.geaendert', { anzahl: changed }),
    ]),
    isQuiet: false,
  };
}

/**
 * The days of matches as a word (design I4-B): "heute", "gestern" or the day, also for an evening
 * past midnight; days further apart as a span, e.g. "26.11.–03.12.".
 */
export function daysText(matches: readonly Match[], today: LocalDate): string {
  const span = playedSpan(matches);
  if (span === null) {
    return '';
  }
  if (daysBetween(span.first, span.last) <= 1) {
    return dayWord(span.first, today);
  }
  return t('daten.teil.spanne', {
    von: shortDate(span.first, today),
    bis: shortDate(span.last, today),
  });
}

/**
 * The row "Zuletzt eingetragen" (US-EI-02 AK-5, design I4-B L1): the table and its matches to
 * mark, with the note "Spieleabend · 4 Partien · gestern"; `null` without matches.
 */
export function lastEnteredRow(
  matches: readonly Match[],
  groups: readonly Group[],
  today: LocalDate,
): {
  readonly groupId: GroupId;
  readonly matchIds: readonly MatchId[];
  readonly note: string;
} | null {
  const last = lastEnteredMatches(matches);
  const group = groups.find((candidate) => candidate.id === last?.groupId);
  if (last === null || group === undefined) {
    return null;
  }
  return {
    groupId: last.groupId,
    matchIds: last.matches.map((match) => match.id),
    note: t('daten.teil.zuletztNotiz', {
      tisch: group.name,
      partien: countText('partien', last.matches.length),
      tag: daysText(last.matches, today),
    }),
  };
}

function activeFirst<T extends { readonly isArchived: boolean }>(rows: readonly T[]): T[] {
  return [...rows.filter((row) => !row.isArchived), ...rows.filter((row) => row.isArchived)];
}

function matchesOf(matches: readonly Match[], groupId: GroupId): Match[] {
  return matches.filter((match) => match.groupId === groupId);
}

function newestOf(matches: readonly Match[]): Match | undefined {
  return matches.reduce<Match | undefined>(
    (newest, match) =>
      newest === undefined ||
      `${match.date} ${match.time ?? ''}` > `${newest.date} ${newest.time ?? ''}`
        ? match
        : newest,
    undefined,
  );
}

/** A table to choose its matches from (design I4-B). */
export type TableChoice = {
  readonly group: Group;
  readonly note: string;
  readonly isArchived: boolean;
  /** Without matches there is nothing to choose; the row is dimmed and cannot be tapped. */
  readonly isEmpty: boolean;
};

/**
 * The tables on "Von welchem Tisch?" (design I4-B): the table played last first, then tables
 * without matches, archived tables dimmed at the end; the note names the last day and the count.
 * `groups` sorted by name.
 */
export function tableChoices(
  groups: readonly Group[],
  matches: readonly Match[],
  today: LocalDate,
): TableChoice[] {
  const rows = groups.map((group) => {
    const own = matchesOf(matches, group.id);
    const newest = newestOf(own);
    return {
      group,
      isArchived: group.archived,
      isEmpty: newest === undefined,
      key: newest === undefined ? '' : `${newest.date} ${newest.time ?? '99:99'}`,
      note:
        newest === undefined
          ? t('daten.nochKeinePartien')
          : t('daten.tischZuletzt', {
              tag: dayWord(newest.date, today),
              partien: countText('partien', own.length),
            }),
    };
  });
  const played = rows
    .filter((row) => !row.isArchived && !row.isEmpty)
    .sort((a, b) => (a.key < b.key ? 1 : a.key > b.key ? -1 : 0));
  const rest = rows.filter((row) => row.isArchived || row.isEmpty);
  return [...played, ...activeFirst(rest)].map(({ group, note, isArchived, isEmpty }) => ({
    group,
    note,
    isArchived,
    isEmpty,
  }));
}

/** A table or a game to mark for a partial export (design I4-B M1, H3). */
export type MarkChoice<K extends string> = {
  readonly id: K;
  readonly name: string;
  readonly note: string;
  readonly isArchived: boolean;
};

/**
 * The tables on "Tische" (US-EI-02 AK-1): active ones by name, archived ones dimmed at the end,
 * the note "4 Personen · 12 Partien". `groups` sorted by name.
 */
export function groupChoices(
  groups: readonly Group[],
  matches: readonly Match[],
): MarkChoice<GroupId>[] {
  return activeFirst(
    groups.map((group) => {
      const count = matchesOf(matches, group.id).length;
      return {
        id: group.id,
        name: group.name,
        isArchived: group.archived,
        note: joined([
          group.archived ? t('daten.archiviert') : null,
          countText('personen', group.members.length),
          count === 0 ? t('daten.keinePartien') : countText('partien', count),
        ]),
      };
    }),
  );
}

/**
 * The games on "Spiele" (US-EI-02 AK-1): the custom games, a supported game like Catan only with
 * matches, as it is never exported itself (Architecture 8.1); active ones by name, archived ones
 * at the end, the note "12 Partien · an 3 Tischen".
 */
export function gameChoices(
  customGames: readonly CustomGame[],
  matches: readonly Match[],
): MarkChoice<GameId>[] {
  const supported = SUPPORTED_GAMES.map((game) => ({
    id: game.id,
    name: t(game.nameKey),
    archived: false,
  }));
  const games = [...supported, ...customGames]
    .map((game) => {
      const own = matches.filter((match) => match.gameId === game.id);
      const tables = new Set(own.map((match) => match.groupId)).size;
      return {
        id: game.id,
        name: game.name,
        isArchived: game.archived,
        isSupported: supported.some((candidate) => candidate.id === game.id),
        note: joined([
          game.archived ? t('daten.archiviert') : null,
          own.length === 0 ? t('daten.keinePartien') : countText('partien', own.length),
          own.length === 0
            ? null
            : tables === 1
              ? t('daten.anzahl.anEinemTisch')
              : t('daten.anzahl.anTischen', { anzahl: tables }),
        ]),
        count: own.length,
      };
    })
    .filter((game) => !game.isSupported || game.count > 0)
    .sort((a, b) => compareNames(a.name, b.name));
  return activeFirst(games).map(({ id, name, note, isArchived }) => ({
    id,
    name,
    note,
    isArchived,
  }));
}

/** Key of the game filter on the matches of a table: all games or one game. */
export type GameFilterKey = 'all' | GameId;

/**
 * The game filter on the matches of a table (design I4-B P1): "Alle" and every played game with
 * its count, the most played first, then by name. Only with more than one game.
 */
export function gameFilterOptions(
  matches: readonly Match[],
  nameOf: (gameId: GameId) => string,
): { readonly key: GameFilterKey; readonly label: string; readonly note: string }[] {
  const counts = new Map<GameId, number>();
  for (const match of matches) {
    counts.set(match.gameId, (counts.get(match.gameId) ?? 0) + 1);
  }
  if (counts.size <= 1) {
    return [];
  }
  const games = [...counts]
    .map(([gameId, count]) => ({ key: gameId, label: nameOf(gameId), count }))
    .sort((a, b) => b.count - a.count || compareNames(a.label, b.label));
  return [
    { key: 'all', label: t('daten.alle'), note: String(matches.length) },
    ...games.map(({ key, label, count }) => ({ key, label, note: String(count) })),
  ];
}
