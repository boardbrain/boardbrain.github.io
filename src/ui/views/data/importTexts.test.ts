import { describe, expect, it } from 'vitest';
import type { ImportAnalysis, ImportQuestion, ImportSummary, KindSummary } from '@/core/exchange';
import { toGameId, type Group } from '@/core/model';
import { ANNA, BEN, CLARA } from '@tests/support/exchangeFakes';
import { aCustomGame, aGroup, aPerson } from '@tests/support/masterDataFakes';
import { aMatch } from '@tests/support/resultFakes';
import {
  blockText,
  colorSeats,
  comparisonOf,
  differencesText,
  groupValuesText,
  hintParts,
  keptParts,
  answerLines,
  matchValueParts,
  matchValuesText,
  openerSide,
  ruleChanges,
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

// The hint as one line, as the search of the sheet reads it.
function lineOf(hint: Parameters<typeof hintParts>[0]): string {
  return hintParts(hint)
    .map((part) => part.text)
    .join(' · ');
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
    expect(lineOf({ minutes: 0, points: 'same' })).toBe('gleiche Uhrzeit · gleiche Punkte');
    expect(lineOf({ minutes: 7, points: 'none' })).toBe('7 Min. auseinander');
    expect(lineOf({ minutes: -60, points: 'different' })).toBe(
      '1 Std. auseinander · andere Punkte',
    );
    expect(lineOf({ minutes: 95, points: 'file-only' })).toBe(
      '1 Std. 35 Min. auseinander · Datei mit Punkten, deine ohne',
    );
    expect(lineOf({ points: 'here-only' })).toBe(
      'eine ohne Uhrzeit · deine mit Punkten, Datei ohne',
    );
    // PO 08.12.2026: different points speak against the same match and stand out.
    expect(hintParts({ minutes: 7, points: 'different' })).toEqual([
      { text: '7 Min. auseinander', isWarn: false },
      { text: 'andere Punkte', isWarn: true },
    ]);
    expect(hintParts({ minutes: 7, points: 'file-only' }).some((part) => part.isWarn)).toBe(false);
  });

  it('P3, W1 of round 7 (PO 09.12.2026): an answer of mine says that mine stays', () => {
    expect(keptParts({ minutes: 0, points: 'none' }, 'Di, 10.11.')).toEqual([
      { text: 'gleiche Uhrzeit', isWarn: false },
      { text: 'deine bleibt', isWarn: false },
    ]);
    expect(
      keptParts({ minutes: 7, points: 'different' }, 'Di, 10.11.').map((part) => part.text),
    ).toEqual(['7 Min. auseinander', 'andere Punkte', 'deine bleibt']);
  });

  it('K4 (PO 09.12.2026): another day stands first and stands out', () => {
    expect(keptParts({ days: 1, points: 'none' }, 'Mi, 11.11.')).toEqual([
      { text: 'Mi, 11.11.', isWarn: true },
      { text: 'eine ohne Uhrzeit', isWarn: false },
      { text: 'deine bleibt', isWarn: false },
    ]);
    expect(
      keptParts({ days: -1, minutes: -50, points: 'none' }, 'Mo, 09.11.').map((p) => p.text),
    ).toEqual(['Mo, 09.11.', '50 Min. auseinander', 'deine bleibt']);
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
        tone: 'changed',
      },
      { label: 'Personen', counts: '4 zugeordnet', lines: [], tone: 'same' },
    ]);
  });

  it('PO 08.12.2026: new is green, a change of my data blue, only what stays grey', () => {
    const parts = summaryParts(
      summary({
        matches: { ...NONE, added: 1, redetermined: 0 },
        persons: { ...NONE, mapped: 2 },
        groups: { ...NONE, added: 1, updated: 1 },
        games: { ...NONE, skipped: 1 },
      }),
      null,
    );
    expect(parts.map((part) => [part.label, part.tone])).toEqual([
      ['Partien', 'new'],
      ['Personen', 'same'],
      ['Tische', 'changed'],
      ['Spiele', 'same'],
    ]);
  });

  it('names assigned by the same name repeat "zugeordnet" only beside other kinds', () => {
    const none = { create: [], to: [], changed: [], same: [] };
    const parts = summaryParts(
      summary({ groups: { ...NONE, mapped: 1 }, games: { ...NONE, added: 1, mapped: 2 } }),
      {
        persons: none,
        groups: { ...none, same: ['Freitagsrunde'] },
        games: { create: ['Uno · neu'], to: [], changed: [], same: ['Skyjo', 'Wizard'] },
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
      'Punkte: keine · Farben: keine',
    );
    // PO 08.12.2026: Catan colours, edition, rounds and target say their values, too.
    const catan = aMatch({
      catanColors: { [ANNA]: 'red', [BEN]: 'blue' },
      edition: 'cities-and-knights',
      rounds: [{ [ANNA]: 1 }, { [ANNA]: 2 }],
      target: { kind: 'points', value: 10 },
    });
    expect(matchValuesText(catan, ['catanColors'], nameOf, dayOf)).toBe('Anna Rot, Ben Blau');
    expect(matchValuesText(catan, ['edition', 'rounds', 'target'], nameOf, dayOf)).toBe(
      'Ausgabe: Städte & Ritter · Runden: 2 Runden · Ziel: bis 10 Punkte',
    );
    expect(matchValuesText({ ...catan, edition: 'other' }, ['edition'], nameOf, dayOf)).toBe(
      'anders',
    );
  });

  it('US-EI-04 AK-1: a changed table names what it plays on each side', () => {
    const kniffel = aCustomGame({ name: 'Kniffel' });
    const mine = aGroup({ name: 'Zu zweit' });
    const theirs = aGroup({ name: 'Zu zweit', binding: { kind: 'game', gameId: kniffel.id } });
    expect(groupValuesText(mine, ['binding'], [kniffel])).toBe('Alle Spiele');
    expect(groupValuesText(theirs, ['binding'], [kniffel])).toBe('Nur Kniffel');
    expect(groupValuesText({ ...theirs, name: 'Zwei' }, ['name', 'binding'], [kniffel])).toBe(
      'Name: Zwei · Was gespielt wird: Nur Kniffel',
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
        [],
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
          targets: [],
          isNameTaken: false,
        },
        nameOf,
        dayOf,
        [],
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
        [],
      ),
    ).toEqual([{ label: 'Name', mine: 'Anna', theirs: 'Anna Maria' }]);
    const table = aGroup({ name: 'Freitagsrunde' });
    expect(
      comparisonOf(
        {
          key: 't',
          kind: 'group-changed',
          local: table,
          imported: { ...table, name: 'Freitag' },
          differences: ['name'],
        },
        nameOf,
        dayOf,
        [],
      ),
    ).toEqual([{ label: 'Name', mine: 'Freitagsrunde', theirs: 'Freitag' }]);
  });

  it('L1, L2 of PO 08.12.2026: changes of my records are named and rules stand out', () => {
    const azul = aCustomGame({ name: 'Azul' });
    const kniffel = aCustomGame({ name: 'Kniffel' });
    const table = aGroup({ name: 'Zu zweit' });
    const anna = aPerson({ name: 'Mila' });
    const questions: ImportQuestion[] = [
      {
        key: 'g',
        kind: 'game-changed',
        local: azul,
        imported: { ...azul, name: 'Azul Sommerpavillon', scoring: 'highest-wins' },
        differences: ['name', 'scoring'],
        settings: [
          { setting: 'name', keepRedetermines: 0, takeRedetermines: 0 },
          { setting: 'scoring', keepRedetermines: 0, takeRedetermines: 0 },
        ],
        targets: [],
        isNameTaken: false,
        answer: { kind: 'settings', name: 'take', scoring: 'take' },
      },
      {
        key: 't',
        kind: 'group-changed',
        local: table,
        imported: { ...table, binding: { kind: 'game', gameId: kniffel.id } },
        differences: ['binding'],
        answer: { kind: 'take' },
      },
      {
        key: 'p',
        kind: 'person-changed',
        local: anna,
        imported: { ...anna, name: 'Mila S.' },
        differences: ['name'],
        answer: { kind: 'take' },
      },
    ];
    const analysis: ImportAnalysis = { questions, settled: [], isComplete: true };
    const lines = answerLines(analysis, () => '', [kniffel]);
    expect(lines.games.changed).toEqual(['Azul → Azul Sommerpavillon · Meiste Punkte gewinnen']);
    expect(lines.groups.changed).toEqual(['Zu zweit · Nur Kniffel']);
    expect(lines.persons.changed).toEqual(['Mila → Mila S.']);
    expect(ruleChanges([], analysis)).toEqual([
      {
        title: 'Spiel „Azul“ zählt ab jetzt Punkte',
        note: 'Meiste Punkte gewinnen · deine Partien behalten ihre Sieger',
      },
    ]);
    const flipped: ImportQuestion = {
      key: 'g',
      kind: 'game-changed',
      local: { ...azul, scoring: 'lowest-wins' },
      imported: { ...azul, scoring: 'highest-wins' },
      differences: ['scoring'],
      settings: [{ setting: 'scoring', keepRedetermines: 0, takeRedetermines: 2 }],
      targets: [],
      isNameTaken: false,
      answer: { kind: 'settings', scoring: 'take' },
    };
    expect(
      ruleChanges([{ ...kniffel, scoring: 'lowest-wins' }], {
        questions: [flipped],
        settled: [],
        isComplete: true,
      }),
    ).toEqual([
      {
        title: 'Spiel „Kniffel“ zählt ab jetzt Punkte',
        note: 'Wenigste Punkte gewinnen · deine Partien behalten ihre Sieger',
      },
      {
        title: 'Spiel „Azul“ zählt Punkte ab jetzt anders',
        note: 'Meiste Punkte gewinnen · bei 2 Partien Sieger neu bestimmt',
      },
    ]);
    // US-EI-04 AK-8: another game reads like an unknown one.
    const other: ImportQuestion = {
      ...flipped,
      imported: { ...azul, name: 'Azul Sommerpavillon' },
      answer: { kind: 'create', name: 'Azul Sommerpavillon' },
    };
    expect(
      answerLines({ questions: [other], settled: [], isComplete: true }, () => '', []).games,
    ).toEqual({ create: ['Azul Sommerpavillon · neu'], to: [], changed: [], same: [] });
    // Kept settings change nothing at mine.
    const kept: ImportQuestion = { ...flipped, answer: { kind: 'settings', scoring: 'keep' } };
    expect(ruleChanges([], { questions: [kept], settled: [], isComplete: true })).toEqual([]);
    expect(
      answerLines({ questions: [kept], settled: [], isComplete: true }, () => '', []).games.changed,
    ).toEqual([]);
  });
});

describe('US-EI-04 AK-1 the answer that leaves a table more open (PO 08.12.2026)', () => {
  const table = (binding: Group['binding']): Group => aGroup({ binding });
  const all: Group['binding'] = { kind: 'global' };
  const noCatan: Group['binding'] = { kind: 'global', excludesCatan: true };
  const kniffel: Group['binding'] = {
    kind: 'game',
    gameId: toGameId('00000000-0000-4000-8000-0000000000a7'),
  };

  it('marks the side that allows more games', () => {
    expect(
      openerSide({ local: table(all), imported: table(kniffel), differences: ['binding'] }),
    ).toBe('keep');
    expect(
      openerSide({ local: table(kniffel), imported: table(noCatan), differences: ['binding'] }),
    ).toBe('take');
    expect(
      openerSide({ local: table(noCatan), imported: table(all), differences: ['binding'] }),
    ).toBe('take');
  });

  it('marks nothing when both allow as much or more than the binding differs', () => {
    const uno: Group['binding'] = {
      kind: 'game',
      gameId: toGameId('00000000-0000-4000-8000-0000000000a8'),
    };
    expect(
      openerSide({ local: table(uno), imported: table(kniffel), differences: ['binding'] }),
    ).toBeNull();
    expect(
      openerSide({ local: table(all), imported: table(kniffel), differences: ['name', 'binding'] }),
    ).toBeNull();
  });
});

describe('US-EI-04 AK-1 the name comes first in a list of fields', () => {
  it('names the name before what a table plays', () => {
    expect(differencesText(['binding', 'name'])).toBe('Bei dir anders: Name, Was gespielt wird');
  });
});

describe('US-EI-04 AK-1 Catan colours as coins (PO 08.12.2026, F1 and K1 of round 6)', () => {
  const names = new Map<string, string>([
    [ANNA, 'Anna'],
    [BEN, 'Ben'],
    [CLARA, 'Clara'],
  ]);
  const nameOf = (id: string): string => names.get(id) ?? '';
  const dayOf = (): string => 'Di, 10.11.';
  const mine = aMatch({ catanColors: { [ANNA]: 'red', [BEN]: 'blue' } });
  const theirs = aMatch({
    catanColors: { [BEN]: 'red', [CLARA]: 'white', [ANNA]: 'blue' },
    durationMinutes: 95,
  });

  it('both versions list the persons in my order, persons only of the file last', () => {
    expect(colorSeats(mine, mine, nameOf)).toEqual([
      { id: ANNA, name: 'Anna', color: 'red' },
      { id: BEN, name: 'Ben', color: 'blue' },
    ]);
    expect(colorSeats(theirs, mine, nameOf)).toEqual([
      { id: ANNA, name: 'Anna', color: 'blue' },
      { id: BEN, name: 'Ben', color: 'red' },
      { id: CLARA, name: 'Clara', color: 'white' },
    ]);
    expect(colorSeats(aMatch({}), mine, nameOf)).toEqual([]);
  });

  it('a card shows the colours as coins after "Farben:", the rest as text', () => {
    const parts = matchValueParts(theirs, mine, ['catanColors', 'durationMinutes'], nameOf, dayOf);
    expect(parts.map((part) => part.text)).toEqual(['Farben:', 'Dauer: 1 Std. 35 Min.']);
    expect(parts[0]?.seats?.map((seat) => seat.color)).toEqual(['blue', 'red', 'white']);
    expect(parts[1]?.seats).toBeUndefined();
    // Alone, only the coins; without colours the word "keine".
    expect(matchValueParts(theirs, mine, ['catanColors'], nameOf, dayOf)[0]?.text).toBe('');
    expect(matchValueParts(aMatch({}), mine, ['catanColors'], nameOf, dayOf)).toEqual([
      { text: 'keine', isWarn: false },
    ]);
  });

  it('"Vergleichen" gets the coins of both sides and keeps the words', () => {
    const [colors] = comparisonOf(
      {
        key: 'm',
        kind: 'match-changed',
        local: mine,
        imported: theirs,
        differences: ['catanColors'],
      },
      nameOf,
      dayOf,
      [],
    );
    expect(colors?.mine).toBe('Anna Rot, Ben Blau');
    expect(colors?.seats?.mine.map((seat) => seat.name)).toEqual(['Anna', 'Ben']);
    expect(colors?.seats?.theirs.map((seat) => seat.name)).toEqual(['Anna', 'Ben', 'Clara']);
  });
});
