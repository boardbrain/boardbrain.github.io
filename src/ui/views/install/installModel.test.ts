import { describe, expect, it } from 'vitest';
import type { PlatformInfo } from '@/infra/platform/platform';
import { installGateOf, installWayOf, isInstallHintDue, needsBackupToMove } from './installModel';

function on(fields: Partial<PlatformInfo>): PlatformInfo {
  return { browser: 'Chrome', system: 'android', isInstalled: false, ...fields };
}

describe('US-IS-01 only the installed app on iPhone and iPad', () => {
  it('AK-1: Safari in a tab shows the illustrated guide', () => {
    expect(installGateOf(on({ browser: 'Safari', system: 'apple-mobile' }))).toBe('safari');
  });

  it('AK-2: another browser shows the advice to open the page in Safari', () => {
    expect(installGateOf(on({ browser: 'Chrome', system: 'apple-mobile' }))).toBe('other-browser');
    expect(installGateOf(on({ browser: undefined, system: 'apple-mobile' }))).toBe('other-browser');
  });

  it('AK-3: the app from the home screen and other systems can be used', () => {
    expect(
      installGateOf(on({ browser: 'Safari', system: 'apple-mobile', isInstalled: true })),
    ).toBeNull();
    expect(installGateOf(on({}))).toBeNull();
    expect(installGateOf(on({ system: 'desktop' }))).toBeNull();
    expect(installGateOf(on({ system: undefined }))).toBeNull();
  });
});

describe('US-IS-02 hint to install on Android and computers', () => {
  it('AK-1: lies on the start in a tab on Android and on a computer', () => {
    expect(isInstallHintDue(on({}), {})).toBe(true);
    expect(isInstallHintDue(on({ system: 'desktop' }), {})).toBe(true);
  });

  it('AK-2: never in the installed app, nor on iPhone and iPad or an unknown system', () => {
    expect(isInstallHintDue(on({ isInstalled: true }), {})).toBe(false);
    expect(isInstallHintDue(on({ system: 'apple-mobile' }), {})).toBe(false);
    expect(isInstallHintDue(on({ system: undefined }), {})).toBe(false);
  });

  it('AK-3: never again once put away', () => {
    expect(isInstallHintDue(on({}), { installHintDismissedAt: '2026-12-10T20:00:00.000Z' })).toBe(
      false,
    );
  });

  it('AK-1: the way through the menu of each browser', () => {
    expect(installWayOf(on({}))).toEqual({
      steps: 'Browsermenü ⋮ › „App installieren“ oder „Zum Startbildschirm hinzufügen“',
      advice: null,
      needsOtherBrowser: false,
    });
    expect(installWayOf(on({ system: 'desktop', browser: 'Edge' })).steps).toContain(
      'Adressleiste',
    );
    expect(installWayOf(on({ system: 'desktop', browser: 'Brave' })).steps).toContain(
      'Adressleiste',
    );
    expect(installWayOf(on({ system: 'desktop', browser: 'Safari' })).steps).toContain('Dock');
    expect(installWayOf(on({ system: 'desktop', browser: 'Firefox' })).steps).toContain(
      'Chrome oder Edge',
    );
  });

  it('B1: advises Chrome on Android and says when the data must come along through a backup', () => {
    expect(installWayOf(on({ browser: 'Brave' })).advice).toBe(
      'Am sichersten mit Chrome installiert',
    );
    expect(needsBackupToMove(on({ browser: 'Brave' }))).toBe(true);
    expect(needsBackupToMove(on({ system: 'desktop', browser: 'Firefox' }))).toBe(true);
    expect(needsBackupToMove(on({}))).toBe(false);
    expect(needsBackupToMove(on({ system: 'desktop', browser: 'Edge' }))).toBe(false);
  });
});
