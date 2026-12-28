import type {
  Clock,
  IdGenerator,
  MasterDataRepositories,
  MasterDataStore,
  StoredSession,
} from '@/app/ports';
import type { AppState, Snapshot } from '@/core/backup';
import type { ScorePad } from '@/core/scorepad';
import { DEFAULT_SETTINGS, type AppSettings } from '@/core/settings';
import {
  parseLocalDate,
  parseLocalTime,
  toGameId,
  toGroupId,
  toPersonId,
  type CustomGame,
  type Group,
  type IsoTimestamp,
  type LocalDateTime,
  type Match,
  type Person,
} from '@/core/model';
import { assert } from '@/core/shared';
import { SnapshotDraft } from './backupFakes';

/**
 * Fixed time for tests.
 */
export const TEST_NOW = '2026-10-07T18:30:00.000Z';

/**
 * Date and time of day of a moment as a test clock gives them: in UTC, so tests do not depend
 * on the time zone of the machine.
 */
export function utcDateTime(at: IsoTimestamp): LocalDateTime {
  const date = parseLocalDate(at.slice(0, 10));
  const time = parseLocalTime(at.slice(11, 16));
  assert(date.ok && time.ok, `the moment ${at} is a timestamp in ISO 8601 format`);
  return { date: date.value, time: time.value };
}

/**
 * Clock that always returns the same time; date and time of day in UTC.
 */
export function fixedClock(now: string = TEST_NOW): Clock {
  return { now: () => now, localDateTime: utcDateTime };
}

/**
 * Clock whose time a test sets, e.g. to let a timer run; date and time of day in UTC.
 */
export class SettableClock implements Clock {
  current: IsoTimestamp;

  constructor(now: IsoTimestamp = TEST_NOW) {
    this.current = now;
  }

  now(): IsoTimestamp {
    return this.current;
  }

  localDateTime(at: IsoTimestamp): LocalDateTime {
    return utcDateTime(at);
  }

  /** Moves the time forward by `minutes`. */
  advance(minutes: number): void {
    this.current = new Date(Date.parse(this.current) + minutes * 60_000).toISOString();
  }
}

/**
 * Clock that runs on by a millisecond each time it is read, like the clock of a device; date and
 * time of day in UTC. Use it where moments are compared: a clock that stands still hides that a
 * service reads it twice for one change (K-53).
 */
export class TickingClock extends SettableClock {
  override now(): IsoTimestamp {
    this.current = new Date(Date.parse(this.current) + 1).toISOString();
    return this.current;
  }
}

/**
 * Deterministic UUID v4 values 00000000-0000-4000-8000-000000000001, …002, … for tests
 * (Development Guidelines 8.2: no real randomness in unit tests).
 */
export function sequentialIds(): IdGenerator {
  let counter = 0;
  return {
    newId: () => {
      counter += 1;
      return `00000000-0000-4000-8000-${String(counter).padStart(12, '0')}`;
    },
  };
}

// Removes the matching entries in place and returns how many there were.
function remove<T>(list: T[], isRemoved: (entry: T) => boolean): number {
  const kept = list.filter((entry) => !isRemoved(entry));
  const count = list.length - kept.length;
  list.splice(0, list.length, ...kept);
  return count;
}

/**
 * Storage stand-in for application service tests (Architecture 14.1). A transaction works on
 * copies and only takes them over if `work` completes, like a database transaction.
 */
export class InMemoryMasterDataStore implements MasterDataStore {
  persons: readonly Person[] = [];
  customGames: readonly CustomGame[] = [];
  groups: readonly Group[] = [];
  /** The running match, only read by the master data service (Architecture 10.4). */
  session: StoredSession | undefined = undefined;
  /** The running score pad, only read for the locks (FA-NB-02). */
  scorePad: ScorePad | undefined = undefined;
  /** The settings, only read: no table that lets Catan in with "Ich hasse Catan!" (AK-4). */
  settings: AppSettings = DEFAULT_SETTINGS;
  /** Stored matches: whether points may be switched off (FA-SP-07), new winners (K-38). */
  matches: readonly Match[] = [];
  /** Snapshots, e.g. "Vor Bearbeiten" before new winners (K-38, FA-DS-04). */
  snapshots: readonly Snapshot[] = [];
  appState: AppState = {};

  async transaction<T>(work: (repositories: MasterDataRepositories) => Promise<T>): Promise<T> {
    const persons = [...this.persons];
    const customGames = [...this.customGames];
    const groups = [...this.groups];
    const matches = this.matches.map((match) => structuredClone(match));
    const draft = new SnapshotDraft(this.snapshots, this.appState);
    const result = await work({
      userData: {
        readAll: () =>
          Promise.resolve(
            structuredClone({ persons, groups, games: customGames, matches: [...matches] }),
          ),
      },
      snapshots: draft.snapshotRepository(),
      appState: draft.appStateRepository(),
      importHistory: draft.importHistoryRepository(),
      persons: {
        listAll: () => Promise.resolve([...persons]),
        add: (person) => {
          persons.push(person);
          return Promise.resolve();
        },
        update: (person) => {
          const index = persons.findIndex((stored) => stored.id === person.id);
          assert(index !== -1, `the person ${person.id} exists`);
          persons[index] = person;
          return Promise.resolve();
        },
        delete: (id) => {
          remove(persons, (person) => person.id === id);
          return Promise.resolve();
        },
      },
      groups: {
        listAll: () => Promise.resolve([...groups]),
        add: (group) => {
          groups.push(group);
          return Promise.resolve();
        },
        update: (group) => {
          const index = groups.findIndex((stored) => stored.id === group.id);
          assert(index !== -1, `the group ${group.id} exists`);
          groups[index] = group;
          return Promise.resolve();
        },
        delete: (id) => {
          remove(groups, (group) => group.id === id);
          return Promise.resolve();
        },
      },
      matches: {
        hasScores: (gameId) =>
          Promise.resolve(
            matches.some((match) => match.gameId === gameId && match.scores !== undefined),
          ),
        listByGame: (gameId) =>
          Promise.resolve(
            matches.filter((match) => match.gameId === gameId).map((m) => structuredClone(m)),
          ),
        countByGame: (gameId) =>
          Promise.resolve(matches.filter((match) => match.gameId === gameId).length),
        deleteByGroup: (groupId) =>
          Promise.resolve(remove(matches, (match) => match.groupId === groupId)),
        update: (match) => {
          const index = matches.findIndex((stored) => stored.id === match.id);
          assert(index !== -1, `the match ${match.id} exists`);
          matches[index] = structuredClone(match);
          return Promise.resolve();
        },
      },
      customGames: {
        listAll: () => Promise.resolve([...customGames]),
        add: (game) => {
          customGames.push(game);
          return Promise.resolve();
        },
        update: (game) => {
          const index = customGames.findIndex((stored) => stored.id === game.id);
          assert(index !== -1, `the game ${game.id} exists`);
          customGames[index] = game;
          return Promise.resolve();
        },
        delete: (id) => {
          remove(customGames, (game) => game.id === id);
          return Promise.resolve();
        },
      },
      session: {
        get: () => Promise.resolve(this.session),
      },
      scorePad: {
        get: () => Promise.resolve(this.scorePad),
      },
      settings: { get: () => Promise.resolve(this.settings) },
    });
    this.persons = persons;
    this.customGames = customGames;
    this.groups = groups;
    this.matches = matches;
    this.snapshots = draft.snapshots;
    this.appState = draft.appState;
    return result;
  }
}

/**
 * Test person with sensible defaults.
 */
export function aPerson(fields: Partial<Person> = {}): Person {
  return {
    id: toPersonId('00000000-0000-4000-8000-0000000000a1'),
    name: 'Anna',
    archived: false,
    createdAt: TEST_NOW,
    updatedAt: TEST_NOW,
    ...fields,
  };
}

/**
 * Test custom game with sensible defaults.
 */
export function aCustomGame(fields: Partial<CustomGame> = {}): CustomGame {
  return {
    id: toGameId('00000000-0000-4000-8000-0000000000b1'),
    name: 'Uno',
    archived: false,
    createdAt: TEST_NOW,
    updatedAt: TEST_NOW,
    ...fields,
  };
}

/**
 * Test group of two members with sensible defaults.
 */
export function aGroup(fields: Partial<Group> = {}): Group {
  return {
    id: toGroupId('00000000-0000-4000-8000-0000000000c1'),
    name: 'Anna & Ben',
    archived: false,
    binding: { kind: 'global' },
    members: [
      {
        personId: toPersonId('00000000-0000-4000-8000-0000000000a1'),
        groupColor: 'red',
        catanColor: 'red',
      },
      {
        personId: toPersonId('00000000-0000-4000-8000-0000000000a2'),
        groupColor: 'blue',
        catanColor: 'blue',
      },
    ],
    createdAt: TEST_NOW,
    updatedAt: TEST_NOW,
    ...fields,
  };
}
