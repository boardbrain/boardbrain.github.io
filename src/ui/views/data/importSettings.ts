import type { AppSettings, SettingsChanges } from '@/core/settings';
import { t, type TextKey } from '@/i18n/t';
import { accentName, themeName } from '@/ui/views/settings/settingNames';

// The settings that are switched on or off, in the order of `SETTING_NAMES`.
const SWITCHES = ['hidesCatan', 'keepsScreenOn', 'friendlyStatistics'] as const;

function onOff(isOn: boolean): string {
  return t(isOn ? 'einstellungen.an' : 'einstellungen.aus');
}

function line(name: TextKey, incoming: string, mine: string): string {
  return t('einstellungen.statt', { name: t(name), neu: incoming, alt: mine });
}

/**
 * The settings of a file that differ from mine, one line each in the fixed order of the settings,
 * e.g. "Ich hasse Catan!: an statt aus" (FA-EI-10, design I6-B I1).
 */
export function settingsLines(changes: SettingsChanges, mine: AppSettings): readonly string[] {
  const { theme, accent } = changes;
  return [
    theme === undefined
      ? null
      : line('einstellungen.namen.theme', themeName(theme), themeName(mine.theme)),
    accent === undefined
      ? null
      : line('einstellungen.namen.accent', accentName(accent), accentName(mine.accent)),
    // US-GB-01 AK-6: a file can only bring "Glas" along, never take it away.
    changes.hasGlass === true ? t('einstellungen.glasDabei') : null,
    ...SWITCHES.map((name) => {
      const isOn = changes[name];
      return isOn === undefined
        ? null
        : line(`einstellungen.namen.${name}`, onOff(isOn), onOff(mine[name]));
    }),
  ].filter((text) => text !== null);
}
