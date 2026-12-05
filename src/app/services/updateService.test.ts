import { InMemoryBackupStore, TEST_APP_VERSION } from '@tests/support/backupFakes';
import { sampleUserData } from '@tests/support/exchangeFakes';
import { fixedClock, sequentialIds } from '@tests/support/masterDataFakes';
import { aStoredSession } from '@tests/support/sessionFakes';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StoredBuild, UpdateChannel, UpdateStatus } from '@/app/ports';
import { createScorePad } from '@/core/scorepad';
import { CATAN_GAME_ID } from '@/games/catan';
import { createUpdateService, type UpdateOffer, type UpdateService } from './updateService';

function aBuild(name: string, fields: Partial<StoredBuild> = {}): StoredBuild {
  return {
    cache: `boardbrain-build-${name}`,
    buildId: `id-${name}`,
    version: `0.4.${name}`,
    commit: name,
    builtAt: '2026-12-05T12:00:00.000Z',
    dbVersion: 3,
    ...fields,
  };
}

const A = aBuild('a');
const B = aBuild('b');

/** A service worker as the app sees it; records what the app asked for. */
class FakeChannel implements UpdateChannel {
  reported: UpdateStatus | null = { active: A, latest: B, rollback: null };
  doesAgree = true;
  readonly calls: string[] = [];

  status(): Promise<UpdateStatus | null> {
    return Promise.resolve(this.reported);
  }
  check(): Promise<void> {
    this.calls.push('check');
    return Promise.resolve();
  }
  switchTo(cache: string): Promise<boolean> {
    this.calls.push(`switch ${cache}`);
    return Promise.resolve(this.doesAgree);
  }
  confirm(buildId: string): Promise<boolean> {
    this.calls.push(`confirm ${buildId}`);
    return Promise.resolve(true);
  }
  rollback(): Promise<boolean> {
    this.calls.push('rollback');
    return Promise.resolve(this.doesAgree);
  }
  reload(): void {
    this.calls.push('reload');
  }
}

let store: InMemoryBackupStore;
let channel: FakeChannel;
let report: ReturnType<typeof vi.fn<(error: unknown) => void>>;

beforeEach(() => {
  store = new InMemoryBackupStore();
  store.data = sampleUserData();
  channel = new FakeChannel();
  report = vi.fn<(error: unknown) => void>();
});

function launch(build = { buildId: A.buildId, dbVersion: 3 }): UpdateService {
  return createUpdateService({
    channel,
    store,
    build,
    report,
    ids: sequentialIds(),
    clock: fixedClock('2026-12-05T20:00:00.000Z'),
    appVersion: TEST_APP_VERSION,
  });
}

const OFFER: UpdateOffer = { from: A.version, to: B.version, cache: B.cache };

describe('US-UP-01 offering a new build', () => {
  it('AK-1: offers the waiting build with both version numbers', async () => {
    await expect(launch().offer()).resolves.toEqual(OFFER);
  });

  it('offers nothing without a service worker, without a new build or for the same build', async () => {
    channel.reported = null;
    await expect(launch().offer()).resolves.toBeNull();
    channel.reported = { active: A, latest: A, rollback: null };
    await expect(launch().offer()).resolves.toBeNull();
    channel.reported = { active: null, latest: B, rollback: null };
    await expect(launch().offer()).resolves.toBeNull();
  });

  it('R6: a window of another build than the served one offers nothing, it reloads', async () => {
    await expect(launch({ buildId: 'id-other', dbVersion: 3 }).offer()).resolves.toBeNull();
    await expect(launch({ buildId: 'id-other', dbVersion: 3 }).isOutdated()).resolves.toBe(true);
    await expect(launch().isOutdated()).resolves.toBe(false);
  });

  it('R8: offers no build with a lower schema version, whatever its version number', async () => {
    channel.reported = {
      active: A,
      latest: aBuild('b', { version: '9.9.9', dbVersion: 2 }),
      rollback: null,
    };
    await expect(launch().offer()).resolves.toBeNull();
  });

  it('R8: offers a build with the same or a higher schema version, even with a lower number', async () => {
    channel.reported = {
      active: aBuild('a', { version: '4.0.0' }),
      latest: aBuild('b', { version: '0.4.1', dbVersion: 4 }),
      rollback: null,
    };
    await expect(launch().offer()).resolves.toEqual({
      from: '4.0.0',
      to: '0.4.1',
      cache: B.cache,
    });
  });

  it('asks the browser to look for a new build', async () => {
    await launch().check();
    expect(channel.calls).toEqual(['check']);
  });
});

describe('US-UP-02 updating', () => {
  it('AK-4: takes the snapshot "Vor Update", then switches and loads anew', async () => {
    const result = await launch().apply(OFFER, { shouldTakeSnapshot: true });

    expect(result).toEqual({ ok: true, value: undefined });
    expect(store.snapshots.map((snapshot) => snapshot.reason)).toEqual(['before-update']);
    expect(channel.calls).toEqual([`switch ${B.cache}`, 'reload']);
  });

  it('AK-2 (FA-UP-02): switches nothing during a match, also if another window started it (R9)', async () => {
    store.session = aStoredSession();

    const result = await launch().apply(OFFER, { shouldTakeSnapshot: true });

    expect(result).toEqual({ ok: false, error: 'session-active' });
    expect(store.snapshots).toEqual([]);
    expect(channel.calls).toEqual([]);
  });

  it('AK-2 (FA-NB-02): switches nothing during a score pad, also without snapshot', async () => {
    const [group] = store.data.groups;
    if (group === undefined) throw new Error('a group');
    store.scorePad = createScorePad({
      gameId: CATAN_GAME_ID,
      groupId: group.id,
      participants: group.members.map((member) => member.personId),
      startedAt: '2026-12-05T19:00:00.000Z',
      settings: { target: null, calculation: 'app' },
    });

    const result = await launch().apply(OFFER, { shouldTakeSnapshot: false });

    expect(result).toEqual({ ok: false, error: 'session-active' });
    expect(channel.calls).toEqual([]);
  });

  it('R3: if the snapshot fails nothing switches, and the error is kept', async () => {
    const failure = new Error('quota exceeded');
    vi.spyOn(store, 'transaction').mockRejectedValue(failure);

    const result = await launch().apply(OFFER, { shouldTakeSnapshot: true });

    expect(result).toEqual({ ok: false, error: 'snapshot-failed' });
    expect(channel.calls).toEqual([]);
    expect(report).toHaveBeenCalledWith(failure);
  });

  it('R3: updates without snapshot even if the database cannot be read', async () => {
    vi.spyOn(store, 'transaction').mockRejectedValue(new Error('broken'));

    const result = await launch().apply(OFFER, { shouldTakeSnapshot: false });

    expect(result).toEqual({ ok: true, value: undefined });
    expect(channel.calls).toEqual([`switch ${B.cache}`, 'reload']);
  });

  it('reports a refused switch and does not load anew', async () => {
    channel.doesAgree = false;

    const result = await launch().apply(OFFER, { shouldTakeSnapshot: true });

    expect(result).toEqual({ ok: false, error: 'switch-refused' });
    expect(channel.calls).toEqual([`switch ${B.cache}`]);
  });

  it('AK-2: tells the date of the last full backup and the results since', async () => {
    store.appState = {
      lastFullBackupAt: '2026-09-01T00:00:00.000Z',
      lastUserDataChangeAt: '2026-12-01T00:00:00.000Z',
    };

    const since = await launch().sinceFullBackup();

    expect(since).toEqual({
      lastFullBackupAt: '2026-09-01T00:00:00.000Z',
      resultsSince: store.data.matches.filter(
        (match) => match.recordedAt > '2026-09-01T00:00:00.000Z',
      ).length,
      hasChanges: true,
    });
  });
});

describe('ADR-035 ways out after a failed start', () => {
  it('confirms the start of this build', async () => {
    await launch().confirmStart();
    expect(channel.calls).toEqual([`confirm ${A.buildId}`]);
  });

  it('H3: offers the way back while the new build has not opened the data', async () => {
    channel.reported = { active: B, latest: B, rollback: A };

    await expect(launch({ buildId: B.buildId, dbVersion: 3 }).rescue()).resolves.toEqual({
      latest: null,
      rollback: A,
    });
    await expect(launch().rollback()).resolves.toBe(true);
    expect(channel.calls).toEqual(['rollback', 'reload']);
  });

  it('R5: switches to the newest build without the database', async () => {
    await expect(launch().rescue()).resolves.toEqual({ latest: OFFER, rollback: null });
    await expect(launch().switchToLatest()).resolves.toBe(true);
    expect(channel.calls).toEqual([`switch ${B.cache}`, 'reload']);
  });

  it('offers nothing without a service worker or without another build', async () => {
    channel.reported = null;
    await expect(launch().rescue()).resolves.toEqual({ latest: null, rollback: null });
    await expect(launch().switchToLatest()).resolves.toBe(false);
    channel.reported = { active: A, latest: A, rollback: null };
    await expect(launch().switchToLatest()).resolves.toBe(false);
    expect(channel.calls).toEqual([]);
  });

  it('does not load anew if the service worker refuses to go back', async () => {
    channel.doesAgree = false;
    await expect(launch().rollback()).resolves.toBe(false);
    expect(channel.calls).toEqual(['rollback']);
  });
});
