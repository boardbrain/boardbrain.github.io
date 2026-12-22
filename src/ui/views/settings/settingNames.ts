import type { AccentColor, Theme } from '@/core/settings';
import { t, type TextKey } from '@/i18n/t';

const THEME_NAMES: Readonly<Record<Theme, TextKey>> = {
  wood: 'einstellungen.designs.wood',
  ocean: 'einstellungen.designs.ocean',
  forest: 'einstellungen.designs.forest',
  glass: 'einstellungen.designs.glass',
};

const ACCENT_NAMES: Readonly<Record<AccentColor, TextKey>> = {
  amber: 'einstellungen.akzente.amber',
  moss: 'einstellungen.akzente.moss',
  green: 'einstellungen.akzente.green',
  teal: 'einstellungen.akzente.teal',
  sky: 'einstellungen.akzente.sky',
  blue: 'einstellungen.akzente.blue',
  violet: 'einstellungen.akzente.violet',
  berry: 'einstellungen.akzente.berry',
  copper: 'einstellungen.akzente.copper',
  sage: 'einstellungen.akzente.sage',
  patina: 'einstellungen.akzente.patina',
  dove: 'einstellungen.akzente.dove',
  plum: 'einstellungen.akzente.plum',
  brook: 'einstellungen.akzente.brook',
  heather: 'einstellungen.akzente.heather',
  raspberry: 'einstellungen.akzente.raspberry',
};

/** The name of a design, e.g. "Holz" (US-GB-01). */
export function themeName(theme: Theme): string {
  return t(THEME_NAMES[theme]);
}

/** The name of an accent colour; none chosen is "Standard" (US-GB-01). */
export function accentName(accent: AccentColor | null): string {
  return t(accent === null ? 'einstellungen.akzente.standard' : ACCENT_NAMES[accent]);
}
