import type { IsoTimestamp, LocalDate } from '@/core/model';

/**
 * State data of the app in `meta.state` (Architecture 7.4): when what happened, for snapshots
 * and reminders. No user data; a restore keeps it apart from the time of the change.
 */
export type AppState = {
  /** Last change to persons, groups, games or matches (snapshot "Täglich"). */
  readonly lastUserDataChangeAt?: IsoTimestamp;
  /** Last change of the settings ("Seitdem" since the last full backup). */
  readonly lastSettingsChangeAt?: IsoTimestamp;
  /** Moment of the last full backup that was passed on (US-EI-01 AK-5). */
  readonly lastFullBackupAt?: IsoTimestamp;
  /** First creation of data (export reminder without a previous full backup). */
  readonly firstDataAt?: IsoTimestamp;
  /** Moment of the newest snapshot (snapshot "Täglich"). */
  readonly lastSnapshotAt?: IsoTimestamp;
  /** Local day of the last check for the snapshot "Täglich". */
  readonly lastDailyCheckDate?: LocalDate;
  /** "Später" at the export reminder hides it until then (US-EI-07 AK-2). */
  readonly reminderSnoozedUntil?: IsoTimestamp;
  /** Moment the one-time hint on data loss was closed (US-DS-04 AK-2). */
  readonly dataLossNoticeSeenAt?: IsoTimestamp;
  /** Moment the hint to install the app was put away for good (US-IS-02 AK-3). */
  readonly installHintDismissedAt?: IsoTimestamp;
};

/**
 * Milliseconds since 1970 of a timestamp; timestamps from other devices may be written
 * differently, so they are never compared as text.
 */
export function millisecondsOf(at: IsoTimestamp): number {
  return Date.parse(at);
}
