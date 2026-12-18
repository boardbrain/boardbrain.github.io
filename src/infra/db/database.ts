import { Dexie, type DexieOptions, type Table } from 'dexie';
import type { ErrorLogEntry, StoredSession } from '@/app/ports';
import type { AppState, ImportHistory, Snapshot } from '@/core/backup';
import type { ScorePad } from '@/core/scorepad';
import type {
  CustomGame,
  GameId,
  Group,
  GroupId,
  Match,
  MatchId,
  Person,
  PersonId,
} from '@/core/model';
import { SCHEMA_VERSIONS } from './schema';

/**
 * Entry of the `meta` store: the state data (Architecture 7.4), since K-9 the recent unexpected
 * errors for the diagnostics, since I4-F the history of the last imports (Architecture 8.4,
 * E-86) and since I6-A the settings (Architecture 7.3). The fields of the state data are all
 * optional and a missing entry means its empty value, so new ones need no new version of the
 * database. The settings are stored as they are, unknown fields of a newer version included, and
 * read tolerantly (`core/settings`).
 */
export type MetaEntry =
  | { readonly key: 'state'; readonly value: AppState }
  | { readonly key: 'settings'; readonly value: Readonly<Record<string, unknown>> }
  | { readonly key: 'errors'; readonly value: readonly ErrorLogEntry[] }
  | { readonly key: 'imports'; readonly value: ImportHistory };

/**
 * Name of the single IndexedDB database (ADR-007).
 */
export const DATABASE_NAME = 'boardbrain';

/**
 * The IndexedDB database of BoardBrain (Architecture 7.3, ADR-007). Only `infra/db` uses it;
 * writes go through the repositories. The store of snapshots exists since version 1 and is
 * filled since I4-A.
 */
export class BoardBrainDb extends Dexie {
  readonly persons: Table<Person, PersonId>;
  readonly groups: Table<Group, GroupId>;
  readonly games: Table<CustomGame, GameId>;
  readonly matches: Table<Match, MatchId>;
  readonly meta: Table<MetaEntry, MetaEntry['key']>;
  readonly session: Table<StoredSession, StoredSession['id']>;
  readonly scorePad: Table<ScorePad, ScorePad['id']>;
  readonly snapshots: Table<Snapshot, Snapshot['id']>;

  /**
   * @param name Database name; tests use a separate name or factory per test.
   * @param options In tests a separate IndexedDB implementation (`fake-indexeddb`).
   */
  constructor(
    name: string = DATABASE_NAME,
    options: Pick<DexieOptions, 'indexedDB' | 'IDBKeyRange'> = {},
  ) {
    // Chromium browsers such as Brave report a transaction as complete only once it is
    // durably written (Architecture 7.3).
    super(name, { ...options, chromeTransactionDurability: 'strict' });
    for (const schema of SCHEMA_VERSIONS) {
      const version = this.version(schema.version).stores(schema.stores);
      if (schema.upgrade !== undefined) {
        version.upgrade(schema.upgrade);
      }
    }
    this.persons = this.table('persons');
    this.groups = this.table('groups');
    this.games = this.table('games');
    this.matches = this.table('matches');
    this.meta = this.table('meta');
    this.session = this.table('session');
    this.scorePad = this.table('scorePad');
    this.snapshots = this.table('snapshots');
  }
}
