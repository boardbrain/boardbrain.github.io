const LINKED_SETTINGS = ['hidesCatan', 'friendlyStatistics'] as const;

/**
 * A setting a hint can lead to; the settings page lets it light up (designs I6-B, I6-B2).
 */
export type SettingKey = (typeof LINKED_SETTINGS)[number];

/** State of a link to the settings that lights up one setting. */
export type SettingsLinkState = { readonly highlight: SettingKey };

/**
 * The setting to light up from the state of the link, `null` without one.
 */
export function highlightedSetting(state: unknown): SettingKey | null {
  if (typeof state !== 'object' || state === null || !('highlight' in state)) {
    return null;
  }
  return LINKED_SETTINGS.find((key) => key === state.highlight) ?? null;
}
