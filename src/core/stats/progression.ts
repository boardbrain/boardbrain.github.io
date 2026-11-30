import type { Match, PersonId } from '@/core/model';

/**
 * The wins of one person after each match of the filter (US-ST-04 AK-1): `wins[0]` is 0 before
 * the first match, `wins[i]` the state after match `i`.
 */
export type PersonProgression = {
  readonly personId: PersonId;
  readonly wins: readonly number[];
};

/**
 * Number of matches in the filter from which the statistics show the progression of the wins
 * (US-ST-04 AK-4, E-60): with fewer, a line would be little more than one jump.
 */
export const PROGRESSION_MIN_MATCHES = 3;

/**
 * The cumulative wins per person over the matches (US-ST-04 AK-1, FA-ST-04). `matches` must be
 * in chronological order (Specification 3.7) and all participants took part in every match
 * (E-41). Only a sole winner climbs; a draw is no win (3.8, FA-ST-05). The persons keep the order
 * of `participants`.
 */
export function winProgression(
  matches: readonly Match[],
  participants: readonly PersonId[],
): PersonProgression[] {
  return participants.map((personId) => {
    const wins = [0];
    let count = 0;
    for (const match of matches) {
      if (match.winnerIds.length === 1 && match.winnerIds[0] === personId) {
        count++;
      }
      wins.push(count);
    }
    return { personId, wins };
  });
}
