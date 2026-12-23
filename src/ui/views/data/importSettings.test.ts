import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '@/core/settings';
import { settingsLines } from './importSettings';

describe('FA-EI-10 The differing settings of a file (design I6-B I1)', () => {
  it('names each one with the value of the file and mine, in the order of the settings', () => {
    expect(
      settingsLines(
        {
          friendlyStatistics: true,
          hidesCatan: true,
          accent: 'sage-gold',
          theme: 'felt',
          hasGlass: true,
        },
        DEFAULT_SETTINGS,
      ),
    ).toEqual([
      'Design: Filz statt Holz',
      'Akzentfarbe: Salbei und Gold statt Standard',
      'Design „Glas“ freigeschaltet',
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

  it('US-GB-01 AK-6: names the found design "Glas" without a value of mine', () => {
    expect(settingsLines({ hasGlass: true }, DEFAULT_SETTINGS)).toEqual([
      'Design „Glas“ freigeschaltet',
    ]);
  });

  it('has no line without a difference', () => {
    expect(settingsLines({}, DEFAULT_SETTINGS)).toEqual([]);
  });
});
