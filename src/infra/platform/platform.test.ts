import { describe, expect, it } from 'vitest';
import { readPlatform, type PlatformScope } from './platform';

const ANDROID_CHROME =
  'Mozilla/5.0 (Linux; Android 16; SM-S941B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36';
const IPAD_APP =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
const WINDOWS_EDGE =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36 Edg/142.0.0.0';

function aScope(
  userAgent: string,
  extra: Partial<PlatformScope['navigator']> = {},
  isStandalone = false,
): PlatformScope {
  return {
    navigator: { userAgent, maxTouchPoints: 0, ...extra },
    matchMedia: (query) => ({
      matches: isStandalone && query === '(display-mode: standalone)',
    }),
  };
}

describe('US-DS-04 where the app runs, for the advice of the hint', () => {
  it('names the browser and the system without versions', () => {
    expect(readPlatform(aScope(ANDROID_CHROME))).toEqual({
      browser: 'Chrome',
      system: 'android',
      isInstalled: false,
    });
    expect(readPlatform(aScope(WINDOWS_EDGE))).toEqual({
      browser: 'Edge',
      system: 'desktop',
      isInstalled: false,
    });
  });

  it('recognises Brave, which reports itself as Chrome', () => {
    expect(readPlatform(aScope(ANDROID_CHROME, { brave: {} })).browser).toBe('Brave');
  });

  it('recognises the installed app by the display mode or on iOS by navigator.standalone', () => {
    expect(readPlatform(aScope(ANDROID_CHROME, {}, true)).isInstalled).toBe(true);
    expect(readPlatform(aScope(IPAD_APP, { maxTouchPoints: 5, standalone: true }))).toMatchObject({
      system: 'apple-mobile',
      isInstalled: true,
    });
  });

  it('knows no system from an unknown user agent', () => {
    expect(readPlatform(aScope('Unknown/1.0')).system).toBeUndefined();
  });
});
