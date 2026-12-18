/**
 * Public interface of the module `core/settings`: the settings of the app with their defaults
 * and their tolerant reading (US-GB-01, US-SP-05, US-NB-06, US-ST-07; Architecture 4.4, 7.3).
 *
 * Other modules import only through this file (Architecture 4.3).
 */
export {
  ACCENT_COLORS,
  changedSettings,
  DEFAULT_SETTINGS,
  knownSettings,
  SETTING_NAMES,
  settingsOf,
  THEMES,
  withSettingsChanges,
  type AccentColor,
  type AppSettings,
  type SettingName,
  type SettingsChanges,
  type Theme,
} from './settings';
