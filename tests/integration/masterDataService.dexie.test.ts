import { TEST_APP_VERSION } from '@tests/support/backupFakes';
import {
  aCustomGame,
  aGroup,
  aPerson,
  sequentialIds,
  SettableClock,
  TEST_NOW,
} from '@tests/support/masterDataFakes';
import { aMatch } from '@tests/support/resultFakes';
import { createTestDb } from '@tests/support/testDatabase';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { IdGenerator, MasterDataStore } from '@/app/ports';
import { createBackupService } from '@/app/services/backupService';
import { createMasterDataService, type MasterDataService } from '@/app/services/masterDataService';
import { toGameId, toGroupId, toMatchId, toPersonId, type Group } from '@/core/model';
import { createDexieBackupStore } from '@/infra/db/backupStore';
import type { BoardBrainDb } from '@/infra/db/database';
import { createDexieMasterDataStore } from '@/infra/db/masterDataStore';

// C-T-1 for I5-A: archiving, reviving and deleting on the real database schema with
// `fake-indexeddb`, one test per way of writing. A native async function between two writes would
// end the transaction early (PrematureCommitError, C-W-3); only the real database shows that.

const ANNA = toPersonId('00000000-0000-4000-8000-0000000000a1');
const BEN = toPersonId('00000000-0000-4000-8000-0000000000a2');
const DORA = toPersonId('00000000-0000-4000-8000-0000000000a4');
const UNO = toGameId('00000000-0000-4000-8000-0000000000b1');
const QUIZ = toGameId('00000000-0000-4000-8000-0000000000b3');
const DUO = aGroup();
const OTHER: Group = aGroup({ id: toGroupId('00000000-0000-4000-8000-0000000000c2'), name: 'B' });

function matchOf(index: number, group: Group): ReturnType<typeof aMatch> {
  return aMatch({
    id: toMatchId(`00000000-0000-4000-8000-0000000000d${String(index)}`),
    groupId: group.id,
    gameId: UNO,
    winnerIds: [ANNA],
    scores: { [ANNA]: 10 + index, [BEN]: index },
    notes: `Partie ${String(index)}`,
  });
}

let db: BoardBrainDb;
let clock: SettableClock;
// One source of ids for all services, as in the app: two snapshots never share an id.
let ids: IdGenerator;
let service: MasterDataService;

function serviceOn(store: MasterDataStore): MasterDataService {
  return createMasterDataService({
    store,
    ids,
    clock,
    supportedGameNames: ['Catan'],
    appVersion: TEST_APP_VERSION,
  });
}

async function userData(): Promise<Record<string, unknown[]>> {
  return {
    persons: await db.persons.orderBy('id').toArray(),
    groups: await db.groups.orderBy('id').toArray(),
    games: await db.games.orderBy('id').toArray(),
    matches: await db.matches.orderBy('id').toArray(),
  };
}

async function lastChange(): Promise<string | undefined> {
  const entry = await db.meta.get('state');
  return entry?.key === 'state' ? entry.value.lastUserDataChangeAt : undefined;
}

beforeEach(async () => {
  db = createTestDb();
  clock = new SettableClock(TEST_NOW);
  ids = sequentialIds();
  await db.persons.bulkPut([
    aPerson({ id: ANNA, name: 'Anna' }),
    aPerson({ id: BEN, name: 'Ben' }),
    aPerson({ id: DORA, name: 'Dora' }),
  ]);
  await db.games.bulkPut([
    aCustomGame({ id: UNO, name: 'Uno', scoring: 'highest-wins' }),
    aCustomGame({ id: QUIZ, name: 'Quiz' }),
  ]);
  await db.groups.bulkPut([DUO, OTHER]);
  await db.matches.bulkPut([matchOf(1, DUO), matchOf(2, DUO), matchOf(3, OTHER)]);
  service = serviceOn(createDexieMasterDataStore(db));
  clock.advance(60);
});

afterEach(() => {
  db.close();
});

describe('C-T-1 archiving on the database (US-VW-01, US-VW-03, US-VW-04)', () => {
  it('archives and revives a person, a table and a game and records each change', async () => {
    expect(await service.archivePerson(DORA)).toMatchObject({ ok: true });
    expect(await service.archiveGroup(DUO.id)).toMatchObject({ ok: true });
    expect(await service.archiveCustomGame(QUIZ)).toMatchObject({ ok: true });

    expect((await db.persons.get(DORA))?.archived).toBe(true);
    expect((await db.groups.get(DUO.id))?.archived).toBe(true);
    expect((await db.games.get(QUIZ))?.archived).toBe(true);
    // Architecture 7.4: "Seitdem" and the export reminder see the change.
    expect(await lastChange()).toBe(clock.now());

    clock.advance(1);
    expect(await service.reviveGroup(DUO.id)).toMatchObject({ ok: true });
    expect((await db.groups.get(DUO.id))?.archived).toBe(false);
    expect(await lastChange()).toBe(clock.now());
  });

  it('archiving an archived record records no change', async () => {
    await service.archivePerson(DORA);
    const changedAt = await lastChange();
    clock.advance(1);

    expect(await service.archivePerson(DORA)).toMatchObject({ ok: true });
    expect(await lastChange()).toBe(changedAt);
  });
});

describe('C-T-1 deleting on the database (US-VW-01, US-VW-03, US-VW-04)', () => {
  it('US-VW-01 AK-3: deletes a person with the snapshot "Vor Löschen"', async () => {
    expect(await service.deletePerson(DORA)).toMatchObject({
      ok: true,
      value: { snapshot: { reason: 'before-delete' }, deletedMatches: 0 },
    });

    expect(await db.persons.get(DORA)).toBeUndefined();
    expect(await db.snapshots.where('reason').equals('before-delete').count()).toBe(1);
    expect(await lastChange()).toBe(clock.now());
  });

  it('US-VW-03 AK-4: deletes a table with its matches; the other table keeps its own', async () => {
    expect(await service.deleteGroup(DUO.id)).toMatchObject({
      ok: true,
      value: { deletedMatches: 2 },
    });

    expect(await db.groups.toArray()).toEqual([OTHER]);
    expect(await db.matches.toArray()).toEqual([matchOf(3, OTHER)]);
    expect(await db.persons.count()).toBe(3);
    expect(await lastChange()).toBe(clock.now());
  });

  it('US-VW-04 AK-2, AK-3: deletes a game without results and keeps one with results', async () => {
    expect(await service.deleteCustomGame(UNO)).toEqual({ ok: false, error: 'game-has-results' });
    expect(await service.deleteCustomGame(QUIZ)).toMatchObject({ ok: true });

    expect((await db.games.toArray()).map((game) => game.id)).toEqual([UNO]);
    expect(await db.snapshots.count()).toBe(1);
  });

  it('a failure in the middle of deleting a table changes nothing', async () => {
    const before = await userData();
    const changedAt = await lastChange();
    const real = createDexieMasterDataStore(db);
    const failing: MasterDataStore = {
      transaction: (work) =>
        real.transaction((repositories) =>
          work({
            ...repositories,
            // The matches are already deleted and the snapshot stored when the table fails.
            groups: { ...repositories.groups, delete: () => Promise.reject(new Error('broken')) },
          }),
        ),
    };

    await expect(serviceOn(failing).deleteGroup(DUO.id)).rejects.toThrow('broken');

    expect(await userData()).toEqual(before);
    expect(await db.snapshots.count()).toBe(0);
    expect(await lastChange()).toBe(changedAt);
  });

  it('US-VW-03 AK-4: restoring "Vor Löschen" brings the table back with every match exactly', async () => {
    const before = await userData();
    const deleted = await service.deleteGroup(DUO.id);
    if (!deleted.ok) throw new Error(deleted.error);
    // Design I5-B: the message after deleting restores the snapshot the deletion returned.
    const { snapshot } = deleted.value;
    expect(await db.snapshots.get(snapshot.id)).toMatchObject({ reason: 'before-delete' });
    const backups = createBackupService({
      store: createDexieBackupStore(db),
      clock,
      ids,
      appVersion: TEST_APP_VERSION,
    });

    expect(await backups.restore(snapshot.id)).toMatchObject({ ok: true });

    expect(await userData()).toEqual(before);
  });
});
