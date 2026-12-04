/**
 * Public interface of the module `core/backup`: retention of snapshots, triggers and reminders (FA-DS-*).
 *
 * Other modules import only through this file (Architecture 4.3).
 */
export { type AppState } from './appState';
export { isDailySnapshotDue } from './daily';
export { backupDue, isExportReminderDue, snoozeExportReminder, type BackupDue } from './reminder';
export { snapshotsToRemove } from './retention';
export {
  createSnapshot,
  SNAPSHOT_REASONS,
  type NewSnapshotFields,
  type Snapshot,
  type SnapshotKey,
  type SnapshotReason,
} from './snapshot';
