import { describe, expect, it } from 'vitest';
import { reminderLine } from './reminderModel';

const NOW = new Date('2026-12-10T20:00:00.000Z');

describe('US-EI-07 AK-1 what the reminder says (design I4-G)', () => {
  it('names the age of an old backup in whole days', () => {
    expect(
      reminderLine(
        { lastFullBackupAt: '2026-11-06T08:00:00.000Z', resultsSince: 2, isOld: true },
        NOW,
      ),
    ).toBe('Letztes vor 34 Tagen');
  });

  it('names the results since a recent backup', () => {
    expect(
      reminderLine(
        { lastFullBackupAt: '2026-12-01T08:00:00.000Z', resultsSince: 12, isOld: false },
        NOW,
      ),
    ).toBe('12 neue Ergebnisse seit dem letzten');
  });

  it('without any backup: none yet, or the results so far', () => {
    expect(reminderLine({ resultsSince: 3, isOld: true }, NOW)).toBe('Noch kein Backup');
    expect(reminderLine({ resultsSince: 0, isOld: false }, NOW)).toBe('Noch kein Backup');
    expect(reminderLine({ resultsSince: 10, isOld: false }, NOW)).toBe('10 Ergebnisse ohne Backup');
  });
});
