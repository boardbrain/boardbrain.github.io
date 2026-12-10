import type { AppState } from '@/core/backup';
import { t } from '@/i18n/t';
import type { PlatformInfo } from '@/infra/platform/platform';

/**
 * What iPhone and iPad show instead of the app in a browser tab (US-IS-01 AK-1, AK-2): the
 * illustrated guide in Safari, the advice to open the page in Safari in other browsers; `null`
 * where the app can be used (AK-3, other systems).
 */
export type InstallGate = 'safari' | 'other-browser';

/**
 * Which guide replaces the app (US-IS-01, Specification 3.13). Other browsers on iOS often call
 * themselves Safari; the guide still leads there, because its steps are those of Safari
 * (Architecture 12.1).
 */
export function installGateOf(platform: PlatformInfo): InstallGate | null {
  if (platform.system !== 'apple-mobile' || platform.isInstalled) {
    return null;
  }
  return platform.browser === 'Safari' ? 'safari' : 'other-browser';
}

/**
 * Whether the hint to install the app lies on the start (US-IS-02): in a browser tab on Android
 * or a computer, until it was put away (AK-3); never in the installed app (AK-2).
 */
export function isInstallHintDue(platform: PlatformInfo, state: AppState): boolean {
  return (
    !platform.isInstalled &&
    (platform.system === 'android' || platform.system === 'desktop') &&
    state.installHintDismissedAt === undefined
  );
}

/** How the hint explains the way to install, and whether it advises another browser (B1). */
export type InstallWay = {
  readonly steps: string;
  /** Advice to install with another browser, which is better here. */
  readonly advice: string | null;
  /** This browser cannot install the app at all; another one must. */
  readonly needsOtherBrowser: boolean;
};

// Chromium browsers on a computer show the install symbol in the address bar.
const ADDRESS_BAR_BROWSERS: ReadonlySet<string> = new Set(['Chrome', 'Edge', 'Brave']);

/**
 * The way through the menu of this browser (US-IS-02 AK-1), for browsers without the install
 * dialog of Chromium or while it is not offered. Where another browser is better, it says so and
 * that the data come along through a backup (B1, decision of the Product Owner 04.12.2026).
 */
export function installWayOf(platform: PlatformInfo): InstallWay {
  const browser = platform.browser ?? '';
  if (platform.system === 'android') {
    return {
      steps: t('installation.wegAndroid'),
      advice: browser === 'Chrome' ? null : t('installation.besserChrome'),
      needsOtherBrowser: false,
    };
  }
  if (ADDRESS_BAR_BROWSERS.has(browser)) {
    return { steps: t('installation.wegPc'), advice: null, needsOtherBrowser: false };
  }
  if (browser === 'Safari') {
    return { steps: t('installation.wegMac'), advice: null, needsOtherBrowser: false };
  }
  return { steps: t('installation.wegAnderer'), advice: null, needsOtherBrowser: true };
}

/** Whether the way leads to another browser, so the data must come along through a backup (B1). */
export function needsBackupToMove(platform: PlatformInfo): boolean {
  const way = installWayOf(platform);
  return way.advice !== null || way.needsOtherBrowser;
}
