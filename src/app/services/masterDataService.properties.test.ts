import { TEST_APP_VERSION } from '@tests/support/backupFakes';
import {
  ANNA,
  BEN,
  DUO,
  QUIZ,
  sampleUserData,
  SKYJO,
  SKYJO_TABLE,
  TEST_CATALOG,
} from '@tests/support/exchangeFakes';
import {
  aCustomGame,
  aGroup,
  fixedClock,
  InMemoryMasterDataStore,
  sequentialIds,
} from '@tests/support/masterDataFakes';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  buildFullBackup,
  integrityProblems,
  parseImportText,
  type UserData,
} from '@/core/exchange';
import {
  toGameId,
  toGroupId,
  toPersonId,
  type GameId,
  type Group,
  type GroupId,
} from '@/core/model';
import { createScorePad, DEFAULT_SCORE_PAD_SETTINGS } from '@/core/scorepad';
import { createMasterDataService } from './masterDataService';
import { DEFAULT_SETTINGS } from '@/core/settings';

// I5-A (Architecture 14.3): any sequence of archiving, reviving and deleting on the sample data,
// with or without a running score pad, keeps the data valid, and a full backup
// afterwards always reads back. Refused steps change nothing; the locks always hold.

const NOW = '2026-12-14T20:00:00.000Z';

type Kind = 'person' | 'group' | 'game';
type Action = 'archive' | 'revive' | 'delete';
type Step = { readonly kind: Kind; readonly action: Action; readonly pick: number };

const STEP: fc.Arbitrary<Step> = fc.record({
  kind: fc.constantFrom<Kind>('person', 'group', 'game'),
  action: fc.constantFrom<Action>('archive', 'revive', 'delete'),
  pick: fc.nat({ max: 20 }),
});

function dataOf(store: InMemoryMasterDataStore): UserData {
  return {
    persons: store.persons,
    groups: store.groups,
    games: store.customGames,
    matches: store.matches,
  };
}

const KNIFFEL = toGameId('00000000-0000-4000-8000-0000000000b9');

// The sample data, a table bound to the archived Quiz, which has no results: only it keeps the
// Quiz from being deleted (US-VW-04 AK-6); and Kniffel with points but without results: only a
// score pad keeps it (AK-7).
function startData(): UserData {
  const data = sampleUserData();
  const quizTable = aGroup({
    id: toGroupId('00000000-0000-4000-8000-0000000000c9'),
    name: 'Quiz-Runde',
    binding: { kind: 'game', gameId: QUIZ },
    members: [
      { personId: ANNA, groupColor: 'indigo' },
      { personId: BEN, groupColor: 'orange' },
    ],
  });
  return {
    ...data,
    groups: [...data.groups, quizTable],
    games: [...data.games, aCustomGame({ id: KNIFFEL, name: 'Kniffel', scoring: 'highest-wins' })],
  };
}

// The ids of each kind as the start data have them, plus one that never exists.
function idsOf(kind: Kind): string[] {
  const data = startData();
  const unknown = '00000000-0000-4000-8000-0000000000ff';
  const records = kind === 'person' ? data.persons : kind === 'group' ? data.groups : data.games;
  return [...records.map((record) => record.id), unknown];
}

// No score pad, one of the Skyjo table for Skyjo (with results) or one of the duo for Kniffel.
type Pad = { readonly groupId: GroupId; readonly gameId: GameId } | null;
const PAD: fc.Arbitrary<Pad> = fc.constantFrom<Pad>(
  null,
  { groupId: SKYJO_TABLE, gameId: SKYJO },
  { groupId: DUO, gameId: KNIFFEL },
);

function tableOf(groupId: GroupId): Group {
  const table = startData().groups.find((group) => group.id === groupId);
  if (table === undefined) throw new Error(`the start data have the table ${groupId}`);
  return table;
}

describe('I5-A properties of archiving, reviving and deleting', () => {
  it('keeps the data valid, refuses without change, holds the locks, and backs up', async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(STEP, { maxLength: 25 }), PAD, async (steps, pad) => {
        const store = new InMemoryMasterDataStore();
        const data = startData();
        store.persons = data.persons;
        store.groups = data.groups;
        store.customGames = data.games;
        store.matches = data.matches;
        if (pad !== null) {
          const table = tableOf(pad.groupId);
          store.scorePad = createScorePad({
            gameId: pad.gameId,
            groupId: table.id,
            participants: table.members.map((member) => member.personId),
            startedAt: NOW,
            settings: DEFAULT_SCORE_PAD_SETTINGS,
          });
        }
        const service = createMasterDataService({
          store,
          ids: sequentialIds(),
          clock: fixedClock(NOW),
          supportedGameNames: ['Catan'],
          appVersion: TEST_APP_VERSION,
        });

        for (const step of steps) {
          const ids = idsOf(step.kind);
          const id = ids[step.pick % ids.length] ?? '';
          const before = structuredClone(dataOf(store));
          const snapshotsBefore = store.snapshots.length;
          const result = await run(service, step, id);

          const isUnchanged =
            JSON.stringify(dataOf(store)) === JSON.stringify(before) &&
            store.snapshots.length === snapshotsBefore;
          // A refused step changes nothing.
          expect(result.ok || isUnchanged).toBe(true);
          // "Vor Löschen" holds the state before every deletion.
          expect(
            !result.ok ||
              step.action !== 'delete' ||
              store.snapshots.at(-1)?.reason === 'before-delete',
          ).toBe(true);
          expect(integrityProblems(dataOf(store), TEST_CATALOG)).toEqual([]);
          // Specification 3.5, E-94: the table and the game of a score pad stay, active.
          const padTable = store.groups.find((group) => group.id === pad?.groupId);
          const padGame = store.customGames.find((game) => game.id === pad?.gameId);
          expect(
            pad === null || (padTable?.archived === false && padGame?.archived === false),
          ).toBe(true);
        }

        const backup = buildFullBackup(
          dataOf(store),
          { appVersion: TEST_APP_VERSION, exportedAt: NOW },
          {},
          DEFAULT_SETTINGS,
        );
        expect(parseImportText(JSON.stringify(backup), TEST_CATALOG)).toMatchObject({ ok: true });
      }),
      { numRuns: 300 },
    );
  });
});

function run(
  service: ReturnType<typeof createMasterDataService>,
  { kind, action }: Step,
  id: string,
): Promise<{ readonly ok: boolean }> {
  if (kind === 'person') {
    const personId = toPersonId(id);
    return action === 'archive'
      ? service.archivePerson(personId)
      : action === 'revive'
        ? service.revivePerson(personId)
        : service.deletePerson(personId);
  }
  if (kind === 'group') {
    const groupId = toGroupId(id);
    return action === 'archive'
      ? service.archiveGroup(groupId)
      : action === 'revive'
        ? service.reviveGroup(groupId)
        : service.deleteGroup(groupId);
  }
  const gameId = toGameId(id);
  return action === 'archive'
    ? service.archiveCustomGame(gameId)
    : action === 'revive'
      ? service.reviveCustomGame(gameId)
      : service.deleteCustomGame(gameId);
}
