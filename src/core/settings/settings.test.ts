import { describe, expect, it } from 'vitest';
import {
  ACCENT_COLORS,
  accentChange,
  accentsOf,
  changedByFile,
  changedSettings,
  DEFAULT_SETTINGS,
  defaultAccent,
  glassFound,
  glassPutBack,
  hasTwoColors,
  knownSettings,
  offeredThemes,
  SETTING_NAMES,
  settingsOf,
  themeChange,
  THEMES,
  withSettingsChanges,
  type AppSettings,
} from './index';

const CHOSEN: AppSettings = {
  theme: 'glass',
  accent: 'berry',
  hasGlass: true,
  hidesCatan: true,
  keepsScreenOn: true,
  friendlyStatistics: true,
};

describe('Settings defaults (US-GB-01 AK-1, AK-2, AK-5; US-SP-05 AK-1; US-NB-06 AK-1; US-ST-07 AK-1)', () => {
  it('starts with "Holz", its own accent, "Glas" hidden and every switch off', () => {
    expect(DEFAULT_SETTINGS).toEqual({
      theme: 'wood',
      accent: null,
      hasGlass: false,
      hidesCatan: false,
      keepsScreenOn: false,
      friendlyStatistics: false,
    });
  });

  it('names every setting once', () => {
    expect([...SETTING_NAMES].sort()).toEqual(Object.keys(DEFAULT_SETTINGS).sort());
  });
});

describe('Accent colours of the designs (US-GB-01 AK-2)', () => {
  it('names the default accent of every design', () => {
    expect(THEMES.map(defaultAccent)).toEqual(['amber', 'amber', 'amber', 'amber', 'violet']);
  });

  it('offers each design its own colours, the default first (E-112)', () => {
    expect(accentsOf('wood')).toEqual(['amber', 'moss-sand', 'plum-gold']);
    expect(accentsOf('felt')).toEqual(['amber', 'sage-gold', 'red-ivory']);
    expect(accentsOf('slate')).toEqual(['amber', 'dove-chalk', 'sage-yellow', 'plum-ice']);
    expect(accentsOf('velvet')).toEqual(['amber', 'dove-silver', 'plum-gold']);
    expect(accentsOf('glass')).toEqual(['violet', 'berry', 'amber']);
    for (const theme of THEMES) {
      const accents = accentsOf(theme);
      expect(accents[0]).toBe(defaultAccent(theme));
      expect(new Set(accents).size).toBe(accents.length);
      // NFA-GB-03: 3 to 4 colours
      expect(accents.length).toBeGreaterThanOrEqual(3);
      expect(accents.length).toBeLessThanOrEqual(4);
    }
  });

  it('knows every accent once, and which of them have two colours', () => {
    expect(ACCENT_COLORS.length).toBe(11);
    expect(new Set(THEMES.flatMap(accentsOf))).toEqual(new Set(ACCENT_COLORS));
    expect(ACCENT_COLORS.filter((accent) => !hasTwoColors(accent))).toEqual([
      'amber',
      'violet',
      'berry',
    ]);
  });

  it('brings the default accent back with another design', () => {
    expect(themeChange('felt')).toEqual({ theme: 'felt', accent: null });
  });

  it('stores the default accent as "none chosen"', () => {
    expect(accentChange('wood', 'amber')).toEqual({ accent: null });
    expect(accentChange('felt', 'amber')).toEqual({ accent: null });
    expect(accentChange('glass', 'amber')).toEqual({ accent: 'amber' });
  });
});

describe('knownSettings: reading stored or imported settings tolerantly (Architecture 8.2)', () => {
  it('takes every valid setting', () => {
    expect(knownSettings(CHOSEN)).toEqual(CHOSEN);
    expect(knownSettings({ accent: null })).toEqual({ accent: null });
  });

  it('leaves out unknown values and fields, e.g. of a newer version', () => {
    expect(
      knownSettings({
        theme: 'neon',
        accent: 'indigo',
        hasGlass: 'maybe',
        hidesCatan: 'yes',
        keepsScreenOn: 1,
        friendlyStatistics: null,
        sound: true,
      }),
    ).toEqual({});
  });

  it('reads nothing from what is no object', () => {
    for (const raw of [undefined, null, 'wood', 3, true, [], ['wood']]) {
      expect(knownSettings(raw)).toEqual({});
    }
  });
});

describe('settingsOf: complete settings from stored data', () => {
  it('fills what is missing or unknown with the defaults (database before I6)', () => {
    expect(settingsOf(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(settingsOf({ hidesCatan: true, theme: 'neon' })).toEqual({
      ...DEFAULT_SETTINGS,
      hidesCatan: true,
    });
  });
});

describe('US-GB-01 AK-2: an accent the design does not offer', () => {
  it('gives way to the default of the design', () => {
    expect(settingsOf({ theme: 'wood', accent: 'berry' })).toEqual(DEFAULT_SETTINGS);
    expect(settingsOf({ theme: 'slate', accent: 'plum-gold' }).accent).toBeNull();
    expect(settingsOf({ theme: 'slate', accent: 'plum-ice' }).accent).toBe('plum-ice');
  });

  it('is nothing a full backup would change', () => {
    expect(changedSettings(DEFAULT_SETTINGS, { theme: 'wood', accent: 'berry' })).toBeNull();
    expect(changedSettings(CHOSEN, { theme: 'wood', accent: 'berry' })).toEqual({
      theme: 'wood',
      accent: null,
    });
  });
});

describe('US-GB-01 AK-5: the hidden design "Glas"', () => {
  it('is offered only once it was found', () => {
    expect(offeredThemes(DEFAULT_SETTINGS)).toEqual(['wood', 'felt', 'slate', 'velvet']);
    expect(offeredThemes({ hasGlass: true })).toEqual(THEMES);
  });

  it('shows at once when it is found and stays in the choice afterwards', () => {
    const found = settingsOf(withSettingsChanges({ accent: 'plum-gold' }, glassFound()));
    expect(found).toEqual({ ...DEFAULT_SETTINGS, theme: 'glass', hasGlass: true });
    expect(settingsOf({ ...found, ...themeChange('felt') }).hasGlass).toBe(true);
  });

  it('is found by whoever uses it', () => {
    expect(settingsOf({ theme: 'glass' }).hasGlass).toBe(true);
    expect(changedSettings(DEFAULT_SETTINGS, { theme: 'glass' })).toEqual({
      theme: 'glass',
      hasGlass: true,
    });
  });

  it('comes along with a backup, but no backup takes it away', () => {
    const found = { ...DEFAULT_SETTINGS, hasGlass: true };
    expect(changedByFile(DEFAULT_SETTINGS, { hasGlass: true })).toEqual({ hasGlass: true });
    expect(changedByFile(found, DEFAULT_SETTINGS)).toBeNull();
    expect(changedByFile(found, { theme: 'felt' })).toEqual({ theme: 'felt' });
    expect(changedByFile(DEFAULT_SETTINGS, { hidesCatan: true })).toEqual({ hidesCatan: true });
  });

  it('AK-6: putting the joker back hides it, and whoever shows it goes back to "Holz"', () => {
    const shown = { ...DEFAULT_SETTINGS, theme: 'glass', accent: 'berry', hasGlass: true } as const;
    expect(changedSettings(shown, glassPutBack(shown))).toEqual({
      theme: 'wood',
      accent: null,
      hasGlass: false,
    });
    const other = { ...shown, theme: 'felt', accent: 'sage-gold' } as const;
    expect(changedSettings(other, glassPutBack(other))).toEqual({ hasGlass: false });
    expect(changedSettings(DEFAULT_SETTINGS, glassPutBack(DEFAULT_SETTINGS))).toBeNull();
  });
});

describe('withSettingsChanges: storing changes (ADR-035)', () => {
  it('keeps fields a newer version stored', () => {
    expect(withSettingsChanges({ theme: 'felt', sound: false }, { hidesCatan: true })).toEqual({
      theme: 'felt',
      sound: false,
      hidesCatan: true,
    });
  });

  it('replaces an unknown value of a known setting', () => {
    expect(settingsOf(withSettingsChanges({ accent: 'indigo' }, { accent: 'moss-sand' }))).toEqual({
      ...DEFAULT_SETTINGS,
      accent: 'moss-sand',
    });
  });

  it('starts from nothing without stored settings', () => {
    expect(withSettingsChanges(undefined, { theme: 'slate' })).toEqual({ theme: 'slate' });
  });
});

describe('changedByFile: what a full backup would change (FA-EI-10, US-EI-03 AK-8)', () => {
  it('is null if the file has no settings or the same ones', () => {
    expect(changedByFile(DEFAULT_SETTINGS, {})).toBeNull();
    expect(changedByFile(CHOSEN, CHOSEN)).toBeNull();
    expect(changedByFile(DEFAULT_SETTINGS, { accent: null, hidesCatan: false })).toBeNull();
  });

  it('names only the settings that differ', () => {
    expect(changedByFile(DEFAULT_SETTINGS, { ...DEFAULT_SETTINGS, hidesCatan: true })).toEqual({
      hidesCatan: true,
    });
    expect(changedByFile(CHOSEN, { accent: null, theme: 'glass' })).toEqual({ accent: null });
  });

  it('changes every setting back to the default', () => {
    const { hasGlass, ...others } = DEFAULT_SETTINGS;
    expect(hasGlass).toBe(false);
    expect(changedByFile(CHOSEN, DEFAULT_SETTINGS)).toEqual(others);
  });
});
