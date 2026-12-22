import { describe, expect, it } from 'vitest';
import {
  ACCENT_COLORS,
  accentChange,
  accentsOf,
  changedSettings,
  DEFAULT_SETTINGS,
  defaultAccent,
  knownSettings,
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
  showsPattern: true,
  hidesCatan: true,
  keepsScreenOn: true,
  friendlyStatistics: true,
};

describe('Settings defaults (US-GB-01 AK-1, AK-2, AK-5; US-SP-05 AK-1; US-NB-06 AK-1; US-ST-07 AK-1)', () => {
  it('starts with "Holz", its own accent and every switch off', () => {
    expect(DEFAULT_SETTINGS).toEqual({
      theme: 'wood',
      accent: null,
      showsPattern: false,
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
    expect(THEMES.map(defaultAccent)).toEqual(['amber', 'blue', 'green', 'violet']);
  });

  it('offers each design its own colours, the default first (E-112)', () => {
    expect(accentsOf('wood')).toEqual([
      'amber',
      'copper',
      'moss',
      'sage',
      'patina',
      'dove',
      'plum',
    ]);
    expect(accentsOf('forest')).toEqual([
      'green',
      'moss',
      'amber',
      'teal',
      'brook',
      'heather',
      'raspberry',
    ]);
    // "Tiefsee" and "Glas" share the same eight colours.
    expect([...accentsOf('ocean')].sort()).toEqual([...accentsOf('glass')].sort());
    for (const theme of THEMES) {
      const accents = accentsOf(theme);
      expect(accents[0]).toBe(defaultAccent(theme));
      expect(new Set(accents).size).toBe(accents.length);
      // NFA-GB-03: 6 to 8 colours
      expect(accents.length).toBeGreaterThanOrEqual(6);
      expect(accents.length).toBeLessThanOrEqual(8);
    }
  });

  it('knows every accent once', () => {
    expect(ACCENT_COLORS.length).toBe(16);
    expect(new Set(THEMES.flatMap(accentsOf))).toEqual(new Set(ACCENT_COLORS));
  });

  it('brings the default accent back with another design', () => {
    expect(themeChange('ocean')).toEqual({ theme: 'ocean', accent: null });
  });

  it('stores the default accent as "none chosen"', () => {
    expect(accentChange('wood', 'amber')).toEqual({ accent: null });
    expect(accentChange('ocean', 'amber')).toEqual({ accent: 'amber' });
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
        showsPattern: 'dots',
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
    expect(settingsOf({ theme: 'forest', accent: 'plum' }).accent).toBeNull();
    expect(settingsOf({ theme: 'forest', accent: 'raspberry' }).accent).toBe('raspberry');
  });

  it('is nothing a full backup would change', () => {
    expect(changedSettings(DEFAULT_SETTINGS, { theme: 'wood', accent: 'berry' })).toBeNull();
    expect(changedSettings(CHOSEN, { theme: 'wood', accent: 'berry' })).toEqual({
      theme: 'wood',
      accent: null,
    });
  });
});

describe('withSettingsChanges: storing changes (ADR-035)', () => {
  it('keeps fields a newer version stored', () => {
    expect(withSettingsChanges({ theme: 'ocean', sound: false }, { hidesCatan: true })).toEqual({
      theme: 'ocean',
      sound: false,
      hidesCatan: true,
    });
  });

  it('replaces an unknown value of a known setting', () => {
    expect(settingsOf(withSettingsChanges({ accent: 'rose' }, { accent: 'patina' }))).toEqual({
      ...DEFAULT_SETTINGS,
      accent: 'patina',
    });
  });

  it('starts from nothing without stored settings', () => {
    expect(withSettingsChanges(undefined, { theme: 'forest' })).toEqual({ theme: 'forest' });
  });
});

describe('changedSettings: what a full backup would change (FA-EI-10, US-EI-03 AK-8)', () => {
  it('is null if the file has no settings or the same ones', () => {
    expect(changedSettings(DEFAULT_SETTINGS, {})).toBeNull();
    expect(changedSettings(CHOSEN, CHOSEN)).toBeNull();
    expect(changedSettings(DEFAULT_SETTINGS, { accent: null, hidesCatan: false })).toBeNull();
  });

  it('names only the settings that differ', () => {
    expect(changedSettings(DEFAULT_SETTINGS, { ...DEFAULT_SETTINGS, hidesCatan: true })).toEqual({
      hidesCatan: true,
    });
    expect(changedSettings(CHOSEN, { accent: null, theme: 'glass' })).toEqual({ accent: null });
  });

  it('changes every setting back to the default', () => {
    expect(changedSettings(CHOSEN, DEFAULT_SETTINGS)).toEqual(DEFAULT_SETTINGS);
  });
});
