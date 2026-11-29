import {
  findByName,
  isBlankName,
  type CustomGame,
  type Group,
  type LocalDate,
  type Match,
  type Person,
} from '@/core/model';
import { t } from '@/i18n/t';
import { dayLabel, daysBetween } from '@/ui/views/games/dates';
import { gameNameOf } from './GroupResults';

/**
 * The day of a match on the card "Letzte Partien" (US-VW-08 AK-1, design K-23 N1): "heute",
 * "gestern", otherwise the day as in the lists, e.g. "Fr, 27.11.".
 */
export function dayWord(date: LocalDate, today: LocalDate): string {
  const days = daysBetween(date, today);
  if (days === 0) {
    return t('datum.heute');
  }
  if (days === 1) {
    return t('datum.gestern');
  }
  return dayLabel(date, today);
}

/**
 * The line below the title of the card "Letzte Partien" (US-VW-08 AK-1, design K-23 N1): game and
 * day of the latest match, e.g. "Uno · heute"; `oldestFirst` in the order of Specification 3.7.
 */
export function recentCardNote(
  oldestFirst: readonly Match[],
  customGames: readonly CustomGame[],
  today: LocalDate,
): string {
  const latest = oldestFirst.at(-1);
  if (latest === undefined) {
    return t('partien.keine');
  }
  return t('partien.letzte', {
    spiel: gameNameOf(latest.gameId, customGames),
    tag: dayWord(latest.date, today),
  });
}

/**
 * The matches a search finds (US-VW-08 AK-3, design K-23 S1): those whose game, table or one of
 * whose persons contains the search text, as every search of the app does (`findByName`). An
 * empty search finds every match. The order stays as given.
 */
export function findMatches(
  matches: readonly Match[],
  query: string,
  context: {
    readonly groups: readonly Group[];
    readonly persons: readonly Person[];
    readonly customGames: readonly CustomGame[];
  },
): Match[] {
  if (isBlankName(query)) {
    return [...matches];
  }
  return matches.filter((match) => {
    const group = context.groups.find((candidate) => candidate.id === match.groupId);
    const names = [
      gameNameOf(match.gameId, context.customGames),
      group?.name ?? '',
      ...(group?.members ?? []).map(
        (member) => context.persons.find((person) => person.id === member.personId)?.name ?? '',
      ),
    ];
    return (
      findByName(
        names.map((name) => ({ name })),
        query,
      ).length > 0
    );
  });
}
