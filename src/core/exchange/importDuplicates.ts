import type { LocalTime, Match } from '@/core/model';
import type { ImportQuestion } from './importAnalysis';

/**
 * How the points (or places by hand) of a match of the file compare with mine (P3 of I4-F):
 * the same, different, only in the file, only here, or in neither.
 */
export type PointsComparison = 'same' | 'different' | 'file-only' | 'here-only' | 'none';

/**
 * What tells a possible duplicate apart (P3 of I4-F): how many minutes mine was later (negative:
 * earlier), if both have a time, and how the points compare. The time never decides whether two
 * matches are the same; it only helps (Specification 3.9 K4).
 */
export type DuplicateHint = {
  readonly minutes?: number;
  readonly points: PointsComparison;
};

/** At most this far apart, a match of mine is offered as the same one (P3 of I4-F). */
export const SUGGESTION_MINUTES = 60;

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
  if (imported.time === undefined || mine.time === undefined) {
    return { points };
  }
  return { minutes: minutesOf(mine.time) - minutesOf(imported.time), points };
}

/**
 * The match of mine to offer for a possible duplicate (P3 of I4-F), only where nothing speaks
 * against it: free (E-87), points not different, at most {@link SUGGESTION_MINUTES} apart or
 * without a time. The same points come first, then the nearest time. Nothing is preselected
 * (US-EI-05 AK-1); the user confirms it.
 */
export function suggestedDuplicate(
  question: Extract<ImportQuestion, { kind: 'match-duplicate' }>,
): Match | undefined {
  const fitting = question.local
    .filter((choice) => choice.blockedBy === undefined)
    .map((choice) => ({
      match: choice.record,
      hint: duplicateHint(question.imported, choice.record),
    }))
    .filter(
      ({ hint }) =>
        hint.points !== 'different' &&
        (hint.minutes === undefined || Math.abs(hint.minutes) <= SUGGESTION_MINUTES),
    );
  const distance = (hint: DuplicateHint): number =>
    hint.minutes === undefined ? Number.POSITIVE_INFINITY : Math.abs(hint.minutes);
  fitting.sort(
    (a, b) =>
      Number(b.hint.points === 'same') - Number(a.hint.points === 'same') ||
      distance(a.hint) - distance(b.hint),
  );
  return fitting[0]?.match;
}
