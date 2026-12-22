/**
 * A setting a hint can lead to; the settings page lets it light up (design I6-B).
 */
export type SettingKey = 'hidesCatan';

/** State of a link to the settings that lights up one setting. */
export type SettingsLinkState = { readonly highlight: SettingKey };

/** Link state for "Ich hasse Catan!", e.g. from "Catan ausgeblendet". */
export const CATAN_SETTING_LINK: SettingsLinkState = { highlight: 'hidesCatan' };

/**
 * The setting to light up from the state of the link, `null` without one.
 */
export function highlightedSetting(state: unknown): SettingKey | null {
  if (typeof state !== 'object' || state === null || !('highlight' in state)) {
    return null;
  }
  return state.highlight === 'hidesCatan' ? 'hidesCatan' : null;
}
