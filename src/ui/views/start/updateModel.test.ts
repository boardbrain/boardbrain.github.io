import { describe, expect, it } from 'vitest';
import type { UpdateOffer } from '@/app/services/updateService';
import { backupRows, updateTitle } from './updateModel';

const NOW = new Date(2026, 11, 5, 20, 0);
const OFFER: UpdateOffer = {
  from: '0.3.1',
  to: '0.4.0',
  builtAt: new Date(2026, 11, 5, 18, 30).toISOString(),
  cache: 'boardbrain-b',
};

describe('US-UP-02 the sheet before an update', () => {
  it('AK-1: the title names both versions', () => {
    expect(updateTitle(OFFER, NOW)).toBe('Update 0.3.1 → 0.4.0');
  });

  it('H4: builds with the same number add the moment of the new build', () => {
    expect(updateTitle({ ...OFFER, to: '0.3.1' }, NOW)).toBe('Update 0.3.1 → 0.3.1 · heute, 18:30');
  });

  it('H4: an unreadable moment leaves the title as it is', () => {
    expect(updateTitle({ ...OFFER, to: '0.3.1', builtAt: 'dev' }, NOW)).toBe(
      'Update 0.3.1 → 0.3.1',
    );
  });

  it('AK-2: never backed up shows "noch nie" as a warning and all results', () => {
    expect(backupRows({ resultsSince: 132, hasChanges: true }, NOW)).toEqual([
      { label: 'Letztes Backup', value: 'noch nie', look: 'due' },
      { label: 'Ergebnisse', value: '132', look: 'plain' },
    ]);
  });

  it('AK-2: the results since the last backup', () => {
    const lastFullBackupAt = new Date(2026, 11, 2, 21, 30).toISOString();
    const rows = (resultsSince: number, hasChanges: boolean): readonly string[] =>
      backupRows({ lastFullBackupAt, resultsSince, hasChanges }, NOW).map((row) => row.value);
    expect(rows(5, true)[1]).toBe('5 Ergebnisse');
    expect(rows(1, true)[1]).toBe('1 Ergebnis');
    expect(rows(0, true)[1]).toBe('Daten geändert');
    expect(rows(0, false)[1]).toBe('keine Änderungen');
    expect(backupRows({ lastFullBackupAt, resultsSince: 0, hasChanges: false }, NOW)[1]?.look).toBe(
      'quiet',
    );
    expect(rows(5, true)[0]).toMatch(/02\.12\., 21:30$/);
  });
});
