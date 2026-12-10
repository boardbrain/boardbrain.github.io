import { describe, expect, it } from 'vitest';
import type { AppState } from './index';
import {
  backupDue,
  exportReminderOf,
  isExportReminderDue,
  sinceFullBackup,
  snoozeExportReminder,
} from './index';

const NOW = '2026-12-08T18:00:00.000Z';
const RECENT = '2026-12-01T18:00:00.000Z';
const LONG_AGO = '2026-11-07T17:59:59.000Z';

// Ten results recorded at `at`.
function results(count: number, at = '2026-12-05T20:00:00.000Z'): string[] {
  return Array.from({ length: count }, () => at);
}

describe('US-EI-07 export reminder (FA-EI-05, Specification 3.11)', () => {
  it('AK-1: appears more than 30 days after the last full backup if data changed since', () => {
    const state: AppState = { lastFullBackupAt: LONG_AGO, lastUserDataChangeAt: RECENT };

    expect(isExportReminderDue(state, NOW, [])).toBe(true);
  });

  it('does not appear exactly 30 days after the last full backup', () => {
    const state: AppState = {
      lastFullBackupAt: '2026-11-08T18:00:00.000Z',
      lastUserDataChangeAt: RECENT,
    };

    expect(isExportReminderDue(state, NOW, [])).toBe(false);
  });

  it('AK-1: appears after 10 new results since the last full backup', () => {
    const state: AppState = { lastFullBackupAt: RECENT, lastUserDataChangeAt: NOW };

    expect(isExportReminderDue(state, NOW, results(10))).toBe(true);
    expect(isExportReminderDue(state, NOW, results(9))).toBe(false);
  });

  it('counts only results recorded after the last full backup', () => {
    const state: AppState = { lastFullBackupAt: RECENT, lastUserDataChangeAt: NOW };

    expect(isExportReminderDue(state, NOW, [...results(9), ...results(5, LONG_AGO)])).toBe(false);
  });

  it('without a full backup counts from the first data and all results', () => {
    expect(
      isExportReminderDue({ firstDataAt: LONG_AGO, lastUserDataChangeAt: LONG_AGO }, NOW, []),
    ).toBe(true);
    expect(
      isExportReminderDue({ firstDataAt: RECENT, lastUserDataChangeAt: RECENT }, NOW, results(10)),
    ).toBe(true);
    expect(
      isExportReminderDue({ firstDataAt: RECENT, lastUserDataChangeAt: RECENT }, NOW, []),
    ).toBe(false);
  });

  it('AK-4: does not appear without changes since the last full backup', () => {
    const state: AppState = { lastFullBackupAt: RECENT, lastUserDataChangeAt: LONG_AGO };

    expect(isExportReminderDue(state, NOW, results(20))).toBe(false);
    expect(isExportReminderDue({}, NOW, [])).toBe(false);
  });

  it('counts a change of the settings as a change (I6)', () => {
    const state: AppState = {
      lastFullBackupAt: LONG_AGO,
      lastUserDataChangeAt: LONG_AGO,
      lastSettingsChangeAt: RECENT,
    };

    expect(isExportReminderDue(state, NOW, [])).toBe(true);
  });

  it('AK-2: "Später" hides it for 7 days', () => {
    const snoozedUntil = snoozeExportReminder(NOW);
    const state: AppState = {
      lastFullBackupAt: LONG_AGO,
      lastUserDataChangeAt: RECENT,
      reminderSnoozedUntil: snoozedUntil,
    };

    expect(snoozedUntil).toBe('2026-12-15T18:00:00.000Z');
    expect(isExportReminderDue(state, '2026-12-15T17:59:59.000Z', [])).toBe(false);
    expect(isExportReminderDue(state, snoozedUntil, [])).toBe(true);
  });

  it('AK-5: a partial export changes nothing, only a full backup resets it', () => {
    const before: AppState = { lastFullBackupAt: LONG_AGO, lastUserDataChangeAt: RECENT };

    expect(isExportReminderDue(before, NOW, [])).toBe(true);
    expect(isExportReminderDue({ ...before, lastFullBackupAt: NOW }, NOW, [])).toBe(false);
  });
});

describe('FA-EI-05 what makes a full backup due (design I4-B, page "Daten")', () => {
  it('tells the age and the results apart', () => {
    expect(
      backupDue({ lastFullBackupAt: LONG_AGO, lastUserDataChangeAt: RECENT }, NOW, []),
    ).toEqual({ isOld: true, hasManyResults: false });
    expect(
      backupDue({ lastFullBackupAt: RECENT, lastUserDataChangeAt: NOW }, NOW, results(10)),
    ).toEqual({ isOld: false, hasManyResults: true });
    expect(
      backupDue({ lastFullBackupAt: LONG_AGO, lastUserDataChangeAt: NOW }, NOW, results(12)),
    ).toEqual({ isOld: true, hasManyResults: true });
  });

  it('is nothing without changes since the last full backup', () => {
    expect(
      backupDue({ lastFullBackupAt: RECENT, lastUserDataChangeAt: LONG_AGO }, NOW, results(20)),
    ).toEqual({ isOld: false, hasManyResults: false });
  });

  it('ignores "Später", which only hides the reminder', () => {
    const state: AppState = {
      lastFullBackupAt: LONG_AGO,
      lastUserDataChangeAt: RECENT,
      reminderSnoozedUntil: snoozeExportReminder(NOW),
    };

    expect(isExportReminderDue(state, NOW, [])).toBe(false);
    expect(backupDue(state, NOW, []).isOld).toBe(true);
  });
});

describe('US-UP-02 state of the last full backup before an update (FA-UP-03)', () => {
  it('AK-2: names the date and counts the results recorded after it', () => {
    const state: AppState = { lastFullBackupAt: RECENT, lastUserDataChangeAt: NOW };

    expect(sinceFullBackup(state, [LONG_AGO, RECENT, ...results(2)])).toEqual({
      lastFullBackupAt: RECENT,
      resultsSince: 2,
      hasChanges: true,
    });
  });

  it('AK-2: says that nothing changed since the full backup', () => {
    const state: AppState = { lastFullBackupAt: NOW, lastUserDataChangeAt: RECENT };

    expect(sinceFullBackup(state, results(3, RECENT))).toEqual({
      lastFullBackupAt: NOW,
      resultsSince: 0,
      hasChanges: false,
    });
  });

  it('counts a changed setting as a change', () => {
    const state: AppState = { lastFullBackupAt: RECENT, lastSettingsChangeAt: NOW };

    expect(sinceFullBackup(state, [])).toMatchObject({ resultsSince: 0, hasChanges: true });
  });

  it('AK-2: without any full backup counts all results', () => {
    const state: AppState = { lastUserDataChangeAt: RECENT };

    expect(sinceFullBackup(state, results(4))).toEqual({ resultsSince: 4, hasChanges: true });
  });

  it('without any full backup and any data there is nothing to change', () => {
    expect(sinceFullBackup({}, [])).toEqual({ resultsSince: 0, hasChanges: false });
  });
});

describe('US-EI-07 what the reminder tells (design I4-G)', () => {
  it('AK-1: tells the last full backup, the results since and that it is old', () => {
    const state: AppState = { lastFullBackupAt: LONG_AGO, lastUserDataChangeAt: RECENT };

    expect(exportReminderOf(state, NOW, results(3))).toEqual({
      lastFullBackupAt: LONG_AGO,
      resultsSince: 3,
      isOld: true,
      hasManyResults: false,
    });
  });

  it('AK-1: tells many results without a full backup, which is not old yet', () => {
    const state: AppState = { firstDataAt: RECENT, lastUserDataChangeAt: RECENT };

    expect(exportReminderOf(state, NOW, results(10))).toEqual({
      resultsSince: 10,
      isOld: false,
      hasManyResults: true,
    });
  });

  it('AK-2, AK-4: is null when not due or hidden with "Später"', () => {
    const state: AppState = { lastFullBackupAt: LONG_AGO, lastUserDataChangeAt: RECENT };

    expect(exportReminderOf({}, NOW, [])).toBeNull();
    expect(
      exportReminderOf({ ...state, reminderSnoozedUntil: snoozeExportReminder(NOW) }, NOW, []),
    ).toBeNull();
  });
});
