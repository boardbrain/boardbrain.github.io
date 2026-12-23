import type { AccentColor, Theme } from '@/core/settings';
import { t, type TextKey } from '@/i18n/t';

const THEME_NAMES: Readonly<Record<Theme, TextKey>> = {
  wood: 'einstellungen.designs.wood',
  felt: 'einstellungen.designs.felt',
  slate: 'einstellungen.designs.slate',
  velvet: 'einstellungen.designs.velvet',
  glass: 'einstellungen.designs.glass',
};

const ACCENT_NAMES: Readonly<Record<AccentColor, TextKey>> = {
  amber: 'einstellungen.akzente.amber',
  'moss-sand': 'einstellungen.akzente.mossSand',
  'plum-gold': 'einstellungen.akzente.plumGold',
  'sage-gold': 'einstellungen.akzente.sageGold',
  'red-ivory': 'einstellungen.akzente.redIvory',
  'dove-chalk': 'einstellungen.akzente.doveChalk',
  'sage-yellow': 'einstellungen.akzente.sageYellow',
  'plum-ice': 'einstellungen.akzente.plumIce',
  'dove-silver': 'einstellungen.akzente.doveSilver',
  violet: 'einstellungen.akzente.violet',
  berry: 'einstellungen.akzente.berry',
};

/** The name of a design, e.g. "Holz" (US-GB-01). */
export function themeName(theme: Theme): string {
  return t(THEME_NAMES[theme]);
}

/** The name of an accent colour; none chosen is "Standard" (US-GB-01). */
export function accentName(accent: AccentColor | null): string {
  return t(accent === null ? 'einstellungen.akzente.standard' : ACCENT_NAMES[accent]);
}
