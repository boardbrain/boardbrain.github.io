import { describe, expect, it } from 'vitest';
import { aCustomGame } from '@tests/support/masterDataFakes';
import type { ImportRecord } from '@/core/backup';
import type { ImportDetails } from '@/core/exchange';
import { toGameId, toMatchId } from '@/core/model';
import {
  detailSections,
  importNote,
  importPageTitle,
  importRowTitle,
  matchChangeNote,
  takenRows,
} from './importHistoryModel';

// Friday, 4 December 2026, 22:40 at the place of the device.
const NOW = new Date(2026, 11, 4, 22, 40);
const TONIGHT = new Date(2026, 11, 4, 20, 15).toISOString();
const NO_DETAILS: ImportDetails = { persons: [], groups: [], games: [], matchFields: {} };

function ids(count: number): readonly ReturnType<typeof toMatchId>[] {
  return Array.from({ length: count }, (_, index) =>
    toMatchId(`00000000-0000-4000-8000-${String(index).padStart(12, '0')}`),
  );
}

function aRecord(fields: Partial<ImportRecord> = {}): ImportRecord {
  return {
    snapshotId: 's1',
    importedAt: TONIGHT,
    fileName: 'freunde.json',
    newMatchIds: [],
    changedMatchIds: [],
    newPersons: 0,
    changedPersons: 0,
    newGroups: 0,
    changedGroups: 0,
    newGames: 0,
    changedGames: 0,
    details: NO_DETAILS,
    ...fields,
  };
}

describe('US-EI-06 the last imports (E-83, E-86)', () => {
  it('AK-1: names day and time in the title of the row and of the page', () => {
    expect(importRowTitle(aRecord(), NOW)).toBe('Heute, 20:15');
    expect(
      importRowTitle(aRecord({ importedAt: new Date(2026, 11, 1, 9, 5).toISOString() }), NOW),
    ).toBe('Di, 01.12., 09:05');
    expect(importPageTitle(aRecord(), NOW)).toBe('Import von heute, 20:15');
  });

  it('AK-1, AK-3: the note names the matches first', () => {
    const record = aRecord({ newMatchIds: ids(5), changedMatchIds: ids(2), newPersons: 3 });

    expect(importNote(record, true)).toBe('5 Partien neu · 2 geändert');
  });

  it('AK-3: without matches the note names the first kind it took over', () => {
    expect(importNote(aRecord({ changedMatchIds: ids(1) }), true)).toBe('1 Partie geändert');
    expect(importNote(aRecord({ newPersons: 1, newGroups: 1 }), true)).toBe('1 Person neu');
    expect(importNote(aRecord({ changedGames: 2 }), true)).toBe('2 Spiele geändert');
    expect(importNote(aRecord(), true)).toBeNull();
  });

  it('AK-5: an import that no longer takes effect says so', () => {
    expect(importNote(aRecord({ newMatchIds: ids(5) }), false)).toBe('Wirkt nicht mehr');
  });

  it('AK-3: a row per kind with something new or changed, matches first', () => {
    const record = aRecord({
      newMatchIds: ids(5),
      changedMatchIds: ids(2),
      newPersons: 3,
      changedGroups: 1,
      newGames: 1,
      changedGames: 1,
    });

    expect(takenRows(record)).toEqual([
      { label: 'Partien', value: '5 neu · 2 geändert' },
      { label: 'Personen', value: '3 neu' },
      { label: 'Tische', value: '1 geändert' },
      { label: 'Spiele', value: '1 neu · 1 geändert' },
    ]);
  });
});

describe('US-EI-06 AK-3: record by record what an import took over (PO 09.12.2026)', () => {
  const DICE = toGameId('00000000-0000-4000-8000-0000000000e2');
  const GAMES = [aCustomGame({ id: DICE, name: 'Würfeln' })];

  it('names new, changed and assigned records with what is new or changed', () => {
    const record = aRecord({
      details: {
        ...NO_DETAILS,
        persons: [
          { id: 'p1', name: 'Emil', change: 'new' },
          { id: 'p2', name: 'Benjamin', change: 'changed', otherName: 'Ben', fields: ['name'] },
          { id: 'p3', name: 'Anna', change: 'mapped', otherName: 'Anna B.' },
        ],
        groups: [
          { id: 'g1', name: 'Freitagsrunde', change: 'new', binding: { kind: 'global' } },
          {
            id: 'g2',
            name: 'Würfelrunde',
            change: 'new',
            binding: { kind: 'game', gameId: DICE },
          },
          {
            id: 'g3',
            name: 'Spieleabend',
            change: 'changed',
            otherName: 'Abend',
            fields: ['binding', 'members', 'name'],
            binding: { kind: 'global', excludesCatan: true },
          },
        ],
        games: [
          { id: 'x1', name: 'Mau', change: 'new' },
          { id: 'x2', name: 'Wizard', change: 'new', scoring: 'highest-wins' },
          { id: 'x3', name: 'Skyjo', change: 'changed', fields: ['scoring'] },
        ],
      },
    });

    expect(detailSections(record, GAMES)).toEqual([
      {
        label: 'Personen',
        rows: [
          { id: 'p1', title: 'Emil', note: 'Neu' },
          { id: 'p2', title: 'Benjamin', note: 'Vorher „Ben“' },
          { id: 'p3', title: 'Anna', note: 'Zugeordnet · in der Datei „Anna B.“' },
        ],
      },
      {
        label: 'Tische',
        rows: [
          { id: 'g1', title: 'Freitagsrunde', note: 'Neu' },
          { id: 'g2', title: 'Würfelrunde', note: 'Neu · Nur Würfeln' },
          {
            id: 'g3',
            title: 'Spieleabend',
            note: 'Vorher „Abend“ · Alle Spiele ohne Catan · Farben angepasst',
          },
        ],
      },
      {
        label: 'Spiele',
        rows: [
          { id: 'x1', title: 'Mau', note: 'Neu' },
          { id: 'x2', title: 'Wizard', note: 'Neu · Meiste Punkte gewinnen' },
          { id: 'x3', title: 'Skyjo', note: 'Keine Punkte' },
        ],
      },
    ]);
  });

  it('names other changed fields in words', () => {
    const record = aRecord({
      details: {
        ...NO_DETAILS,
        persons: [{ id: 'p1', name: 'Emil', change: 'changed', fields: ['color'] }],
      },
    });

    expect(detailSections(record, GAMES)).toEqual([
      { label: 'Personen', rows: [{ id: 'p1', title: 'Emil', note: 'Weiteres geändert' }] },
    ]);
  });

  it('I5-A: a bound game deleted since keeps the name the import brought', () => {
    const deleted = toGameId('00000000-0000-4000-8000-0000000000e9');
    const record = aRecord({
      details: {
        ...NO_DETAILS,
        groups: [
          {
            id: 'g1',
            name: 'Skyjo-Runde',
            change: 'new',
            binding: { kind: 'game', gameId: deleted },
          },
        ],
        games: [{ id: deleted, name: 'Skyjo', change: 'new' }],
      },
    });

    expect(detailSections(record, GAMES)[0]?.rows).toEqual([
      { id: 'g1', title: 'Skyjo-Runde', note: 'Neu · Nur Skyjo' },
    ]);
  });

  it('I5-A: a bound game deleted since that the import did not bring is not named', () => {
    const deleted = toGameId('00000000-0000-4000-8000-0000000000e9');
    const record = aRecord({
      details: {
        ...NO_DETAILS,
        groups: [
          { id: 'g1', name: 'Neu', change: 'new', binding: { kind: 'game', gameId: deleted } },
          {
            id: 'g2',
            name: 'Geändert',
            change: 'changed',
            fields: ['binding'],
            binding: { kind: 'game', gameId: deleted },
          },
        ],
      },
    });

    expect(detailSections(record, GAMES)[0]?.rows).toEqual([
      { id: 'g1', title: 'Neu', note: 'Neu' },
      { id: 'g2', title: 'Geändert', note: 'Was gespielt wird geändert' },
    ]);
  });

  it('kinds without records are left out', () => {
    expect(detailSections(aRecord(), GAMES)).toEqual([]);
  });

  it('names what changed at a match', () => {
    const [match, other] = ids(2);
    if (match === undefined || other === undefined) throw new Error('ids');
    const record = aRecord({
      details: { ...NO_DETAILS, matchFields: { [match]: ['notes', 'scores', 'winnerIds'] } },
    });

    expect(matchChangeNote(record, match)).toBe('Sieger, Punkte, Notiz geändert');
    expect(matchChangeNote(record, other)).toBeNull();
    expect(matchChangeNote(aRecord(), match)).toBeNull();
  });
});
