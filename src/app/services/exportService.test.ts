import { InMemoryBackupStore, TEST_APP_VERSION } from '@tests/support/backupFakes';
import { RecordingDelivery, SUPPORTED_GAME_NAMES } from '@tests/support/deliveryFakes';
import {
  BUILT_IN_GAME_ID,
  DUO,
  DUO_CATAN,
  sampleUserData,
  SKYJO,
  SKYJO_TABLE,
} from '@tests/support/exchangeFakes';
import { fixedClock } from '@tests/support/masterDataFakes';
import { aStoredSession } from '@tests/support/sessionFakes';
import { beforeEach, describe, expect, it } from 'vitest';
import { createSnapshot } from '@/core/backup';
import { buildSnapshotContent, readExportFile } from '@/core/exchange';
import { toGroupId } from '@/core/model';
import { SUPPORTED_GAME_IDS } from '@/games/registry';
import { createExportService, type ExportService } from './exportService';

const NOW = '2026-12-03T20:15:00.000Z';
let store: InMemoryBackupStore;
let delivery: RecordingDelivery;

beforeEach(() => {
  store = new InMemoryBackupStore();
  store.data = sampleUserData();
  delivery = new RecordingDelivery();
});

function launch(now = NOW): ExportService {
  return createExportService({
    store,
    clock: fixedClock(now),
    appVersion: TEST_APP_VERSION,
    delivery,
    supportedGameNames: SUPPORTED_GAME_NAMES,
  });
}

function deliveredNames(): string[] {
  return delivery.delivered.map(({ document }) => document.name);
}

describe('US-EI-01 full backup (service)', () => {
  it('AK-1: holds all user data, the settings, the state of reminders and the format version', async () => {
    store.settings = { theme: 'ocean', hidesCatan: true, sound: false };
    store.appState = {
      lastFullBackupAt: '2026-11-01T10:00:00.000Z',
      reminderSnoozedUntil: '2026-12-08T10:00:00.000Z',
      lastUserDataChangeAt: '2026-12-02T21:00:00.000Z',
    };

    const file = await launch().fullBackup();

    expect(file).toMatchObject({
      format: 'boardbrain-export',
      formatVersion: 1,
      appVersion: TEST_APP_VERSION,
      exportedAt: NOW,
      scope: { type: 'full' },
      appState: {
        lastFullBackupAt: '2026-11-01T10:00:00.000Z',
        reminderSnoozedUntil: '2026-12-08T10:00:00.000Z',
      },
    });
    // FA-EI-09: every setting this app knows, also the default ones, nothing it does not know.
    expect(file.settings).toEqual({
      theme: 'ocean',
      accent: null,
      showsPattern: false,
      hidesCatan: true,
      keepsScreenOn: false,
      friendlyStatistics: false,
    });
    expect(file.appState).not.toHaveProperty('lastUserDataChangeAt');
    expect(file.data.matches).toHaveLength(sampleUserData().matches.length);
    expect(
      readExportFile(JSON.parse(JSON.stringify(file)), { builtInGameIds: SUPPORTED_GAME_IDS }).ok,
    ).toBe(true);
  });

  it('AK-1: holds an empty state of reminders before the first backup', async () => {
    expect((await launch().fullBackup()).appState).toEqual({});
  });

  it('AK-2: holds neither snapshots nor a running match', async () => {
    store.session = aStoredSession();
    store.snapshots = [
      createSnapshot({
        id: 's1',
        createdAt: NOW,
        reason: 'manual',
        effectiveImports: [],
        content: buildSnapshotContent(sampleUserData(), { appVersion: '0.4.0', exportedAt: NOW }),
      }),
    ];

    const text = JSON.stringify(await launch().fullBackup());

    expect(text).not.toContain('"s1"');
    expect(text).not.toContain('"snapshot"');
    expect(text).not.toContain('"generation"');
    expect(text).not.toContain('"schemaVersion"');
  });

  it('US-EI-06 AK-4: holds no history of imports', async () => {
    store.importHistory = {
      records: [
        {
          snapshotId: 's1',
          importedAt: NOW,
          fileName: 'freunde.json',
          newMatchIds: [DUO_CATAN],
          changedMatchIds: [],
          newPersons: 1,
          changedPersons: 0,
          newGroups: 0,
          changedGroups: 0,
          newGames: 0,
          changedGames: 0,
          details: { persons: [], groups: [], games: [], matchFields: {} },
        },
      ],
      effective: ['s1'],
    };

    const text = JSON.stringify(await launch().fullBackup());

    expect(text).not.toContain('freunde.json');
    expect(text).not.toContain('"s1"');
  });

  it('AK-5: a backup passed on becomes the last full backup at the time of the export', async () => {
    const file = await launch().fullBackup();

    await launch('2026-12-03T20:16:00.000Z').recordFullBackup(file);

    expect(store.appState.lastFullBackupAt).toBe(NOW);
  });

  it('AK-5: an older file never moves the last full backup back', async () => {
    const older = await launch('2026-11-01T10:00:00.000Z').fullBackup();
    await launch().recordFullBackup(await launch().fullBackup());

    await launch().recordFullBackup(older);

    expect(store.appState.lastFullBackupAt).toBe(NOW);
  });
});

describe('US-EI-02 partial export (service)', () => {
  it('AK-1, AK-2: exports selected matches with what they need', async () => {
    const file = await launch().partialExport({ type: 'matches', groupId: DUO, ids: [DUO_CATAN] });

    expect(file.ok && file.value.data.matches.map((match) => match.id)).toEqual([DUO_CATAN]);
    expect(file.ok && file.value.data.groups.map((group) => group.id)).toEqual([DUO]);
  });

  it('AK-1: exports the matches of a supported game', async () => {
    const file = await launch().partialExport({ type: 'games', ids: [BUILT_IN_GAME_ID] });

    expect(file.ok && file.value.data.matches.map((match) => match.id)).toEqual([DUO_CATAN]);
  });

  it('AK-4: has no settings and leaves the reminder as it is', async () => {
    store.settings = { theme: 'ocean', hidesCatan: true };
    store.appState = { lastFullBackupAt: '2026-11-01T10:00:00.000Z' };

    const file = await launch().partialExport({ type: 'groups', ids: [DUO] });

    expect(file.ok && file.value).not.toHaveProperty('settings');
    expect(store.appState).toEqual({ lastFullBackupAt: '2026-11-01T10:00:00.000Z' });
  });

  it('rejects a table that no longer exists', async () => {
    const gone = toGroupId('00000000-0000-4000-8000-0000000000cf');

    expect(await launch().partialExport({ type: 'groups', ids: [gone] })).toEqual({
      ok: false,
      error: 'scope-not-found',
    });
  });
});

describe('US-EI-01 passing a backup on (service)', () => {
  it('AK-4: shares a readable, indented file named with date, time and scope', async () => {
    expect(await launch().deliverFullBackup('share')).toBe('shared');

    const [sent] = delivery.delivered;
    expect(sent?.mode).toBe('share');
    expect(sent?.document.name).toBe('boardbrain_2026-12-03_2015_backup.json.txt');
    expect(sent?.document.text).toContain('\n  "format": "boardbrain-export"');
    expect(
      readExportFile(JSON.parse(sent?.document.text ?? ''), { builtInGameIds: SUPPORTED_GAME_IDS })
        .ok,
    ).toBe(true);
  });

  it('AK-4: saves the file on the device on request', async () => {
    expect(await launch().deliverFullBackup('save')).toBe('saved');

    expect(delivery.delivered.map(({ mode }) => mode)).toEqual(['save']);
  });

  it('AK-4: tells whether the device can share files', () => {
    expect(launch().canShareFiles()).toBe(true);
    delivery.canShare = false;
    expect(launch().canShareFiles()).toBe(false);
  });

  it('ADR-034: tells whether saving opens the share menu as well', () => {
    expect(launch().savesThroughShareMenu()).toBe(false);
    delivery.savesThroughMenu = true;
    expect(launch().savesThroughShareMenu()).toBe(true);
  });

  it('AK-5: a shared or saved backup becomes the last full backup', async () => {
    await launch().deliverFullBackup('save');

    expect(store.appState.lastFullBackupAt).toBe(NOW);
  });

  it('AK-5: a cancelled share menu changes nothing', async () => {
    delivery.outcome = 'cancelled';

    expect(await launch().deliverFullBackup('share')).toBe('cancelled');
    expect(store.appState.lastFullBackupAt).toBeUndefined();
  });
});

describe('US-EI-02 passing a partial export on (service)', () => {
  it('AK-3: names one table, one game or the table of chosen matches', async () => {
    await launch().deliverPartialExport({ type: 'groups', ids: [SKYJO_TABLE] }, 'share');
    await launch().deliverPartialExport({ type: 'games', ids: [SKYJO] }, 'share');
    await launch().deliverPartialExport({ type: 'games', ids: [BUILT_IN_GAME_ID] }, 'share');
    await launch().deliverPartialExport(
      { type: 'matches', groupId: DUO, ids: [DUO_CATAN] },
      'save',
    );

    expect(deliveredNames()).toEqual([
      'boardbrain_2026-12-03_2015_table-skyjo-runde.json.txt',
      'boardbrain_2026-12-03_2015_game-skyjo.json.txt',
      'boardbrain_2026-12-03_2015_game-catan.json.txt',
      'boardbrain_2026-12-03_2015_matches-anna-ben.json.txt',
    ]);
  });

  it('AK-3: counts several tables or games in the name', async () => {
    await launch().deliverPartialExport({ type: 'groups', ids: [DUO, SKYJO_TABLE] }, 'share');
    await launch().deliverPartialExport({ type: 'games', ids: [SKYJO, BUILT_IN_GAME_ID] }, 'save');

    expect(deliveredNames()).toEqual([
      'boardbrain_2026-12-03_2015_2-tables.json.txt',
      'boardbrain_2026-12-03_2015_2-games.json.txt',
    ]);
  });

  it('AK-4: never counts as a full backup', async () => {
    expect(await launch().deliverPartialExport({ type: 'groups', ids: [DUO] }, 'share')).toEqual({
      ok: true,
      value: 'shared',
    });

    expect(store.appState.lastFullBackupAt).toBeUndefined();
  });

  it('passes nothing on for a table that no longer exists', async () => {
    const gone = toGroupId('00000000-0000-4000-8000-0000000000cf');

    expect(await launch().deliverPartialExport({ type: 'groups', ids: [gone] }, 'share')).toEqual({
      ok: false,
      error: 'scope-not-found',
    });
    expect(delivery.delivered).toEqual([]);
  });
});
