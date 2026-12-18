import type { ResultRepositories, ResultStore, StoredSession } from '@/app/ports';
import type { AppState, Snapshot } from '@/core/backup';
import {
  parseLocalDate,
  toGameId,
  toMatchId,
  type CustomGame,
  type Group,
  type Match,
  type Person,
} from '@/core/model';
import type { ScorePad } from '@/core/scorepad';
import { DEFAULT_SETTINGS, type AppSettings } from '@/core/settings';
import { assert } from '@/core/shared';
import { SnapshotDraft } from './backupFakes';
import { aGroup, TEST_NOW } from './masterDataFakes';

/**
 * Id of the custom game of `aCustomGame()`.
 */
export const TEST_CUSTOM_GAME_ID = toGameId('00000000-0000-4000-8000-0000000000b1');

/**
 * Test match of `aGroup()` in a custom game with sensible defaults: Anna wins on 7 October 2026.
 */
export function aMatch(fields: Partial<Match> = {}): Match {
  const group = aGroup();
  const date = parseLocalDate('2026-10-07');
  assert(date.ok, 'a calendar day');
  const [winner] = group.members;
  assert(winner !== undefined, 'the group has members');
  return {
    id: toMatchId('00000000-0000-4000-8000-0000000000d1'),
    groupId: group.id,
    gameId: TEST_CUSTOM_GAME_ID,
    date: date.value,
    recordedAt: TEST_NOW,
    winnerIds: [winner.personId],
    updatedAt: TEST_NOW,
    ...fields,
  };
}

/**
 * Storage stand-in for tests of the result service (Architecture 14.1). A transaction works on
 * copies and only takes them over if `work` completes, like a database transaction; stored
 * records are deep copies, so a test notices if the service relies on objects it kept.
 */
export class InMemoryResultStore implements ResultStore {
  matches: readonly Match[] = [];
  groups: readonly Group[];
  customGames: readonly CustomGame[];
  session: StoredSession | undefined = undefined;
  scorePad: ScorePad | undefined = undefined;
  /** The settings, only read: no new Catan result with "Ich hasse Catan!" (US-SP-05 AK-6). */
  settings: AppSettings = DEFAULT_SETTINGS;
  /** Moments of the recorded changes of user data (Architecture 7.4). */
  changes: readonly string[] = [];
  /** Only read: the content of the snapshot "Vor Löschen" (US-ER-05 AK-2). */
  persons: readonly Person[] = [];
  snapshots: readonly Snapshot[] = [];
  appState: AppState = {};

  constructor(groups: readonly Group[] = [], customGames: readonly CustomGame[] = []) {
    this.groups = groups;
    this.customGames = customGames;
  }

  async transaction<T>(work: (repositories: ResultRepositories) => Promise<T>): Promise<T> {
    const matches = new Map(this.matches.map((match) => [match.id, structuredClone(match)]));
    let session = this.session;
    let scorePad = this.scorePad;
    const changes = [...this.changes];
    const draft = new SnapshotDraft(this.snapshots, this.appState);
    const result = await work({
      userData: {
        readAll: () =>
          Promise.resolve(
            structuredClone({
              persons: this.persons,
              groups: this.groups,
              games: this.customGames,
              matches: [...matches.values()],
            }),
          ),
      },
      snapshots: draft.snapshotRepository(),
      appState: draft.appStateRepository(),
      importHistory: draft.importHistoryRepository(),
      matches: {
        get: (id) => Promise.resolve(structuredClone(matches.get(id))),
        add: (match) => {
          assert(!matches.has(match.id), `no match ${match.id} yet`);
          matches.set(match.id, structuredClone(match));
          changes.push(match.updatedAt);
          return Promise.resolve();
        },
        update: (match) => {
          assert(matches.has(match.id), `the match ${match.id} exists`);
          matches.set(match.id, structuredClone(match));
          changes.push(match.updatedAt);
          return Promise.resolve();
        },
        delete: (id, at) => {
          assert(matches.delete(id), `the match ${id} exists`);
          changes.push(at);
          return Promise.resolve();
        },
      },
      groups: { listAll: () => Promise.resolve([...this.groups]) },
      customGames: { listAll: () => Promise.resolve([...this.customGames]) },
      session: {
        get: () => Promise.resolve(session === undefined ? undefined : structuredClone(session)),
        delete: () => {
          session = undefined;
          return Promise.resolve();
        },
      },
      scorePad: {
        get: () => Promise.resolve(scorePad === undefined ? undefined : structuredClone(scorePad)),
        delete: () => {
          scorePad = undefined;
          return Promise.resolve();
        },
      },
      settings: { get: () => Promise.resolve(this.settings) },
    });
    this.matches = [...matches.values()];
    this.session = session;
    this.scorePad = scorePad;
    this.changes = changes;
    this.snapshots = draft.snapshots;
    this.appState = draft.appState;
    return result;
  }
}
