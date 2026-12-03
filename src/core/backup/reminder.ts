import type { IsoTimestamp } from '@/core/model';
import { millisecondsOf, type AppState } from './appState';

const DAY = 24 * 60 * 60 * 1000;

/**
 * Days after the last full backup, or the first data, after which the reminder appears
 * (FA-EI-05, Specification 3.11).
 */
export const REMINDER_AFTER_DAYS = 30;

/**
 * New results since the last full backup after which the reminder appears (FA-EI-05).
 */
export const REMINDER_AFTER_RESULTS = 10;

/**
 * Days that "Später" hides the reminder (US-EI-07 AK-2).
 */
export const REMINDER_SNOOZE_DAYS = 7;

function latest(...moments: readonly (IsoTimestamp | undefined)[]): number | undefined {
  const known = moments.flatMap((at) => (at === undefined ? [] : [millisecondsOf(at)]));
  return known.length === 0 ? undefined : Math.max(...known);
}

/**
 * Whether the reminder of a full backup appears (US-EI-07, FA-EI-05, Specification 3.11): data
 * changed since the last full backup, it was not hidden with "Später", and the last full backup
 * (or the first data) is more than 30 days ago or at least 10 results were recorded since. Only a
 * full backup resets it (AK-5).
 * @param recordedAt When each stored result was recorded.
 */
export function isExportReminderDue(
  state: AppState,
  now: IsoTimestamp,
  recordedAt: readonly IsoTimestamp[],
): boolean {
  const backup = latest(state.lastFullBackupAt);
  const change = latest(state.lastUserDataChangeAt, state.lastSettingsChangeAt);
  if (change === undefined || (backup !== undefined && change <= backup)) {
    return false;
  }
  const current = millisecondsOf(now);
  const snoozed = latest(state.reminderSnoozedUntil);
  if (snoozed !== undefined && current < snoozed) {
    return false;
  }
  const since = backup ?? latest(state.firstDataAt);
  if (since !== undefined && current - since > REMINDER_AFTER_DAYS * DAY) {
    return true;
  }
  const newResults = recordedAt.filter(
    (at) => backup === undefined || millisecondsOf(at) > backup,
  ).length;
  return newResults >= REMINDER_AFTER_RESULTS;
}

/**
 * Until when "Später" hides the reminder (US-EI-07 AK-2).
 */
export function snoozeExportReminder(now: IsoTimestamp): IsoTimestamp {
  return new Date(millisecondsOf(now) + REMINDER_SNOOZE_DAYS * DAY).toISOString();
}
