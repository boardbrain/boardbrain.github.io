import { describe, expect, it } from 'vitest';
import type { ImportSummary, KindSummary } from '@/core/exchange';
import { ANNA, BEN } from '@tests/support/exchangeFakes';
import { aCustomGame, aGroup, aPerson } from '@tests/support/masterDataFakes';
import { aMatch } from '@tests/support/resultFakes';
import {
  blockText,
  comparisonOf,
  differencesText,
  hintParts,
  hintText,
  matchValuesText,
  scoringText,
  summaryParts,
} from './importTexts';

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
    expect(hintText({ minutes: 0, points: 'same' })).toBe('gleiche Uhrzeit · gleiche Punkte');
    expect(hintText({ minutes: 7, points: 'none' })).toBe('7 Min. auseinander');
    expect(hintText({ minutes: -60, points: 'different' })).toBe(
      '1 Std. auseinander · andere Punkte',
    );
    expect(hintText({ minutes: 95, points: 'file-only' })).toBe(
      '1 Std. 35 Min. auseinander · Datei mit Punkten, deine ohne',
    );
    expect(hintText({ points: 'here-only' })).toBe(
      'eine ohne Uhrzeit · deine mit Punkten, Datei ohne',
    );
    // PO 08.12.2026: different points speak against the same match and stand out.
    expect(hintParts({ minutes: 7, points: 'different' })).toEqual([
      { text: '7 Min. auseinander', isWarn: false },
      { text: 'andere Punkte', isWarn: true },
    ]);
    expect(hintParts({ minutes: 7, points: 'file-only' }).some((part) => part.isWarn)).toBe(false);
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
        counts: '2 neu · 1 schon da',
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

  it('US-EI-04 AK-1: a changed match names its own values on each side', () => {
    const names = new Map<string, string>([
      [ANNA, 'Anna'],
      [BEN, 'Ben'],
    ]);
    const nameOf = (id: string): string => names.get(id) ?? '';
    const dayOf = (): string => 'Sa, 22.11.';
    const mine = aMatch({ winnerIds: [ANNA] });
    const theirs = aMatch({
      winnerIds: [BEN],
      notes: 'Revanche folgt',
      scores: { [ANNA]: 3, [BEN]: 5 },
    });
    expect(matchValuesText(mine, ['notes'], nameOf, dayOf)).toBe('ohne Notiz');
    expect(matchValuesText(theirs, ['notes'], nameOf, dayOf)).toBe('„Revanche folgt“');
    expect(matchValuesText(theirs, ['winnerIds', 'scores', 'date'], nameOf, dayOf)).toBe(
      'Sieger: Ben · Punkte: Anna 3, Ben 5 · Datum: Sa, 22.11.',
    );
    expect(matchValuesText(mine, ['scores', 'catanColors'], nameOf, dayOf)).toBe(
      'Punkte: keine · Farben: anders',
    );
  });

  it('US-EI-04 AK-1: "Vergleichen" shows both versions of each differing field whole', () => {
    const nameOf = (id: string): string => (id === ANNA ? 'Anna' : 'Ben');
    const dayOf = (): string => 'Sa, 22.11.';
    const long = 'Revanche folgt. '.repeat(62).trim();
    const mine = aMatch({ winnerIds: [ANNA] });
    const theirs = aMatch({ winnerIds: [BEN], notes: long });
    expect(
      comparisonOf(
        {
          key: 'm',
          kind: 'match-changed',
          local: mine,
          imported: theirs,
          differences: ['notes', 'winnerIds', 'notes'],
        },
        nameOf,
        dayOf,
      ),
    ).toEqual([
      { label: 'Notiz', mine: 'ohne Notiz', theirs: `„${long}“` },
      { label: 'Sieger', mine: 'Anna', theirs: 'Ben' },
    ]);
    const uno = aCustomGame({ name: 'Uno' });
    expect(
      comparisonOf(
        {
          key: 'g',
          kind: 'game-changed',
          local: uno,
          imported: { ...uno, name: 'Uno Flip', scoring: 'lowest-wins' },
          differences: ['name', 'scoring'],
          settings: [],
        },
        nameOf,
        dayOf,
      ),
    ).toEqual([
      { label: 'Name', mine: 'Uno', theirs: 'Uno Flip' },
      { label: 'Punkte', mine: 'Keine Punkte', theirs: 'Wenigste Punkte gewinnen' },
    ]);
    const anna = aPerson({ name: 'Anna' });
    expect(
      comparisonOf(
        {
          key: 'p',
          kind: 'person-changed',
          local: anna,
          imported: { ...anna, name: 'Anna Maria' },
          differences: ['name'],
        },
        nameOf,
        dayOf,
      ),
    ).toEqual([{ label: 'Name', mine: 'Anna', theirs: 'Anna Maria' }]);
    const table = aGroup({ name: 'Freitagsrunde' });
    expect(
      comparisonOf(
        {
          key: 't',
          kind: 'group-changed',
          local: table,
          imported: table,
          differences: ['members'],
        },
        nameOf,
        dayOf,
      ),
    ).toEqual([]);
  });
});
