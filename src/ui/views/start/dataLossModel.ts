import { t } from '@/i18n/t';
import type { PlatformInfo } from '@/infra/platform/platform';

/**
 * How safe the data are on this device (design I4-C S1, G1): protected in the installed app,
 * protected but in a browser tab, or not protected.
 */
export type DeviceTone = 'good' | 'caution' | 'bad';

/** What the box on top of the hint says about this device (design I4-C S1). */
export type DeviceAdvice = {
  readonly tone: DeviceTone;
  readonly head: string;
  readonly text: string;
};

function sentences(...parts: readonly (string | null)[]): string {
  return parts.filter((part) => part !== null).join(' ');
}

// B1 of I4-G: advice to install with another browser adds that the data come along through a
// backup, because every browser has a storage of its own.
function installAdvice(platform: PlatformInfo): string {
  if (platform.system === 'android') {
    return sentences(
      t('datenverlust.installierenAndroid'),
      platform.browser === 'Chrome' ? null : t('datenverlust.backupMit'),
    );
  }
  if (platform.system === 'desktop') {
    return sentences(
      t('datenverlust.installierenPc'),
      platform.browser === 'Chrome' || platform.browser === 'Edge'
        ? null
        : t('datenverlust.backupMit'),
    );
  }
  return t('datenverlust.installieren');
}

/**
 * What applies to this device (US-DS-04, US-IS-03 AK-3, design I4-C S1, G1): protected in the
 * installed app, with what can still delete the data; otherwise how to protect them. A browser
 * tab is never "good", even if the browser protects its storage: the installed app is safer
 * there. Brave gets its setting "Websitedaten beim Schließen löschen".
 * @param isPersisted Whether the browser granted persistent storage; `undefined` if unknown.
 */
export function deviceAdvice(
  platform: PlatformInfo,
  isPersisted: boolean | undefined,
): DeviceAdvice {
  const brave = platform.browser === 'Brave' ? t('datenverlust.brave') : null;
  const good = (text: string): DeviceAdvice => ({
    tone: 'good',
    head: t('datenverlust.geraetGut'),
    text,
  });
  const bad = (text: string): DeviceAdvice => ({
    tone: 'bad',
    head: t('datenverlust.geraetSchlecht'),
    text,
  });
  if (platform.isInstalled && platform.system === 'apple-mobile') {
    return good(t('datenverlust.appleApp'));
  }
  if (platform.isInstalled) {
    if (isPersisted === false) {
      return bad(sentences(t('datenverlust.appSchlecht'), brave));
    }
    return good(
      platform.browser === undefined
        ? t('datenverlust.appGutOhneName')
        : t('datenverlust.appGut', { browser: platform.browser }),
    );
  }
  const where =
    platform.browser === undefined
      ? t('datenverlust.tabOhneName')
      : t('datenverlust.tab', { browser: platform.browser });
  if (isPersisted === true) {
    return {
      tone: 'caution',
      head: t('datenverlust.geraetTab'),
      text: sentences(where, t('datenverlust.tabGeschuetzt'), installAdvice(platform), brave),
    };
  }
  return bad(sentences(where, installAdvice(platform), brave));
}
