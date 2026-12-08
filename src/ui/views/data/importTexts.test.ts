import { describe, expect, it } from 'vitest';
import type { ImportSummary, KindSummary } from '@/core/exchange';
import { blockText, differencesText, hintText, scoringText, summaryParts } from './importTexts';

const NONE: KindSummary = { added: 0, updated: 0, skipped: 0, mapped: 0 };

function summary(fields: Partial<ImportSummary>): ImportSummary {
  return {
    persons: NONE,
    groups: NONE,
    games: NONE,
    matches: { ...NONE, redetermined: 0 },
    ...fields,
  };
}

describe('I4-F texts of the import', () => {
  it('the rule of a game', () => {
    expect(scoringText(undefined)).toBe('Keine Punkte');
    expect(scoringText('lowest-wins')).toBe('Wenigste Punkte gewinnen');
  });

  it('B6: a taken option names for whom', () => {
    expect(blockText('person-taken', 'Anna')).toBe('schon für Anna gewählt');
    expect(blockText('match-taken', 'Partie von 20:00')).toBe(
      'schon für die Partie von 20:00 gewählt',
    );
    expect(blockText('name-taken', '')).toBe('Name gibt es schon');
  });

  it('P3: how close a match of mine is', () => {
    expect(hintText({ minutes: 0, points: 'same' })).toBe('gleiche Uhrzeit · Punkte gleich');
    expect(hintText({ minutes: 7, points: 'none' })).toBe('7 Min. später');
    expect(hintText({ minutes: -60, points: 'different' })).toBe('1 Std. früher · Punkte anders');
    expect(hintText({ minutes: 95, points: 'file-only' })).toBe(
      '1 Std. 35 Min. später · Punkte nur in der Datei',
    );
    expect(hintText({ points: 'here-only' })).toBe('ohne Uhrzeit · Punkte nur bei dir');
  });

  it('US-EI-04 AK-1: each differing word once', () => {
    expect(differencesText(['scores', 'scoring', 'members', 'catanColors', 'other'])).toBe(
      'Bei dir anders: Punkte, Farben, Weiteres',
    );
  });

  it('B5: "Das passiert" leaves out kinds without anything', () => {
    const parts = summaryParts(
      summary({
        matches: { ...NONE, added: 2, skipped: 1, redetermined: 3 },
        persons: { ...NONE, mapped: 4 },
      }),
      null,
    );
    expect(parts).toEqual([
      {
        label: 'Partien',
        counts: '2 neu · 1 übersprungen',
        lines: ['3 Sieger neu bestimmt'],
        isNew: true,
      },
      { label: 'Personen', counts: '4 zugeordnet', lines: [], isNew: false },
    ]);
  });

  it('names assigned by the same name repeat "zugeordnet" only beside other kinds', () => {
    const none = { create: [], to: [], same: [] };
    const parts = summaryParts(
      summary({ groups: { ...NONE, mapped: 1 }, games: { ...NONE, added: 1, mapped: 2 } }),
      {
        persons: none,
        groups: { ...none, same: ['Freitagsrunde'] },
        games: { create: ['Uno · neu'], to: [], same: ['Skyjo', 'Wizard'] },
      },
    );
    expect(parts.map((part) => part.lines)).toEqual([
      ['Freitagsrunde'],
      ['Uno · neu', 'Skyjo, Wizard · zugeordnet'],
    ]);
  });
});
