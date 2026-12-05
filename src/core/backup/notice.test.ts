import { describe, expect, it } from 'vitest';
import { isDataLossNoticeDue } from './index';

describe('US-DS-04 AK-2 one-time hint on data loss', () => {
  it('does not appear while there are no data', () => {
    expect(isDataLossNoticeDue({}, false)).toBe(false);
  });

  it('appears as soon as there are data', () => {
    expect(isDataLossNoticeDue({ lastUserDataChangeAt: '2026-12-04T20:00:00.000Z' }, true)).toBe(
      true,
    );
  });

  it('appears also for data from a version without the hint, which noted no state', () => {
    expect(isDataLossNoticeDue({}, true)).toBe(true);
  });

  it('never appears again once closed, even when all data were deleted and new ones came', () => {
    const state = { dataLossNoticeSeenAt: '2026-12-04T20:00:00.000Z' };

    expect(isDataLossNoticeDue(state, true)).toBe(false);
    expect(isDataLossNoticeDue(state, false)).toBe(false);
  });
});
