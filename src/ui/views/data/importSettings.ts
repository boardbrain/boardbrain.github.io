import type { AccentColor, AppSettings, SettingsChanges, Theme } from '@/core/settings';
import { t, type TextKey } from '@/i18n/t';

const THEME_NAMES: Readonly<Record<Theme, TextKey>> = {
  wood: 'einstellungen.designs.wood',
  ocean: 'einstellungen.designs.ocean',
  forest: 'einstellungen.designs.forest',
  glass: 'einstellungen.designs.glass',
};

const ACCENT_NAMES: Readonly<Record<AccentColor, TextKey>> = {
  indigo: 'einstellungen.akzente.indigo',
  blue: 'einstellungen.akzente.blue',
  teal: 'einstellungen.akzente.teal',
  green: 'einstellungen.akzente.green',
  amber: 'einstellungen.akzente.amber',
  berry: 'einstellungen.akzente.berry',
};

// The settings that are switched on or off, in the order of the settings.
const SWITCHES = ['hidesCatan', 'keepsScreenOn', 'friendlyStatistics'] as const;

function onOff(isOn: boolean): string {
  return t(isOn ? 'einstellungen.an' : 'einstellungen.aus');
}

function accentName(accent: AccentColor | null): string {
  return t(accent === null ? 'einstellungen.akzente.standard' : ACCENT_NAMES[accent]);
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
      : line('einstellungen.namen.theme', t(THEME_NAMES[theme]), t(THEME_NAMES[mine.theme])),
    accent === undefined
      ? null
      : line('einstellungen.namen.accent', accentName(accent), accentName(mine.accent)),
    ...SWITCHES.map((name) => {
      const isOn = changes[name];
      return isOn === undefined
        ? null
        : line(`einstellungen.namen.${name}`, onOff(isOn), onOff(mine[name]));
    }),
  ].filter((text) => text !== null);
}
