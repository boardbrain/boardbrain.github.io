/**
 * Keys of the designs (US-GB-01 AK-1, NFA-GB-03): "Holz", "Tiefsee", "Wald" and "Glas". Only keys
 * are stored; the colour values live in the design tokens (NFA-GB-05).
 */
export const THEMES = ['wood', 'ocean', 'forest', 'glass'] as const;

/**
 * Key of a design (US-GB-01).
 */
export type Theme = (typeof THEMES)[number];

/**
 * Keys of the accent colours to choose from (US-GB-01 AK-2), in the order of the choice.
 */
export const ACCENT_COLORS = [
  'amber',
  'moss',
  'green',
  'teal',
  'sky',
  'blue',
  'violet',
  'berry',
] as const;

/**
 * Key of an accent colour (US-GB-01 AK-2).
 */
export type AccentColor = (typeof ACCENT_COLORS)[number];

/**
 * The accent colours that suit each design best (US-GB-01 AK-2, design I6-C E1): the choice offers
 * them first. The first one is the default accent of the design, as in the design tokens.
 */
const FITTING_ACCENTS = {
  wood: ['amber', 'moss', 'teal', 'berry'],
  ocean: ['blue', 'amber', 'teal', 'sky', 'violet'],
  forest: ['green', 'amber', 'moss', 'teal'],
  glass: ['violet', 'sky', 'blue', 'berry'],
} as const satisfies Readonly<Record<Theme, readonly [AccentColor, ...AccentColor[]]>>;

/**
 * The settings of the app (Architecture 4.4, 7.3), stored in `meta.settings` and part of a full
 * backup (FA-EI-09), never of a snapshot (FA-DS-07).
 */
export type AppSettings = {
  /** Design (US-GB-01 AK-1). */
  readonly theme: Theme;
  /** Chosen accent colour, or `null` for the default accent of the design (US-GB-01 AK-2). */
  readonly accent: AccentColor | null;
  /** "Muster im Hintergrund": a fine pattern that suits the design (US-GB-01 AK-6). */
  readonly showsPattern: boolean;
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
  'showsPattern',
  'hidesCatan',
  'keepsScreenOn',
  'friendlyStatistics',
] as const satisfies readonly (keyof AppSettings)[];

/**
 * The settings before the user changes any (US-GB-01 AK-1, AK-2, AK-6; US-SP-05 AK-1;
 * US-NB-06 AK-1; US-ST-07 AK-1): "Holz" with its own accent, every switch off.
 */
export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'wood',
  accent: null,
  showsPattern: false,
  hidesCatan: false,
  keepsScreenOn: false,
  friendlyStatistics: false,
};

/**
 * The accent a design brings along (US-GB-01 AK-2).
 */
export function defaultAccent(theme: Theme): AccentColor {
  return FITTING_ACCENTS[theme][0];
}

/**
 * The accent colours in the two groups of the choice (US-GB-01 AK-2, design I6-C E1): those that
 * suit the design, its default first, and the others in the order of `ACCENT_COLORS`.
 */
export function accentChoice(theme: Theme): {
  readonly fitting: readonly AccentColor[];
  readonly others: readonly AccentColor[];
} {
  const fitting: readonly AccentColor[] = FITTING_ACCENTS[theme];
  return { fitting, others: ACCENT_COLORS.filter((accent) => !fitting.includes(accent)) };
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
  const { theme, accent, showsPattern, hidesCatan, keepsScreenOn, friendlyStatistics } = raw;
  return {
    ...(isTheme(theme) ? { theme } : {}),
    ...(isAccent(accent) ? { accent } : {}),
    ...(typeof showsPattern === 'boolean' ? { showsPattern } : {}),
    ...(typeof hidesCatan === 'boolean' ? { hidesCatan } : {}),
    ...(typeof keepsScreenOn === 'boolean' ? { keepsScreenOn } : {}),
    ...(typeof friendlyStatistics === 'boolean' ? { friendlyStatistics } : {}),
  };
}

/**
 * The complete settings from stored data: every setting `raw` holds validly, the default for the
 * others (a database of a version before I6 has none).
 */
export function settingsOf(raw: unknown): AppSettings {
  return { ...DEFAULT_SETTINGS, ...knownSettings(raw) };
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
 * The part of `incoming` that differs from `current`, or `null` if nothing would change. A full
 * backup asks about its settings only then (FA-EI-10, US-EI-03 AK-8).
 */
export function changedSettings(
  current: AppSettings,
  incoming: SettingsChanges,
): SettingsChanges | null {
  const changes = Object.fromEntries(
    SETTING_NAMES.flatMap((name) =>
      incoming[name] === undefined || incoming[name] === current[name]
        ? []
        : [[name, incoming[name]]],
    ),
  );
  const known = knownSettings(changes);
  return Object.keys(known).length === 0 ? null : known;
}
