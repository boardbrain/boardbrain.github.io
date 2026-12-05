import type { BoardBrainDb } from './database';
import { latestSchemaVersion } from './schema';

/**
 * Whether the opened database was upgraded by a newer build than this app (ADR-035, R5): Dexie 4
 * opens it without an error and reports the version of this app, only the native version of
 * IndexedDB tells (Dexie stores version × 10). The app must then not work on it, but offer the
 * newest build. Measured with Dexie 4.4.7 on 05.12.2026.
 */
export function isNewerThanApp(db: BoardBrainDb): boolean {
  return Math.floor(db.backendDB().version / 10) > latestSchemaVersion();
}

/**
 * Calls `callback` when another window upgrades the database, i.e. a newer build runs there
 * (R6). Dexie then closes the database of this window; the callback loads the window anew.
 */
export function onUpgradeElsewhere(db: BoardBrainDb, callback: () => void): void {
  db.on('versionchange', () => {
    callback();
  });
}
