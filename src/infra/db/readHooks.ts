import { useLiveQuery } from 'dexie-react-hooks';
import type { ErrorLogEntry, StoredSession } from '@/app/ports';
import {
  CURRENT_SESSION_ID,
  SESSION_SCHEMA_VERSION,
  type GenerationState,
} from '@/core/generation';
import {
  sortByName,
  type CustomGame,
  type GameId,
  type IsoTimestamp,
  type Group,
  type GroupId,
  type Match,
  type MatchId,
  type Person,
  type PersonId,
  parseGroupId,
} from '@/core/model';
import {
  isDataLossNoticeDue,
  sinceFullBackup,
  type AppState,
  type ImportHistory,
  type SinceFullBackup,
  type SnapshotKey,
} from '@/core/backup';
import { importHistoryOf, snapshotRepository } from './backupRepositories';
import type { AppSettings } from '@/core/settings';
import { settingsRepository } from './settingsRepositories';
import type { BoardBrainDb } from './database';
import { readErrorLog } from './errorLogStore';
import type { PlayedGame } from '@/core/results';
import { SCORE_PAD_ID, SCORE_PAD_SCHEMA_VERSION, type ScorePad } from '@/core/scorepad';
import {
  readAllMatches,
  readMatch,
  readMatchesByGroup,
  readMatchesOfGroup,
  readPlayedGames,
  readScoredMatchCount,
} from './matchQueries';

/**
 * All persons sorted by name; `undefined` while loading. The view updates itself on every
 * change (Architecture 13.2).
 */
export function usePersons(db: BoardBrainDb): readonly Person[] | undefined {
  return useLiveQuery(async () => sortByName(await db.persons.toArray()), [db]);
}

/**
 * All custom games sorted by name; `undefined` while loading (Architecture 13.2).
 */
export function useCustomGames(db: BoardBrainDb): readonly CustomGame[] | undefined {
  return useLiveQuery(async () => sortByName(await db.games.toArray()), [db]);
}

/**
 * All groups sorted by name; `undefined` while loading (Architecture 13.2).
 */
export function useGroups(db: BoardBrainDb): readonly Group[] | undefined {
  return useLiveQuery(async () => sortByName(await db.groups.toArray()), [db]);
}

/**
 * One person (US-VW-05 AK-2); `undefined` while loading, `null` if there is no such person or
 * no valid id.
 */
export function usePerson(db: BoardBrainDb, id: PersonId | null): Person | null | undefined {
  return useLiveQuery(
    async () => (id === null ? null : ((await db.persons.get(id)) ?? null)),
    [db, id],
  );
}

/**
 * One group (US-VW-05 AK-3); `undefined` while loading, `null` if there is no such group or
 * no valid id.
 */
export function useGroup(db: BoardBrainDb, id: GroupId | null): Group | null | undefined {
  return useLiveQuery(
    async () => (id === null ? null : ((await db.groups.get(id)) ?? null)),
    [db, id],
  );
}

/**
 * One custom game (US-VW-07); `undefined` while loading, `null` if there is no such custom game
 * or no valid id. Supported games such as Catan are not custom games and give `null`.
 */
export function useCustomGame(db: BoardBrainDb, id: GameId | null): CustomGame | null | undefined {
  return useLiveQuery(
    async () => (id === null ? null : ((await db.games.get(id)) ?? null)),
    [db, id],
  );
}

/**
 * The stored match as the views read it (Architecture 13.2): none, of a version this app does
 * not know (Architecture 10.3), or in generation or running.
 */
export type CurrentSession =
  | { readonly status: 'none' }
  | {
      readonly status: 'unsupported';
      /** The table, if the unknown version still stores it where this one does (C-W-5). */
      readonly groupId: GroupId | null;
    }
  | { readonly status: 'active'; readonly session: StoredSession };

// C-W-5: a match of an unknown version is read as little as possible, only its table.
function groupIdOf(record: object): GroupId | null {
  const groupId: unknown = 'groupId' in record ? record.groupId : undefined;
  if (typeof groupId !== 'string') {
    return null;
  }
  const parsed = parseGroupId(groupId);
  return parsed.ok ? parsed.value : null;
}

/**
 * The match in generation or running (US-AB-05 AK-1); `undefined` while loading. The views
 * update themselves on every stored step; they change the match only through the session
 * service (ADR-029).
 */
export function useCurrentSession(db: BoardBrainDb): CurrentSession | undefined {
  return useLiveQuery(async (): Promise<CurrentSession> => {
    const session = await db.session.get(CURRENT_SESSION_ID);
    if (session === undefined) {
      return { status: 'none' };
    }
    return session.schemaVersion === SESSION_SCHEMA_VERSION
      ? { status: 'active', session }
      : { status: 'unsupported', groupId: groupIdOf(session) };
  }, [db]);
}

/**
 * The running score pad as the views read it (Architecture 10.5): none, of a version this app does
 * not know, or running.
 */
export type CurrentScorePad =
  | { readonly status: 'none' }
  | { readonly status: 'unsupported' }
  | { readonly status: 'active'; readonly pad: ScorePad };

/**
 * The running score pad (US-NB-01 AK-4, AK-5); `undefined` while loading. The views update
 * themselves on every stored round; they change it only through the score pad service.
 */
export function useCurrentScorePad(db: BoardBrainDb): CurrentScorePad | undefined {
  return useLiveQuery(async (): Promise<CurrentScorePad> => {
    const pad = await db.scorePad.get(SCORE_PAD_ID);
    if (pad === undefined) {
      return { status: 'none' };
    }
    return pad.schemaVersion === SCORE_PAD_SCHEMA_VERSION
      ? { status: 'active', pad }
      : { status: 'unsupported' };
  }, [db]);
}

/**
 * How many records of one kind are stored, archived ones included.
 */
export type RecordCount = { readonly total: number; readonly archived: number };

/**
 * What the diagnostics tell about the stored data (K-9): versions, counts and the state of a
 * match, but no names, so the report can be shared without second thoughts (NFA-DH-02).
 */
export type DataSummary = {
  /** Version of the database schema (Architecture 7.5). */
  readonly schemaVersion: number;
  readonly persons: RecordCount;
  readonly groups: RecordCount;
  readonly customGames: RecordCount;
  /** Number of stored results (C-W-4). */
  readonly matches: number;
  readonly session:
    | { readonly status: 'none' | 'unsupported' }
    | {
        readonly status: 'active';
        readonly state: GenerationState;
        readonly steps: number;
        readonly startedAt: IsoTimestamp;
      };
  /** The running score pad (K-26): none, of an unknown version, or running with its rounds. */
  readonly scorePad:
    | { readonly status: 'none' | 'unsupported' }
    | { readonly status: 'active'; readonly rounds: number };
  /** Last change of user data (Architecture 7.4); missing as long as nothing was stored. */
  readonly lastUserDataChangeAt?: IsoTimestamp;
  /** Number of snapshots and the newest one, read from the indexes only (Architecture 9.5). */
  readonly snapshots: { readonly count: number; readonly newest?: SnapshotKey };
  /** Moment of the last full backup passed on (Architecture 7.4); missing before the first. */
  readonly lastFullBackupAt?: IsoTimestamp;
};

function newestOf(keys: readonly SnapshotKey[]): SnapshotKey | undefined {
  return keys.reduce<SnapshotKey | undefined>(
    (newest, key) =>
      newest === undefined ||
      key.createdAt > newest.createdAt ||
      (key.createdAt === newest.createdAt && key.id > newest.id)
        ? key
        : newest,
    undefined,
  );
}

function countOf(records: readonly { readonly archived: boolean }[]): RecordCount {
  return {
    total: records.length,
    archived: records.filter((record) => record.archived).length,
  };
}

/**
 * Summary of the stored data for the diagnostics (K-9); `undefined` while loading.
 */
export function useDataSummary(db: BoardBrainDb): DataSummary | undefined {
  return useLiveQuery(async (): Promise<DataSummary> => {
    const [persons, groups, customGames, matches, session, pad, meta, snapshots] =
      await Promise.all([
        db.persons.toArray(),
        db.groups.toArray(),
        db.games.toArray(),
        db.matches.count(),
        db.session.get(CURRENT_SESSION_ID),
        db.scorePad.get(SCORE_PAD_ID),
        db.meta.get('state'),
        snapshotRepository(db).keys(),
      ]);
    const state = meta?.key === 'state' ? meta.value : {};
    const lastChange = state.lastUserDataChangeAt;
    const newest = newestOf(snapshots);
    let sessionSummary: DataSummary['session'] = { status: 'none' };
    if (session !== undefined) {
      sessionSummary =
        session.schemaVersion === SESSION_SCHEMA_VERSION
          ? {
              status: 'active',
              state: session.generation.state,
              steps: session.generation.steps.length,
              startedAt: session.startedAt,
            }
          : { status: 'unsupported' };
    }
    return {
      schemaVersion: db.verno,
      persons: countOf(persons),
      groups: countOf(groups),
      customGames: countOf(customGames),
      matches,
      session: sessionSummary,
      scorePad:
        pad === undefined
          ? { status: 'none' }
          : pad.schemaVersion === SCORE_PAD_SCHEMA_VERSION
            ? { status: 'active', rounds: pad.rounds.length }
            : { status: 'unsupported' },
      ...(lastChange === undefined ? {} : { lastUserDataChangeAt: lastChange }),
      snapshots: { count: snapshots.length, ...(newest === undefined ? {} : { newest }) },
      ...(state.lastFullBackupAt === undefined ? {} : { lastFullBackupAt: state.lastFullBackupAt }),
    };
  }, [db]);
}

/**
 * All snapshots, newest first, read from the indexes only, without their contents (US-DS-02
 * AK-1, Architecture 9.5); `undefined` while loading.
 */
export function useSnapshotKeys(db: BoardBrainDb): readonly SnapshotKey[] | undefined {
  return useLiveQuery(
    async () =>
      (await snapshotRepository(db).keys()).toSorted(
        (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id.localeCompare(a.id),
      ),
    [db],
  );
}

/**
 * The history of the last imports, newest first, and which still take effect (US-EI-06, E-86);
 * `undefined` while loading. Reads one small entry, not the snapshots (Architecture 8.4).
 */
export function useImportHistory(db: BoardBrainDb): ImportHistory | undefined {
  return useLiveQuery(() => db.meta.get('imports').then(importHistoryOf), [db]);
}

/**
 * The settings, with the defaults for what is not stored (US-SP-05, Architecture 7.3);
 * `undefined` while loading. The views update themselves on every change, also after an import
 * took over the settings of a full backup (FA-EI-10).
 */
export function useSettings(db: BoardBrainDb): AppSettings | undefined {
  return useLiveQuery(() => settingsRepository(db).get(), [db]);
}

/**
 * Whether the one-time hint on data loss is due (US-DS-04 AK-2, E-70): data are stored and the
 * hint was never closed; `undefined` while loading.
 */
export function useDataLossNoticeDue(db: BoardBrainDb): boolean | undefined {
  return useLiveQuery(async () => {
    const [meta, persons, games] = await Promise.all([
      db.meta.get('state'),
      db.persons.count(),
      db.games.count(),
    ]);
    // Groups and matches need persons, so persons and custom games cover all user data.
    return isDataLossNoticeDue(meta?.key === 'state' ? meta.value : {}, persons + games > 0);
  }, [db]);
}

/**
 * Whether any person, table, custom game or result is stored (US-IS-01 AK-4); `undefined` while
 * loading. Tables and results need persons, so persons and custom games cover all of them.
 */
export function useHasUserData(db: BoardBrainDb): boolean | undefined {
  return useLiveQuery(async () => (await db.persons.count()) + (await db.games.count()) > 0, [db]);
}

/** The state data and when each result was recorded (Architecture 7.4). */
export type HintState = {
  readonly state: AppState;
  readonly recordedAt: readonly IsoTimestamp[];
};

/**
 * What the hints on the start need besides the hint on data loss: the state data for the
 * reminder of a full backup and the hint to install the app (US-EI-07, US-IS-02 AK-3) and when
 * each result was recorded; `undefined` while loading.
 */
export function useHintState(db: BoardBrainDb): HintState | undefined {
  return useLiveQuery(async () => {
    const [meta, matches] = await Promise.all([db.meta.get('state'), db.matches.toArray()]);
    return {
      state: meta?.key === 'state' ? meta.value : {},
      recordedAt: matches.map((match) => match.recordedAt),
    };
  }, [db]);
}

/**
 * Date of the last full backup and what changed since, for the dialog before an update (US-UP-02
 * AK-2); `undefined` while loading.
 */
export function useSinceFullBackup(db: BoardBrainDb): SinceFullBackup | undefined {
  return useLiveQuery(async () => {
    const [meta, matches] = await Promise.all([db.meta.get('state'), db.matches.toArray()]);
    return sinceFullBackup(
      meta?.key === 'state' ? meta.value : {},
      matches.map((match) => match.recordedAt),
    );
  }, [db]);
}

/**
 * The recent unexpected errors, newest first (K-9); `undefined` while loading.
 */
export function useErrorLog(db: BoardBrainDb): readonly ErrorLogEntry[] | undefined {
  return useLiveQuery(() => readErrorLog(db), [db]);
}

/**
 * All matches of a group, oldest first (Specification 3.7); `undefined` while loading. Lists,
 * series and statistics update themselves on every change of a result (US-ER-05 AK-3).
 */
export function useMatchesOfGroup(
  db: BoardBrainDb,
  groupId: GroupId,
): readonly Match[] | undefined {
  return useLiveQuery(() => readMatchesOfGroup(db, groupId), [db, groupId]);
}

/**
 * All matches of all groups, oldest first (Specification 3.7); `undefined` while loading. The list
 * "Letzte Partien" and its card update themselves on every change of a result (US-VW-08 AK-5).
 */
export function useAllMatches(db: BoardBrainDb): readonly Match[] | undefined {
  return useLiveQuery(() => readAllMatches(db), [db]);
}

/**
 * The matches of all groups, grouped by group and oldest first (US-ST-01 AK-7); `undefined` while
 * loading. The table cards of the statistics update themselves on every change of a result.
 */
export function useMatchesByGroup(
  db: BoardBrainDb,
): ReadonlyMap<GroupId, readonly Match[]> | undefined {
  return useLiveQuery(() => readMatchesByGroup(db), [db]);
}

/**
 * One match (US-ER-04 AK-2); `undefined` while loading, `null` if there is no such match or no
 * valid id.
 */
export function useMatch(db: BoardBrainDb, id: MatchId | null): Match | null | undefined {
  return useLiveQuery(async () => (id === null ? null : readMatch(db, id)), [db, id]);
}

/**
 * Number of matches and the latest day of every played game (design I3-B); `undefined` while
 * loading. Updates itself when a result is stored, changed or deleted.
 */
export function usePlayedGames(db: BoardBrainDb): ReadonlyMap<GameId, PlayedGame> | undefined {
  return useLiveQuery(() => readPlayedGames(db), [db]);
}

/**
 * How many results of a game have points (US-VW-07 AK-3, AK-4); `undefined` while loading, 0
 * without a game.
 */
export function useScoredMatchCount(db: BoardBrainDb, gameId: GameId | null): number | undefined {
  return useLiveQuery(
    async () => (gameId === null ? 0 : readScoredMatchCount(db, gameId)),
    [db, gameId],
  );
}
