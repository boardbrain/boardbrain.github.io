import { describeUserAgent } from './userAgent';

/**
 * The part of the browser environment that tells browser, system and installation. Passed as a
 * parameter so it can be tested without a browser.
 */
export type PlatformScope = {
  readonly navigator: {
    readonly userAgent: string;
    readonly maxTouchPoints: number;
    readonly standalone?: boolean;
    /** Only Brave has it (K-9). */
    readonly brave?: unknown;
  };
  matchMedia(query: string): { readonly matches: boolean };
};

/**
 * Where the app runs, for advice that depends on it (US-DS-04, US-IS-03): the browser and the
 * system without their versions, e.g. "Brave" and "Android", and whether it runs as the
 * installed app.
 */
export type PlatformInfo = {
  readonly browser: string | undefined;
  readonly system: 'android' | 'apple-mobile' | 'desktop' | undefined;
  readonly isInstalled: boolean;
};

function withoutVersion(name: string | undefined): string | undefined {
  return name?.replace(/\s[\d.]+$/u, '');
}

/**
 * Reads browser, system and installation once (Architecture 12.1). It only chooses the wording of
 * advice; the app works the same everywhere (NFA-PL-02).
 */
export function readPlatform(scope: PlatformScope = window): PlatformInfo {
  const { navigator } = scope;
  const { browser, system } = describeUserAgent(navigator.userAgent, {
    isBrave: navigator.brave !== undefined,
    maxTouchPoints: navigator.maxTouchPoints,
  });
  const family = withoutVersion(system);
  return {
    browser: withoutVersion(browser),
    system:
      family === 'Android'
        ? 'android'
        : family === 'iOS' || family === 'iPadOS'
          ? 'apple-mobile'
          : family === undefined
            ? undefined
            : 'desktop',
    isInstalled:
      scope.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
  };
}
