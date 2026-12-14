import { describe, expect, it } from 'vitest';
import { toMatchId } from '@/core/model';
import {
  adoptEffective,
  EMPTY_IMPORT_HISTORY,
  IMPORT_HISTORY_SIZE,
  isEffectiveImport,
  PROTECTED_IMPORTS,
  recordImport,
  type ImportRecord,
} from './index';

function aRecord(snapshotId: string): ImportRecord {
  return {
    snapshotId,
    importedAt: '2026-12-09T20:00:00.000Z',
    fileName: `${snapshotId}.json`,
    newMatchIds: [toMatchId('00000000-0000-4000-8000-0000000000a1')],
    changedMatchIds: [],
    newPersons: 1,
    changedPersons: 0,
    newGroups: 0,
    changedGroups: 0,
    newGames: 0,
    changedGames: 0,
    details: { persons: [], groups: [], games: [], matchFields: {} },
  };
}

describe('US-EI-06 the history of imports (E-83, E-86)', () => {
  it('AK-1: keeps as many imports as the retention protects snapshots "Vor Import"', () => {
    expect(IMPORT_HISTORY_SIZE).toBe(PROTECTED_IMPORTS);
  });

  it('AK-1: an import comes first and takes effect', () => {
    const once = recordImport(EMPTY_IMPORT_HISTORY, aRecord('a'));
    const twice = recordImport(once, aRecord('b'));

    expect(twice.records.map((record) => record.snapshotId)).toEqual(['b', 'a']);
    expect(twice.effective).toEqual(['b', 'a']);
    expect(isEffectiveImport(twice, 'a')).toBe(true);
  });

  it('AK-1: the oldest beyond the last 3 drops out, also from the imports in effect', () => {
    const history = ['a', 'b', 'c', 'd'].reduce(
      (current, id) => recordImport(current, aRecord(id)),
      EMPTY_IMPORT_HISTORY,
    );

    expect(history.records.map((record) => record.snapshotId)).toEqual(['d', 'c', 'b']);
    expect(history.effective).toEqual(['d', 'c', 'b']);
    expect(isEffectiveImport(history, 'a')).toBe(false);
  });

  it('AK-5: a restore takes over the imports in effect at the moment of the snapshot', () => {
    const history = recordImport(recordImport(EMPTY_IMPORT_HISTORY, aRecord('a')), aRecord('b'));

    const restored = adoptEffective(history, ['a']);

    expect(restored.records).toBe(history.records);
    expect(restored.effective).toEqual(['a']);
    expect(isEffectiveImport(restored, 'b')).toBe(false);
  });

  it('AK-5: imports no longer in the history do not count, the order follows the history', () => {
    const history = recordImport(recordImport(EMPTY_IMPORT_HISTORY, aRecord('a')), aRecord('b'));

    expect(adoptEffective(history, ['gone', 'a', 'b']).effective).toEqual(['b', 'a']);
    expect(adoptEffective(history, []).effective).toEqual([]);
  });
});
