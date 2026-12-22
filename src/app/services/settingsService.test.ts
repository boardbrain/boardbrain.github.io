import { aStoredSession } from '@tests/support/sessionFakes';
import { fixedClock, TEST_NOW } from '@tests/support/masterDataFakes';
import { InMemorySettingsStore } from '@tests/support/settingsFakes';
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '@/core/settings';
import { createSettingsService, type SettingsService } from './settingsService';

const LATER = '2026-10-08T09:00:00.000Z';

function setup(now: string = TEST_NOW): {
  store: InMemorySettingsStore;
  service: SettingsService;
} {
  const store = new InMemorySettingsStore();
  const service = createSettingsService({ store, clock: fixedClock(now) });
  return { store, service };
}

describe('SettingsService: storing the settings (Architecture 4.4, 7.3)', () => {
  it('US-GB-01 AK-3: keeps a chosen design and accent', async () => {
    const { store, service } = setup();
    const changed = await service.change({ theme: 'forest', accent: 'raspberry' });
    expect(changed).toEqual({
      ok: true,
      value: { ...DEFAULT_SETTINGS, theme: 'forest', accent: 'raspberry' },
    });
    expect(store.settings).toEqual({ theme: 'forest', accent: 'raspberry' });
    const back = await service.change({ accent: null });
    expect(back.ok && back.value.accent).toBeNull();
    expect(store.settings).toEqual({ theme: 'forest', accent: null });
  });

  it('US-NB-06 AK-1, US-ST-07 AK-1: keeps both switches, which start off', async () => {
    const { store, service } = setup();
    expect(DEFAULT_SETTINGS.keepsScreenOn).toBe(false);
    expect(DEFAULT_SETTINGS.friendlyStatistics).toBe(false);
    await service.change({ keepsScreenOn: true, friendlyStatistics: true });
    expect(store.settings).toEqual({ keepsScreenOn: true, friendlyStatistics: true });
  });

  it('Architecture 7.4: a change counts for "Seitdem"', async () => {
    const { store, service } = setup(LATER);
    store.appState = { lastFullBackupAt: TEST_NOW };
    await service.change({ friendlyStatistics: true });
    expect(store.appState).toEqual({ lastFullBackupAt: TEST_NOW, lastSettingsChangeAt: LATER });
  });

  it('writes nothing if nothing changes', async () => {
    const { store, service } = setup();
    expect(await service.change({})).toEqual({ ok: true, value: DEFAULT_SETTINGS });
    expect(await service.change(DEFAULT_SETTINGS)).toEqual({ ok: true, value: DEFAULT_SETTINGS });
    expect(store.writes).toBe(0);
    expect(store.appState).toEqual({});
  });

  it('ADR-035: keeps settings of a newer version and replaces unknown values', async () => {
    const { store, service } = setup();
    store.settings = { theme: 'neon', sound: false };
    const changed = await service.change({ hidesCatan: true });
    expect(changed).toEqual({ ok: true, value: { ...DEFAULT_SETTINGS, hidesCatan: true } });
    expect(store.settings).toEqual({ theme: 'neon', sound: false, hidesCatan: true });
    await service.change({ theme: 'ocean' });
    expect(store.settings).toEqual({ theme: 'ocean', sound: false, hidesCatan: true });
  });
});

describe('US-SP-05 "Ich hasse Catan!" in the settings', () => {
  it('AK-1: is off at first', async () => {
    const { service } = setup();
    const settings = await service.change({});
    expect(settings.ok && settings.value.hidesCatan).toBe(false);
  });

  it('AK-2: switches on and off', async () => {
    const { store, service } = setup();
    expect((await service.change({ hidesCatan: true })).ok).toBe(true);
    expect(store.settings).toEqual({ hidesCatan: true });
    expect((await service.change({ hidesCatan: false })).ok).toBe(true);
    expect(store.settings).toEqual({ hidesCatan: false });
  });

  it('AK-8: switching on is locked while a Catan match is in generation or running', async () => {
    const { store, service } = setup();
    store.session = aStoredSession();
    expect(await service.change({ hidesCatan: true, theme: 'glass' })).toEqual({
      ok: false,
      error: 'session-active',
    });
    expect(store.settings).toBeUndefined();
    expect(store.appState).toEqual({});
  });

  it('AK-8: a match of an unknown version locks as well (Architecture 10.3)', async () => {
    const { store, service } = setup();
    store.session = aStoredSession({ schemaVersion: 999 });
    expect(await service.change({ hidesCatan: true })).toEqual({
      ok: false,
      error: 'session-active',
    });
  });

  it('AK-2, AK-8: switching off and other settings are never locked', async () => {
    const { store, service } = setup();
    store.settings = { hidesCatan: true };
    store.session = aStoredSession();
    expect((await service.change({ hidesCatan: false })).ok).toBe(true);
    expect((await service.change({ theme: 'ocean', keepsScreenOn: true })).ok).toBe(true);
    expect(store.settings).toEqual({ hidesCatan: false, theme: 'ocean', keepsScreenOn: true });
  });

  it('AK-8: a setting that stays on is no new switching on', async () => {
    const { store, service } = setup();
    store.settings = { hidesCatan: true };
    store.session = aStoredSession();
    expect((await service.change({ hidesCatan: true, accent: 'patina' })).ok).toBe(true);
    expect(store.settings).toEqual({ hidesCatan: true, accent: 'patina' });
  });
});
