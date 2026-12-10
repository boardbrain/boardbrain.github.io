import { describe, expect, it } from 'vitest';
import { parseLocalDate, type LocalDate } from '@/core/model';
import { isDailySnapshotDue } from './index';

function day(value: string): LocalDate {
  const parsed = parseLocalDate(value);
  if (!parsed.ok) {
    throw new Error(`${value} is a day`);
  }
  return parsed.value;
}

const MONDAY = day('2026-12-07');
const TUESDAY = day('2026-12-08');

describe('US-DS-01 AK-3 snapshot "Täglich" (FA-DS-04, Architecture 9.2)', () => {
  it('is due on a new day if something changed since the last snapshot', () => {
    const state = {
      lastDailyCheckDate: MONDAY,
      lastSnapshotAt: '2026-12-07T08:00:00.000Z',
      lastUserDataChangeAt: '2026-12-07T21:00:00.000Z',
    };

    expect(isDailySnapshotDue(state, TUESDAY)).toBe(true);
  });

  it('is due after the app stayed open over midnight', () => {
    const state = {
      lastDailyCheckDate: MONDAY,
      lastSnapshotAt: '2026-12-07T08:00:00.000Z',
      lastUserDataChangeAt: '2026-12-07T23:50:00.000Z',
    };

    expect(isDailySnapshotDue(state, TUESDAY)).toBe(true);
  });

  it('is not due twice on the same day', () => {
    const state = {
      lastDailyCheckDate: TUESDAY,
      lastSnapshotAt: '2026-12-08T08:00:00.000Z',
      lastUserDataChangeAt: '2026-12-08T21:00:00.000Z',
    };

    expect(isDailySnapshotDue(state, TUESDAY)).toBe(false);
  });

  it('is not due if nothing changed since the last snapshot', () => {
    const state = {
      lastDailyCheckDate: MONDAY,
      lastSnapshotAt: '2026-12-07T21:00:00.000Z',
      lastUserDataChangeAt: '2026-12-07T20:00:00.000Z',
    };

    expect(isDailySnapshotDue(state, TUESDAY)).toBe(false);
  });

  it('is due after a deletion: "Vor Löschen" holds the state before it (PO 03.12.2026)', () => {
    const state = {
      lastDailyCheckDate: MONDAY,
      lastSnapshotAt: '2026-12-07T20:00:00.000Z',
      lastUserDataChangeAt: '2026-12-07T20:00:00.000Z',
    };

    expect(isDailySnapshotDue(state, TUESDAY)).toBe(true);
  });

  it('is due without any snapshot yet once there are data', () => {
    expect(isDailySnapshotDue({ lastUserDataChangeAt: '2026-12-07T20:00:00.000Z' }, TUESDAY)).toBe(
      true,
    );
  });

  it('is not due without any data', () => {
    expect(isDailySnapshotDue({}, TUESDAY)).toBe(false);
  });
});
