import { describe, expect, it } from 'vitest';
import type { ImportRecord } from '@/core/backup';
import { toMatchId } from '@/core/model';
import { importNote, importPageTitle, importRowTitle, takenRows } from './importHistoryModel';

// Friday, 4 December 2026, 22:40 at the place of the device.
const NOW = new Date(2026, 11, 4, 22, 40);
const TONIGHT = new Date(2026, 11, 4, 20, 15).toISOString();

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
