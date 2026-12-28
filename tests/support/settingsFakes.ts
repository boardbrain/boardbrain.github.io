import type { SettingsRepositories, SettingsStore, StoredSession } from '@/app/ports';
import type { AppState } from '@/core/backup';
import { SettingsDraft, SnapshotDraft } from './backupFakes';

/**
 * Storage stand-in for tests of the settings service (Architecture 14.1). A transaction works on
 * copies and only takes them over if `work` completes, like a database transaction.
 */
export class InMemorySettingsStore implements SettingsStore {
  /** `meta.settings` as stored; `undefined` like a database before I6. */
  settings: Readonly<Record<string, unknown>> | undefined = undefined;
  appState: AppState = {};
  /** The running match, only read for the lock of "Ich hasse Catan!" (US-SP-05 AK-8). */
  session: StoredSession | undefined = undefined;
  /** How many changes were written. */
  writes = 0;

  async transaction<T>(work: (repositories: SettingsRepositories) => Promise<T>): Promise<T> {
    const draft = new SnapshotDraft([], this.appState);
    const settings = new SettingsDraft(this.settings);
    const repository = settings.repository(draft);
    let written = 0;
    const result = await work({
      settings: {
        get: () => repository.get(),
        change: (changes, at) => {
          written += 1;
          return repository.change(changes, at);
        },
      },
      session: { get: () => Promise.resolve(this.session) },
    });
    this.settings = settings.stored;
    this.appState = draft.appState;
    this.writes += written;
    return result;
  }
}
