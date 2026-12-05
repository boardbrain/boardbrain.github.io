import type { Transaction } from 'dexie';

// The versions of the database schema in a module of their own, without Dexie at run time: the
// build reads the current version for `build-info.json` (Architecture 11.2, R8).

/**
 * One version of the database schema (Architecture 7.5). A schema change appends a new
 * version with only the changed stores and, if data must be converted, an `upgrade` function.
 * Existing versions are never changed, so every older database can be upgraded step by step.
 */
export type SchemaVersion = {
  readonly version: number;
  readonly stores: Readonly<Record<string, string | null>>;
  readonly upgrade?: (transaction: Transaction) => Promise<void>;
};

/**
 * All schema versions in ascending order (Architecture 7.3). Version 1 already contains every
 * store of version 1 of the app, so later increments need no migration for their stores.
 */
export const SCHEMA_VERSIONS: readonly SchemaVersion[] = [
  {
    version: 1,
    stores: {
      persons: 'id, name',
      groups: 'id',
      games: 'id',
      matches: 'id, groupId, gameId, [groupId+date]',
      snapshots: 'id, createdAt, reason',
      session: 'id',
      meta: 'key',
    },
  },
  {
    // I3-B: no new store. Its conversion of a running match from a format that only existed
    // during development was removed before release 0.3.0 (K-25); a session of an unknown format
    // is reported as unknown (Architecture 10.3).
    version: 2,
    stores: {},
  },
  {
    // I3-C2: the running score pad in a store of its own, nothing to convert (Architecture 10.5).
    version: 3,
    stores: { scorePad: 'id' },
  },
];

/**
 * Version of the database schema of this app (Architecture 7.5). An update is offered only to a
 * build whose version is at least this one (Architecture 11.5, R8). A function, not a constant, so
 * a test build that appends a version reports it as well.
 */
export function latestSchemaVersion(): number {
  return Math.max(...SCHEMA_VERSIONS.map((schema) => schema.version));
}
