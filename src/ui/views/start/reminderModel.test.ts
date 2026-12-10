import { describe, expect, it } from 'vitest';
import { reminderLine, reminderRows } from './reminderModel';

const NOW = new Date('2026-12-10T20:00:00.000Z');

describe('US-EI-07 AK-1 what the reminder says (design I4-G)', () => {
  it('names the age of an old backup in whole days', () => {
    expect(
      reminderLine(
        {
          lastFullBackupAt: '2026-11-06T08:00:00.000Z',
          resultsSince: 2,
          isOld: true,
          hasManyResults: false,
        },
        NOW,
      ),
    ).toBe('Letztes vor 34 Tagen');
  });

  it('names the results since a recent backup', () => {
    expect(
      reminderLine(
        {
          lastFullBackupAt: '2026-12-01T08:00:00.000Z',
          resultsSince: 12,
          isOld: false,
          hasManyResults: true,
        },
        NOW,
      ),
    ).toBe('12 neue Ergebnisse seit dem letzten');
  });

  it('without any backup: none yet, or the results so far', () => {
    expect(reminderLine({ resultsSince: 3, isOld: true, hasManyResults: false }, NOW)).toBe(
      'Noch kein Backup',
    );
    expect(reminderLine({ resultsSince: 0, isOld: false, hasManyResults: false }, NOW)).toBe(
      'Noch kein Backup',
    );
    expect(reminderLine({ resultsSince: 10, isOld: false, hasManyResults: true }, NOW)).toBe(
      '10 Ergebnisse ohne Backup',
    );
  });
});

describe('US-EI-07 the box of the opened reminder marks the reason (design I4-G)', () => {
  const looks = (rows: readonly { readonly look: string }[]): string[] =>
    rows.map((row) => row.look);

  it('marks the date of an old backup', () => {
    const rows = reminderRows(
      {
        lastFullBackupAt: '2026-11-06T08:00:00.000Z',
        resultsSince: 2,
        isOld: true,
        hasManyResults: false,
      },
      NOW,
    );
    expect(looks(rows)).toEqual(['due', 'plain']);
    expect(rows[1]?.value).toBe('2 Ergebnisse');
  });

  it('marks the results when there are many', () => {
    const rows = reminderRows(
      {
        lastFullBackupAt: '2026-12-01T08:00:00.000Z',
        resultsSince: 12,
        isOld: false,
        hasManyResults: true,
      },
      NOW,
    );
    expect(looks(rows)).toEqual(['plain', 'due']);
  });

  it('marks both when both are true, and "noch nie" without any backup', () => {
    expect(
      looks(
        reminderRows(
          {
            lastFullBackupAt: '2026-10-01T08:00:00.000Z',
            resultsSince: 11,
            isOld: true,
            hasManyResults: true,
          },
          NOW,
        ),
      ),
    ).toEqual(['due', 'due']);
    expect(
      looks(reminderRows({ resultsSince: 10, isOld: false, hasManyResults: true }, NOW)),
    ).toEqual(['due', 'due']);
  });
});
