/**
 * Public interface of the module `core/results`: result rules, plausibility warnings, places
 * from points or a ranking, the best scorers, sorting of matches, the matches entered last
 * (FA-ER-*, US-EI-02, Specification 3.6, 3.7).
 *
 * Other modules import only through this file (Architecture 4.3). The rules know no game: what a
 * game allows comes as `ResultRules` from its module (ADR-028).
 */
export {
  bestScorers,
  durationMinutesOf,
  LONG_DURATION_MINUTES,
  placesOf,
  plausibilityWarnings,
  type PlausibilityWarning,
  type ResultOutcome,
  withWinnersFromScores,
} from './evaluation';
export {
  LAST_ENTERED_GAP_HOURS,
  lastEnteredMatches,
  playedSpan,
  type LastEntered,
} from './lastEntered';
export { compareMatches, sortMatches, type MatchMoment } from './order';
export { playedGames, type PlayedGame } from './played';
export {
  checkResult,
  checkStoredResult,
  MAX_NOTES_LENGTH,
  MAX_SCORE,
  resultErrors,
  type ResultContent,
  type ResultError,
  type ResultInput,
  type ResultRules,
  type StoredResultCheck,
} from './rules';
