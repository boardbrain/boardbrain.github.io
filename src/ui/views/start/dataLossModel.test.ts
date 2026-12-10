import { describe, expect, it } from 'vitest';
import type { PlatformInfo } from '@/infra/platform/platform';
import { deviceAdvice } from './dataLossModel';

function on(fields: Partial<PlatformInfo>): PlatformInfo {
  return { browser: 'Chrome', system: 'android', isInstalled: false, ...fields };
}

describe('US-DS-04, US-IS-03 AK-3 advice for this device (design I4-C S1)', () => {
  it('the installed app on Android: protected, but stored in the browser', () => {
    const advice = deviceAdvice(on({ isInstalled: true }), true);

    expect(advice).toMatchObject({ tone: 'good', head: 'Speicher geschützt' });
    expect(advice.text).toContain('deinstallierst Chrome');
  });

  it('the installed app on iPhone and iPad: removing the symbol deletes everything', () => {
    const advice = deviceAdvice(
      on({ browser: 'Safari', system: 'apple-mobile', isInstalled: true }),
      undefined,
    );

    expect(advice.tone).toBe('good');
    expect(advice.text).toContain('Home-Bildschirm');
  });

  it('a tab of Brave on Android: not protected, install with Chrome, Brave setting', () => {
    const advice = deviceAdvice(on({ browser: 'Brave' }), false);

    expect(advice).toMatchObject({ tone: 'bad', head: 'Speicher nicht geschützt' });
    expect(advice.text).toBe(
      'Du nutzt BoardBrain in Brave im Browser-Tab. Installiere die App, am besten mit Chrome. Deine Daten nimmst du mit einem Backup mit. Bleibst du bei Brave, schalte dort „Websitedaten beim Schließen löschen“ aus oder trage BoardBrain als Ausnahme ein.',
    );
  });

  it('a tab on a PC: install through the address bar', () => {
    expect(deviceAdvice(on({ system: 'desktop' }), false).text).toContain('Adressleiste');
  });

  it('the installed app without protection warns, an unknown browser is not named', () => {
    expect(deviceAdvice(on({ isInstalled: true }), false).tone).toBe('bad');
    expect(deviceAdvice(on({ browser: undefined, system: undefined }), undefined)).toMatchObject({
      tone: 'bad',
      text: 'Du nutzt BoardBrain im Browser-Tab. Installiere die App, wenn dein Browser das anbietet.',
    });
    expect(deviceAdvice(on({ browser: undefined, isInstalled: true }), true).text).toContain(
      'der Browser löscht',
    );
  });

  it('G1: a tab the browser protects is a caution, never good, and still advises to install', () => {
    const advice = deviceAdvice(on({ browser: 'Brave' }), true);

    expect(advice).toMatchObject({ tone: 'caution', head: 'Im Browser-Tab' });
    expect(advice.text).toBe(
      'Du nutzt BoardBrain in Brave im Browser-Tab. Der Speicher ist hier zwar geschützt, die installierte App ist aber sicherer. Installiere die App, am besten mit Chrome. Deine Daten nimmst du mit einem Backup mit. Bleibst du bei Brave, schalte dort „Websitedaten beim Schließen löschen“ aus oder trage BoardBrain als Ausnahme ein.',
    );
    expect(deviceAdvice(on({ browser: 'Firefox', system: 'desktop' }), true).tone).toBe('caution');
  });

  it('B1 of I4-G: advice for another browser says that the data come along through a backup', () => {
    const backup = 'Deine Daten nimmst du mit einem Backup mit.';

    expect(deviceAdvice(on({}), false).text).not.toContain(backup);
    expect(deviceAdvice(on({ browser: 'Firefox' }), false).text).toContain(backup);
    expect(deviceAdvice(on({ browser: 'Edge', system: 'desktop' }), false).text).not.toContain(
      backup,
    );
    expect(deviceAdvice(on({ browser: 'Firefox', system: 'desktop' }), false).text).toContain(
      backup,
    );
  });
});
