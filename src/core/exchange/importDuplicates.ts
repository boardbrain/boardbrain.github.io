import { localDayNumber, type LocalTime, type Match } from '@/core/model';

/**
 * How the points (or places by hand) of a match of the file compare with mine (P3 of I4-F):
 * the same, different, only in the file, only here, or in neither.
 */
export type PointsComparison = 'same' | 'different' | 'file-only' | 'here-only' | 'none';

/**
 * What tells a possible duplicate apart (P3 of I4-F): how many days mine was later (negative:
 * earlier), only if not on the same day; how many minutes mine was later, if both have a time,
 * counted across midnight; and how the points compare. The time never decides whether two
 * matches are the same; it only helps (Specification 3.9 K4).
 */
export type DuplicateHint = {
  readonly days?: number;
  readonly minutes?: number;
  readonly points: PointsComparison;
};

/**
 * A question about a possible duplicate (K4) as far as the suggestion needs it: the match of the
 * file and my matches that may be it, each blocked if taken by another answer (E-87).
 */
export type DuplicateChoices = {
  readonly imported: Match;
  readonly local: readonly { readonly record: Match; readonly blockedBy?: string }[];
};

/** At most this far apart, a match of mine is offered as the same one (P3 of I4-F). */
export const SUGGESTION_MINUTES = 60;

/**
 * Across midnight, a match of mine on the day before or after with a time is asked at most this
 * far apart (Specification 3.9 K4, PO 09.12.2026).
 */
export const MIDNIGHT_MINUTES = 120;

const DAY_MINUTES = 1440;

function minutesOf(time: LocalTime): number {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function valuesOf(match: Match): Readonly<Record<string, number>> | undefined {
  return match.scores ?? match.places;
}

function compare(imported: Match, mine: Match): PointsComparison {
  const theirs = valuesOf(imported);
  const ours = valuesOf(mine);
  if (theirs === undefined) {
    return ours === undefined ? 'none' : 'here-only';
  }
  if (ours === undefined) {
    return 'file-only';
  }
  const keys = new Set([...Object.keys(theirs), ...Object.keys(ours)]);
  return [...keys].every((key) => theirs[key] === ours[key]) ? 'same' : 'different';
}

/**
 * The hint for one of my matches that may be the match of the file (P3 of I4-F). Both are of the
 * same table, game, day and winners; the match of the file is mapped to the ids here.
 */
export function duplicateHint(imported: Match, mine: Match): DuplicateHint {
  const points = compare(imported, mine);
  const days = localDayNumber(mine.date) - localDayNumber(imported.date);
  const apart = days === 0 ? {} : { days };
  if (imported.time === undefined || mine.time === undefined) {
    return { ...apart, points };
  }
  const minutes = days * DAY_MINUTES + minutesOf(mine.time) - minutesOf(imported.time);
  return { ...apart, minutes, points };
}

/**
 * Whether one of my matches of the same table, game and winners may be the match of the file
 * (K4, Specification 3.9): on the same day; across midnight (PO 09.12.2026) on the day before or
 * after, if both have a time at most {@link MIDNIGHT_MINUTES} apart or the later one has none,
 * because a result entered by hand after midnight gets the day of entry without a time.
 */
export function isPossibleDuplicate(imported: Match, mine: Match): boolean {
  const { days, minutes } = duplicateHint(imported, mine);
  if (days === undefined) {
    return true;
  }
  if (Math.abs(days) !== 1) {
    return false;
  }
  const later = days > 0 ? mine : imported;
  return (
    later.time === undefined || (minutes !== undefined && Math.abs(minutes) <= MIDNIGHT_MINUTES)
  );
}

/**
 * The match of mine to offer for a possible duplicate (P3 of I4-F), only where nothing speaks
 * against it: free (E-87), points not different, at most {@link SUGGESTION_MINUTES} apart, or
 * without a time on the same day; a match on another day without a time is only asked. The same
 * points come first, then the nearest time; two equally good leave the choice to the user
 * (PO 09.12.2026). Nothing is preselected (US-EI-05 AK-1); the user confirms it.
 */
export function suggestedDuplicate(question: DuplicateChoices): Match | undefined {
  const fitting = question.local
    .filter((choice) => choice.blockedBy === undefined)
    .map((choice) => ({
      match: choice.record,
      hint: duplicateHint(question.imported, choice.record),
    }))
    .filter(
      ({ hint }) =>
        hint.points !== 'different' &&
        (hint.minutes === undefined
          ? hint.days === undefined
          : Math.abs(hint.minutes) <= SUGGESTION_MINUTES),
    );
  const distance = (hint: DuplicateHint): number =>
    hint.minutes === undefined ? Number.POSITIVE_INFINITY : Math.abs(hint.minutes);
  // Two without a time are equally far: Infinity minus Infinity would not be 0.
  const closer = (a: DuplicateHint, b: DuplicateHint): number =>
    distance(a) === distance(b) ? 0 : distance(a) - distance(b);
  const order = (a: DuplicateHint, b: DuplicateHint): number =>
    Number(b.points === 'same') - Number(a.points === 'same') || closer(a, b);
  fitting.sort((a, b) => order(a.hint, b.hint));
  const [best, next] = fitting;
  if (best === undefined || (next !== undefined && order(best.hint, next.hint) === 0)) {
    return undefined;
  }
  return best.match;
}
