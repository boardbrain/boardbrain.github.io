import { describe, expect, it } from 'vitest';
import { highlightedSetting } from './settingsLink';

describe('Design I6-B N2, I6-B2 F2: the setting a hint leads to', () => {
  it('reads the setting from the state of the link', () => {
    expect(highlightedSetting({ highlight: 'hidesCatan' })).toBe('hidesCatan');
    expect(highlightedSetting({ highlight: 'friendlyStatistics' })).toBe('friendlyStatistics');
  });

  it('is null without a known setting', () => {
    for (const state of [null, undefined, 'hidesCatan', {}, { highlight: 'theme' }]) {
      expect(highlightedSetting(state)).toBeNull();
    }
  });
});
