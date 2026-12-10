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

/** What makes a full backup due (FA-EI-05): its age, the results since, or both. */
export type BackupDue = {
  /** Data changed and the last full backup (or the first data) is more than 30 days ago. */
  readonly isOld: boolean;
  /** Data changed and at least 10 results were recorded since the last full backup. */
  readonly hasManyResults: boolean;
};

/**
 * Whether a full backup is due (FA-EI-05, Specification 3.11), regardless of "Später": data
 * changed since the last full backup, and it (or the first data) is more than 30 days ago or at
 * least 10 results were recorded since. The page "Daten" marks the value that makes it due (design
 * I4-B, decision of the Product Owner 04.12.2026); the reminder uses the same rule.
 * @param recordedAt When each stored result was recorded.
 */
export function backupDue(
  state: AppState,
  now: IsoTimestamp,
  recordedAt: readonly IsoTimestamp[],
): BackupDue {
  const backup = latest(state.lastFullBackupAt);
  const change = latest(state.lastUserDataChangeAt, state.lastSettingsChangeAt);
  if (change === undefined || (backup !== undefined && change <= backup)) {
    return { isOld: false, hasManyResults: false };
  }
  const since = backup ?? latest(state.firstDataAt);
  const newResults = recordedAt.filter(
    (at) => backup === undefined || millisecondsOf(at) > backup,
  ).length;
  return {
    isOld: since !== undefined && millisecondsOf(now) - since > REMINDER_AFTER_DAYS * DAY,
    hasManyResults: newResults >= REMINDER_AFTER_RESULTS,
  };
}

/**
 * Whether the reminder of a full backup appears (US-EI-07, FA-EI-05, Specification 3.11): a full
 * backup is due ({@link backupDue}) and the reminder was not hidden with "Später". Only a full
 * backup resets it (AK-5).
 * @param recordedAt When each stored result was recorded.
 */
export function isExportReminderDue(
  state: AppState,
  now: IsoTimestamp,
  recordedAt: readonly IsoTimestamp[],
): boolean {
  const snoozed = latest(state.reminderSnoozedUntil);
  if (snoozed !== undefined && millisecondsOf(now) < snoozed) {
    return false;
  }
  const { isOld, hasManyResults } = backupDue(state, now, recordedAt);
  return isOld || hasManyResults;
}

/** What the reminder of a full backup tells (US-EI-07 AK-1, design I4-G). */
export type ExportReminder = {
  /** Moment of the last full backup; missing if there never was one. */
  readonly lastFullBackupAt?: IsoTimestamp;
  /** Results recorded after it, or all results if there never was one. */
  readonly resultsSince: number;
  /** The last full backup (or the first data) is more than 30 days ago. */
  readonly isOld: boolean;
  /** At least 10 results were recorded since the last full backup. */
  readonly hasManyResults: boolean;
};

/**
 * The reminder of a full backup if it is due ({@link isExportReminderDue}), with what makes it due,
 * or `null` (US-EI-07, FA-EI-05, Specification 3.11).
 * @param recordedAt When each stored result was recorded.
 */
export function exportReminderOf(
  state: AppState,
  now: IsoTimestamp,
  recordedAt: readonly IsoTimestamp[],
): ExportReminder | null {
  if (!isExportReminderDue(state, now, recordedAt)) {
    return null;
  }
  const { lastFullBackupAt, resultsSince } = sinceFullBackup(state, recordedAt);
  return {
    ...(lastFullBackupAt === undefined ? {} : { lastFullBackupAt }),
    resultsSince,
    ...backupDue(state, now, recordedAt),
  };
}

/**
 * Until when "Später" hides the reminder (US-EI-07 AK-2).
 */
export function snoozeExportReminder(now: IsoTimestamp): IsoTimestamp {
  return new Date(millisecondsOf(now) + REMINDER_SNOOZE_DAYS * DAY).toISOString();
}

/** What changed since the last full backup, as the dialog before an update tells (US-UP-02 AK-2). */
export type SinceFullBackup = {
  /** Moment of the last full backup; missing if there never was one. */
  readonly lastFullBackupAt?: IsoTimestamp;
  /** Results recorded after it, or all results if there never was one. */
  readonly resultsSince: number;
  /** Whether user data or settings changed after it (or at all, if there never was one). */
  readonly hasChanges: boolean;
};

/**
 * The state of the last full backup for the dialog before an update (US-UP-02 AK-2, FA-UP-03): its
 * date and the results recorded since, or that nothing changed since.
 * @param recordedAt When each stored result was recorded.
 */
export function sinceFullBackup(
  state: AppState,
  recordedAt: readonly IsoTimestamp[],
): SinceFullBackup {
  const backup = latest(state.lastFullBackupAt);
  const change = latest(state.lastUserDataChangeAt, state.lastSettingsChangeAt);
  const isAfterBackup = (at: number): boolean => backup === undefined || at > backup;
  return {
    ...(state.lastFullBackupAt === undefined ? {} : { lastFullBackupAt: state.lastFullBackupAt }),
    resultsSince: recordedAt.filter((at) => isAfterBackup(millisecondsOf(at))).length,
    hasChanges: change !== undefined && isAfterBackup(change),
  };
}
