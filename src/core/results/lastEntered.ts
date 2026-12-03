import type { GroupId, LocalDate, Match } from '@/core/model';
import { sortMatches } from './order';

/**
 * Longest pause between two entries at a table that still belongs to the same session, e.g. a
 * break at a long game day (US-EI-02 AK-5, decision of the Product Owner 03.12.2026). The night
 * between two evenings is longer and separates them.
 */
export const LAST_ENTERED_GAP_HOURS = 6;

const HOUR_MS = 60 * 60 * 1000;

/**
 * The matches of "Zuletzt eingetragen": the table of the newest entry and its matches, oldest
 * first as in Specification 3.7.
 */
export type LastEntered = {
  readonly groupId: GroupId;
  readonly matches: readonly Match[];
};

function entryOf(match: Match): number {
  return Date.parse(match.recordedAt);
}

function newestEntryFirst(a: Match, b: Match): number {
  return entryOf(b) - entryOf(a) || (a.id < b.id ? 1 : -1);
}

/**
 * The shortcut "Zuletzt eingetragen" of the partial export (US-EI-02 AK-5): the table of the most
 * recently entered result, with every match of that table entered before it as long as no two
 * entries lie more than `LAST_ENTERED_GAP_HOURS` apart. The day played does not count, so an
 * evening past midnight and results entered afterwards stay together; matches already shared
 * count as well. Changing a result keeps its moment of entry. `null` without matches.
 */
export function lastEnteredMatches(matches: readonly Match[]): LastEntered | null {
  const newest = [...matches].sort(newestEntryFirst)[0];
  if (newest === undefined) {
    return null;
  }
  const chain: Match[] = [];
  let previous = entryOf(newest);
  for (const match of matches.filter((m) => m.groupId === newest.groupId).sort(newestEntryFirst)) {
    if (previous - entryOf(match) > LAST_ENTERED_GAP_HOURS * HOUR_MS) {
      break;
    }
    chain.push(match);
    previous = entryOf(match);
  }
  return { groupId: newest.groupId, matches: sortMatches(chain) };
}

/**
 * The days on which matches were played, the first and the last (US-EI-02 AK-5); the view names
 * the first day, or the span if the days are not next to each other.
 */
export function playedSpan(matches: readonly Match[]): {
  readonly first: LocalDate;
  readonly last: LocalDate;
} | null {
  const dates = matches.map((match) => match.date).sort();
  const first = dates[0];
  const last = dates.at(-1);
  return first === undefined || last === undefined ? null : { first, last };
}
