import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '@/core/settings';
import { settingsLines } from './importSettings';

describe('FA-EI-10 The differing settings of a file (design I6-B I1)', () => {
  it('names each one with the value of the file and mine, in the order of the settings', () => {
    expect(
      settingsLines(
        { friendlyStatistics: true, hidesCatan: true, accent: 'teal', theme: 'ocean' },
        DEFAULT_SETTINGS,
      ),
    ).toEqual([
      'Design: Tiefsee statt Holz',
      'Akzentfarbe: Türkis statt Standard',
      'Ich hasse Catan!: an statt aus',
      'Freundliche Statistik: an statt aus',
    ]);
  });

  it('names the default accent and a switch turned off', () => {
    expect(
      settingsLines(
        { accent: null, keepsScreenOn: false },
        { ...DEFAULT_SETTINGS, accent: 'berry', keepsScreenOn: true },
      ),
    ).toEqual(['Akzentfarbe: Standard statt Beere', 'Bildschirm beim Notizblock: aus statt an']);
  });

  it('has no line without a difference', () => {
    expect(settingsLines({}, DEFAULT_SETTINGS)).toEqual([]);
  });
});
