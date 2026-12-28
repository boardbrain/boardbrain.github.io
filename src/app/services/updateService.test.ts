import { InMemoryBackupStore, TEST_APP_VERSION } from '@tests/support/backupFakes';
import { sampleUserData } from '@tests/support/exchangeFakes';
import { fixedClock, sequentialIds } from '@tests/support/masterDataFakes';
import { aStoredSession } from '@tests/support/sessionFakes';
import { aBuild, FakeChannel, FakeNotes } from '@tests/support/updateFakes';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createScorePad } from '@/core/scorepad';
import { CATAN_GAME_ID } from '@/games/catan';
import { createUpdateService, type UpdateOffer, type UpdateService } from './updateService';

const A = aBuild('a');
const B = aBuild('b');

let store: InMemoryBackupStore;
let channel: FakeChannel;
let notes: FakeNotes;
let report: ReturnType<typeof vi.fn<(error: unknown) => void>>;

beforeEach(() => {
  store = new InMemoryBackupStore();
  store.data = sampleUserData();
  channel = new FakeChannel({ active: A, latest: B, rollback: null });
  notes = new FakeNotes();
  report = vi.fn<(error: unknown) => void>();
});

function launch(build = { buildId: A.buildId, version: A.version, dbVersion: 3 }): UpdateService {
  return createUpdateService({
    channel,
    notes,
    store,
    build,
    report,
    ids: sequentialIds(),
    clock: fixedClock('2026-12-05T20:00:00.000Z'),
    appVersion: TEST_APP_VERSION,
  });
}

const OFFER: UpdateOffer = { from: A.version, to: B.version, builtAt: B.builtAt, cache: B.cache };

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
    await expect(
      launch({ buildId: 'id-other', version: '0.4.x', dbVersion: 3 }).offer(),
    ).resolves.toBeNull();
    await expect(
      launch({ buildId: 'id-other', version: '0.4.x', dbVersion: 3 }).isOutdated(),
    ).resolves.toBe(true);
    await expect(launch().isOutdated()).resolves.toBe(false);
  });

  it('K-9: the diagnostics read the builds the service worker keeps', async () => {
    await expect(launch().builds()).resolves.toEqual(channel.reported);
    channel.reported = null;
    await expect(launch().builds()).resolves.toBeNull();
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
      builtAt: B.builtAt,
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
    expect(notes.left).toEqual({ kind: 'updated', version: B.version, from: A.version });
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
    expect(notes.left).toBeNull();
  });
});

describe('ADR-035 ways out after a failed start', () => {
  it('confirms the start of this build', async () => {
    await launch().confirmStart();
    expect(channel.calls).toEqual([`confirm ${A.buildId}`]);
  });

  it('H3: offers the way back while the new build has not opened the data', async () => {
    channel.reported = { active: B, latest: B, rollback: A };

    await expect(
      launch({ buildId: B.buildId, version: B.version, dbVersion: 3 }).rescue(),
    ).resolves.toEqual({
      latest: null,
      rollback: A,
    });
    await expect(launch().rollback()).resolves.toBe(true);
    expect(channel.calls).toEqual(['rollback', 'reload']);
    expect(notes.left).toEqual({ kind: 'back', version: A.version });
  });

  it('R5: switches to the newest build without the database and without a snapshot', async () => {
    await expect(launch().rescue()).resolves.toEqual({ latest: OFFER, rollback: null });
    await expect(launch().switchToLatest({ shouldTakeSnapshot: false })).resolves.toBe(true);
    expect(channel.calls).toEqual([`switch ${B.cache}`, 'reload']);
    expect(store.snapshots).toEqual([]);
    expect(notes.left).toEqual({ kind: 'updated', version: B.version, from: A.version });
  });

  it('R3: from the error screen it tries the snapshot "Vor Update", even during a match', async () => {
    store.session = aStoredSession();

    await expect(launch().switchToLatest({ shouldTakeSnapshot: true })).resolves.toBe(true);

    expect(store.snapshots.map((snapshot) => snapshot.reason)).toEqual(['before-update']);
    expect(channel.calls).toEqual([`switch ${B.cache}`, 'reload']);
  });

  it('R3: a failed snapshot does not hold the way out of an error', async () => {
    const failure = new Error('broken');
    vi.spyOn(store, 'transaction').mockRejectedValue(failure);

    await expect(launch().switchToLatest({ shouldTakeSnapshot: true })).resolves.toBe(true);

    expect(report).toHaveBeenCalledWith(failure);
    expect(channel.calls).toEqual([`switch ${B.cache}`, 'reload']);
  });

  it('offers nothing without a service worker or without another build', async () => {
    channel.reported = null;
    await expect(launch().rescue()).resolves.toEqual({ latest: null, rollback: null });
    await expect(launch().switchToLatest({ shouldTakeSnapshot: true })).resolves.toBe(false);
    channel.reported = { active: A, latest: A, rollback: null };
    await expect(launch().switchToLatest({ shouldTakeSnapshot: true })).resolves.toBe(false);
    expect(store.snapshots).toEqual([]);
    expect(channel.calls).toEqual([]);
  });

  it('does not load anew if the service worker refuses to go back', async () => {
    channel.doesAgree = false;
    await expect(launch().rollback()).resolves.toBe(false);
    expect(channel.calls).toEqual(['rollback']);
  });
});

describe('design I4-D N1 the note after the reload', () => {
  it('tells once that the update ran, in the build it names', () => {
    notes.left = { kind: 'updated', version: A.version };
    const service = launch();

    expect(service.takeNote()).toEqual({ kind: 'updated', version: A.version });
    expect(service.takeNote()).toBeNull();
  });

  it('tells nothing if another build runs than the note names', () => {
    notes.left = { kind: 'updated', version: B.version };
    expect(launch().takeNote()).toBeNull();
    expect(notes.left).toBeNull();
  });

  it('R6: passes on that a new build was installed', () => {
    const listener = vi.fn();
    const stop = launch().onChange(listener);
    channel.announce();
    stop();

    expect(listener).toHaveBeenCalledOnce();
    expect(channel.listeners.size).toBe(0);
  });
});
