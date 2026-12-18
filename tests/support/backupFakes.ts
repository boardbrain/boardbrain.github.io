import type {
  AppStateChanges,
  AppStateRepository,
  BackupRepositories,
  BackupStore,
  ImportHistoryRepository,
  SettingsRepository,
  SnapshotRepository,
  StoredSession,
} from '@/app/ports';
import {
  EMPTY_IMPORT_HISTORY,
  type AppState,
  type ImportHistory,
  type Snapshot,
} from '@/core/backup';
import type { UserData } from '@/core/exchange';
import type { IsoTimestamp } from '@/core/model';
import type { ScorePad } from '@/core/scorepad';
import { settingsOf, withSettingsChanges } from '@/core/settings';
import { assert } from '@/core/shared';

/**
 * Version of the app that tests write into export files and snapshots.
 */
export const TEST_APP_VERSION = '0.4.0';

/**
 * Snapshots and state data of one transaction in memory: work on copies, taken over on success.
 */
export class SnapshotDraft {
  snapshots: Snapshot[];
  appState: AppState;
  importHistory: ImportHistory;

  constructor(
    snapshots: readonly Snapshot[],
    appState: AppState,
    importHistory: ImportHistory = EMPTY_IMPORT_HISTORY,
  ) {
    this.snapshots = snapshots.map((snapshot) => structuredClone(snapshot));
    this.appState = { ...appState };
    this.importHistory = structuredClone(importHistory);
  }

  snapshotRepository(): SnapshotRepository {
    return {
      get: (id) =>
        Promise.resolve(structuredClone(this.snapshots.find((snapshot) => snapshot.id === id))),
      keys: () =>
        Promise.resolve(
          this.snapshots.map(({ id, createdAt, reason }) => ({ id, createdAt, reason })),
        ),
      add: (snapshot) => {
        assert(
          this.snapshots.every((stored) => stored.id !== snapshot.id),
          `no snapshot ${snapshot.id} yet`,
        );
        this.snapshots.push(structuredClone(snapshot));
        return Promise.resolve();
      },
      delete: (ids) => {
        this.snapshots = this.snapshots.filter((snapshot) => !ids.includes(snapshot.id));
        return Promise.resolve();
      },
    };
  }

  appStateRepository(): AppStateRepository {
    return {
      get: () => Promise.resolve({ ...this.appState }),
      update: (changes: AppStateChanges) => {
        this.appState = { ...this.appState, ...changes };
        return Promise.resolve();
      },
    };
  }

  importHistoryRepository(): ImportHistoryRepository {
    return {
      get: () => Promise.resolve(structuredClone(this.importHistory)),
      put: (history) => {
        this.importHistory = structuredClone(history);
        return Promise.resolve();
      },
    };
  }

  /** Records a change of the settings like the repositories of `infra/db` (Architecture 7.4). */
  recordSettingsChange(at: IsoTimestamp): void {
    this.appState = { ...this.appState, lastSettingsChangeAt: at };
  }

  /** Records a change of user data like the repositories of `infra/db` (Architecture 7.4). */
  recordChange(at: IsoTimestamp): void {
    this.appState = {
      ...this.appState,
      lastUserDataChangeAt: at,
      firstDataAt: this.appState.firstDataAt ?? at,
    };
  }
}

/**
 * The settings of one transaction in memory as `meta.settings` stores them: work on a copy, taken
 * over on success.
 */
export class SettingsDraft {
  stored: Readonly<Record<string, unknown>> | undefined;

  constructor(stored: Readonly<Record<string, unknown>> | undefined) {
    this.stored = structuredClone(stored);
  }

  /** The repository; a change is recorded in the state data of `draft` (Architecture 7.4). */
  repository(draft: Pick<SnapshotDraft, 'recordSettingsChange'>): SettingsRepository {
    return {
      get: () => Promise.resolve(settingsOf(this.stored)),
      change: (changes, at) => {
        this.stored = withSettingsChanges(this.stored, changes);
        draft.recordSettingsChange(at);
        return Promise.resolve();
      },
    };
  }
}

/**
 * Storage stand-in for tests of the backup and export services (Architecture 14.1). A
 * transaction works on copies and only takes them over if `work` completes.
 */
export class InMemoryBackupStore implements BackupStore {
  data: UserData = { persons: [], groups: [], games: [], matches: [] };
  snapshots: readonly Snapshot[] = [];
  appState: AppState = {};
  importHistory: ImportHistory = EMPTY_IMPORT_HISTORY;
  session: StoredSession | undefined = undefined;
  scorePad: ScorePad | undefined = undefined;
  /** `meta.settings` as stored; `undefined` like a database before I6. */
  settings: Readonly<Record<string, unknown>> | undefined = undefined;

  async transaction<T>(work: (repositories: BackupRepositories) => Promise<T>): Promise<T> {
    let data = structuredClone(this.data);
    const draft = new SnapshotDraft(this.snapshots, this.appState, this.importHistory);
    const settings = new SettingsDraft(this.settings);
    const result = await work({
      userData: {
        readAll: () => Promise.resolve(structuredClone(data)),
        replaceAll: (replacement, at) => {
          data = structuredClone(replacement);
          draft.recordChange(at);
          return Promise.resolve();
        },
        putAll: (records, at) => {
          const put = <T extends { readonly id: string }>(
            current: readonly T[],
            written: readonly T[],
          ): T[] => {
            const ids = new Set(written.map((record) => record.id));
            return [
              ...current.filter((record) => !ids.has(record.id)),
              ...structuredClone(written),
            ];
          };
          data = {
            persons: put(data.persons, records.persons),
            groups: put(data.groups, records.groups),
            games: put(data.games, records.games),
            matches: put(data.matches, records.matches),
          };
          draft.recordChange(at);
          return Promise.resolve();
        },
      },
      snapshots: draft.snapshotRepository(),
      appState: draft.appStateRepository(),
      importHistory: draft.importHistoryRepository(),
      session: {
        get: () =>
          Promise.resolve(this.session === undefined ? undefined : structuredClone(this.session)),
      },
      scorePad: {
        get: () =>
          Promise.resolve(this.scorePad === undefined ? undefined : structuredClone(this.scorePad)),
      },
      settings: settings.repository(draft),
    });
    this.data = data;
    this.settings = settings.stored;
    this.snapshots = draft.snapshots;
    this.appState = draft.appState;
    this.importHistory = draft.importHistory;
    return result;
  }
}
