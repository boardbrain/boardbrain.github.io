import { t } from '@/i18n/t';
import type { PlatformInfo } from '@/infra/platform/platform';

/** What the box on top of the hint says about this device (design I4-C S1). */
export type DeviceAdvice = {
  readonly isGood: boolean;
  readonly head: string;
  readonly text: string;
};

function installAdvice(platform: PlatformInfo): string {
  if (platform.system === 'android') {
    return t('datenverlust.installierenAndroid');
  }
  if (platform.system === 'desktop') {
    return t('datenverlust.installierenPc');
  }
  return t('datenverlust.installieren');
}

function sentences(...parts: readonly (string | null)[]): string {
  return parts.filter((part) => part !== null).join(' ');
}

/**
 * What applies to this device (US-DS-04, US-IS-03 AK-3, design I4-C S1): protected in the
 * installed app, with what can still delete the data; otherwise how to protect them. Brave gets
 * its setting "Websitedaten beim Schließen löschen".
 * @param isPersisted Whether the browser granted persistent storage; `undefined` if unknown.
 */
export function deviceAdvice(
  platform: PlatformInfo,
  isPersisted: boolean | undefined,
): DeviceAdvice {
  const brave = platform.browser === 'Brave' ? t('datenverlust.brave') : null;
  const good = (text: string): DeviceAdvice => ({
    isGood: true,
    head: t('datenverlust.geraetGut'),
    text,
  });
  const bad = (text: string): DeviceAdvice => ({
    isGood: false,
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
  const text = sentences(where, installAdvice(platform), brave);
  return isPersisted === true ? good(text) : bad(text);
}
