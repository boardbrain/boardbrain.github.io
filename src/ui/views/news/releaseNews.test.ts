import { describe, expect, it } from 'vitest';
import { NEWS_MAX_VERSIONS, newsOf, RELEASE_NEWS, type ReleaseNews } from './releaseNews';

function release(version: string): ReleaseNews {
  return { version, releasedAt: '2027-01-10T12:00:00.000Z', items: [] };
}

describe('US-UP-03 the texts of "Was ist neu?"', () => {
  // Fails in the release pull request until the texts of the new version are written
  // (Development Guidelines 3.8).
  it('AK-4: the version of the app has texts and stands on top', () => {
    expect(RELEASE_NEWS[0]?.version).toBe(__APP_VERSION__);
  });

  it('E1: keeps the newest version and at most four earlier ones, newest first', () => {
    const moments = RELEASE_NEWS.map((entry) => entry.releasedAt);

    expect(RELEASE_NEWS.length).toBeLessThanOrEqual(NEWS_MAX_VERSIONS);
    expect(moments).toEqual(moments.toSorted().toReversed());
    expect(new Set(RELEASE_NEWS.map((entry) => entry.version)).size).toBe(RELEASE_NEWS.length);
  });

  it('AK-1: every version tells one to five novelties', () => {
    for (const entry of RELEASE_NEWS) {
      expect(entry.items.length).toBeGreaterThan(0);
      expect(entry.items.length).toBeLessThanOrEqual(5);
    }
  });

  it('V2, E1: the running version first, the ones below it in the list are earlier', () => {
    const releases = [release('0.6.2'), release('0.6.1'), release('0.6.0')];

    expect(newsOf('0.6.1', releases)).toEqual({ current: releases[1], earlier: [releases[2]] });
    expect(newsOf('0.6.0', releases)?.earlier).toEqual([]);
    expect(newsOf('0.5.9', releases)).toBeNull();
  });
});
