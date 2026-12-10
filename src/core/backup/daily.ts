import type { LocalDate } from '@/core/model';
import { millisecondsOf, type AppState } from './appState';

/**
 * Whether the snapshot "Täglich" is due (FA-DS-04, US-DS-01 AK-3, Architecture 9.2): at the first
 * start or return to the foreground on a calendar day, if something changed since the last
 * snapshot. A snapshot "Vor …" holds the state before its change and carries the same moment as
 * the change, so a change at the moment of the last snapshot counts as not yet saved.
 */
export function isDailySnapshotDue(state: AppState, today: LocalDate): boolean {
  const { lastDailyCheckDate, lastUserDataChangeAt, lastSnapshotAt } = state;
  if (lastDailyCheckDate === today || lastUserDataChangeAt === undefined) {
    return false;
  }
  return (
    lastSnapshotAt === undefined ||
    millisecondsOf(lastUserDataChangeAt) >= millisecondsOf(lastSnapshotAt)
  );
}
