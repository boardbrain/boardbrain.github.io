/**
 * Keys of the designs (US-GB-01 AK-1, NFA-GB-03): "Holz", "Filz", "Schiefer", "Samt" and the hidden
 * "Glas". Only keys are stored; the colour values live in the design tokens (NFA-GB-05).
 */
export const THEMES = ['wood', 'felt', 'slate', 'velvet', 'glass'] as const;

/**
 * Key of a design (US-GB-01).
 */
export type Theme = (typeof THEMES)[number];

/**
 * The accent colours of each design (US-GB-01 AK-2, NFA-GB-03, E-112): every design offers its own
 * choice, in this order. The first one is the default of the design, as in the design tokens. Most
 * have two colours, one for buttons and one for symbols and links; a key always means one such pair
 * and one name.
 */
const THEME_ACCENTS = {
  wood: ['amber', 'moss-sand', 'plum-gold'],
  felt: ['amber', 'sage-gold', 'red-ivory'],
  slate: ['amber', 'dove-chalk', 'sage-yellow', 'plum-ice'],
  velvet: ['amber', 'dove-silver', 'plum-gold'],
  glass: ['violet', 'berry', 'amber'],
} as const satisfies Readonly<Record<Theme, readonly [string, ...string[]]>>;

/**
 * Key of an accent colour (US-GB-01 AK-2).
 */
export type AccentColor = (typeof THEME_ACCENTS)[Theme][number];

/**
 * All accent colours, each once.
 */
export const ACCENT_COLORS: readonly AccentColor[] = [
  ...new Set(THEMES.flatMap((theme): readonly AccentColor[] => THEME_ACCENTS[theme])),
];

/**
 * The settings of the app (Architecture 4.4, 7.3), stored in `meta.settings` and part of a full
 * backup (FA-EI-09), never of a snapshot (FA-DS-07).
 */
export type AppSettings = {
  /** Design (US-GB-01 AK-1). */
  readonly theme: Theme;
  /** Chosen accent colour, or `null` for the default accent of the design (US-GB-01 AK-2). */
  readonly accent: AccentColor | null;
  /** Whether the hidden design "Glas" was found (US-GB-01 AK-5); only putting it back hides it. */
  readonly hasGlass: boolean;
  /** "Ich hasse Catan!": Catan is hidden in the whole app (US-SP-05, FA-SP-06). */
  readonly hidesCatan: boolean;
  /** "Bildschirm anlassen" while a score pad runs (US-NB-06, FA-NB-10). */
  readonly keepsScreenOn: boolean;
  /** "Freundliche Statistik" without dry spells and "Letzter" (US-ST-07, FA-ST-11). */
  readonly friendlyStatistics: boolean;
};

/**
 * Some settings, e.g. the changes the user makes or the settings an export file knows.
 */
export type SettingsChanges = Partial<AppSettings>;

/**
 * Names of the settings in a fixed order.
 */
export const SETTING_NAMES = [
  'theme',
  'accent',
  'hasGlass',
  'hidesCatan',
  'keepsScreenOn',
  'friendlyStatistics',
] as const satisfies readonly (keyof AppSettings)[];

/**
 * The settings before the user changes any (US-GB-01 AK-1, AK-2, AK-5; US-SP-05 AK-1;
 * US-NB-06 AK-1; US-ST-07 AK-1): "Holz" with its own accent, "Glas" hidden, every switch off.
 */
export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'wood',
  accent: null,
  hasGlass: false,
  hidesCatan: false,
  keepsScreenOn: false,
  friendlyStatistics: false,
};

/**
 * The accent a design brings along (US-GB-01 AK-2).
 */
export function defaultAccent(theme: Theme): AccentColor {
  return THEME_ACCENTS[theme][0];
}

/**
 * The accent colours a design offers, its default first (US-GB-01 AK-2, E-112).
 */
export function accentsOf(theme: Theme): readonly AccentColor[] {
  return THEME_ACCENTS[theme];
}

/** The accents of a single colour; its light tone draws the symbols. */
const SINGLE_COLORS: readonly AccentColor[] = ['amber', 'violet', 'berry'];

/**
 * Whether buttons and symbols have two different colours (E-112), so the choice shows both.
 */
export function hasTwoColors(accent: AccentColor): boolean {
  return !SINGLE_COLORS.includes(accent);
}

/**
 * The designs the choice offers (US-GB-01 AK-1, AK-5): "Glas" only once it was found.
 */
export function offeredThemes({ hasGlass }: Pick<AppSettings, 'hasGlass'>): readonly Theme[] {
  return hasGlass ? THEMES : THEMES.filter((theme) => theme !== 'glass');
}

/**
 * Finding the hidden design (US-GB-01 AK-5): "Glas" shows at once and stays in the choice.
 */
export function glassFound(): SettingsChanges {
  return { ...themeChange('glass'), hasGlass: true };
}

/**
 * Choosing a design (US-GB-01 AK-2, design I6-C S2): its default accent comes back with it.
 */
export function themeChange(theme: Theme): SettingsChanges {
  return { theme, accent: null };
}

/**
 * Choosing an accent colour (US-GB-01 AK-2): the default of the design is stored as "none chosen",
 * so there is only one way to store it.
 */
export function accentChange(theme: Theme, accent: AccentColor): SettingsChanges {
  return { accent: accent === defaultAccent(theme) ? null : accent };
}

/**
 * Putting the joker back (US-GB-01 AK-6): "Glas" hides again and can be found anew. Whoever has it
 * chosen goes back to the design of the start.
 */
export function glassPutBack({ theme }: Pick<AppSettings, 'theme'>): SettingsChanges {
  return { ...(theme === 'glass' ? themeChange(DEFAULT_SETTINGS.theme) : {}), hasGlass: false };
}

function isTheme(value: unknown): value is Theme {
  return THEMES.some((theme) => theme === value);
}

function isAccent(value: unknown): value is AccentColor | null {
  return value === null || ACCENT_COLORS.some((accent) => accent === value);
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * The settings `raw` holds validly, e.g. stored ones or those of an export file (Architecture 8.2).
 * Tolerant: a value this app does not know, say a design of a newer version after "Vorige Version
 * starten", is left out like a missing one, and so are unknown fields. Never throws.
 */
export function knownSettings(raw: unknown): SettingsChanges {
  if (!isRecord(raw)) {
    return {};
  }
  const { theme, accent, hasGlass, hidesCatan, keepsScreenOn, friendlyStatistics } = raw;
  return {
    ...(isTheme(theme) ? { theme } : {}),
    ...(isAccent(accent) ? { accent } : {}),
    ...(typeof hasGlass === 'boolean' ? { hasGlass } : {}),
    ...(typeof hidesCatan === 'boolean' ? { hidesCatan } : {}),
    ...(typeof keepsScreenOn === 'boolean' ? { keepsScreenOn } : {}),
    ...(typeof friendlyStatistics === 'boolean' ? { friendlyStatistics } : {}),
  };
}

/**
 * The complete settings from stored data: every setting `raw` holds validly, the default for the
 * others (a database of a version before I6 has none). An accent the design does not offer, e.g. of
 * a newer version, gives way to the default of the design (US-GB-01 AK-2). Whoever uses "Glas" has
 * found it (AK-5).
 */
export function settingsOf(raw: unknown): AppSettings {
  const settings = { ...DEFAULT_SETTINGS, ...knownSettings(raw) };
  const { theme, accent } = settings;
  return {
    ...settings,
    accent: accent === null || accentsOf(theme).includes(accent) ? accent : null,
    hasGlass: settings.hasGlass || theme === 'glass',
  };
}

/**
 * The stored data after `changes`: fields this app does not know stay as they are, so a newer
 * version finds its own settings again after "Vorige Version starten" and an update (ADR-035).
 */
export function withSettingsChanges(
  raw: unknown,
  changes: SettingsChanges,
): Readonly<Record<string, unknown>> {
  return { ...(isRecord(raw) ? raw : {}), ...changes };
}

/**
 * What `incoming` would change in `current`, or `null` for nothing.
 */
export function changedSettings(
  current: AppSettings,
  incoming: SettingsChanges,
): SettingsChanges | null {
  // What the app would show afterwards: an accent the design does not offer changes nothing, one
  // that the new design does not offer goes.
  const next = settingsOf({ ...current, ...incoming });
  const changes = Object.fromEntries(
    SETTING_NAMES.flatMap((name) => (next[name] === current[name] ? [] : [[name, next[name]]])),
  );
  const known = knownSettings(changes);
  return Object.keys(known).length === 0 ? null : known;
}

/**
 * What the settings of a file would change in `current`, or `null` for nothing. A full backup asks
 * about its settings only then (FA-EI-10, US-EI-03 AK-8). A file can bring "Glas" along, but never
 * hides it again (US-GB-01 AK-5).
 */
export function changedByFile(
  current: AppSettings,
  incoming: SettingsChanges,
): SettingsChanges | null {
  return changedSettings(current, {
    ...incoming,
    hasGlass: current.hasGlass || incoming.hasGlass === true,
  });
}
