/**
 * Public interface of the module `core/backup`: retention of snapshots, triggers and reminders (FA-DS-*).
 *
 * Other modules import only through this file (Architecture 4.3).
 */
export { type AppState } from './appState';
export {
  compareUserData,
  hasChanges,
  isSameRecord,
  type KindChanges,
  type UserDataChanges,
} from './compare';
export { isDailySnapshotDue } from './daily';
export {
  adoptEffective,
  EMPTY_IMPORT_HISTORY,
  IMPORT_HISTORY_SIZE,
  isEffectiveImport,
  recordImport,
  type ImportHistory,
  type ImportRecord,
} from './importHistory';
export { isDataLossNoticeDue } from './notice';
export {
  backupDue,
  exportReminderOf,
  isExportReminderDue,
  sinceFullBackup,
  snoozeExportReminder,
  type BackupDue,
  type ExportReminder,
  type SinceFullBackup,
} from './reminder';
export {
  DAYS_KEPT,
  NEWEST_KEPT,
  PROTECTED_IMPORTS,
  SNAPSHOT_LIMIT,
  snapshotsToRemove,
  WEEKS_KEPT,
  type RetentionContext,
} from './retention';
export {
  createSnapshot,
  SNAPSHOT_REASONS,
  type NewSnapshotFields,
  type Snapshot,
  type SnapshotKey,
  type SnapshotReason,
} from './snapshot';
