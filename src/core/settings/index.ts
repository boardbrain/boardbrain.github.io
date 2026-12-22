/**
 * Public interface of the module `core/settings`: the settings of the app with their defaults
 * and their tolerant reading (US-GB-01, US-SP-05, US-NB-06, US-ST-07; Architecture 4.4, 7.3).
 *
 * Other modules import only through this file (Architecture 4.3).
 */
export {
  ACCENT_COLORS,
  accentChange,
  accentChoice,
  changedSettings,
  DEFAULT_SETTINGS,
  defaultAccent,
  knownSettings,
  SETTING_NAMES,
  settingsOf,
  themeChange,
  THEMES,
  withSettingsChanges,
  type AccentColor,
  type AppSettings,
  type SettingsChanges,
  type Theme,
} from './settings';
