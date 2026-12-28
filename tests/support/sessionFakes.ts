import type { SessionRepositories, SessionStore, StoredSession } from '@/app/ports';
import { drawNextStep, SESSION_SCHEMA_VERSION } from '@/core/generation';
import type { Group } from '@/core/model';
import type { ScorePad } from '@/core/scorepad';
import { DEFAULT_SETTINGS, type AppSettings } from '@/core/settings';
import { CATAN_GAME_ID, CATAN_GENERATION, type CatanSetup } from '@/games/catan';
import { aCatanSetup, runCatanGeneration } from './catanGeneration';
import { aGroup, TEST_NOW } from './masterDataFakes';
import { SeededRandomSource } from './seededRandomSource';

/**
 * Storage stand-in for tests of the session service (Architecture 14.1). A transaction works
 * on a copy and only takes it over if `work` completes, like a database transaction; like
 * read-write transactions of IndexedDB on the same store, transactions run one after the other.
 * Stored sessions are deep copies, so a test notices if the service relies on objects it kept.
 */
export class InMemorySessionStore implements SessionStore {
  session: StoredSession | undefined = undefined;
  /** The running score pad, only read: at most one running match (E-51). */
  scorePad: ScorePad | undefined = undefined;
  /** The settings, only read: no new Catan match with "Ich hasse Catan!" (US-SP-05 AK-3). */
  settings: AppSettings = DEFAULT_SETTINGS;
  groups: readonly Group[];
  private queue: Promise<unknown> = Promise.resolve();

  constructor(groups: readonly Group[] = []) {
    this.groups = groups;
  }

  transaction<T>(work: (repositories: SessionRepositories) => Promise<T>): Promise<T> {
    const run = this.queue.then(() => this.run(work));
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async run<T>(work: (repositories: SessionRepositories) => Promise<T>): Promise<T> {
    let session = this.session;
    const groups = [...this.groups];
    const result = await work({
      session: {
        get: () => Promise.resolve(session === undefined ? undefined : structuredClone(session)),
        put: (stored) => {
          session = structuredClone(stored);
          return Promise.resolve();
        },
        delete: () => {
          session = undefined;
          return Promise.resolve();
        },
      },
      scorePad: { get: () => Promise.resolve(this.scorePad) },
      groups: { listAll: () => Promise.resolve([...groups]) },
      settings: { get: () => Promise.resolve(this.settings) },
    });
    this.session = session;
    return result;
  }
}

/**
 * Stored Catan session of `aGroup()`-like test persons in generation: four persons, seven
 * confirmed steps up to the first building and the revealed first road, hidden plan included.
 */
export function aStoredSession(fields: Partial<StoredSession> = {}): StoredSession {
  const setup = aCatanSetup(4, { startingResources: { count: 2, replacement: 'without' } });
  const confirmed = runCatanGeneration(setup, new SeededRandomSource(3), undefined, 7);
  const revealed = drawNextStep(CATAN_GENERATION, setup, confirmed, new SeededRandomSource(4));
  if (!revealed.ok) {
    throw new Error(revealed.error);
  }
  return {
    id: 'current',
    schemaVersion: SESSION_SCHEMA_VERSION,
    gameId: CATAN_GAME_ID,
    groupId: aGroup().id,
    setup,
    generation: revealed.value,
    startedAt: TEST_NOW,
    ...fields,
  };
}

/**
 * Stored session of `setup` after `confirmed` confirmed steps (seed 5); with `isRevealed` the
 * next step is drawn and waits for confirmation, as on the screen after "Losen".
 */
export function aSessionAfter(
  setup: CatanSetup,
  confirmed: number,
  isRevealed = false,
): StoredSession {
  const rng = new SeededRandomSource(5);
  const generation = runCatanGeneration(setup, rng, undefined, confirmed);
  if (!isRevealed) {
    return aStoredSession({ setup, generation });
  }
  const revealed = drawNextStep(CATAN_GENERATION, setup, generation, rng);
  if (!revealed.ok) {
    throw new Error(revealed.error);
  }
  return aStoredSession({ setup, generation: revealed.value });
}
