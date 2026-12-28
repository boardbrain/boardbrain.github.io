import type { Clock, SettingsStore } from '@/app/ports';
import { changedSettings, type AppSettings, type SettingsChanges } from '@/core/settings';
import { err, ok, type Result } from '@/core/shared';
import type { SessionActiveError } from './sessionService';

/**
 * Changing the settings (Architecture 4.4): design and accent colour (US-GB-01),
 * "Ich hasse Catan!" (US-SP-05), "Bildschirm anlassen" (US-NB-06) and "Freundliche Statistik"
 * (US-ST-07). The UI reads them with the read hook `useSettings`.
 */
export type SettingsService = {
  /**
   * Stores the given settings (US-GB-01 AK-3, US-NB-06 AK-1, US-ST-07 AK-1); a change counts for
   * "Seitdem" (`lastSettingsChangeAt`, Architecture 7.4). Writes nothing if nothing changes.
   * Switching "Ich hasse Catan!" on is rejected with `session-active` while a Catan match is in
   * generation or running (US-SP-05 AK-8): there is never a running Catan match while Catan is
   * hidden. The UI then offers to end it. Switching it off is never locked (AK-2). The setting
   * never changes stored tables (AK-7). Returns the settings afterwards.
   */
  change(changes: SettingsChanges): Promise<Result<AppSettings, SessionActiveError>>;
};

/**
 * Dependencies of the settings service, composed in `src/main.tsx`.
 */
export type SettingsServiceDependencies = {
  readonly store: SettingsStore;
  readonly clock: Clock;
};

/**
 * Creates the settings service. The lock and the change happen in one transaction, so a match
 * started in another window cannot slip in between (Architecture 10.4).
 */
export function createSettingsService(deps: SettingsServiceDependencies): SettingsService {
  const { store, clock } = deps;
  return {
    change(changes) {
      return store.transaction(async (repositories) => {
        const current = await repositories.settings.get();
        const changed = changedSettings(current, changes);
        if (changed === null) {
          return ok(current);
        }
        // US-SP-05 AK-8, FA-AB-09: a session of an unknown version locks as well.
        if (changed.hidesCatan === true && (await repositories.session.get()) !== undefined) {
          return err('session-active');
        }
        await repositories.settings.change(changed, clock.now());
        return ok({ ...current, ...changed });
      });
    },
  };
}
