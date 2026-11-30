import type { CustomGame, Group, LocalDate, Match, PersonId } from '@/core/model';
import { placesOf } from '@/core/results';
import { rankPersons } from '@/core/stats';
import { gameCapabilities } from '@/games/registry';
import { t } from '@/i18n/t';
import { defaultStatisticsOf } from '@/ui/views/statistics/statsView';

/**
 * How a person stands at one of her tables (US-VW-09 AK-2): her rank by wins and her wins.
 */
export type TableStanding = { readonly rank: number; readonly wins: number };

/**
 * The standing of a person at a table (US-VW-09 AK-2, E-61): her rank in the ranking by wins
 * exactly as the statistics of the table first show it (all matches, a single game counted as
 * that game, the following criteria of Specification 3.8), and her wins. Without matches, or if
 * she does not sit at the table, `null`. Nothing is added up across tables (FA-ST-01).
 */
export function tableStanding(
  group: Group,
  matches: readonly Match[],
  personId: PersonId,
  customGames: readonly CustomGame[],
  today: LocalDate,
): TableStanding | null {
  const participants = group.members.map((member) => member.personId);
  if (matches.length === 0 || !participants.includes(personId)) {
    return null;
  }
  const stats = defaultStatisticsOf(matches, participants, customGames, today);
  const ranked = rankPersons(stats, 'wins').find((entry) => entry.person.personId === personId);
  return ranked === undefined ? null : { rank: ranked.rank, wins: ranked.person.wins };
}

/**
 * The matches of a person (US-VW-09 AK-3): those of every table she sits at, since all members
 * of a table play every match (E-41). The order of `matches` stays.
 */
export function matchesOfPerson(
  matches: readonly Match[],
  groups: readonly Group[],
  personId: PersonId,
): Match[] {
  const tables = new Set(
    groups
      .filter((group) => group.members.some((member) => member.personId === personId))
      .map((group) => group.id),
  );
  return matches.filter((match) => tables.has(match.groupId));
}

/**
 * The result of a person in a match (US-VW-09 AK-3): "Sieg", "Unentschieden" if she won together
 * with others, otherwise her place if the match has places (FA-ER-11, FA-ER-12), e.g.
 * "Platz 2"; without places `null`.
 */
export function outcomeText(
  match: Match,
  group: Group,
  personId: PersonId,
  customGames: readonly CustomGame[],
): string | null {
  if (match.winnerIds.includes(personId)) {
    return match.winnerIds.length > 1 ? t('personen.unentschieden') : t('personen.sieg');
  }
  const custom = customGames.find((game) => game.id === match.gameId);
  const places = placesOf(
    match,
    group.members.map((member) => member.personId),
    gameCapabilities(match.gameId, custom).scoring,
  );
  const place = places?.get(personId);
  return place === undefined ? null : t('personen.platz', { platz: place });
}
