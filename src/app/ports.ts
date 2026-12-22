import type { AppState, ImportHistory, Snapshot, SnapshotKey } from '@/core/backup';
import type { UserData } from '@/core/exchange';
import type { Session } from '@/core/generation';
import type {
  CustomGame,
  GameId,
  Group,
  GroupId,
  IsoTimestamp,
  LocalDateTime,
  Match,
  MatchId,
  Person,
  PersonId,
} from '@/core/model';
import type { ScorePad } from '@/core/scorepad';
import type { AppSettings, SettingsChanges } from '@/core/settings';
import type { CatanGameState, CatanSetup, CatanStep } from '@/games/catan';

/**
 * Write and read access to persons inside a transaction (Architecture 7.3, 7.4).
 */
export type PersonRepository = {
  /** All persons, including archived ones. */
  listAll(): Promise<readonly Person[]>;
  /** Adds a new person and records the change of user data. */
  add(person: Person): Promise<void>;
  /** Replaces a stored person with the same id and records the change of user data. */
  update(person: Person): Promise<void>;
  /** Removes the stored person and records the change of user data at `at` (US-VW-01 AK-3). */
  delete(id: PersonId, at: IsoTimestamp): Promise<void>;
};

/**
 * Write and read access to custom games inside a transaction (Architecture 7.3, 7.4).
 */
export type CustomGameRepository = {
  /** All custom games, including archived ones. */
  listAll(): Promise<readonly CustomGame[]>;
  /** Adds a new custom game and records the change of user data. */
  add(game: CustomGame): Promise<void>;
  /** Replaces a stored custom game with the same id and records the change of user data. */
  update(game: CustomGame): Promise<void>;
  /** Removes the stored custom game and records the change of user data at `at` (US-VW-04 AK-2). */
  delete(id: GameId, at: IsoTimestamp): Promise<void>;
};

/**
 * Write and read access to groups inside a transaction (Architecture 7.3, 7.4).
 */
export type GroupRepository = {
  /** All groups, including archived ones. */
  listAll(): Promise<readonly Group[]>;
  /** Adds a new group and records the change of user data. */
  add(group: Group): Promise<void>;
  /** Replaces a stored group with the same id and records the change of user data. */
  update(group: Group): Promise<void>;
  /**
   * Removes the stored group and records the change of user data at `at` (US-VW-03 AK-4); its
   * matches go with {@link MasterDataRepositories.matches}.
   */
  delete(id: GroupId, at: IsoTimestamp): Promise<void>;
};

/**
 * The stored match in generation or running (Architecture 10.2). In version 1 only Catan has a
 * generation; a further game adds its session type here.
 */
export type StoredSession = Session<CatanSetup, CatanStep, CatanGameState>;

/**
 * Read and write access to the single stored session (Architecture 7.3, 10.2). The session is
 * no user data in the sense of Architecture 7.4, so writing it records no change.
 */
export type SessionRepository = {
  /** The stored session, or `undefined` if no match is in generation or running. */
  get(): Promise<StoredSession | undefined>;
  /** Stores the session; replaces the one stored before. */
  put(session: StoredSession): Promise<void>;
  /** Removes the stored session, if there is one. */
  delete(): Promise<void>;
};

/**
 * Read and write access to the single running score pad (Architecture 7.3, 10.5). Like the
 * session it is no user data in the sense of Architecture 7.4.
 */
export type ScorePadRepository = {
  /** The running score pad, or `undefined` if none runs. */
  get(): Promise<ScorePad | undefined>;
  /** Stores the score pad; replaces the one stored before. */
  put(pad: ScorePad): Promise<void>;
  /** Removes the running score pad, if there is one. */
  delete(): Promise<void>;
};

/**
 * Read and write access to the settings in `meta.settings` (Architecture 4.4, 7.3). They are no
 * user data, so writing them records the change of the settings instead (Architecture 7.4).
 */
export type SettingsRepository = {
  /** The settings; the default for every setting that is not stored (a database before I6). */
  get(): Promise<AppSettings>;
  /**
   * Stores `changes` and records the change of the settings at `at` (`lastSettingsChangeAt`),
   * keeping stored fields this app does not know (ADR-035).
   */
  change(changes: SettingsChanges, at: IsoTimestamp): Promise<void>;
};

/**
 * Repositories available inside a settings transaction.
 */
export type SettingsRepositories = {
  readonly settings: SettingsRepository;
  /** The match is only read: "Ich hasse Catan!" is locked while one runs (US-SP-05 AK-8). */
  readonly session: Pick<SessionRepository, 'get'>;
};

/**
 * Storage of the settings. The settings service sets the transaction boundary: the lock and the
 * change happen together (Architecture 10.4).
 */
export type SettingsStore = {
  /**
   * Runs `work` in one read-write transaction. If `work` throws, the transaction is rolled
   * back and the error is passed on. Inside `work`, only the repositories may be awaited.
   */
  transaction<T>(work: (repositories: SettingsRepositories) => Promise<T>): Promise<T>;
};

/**
 * Repositories available inside a score pad transaction.
 */
export type ScorePadRepositories = {
  readonly scorePad: ScorePadRepository;
  /** The match is only read: at most one running match (FA-AB-07, E-51). */
  readonly session: Pick<SessionRepository, 'get'>;
  /** Groups are only read: the participants of the table (E-41). */
  readonly groups: Pick<GroupRepository, 'listAll'>;
  /** Custom games are only read: only an active game with points (FA-NB-01). */
  readonly customGames: Pick<CustomGameRepository, 'listAll'>;
};

/**
 * Storage of the running score pad. The score pad service sets the transaction boundary: every
 * round is stored completely before it is shown (Architecture 10.5).
 */
export type ScorePadStore = {
  /**
   * Runs `work` in one read-write transaction. If `work` throws, the transaction is rolled
   * back and the error is passed on. Inside `work`, only the repositories may be awaited.
   */
  transaction<T>(work: (repositories: ScorePadRepositories) => Promise<T>): Promise<T>;
};

/**
 * Repositories available inside a session transaction.
 */
export type SessionRepositories = {
  readonly session: SessionRepository;
  /** The score pad is only read: at most one running match (FA-AB-07, E-51). */
  readonly scorePad: Pick<ScorePadRepository, 'get'>;
  /** Groups are only read: the group of a new match is checked (US-AB-01 AK-1). */
  readonly groups: Pick<GroupRepository, 'listAll'>;
  /** The settings are only read: no new Catan match with "Ich hasse Catan!" (US-SP-05 AK-3). */
  readonly settings: Pick<SettingsRepository, 'get'>;
};

/**
 * Storage of the running match. The session service sets the transaction boundary: a step is
 * stored completely before it is shown (ADR-014).
 */
export type SessionStore = {
  /**
   * Runs `work` in one read-write transaction. If `work` throws, the transaction is rolled
   * back and the error is passed on. Inside `work`, only the repositories may be awaited.
   */
  transaction<T>(work: (repositories: SessionRepositories) => Promise<T>): Promise<T>;
};

/**
 * What the master data need to know about matches, read inside their transaction.
 */
export type MatchFacts = {
  /** Whether a match of this game has points (US-VW-07 AK-4, FA-SP-07). */
  hasScores(gameId: GameId): Promise<boolean>;
  /** The matches of this game: their winners follow the points after a new direction (K-38). */
  listByGame(gameId: GameId): Promise<Match[]>;
  /** How many matches of this game are stored, of archived tables too (US-VW-04 AK-3). */
  countByGame(gameId: GameId): Promise<number>;
};

/**
 * Repositories available inside a master data transaction.
 */
export type MasterDataRepositories = SnapshotRepositories & {
  readonly persons: PersonRepository;
  readonly customGames: CustomGameRepository;
  readonly groups: GroupRepository;
  /**
   * Matches: whether points of a game may be switched off (FA-SP-07), new winners after a new
   * direction (K-38), with the snapshot "Vor Bearbeiten" before (FA-DS-04), whether a game has
   * results (US-VW-04 AK-3), and the matches that go with a deleted table (US-VW-03 AK-4).
   */
  readonly matches: MatchFacts &
    Pick<MatchRepository, 'update'> & {
      /**
       * Removes every match of the group, records the change of user data at `at` and returns
       * how many there were.
       */
      deleteByGroup(groupId: GroupId, at: IsoTimestamp): Promise<number>;
    };
  /** The session is only read, to check the locks during a match (FA-AB-09, Architecture 10.4). */
  readonly session: Pick<SessionRepository, 'get'>;
  /** The score pad is only read: it locks like a match (FA-NB-02, Architecture 10.4). */
  readonly scorePad: Pick<ScorePadRepository, 'get'>;
  /** The settings are only read: no table that lets Catan in with "Ich hasse Catan!" (AK-4). */
  readonly settings: Pick<SettingsRepository, 'get'>;
};

/**
 * Storage for persons, groups and custom games. The application service sets the transaction
 * boundary (Architecture 4.4): everything `work` does is written completely or not at all.
 */
export type MasterDataStore = {
  /**
   * Runs `work` in one read-write transaction. If `work` throws, the transaction is rolled
   * back and the error is passed on. Inside `work`, only the repositories may be awaited.
   */
  transaction<T>(work: (repositories: MasterDataRepositories) => Promise<T>): Promise<T>;
};

/**
 * Write and read access to matches with their result inside a transaction (Architecture 7.3,
 * 7.4).
 */
export type MatchRepository = {
  /** The match with this id, or `undefined`. */
  get(id: MatchId): Promise<Match | undefined>;
  /** Adds a new match and records the change of user data. */
  add(match: Match): Promise<void>;
  /** Replaces a stored match with the same id and records the change of user data. */
  update(match: Match): Promise<void>;
  /** Removes a stored match and records the change of user data at `at`. */
  delete(id: MatchId, at: IsoTimestamp): Promise<void>;
};

/**
 * Reading and replacing all user data at once: the content of a snapshot and of a full backup
 * (Architecture 8.1, 9.1, 9.4).
 */
export type UserDataRepository = {
  /** All persons, groups, custom games and matches, archived ones included. */
  readAll(): Promise<UserData>;
  /**
   * Replaces all persons, groups, custom games and matches with `data` and records the change of
   * user data at `at` (restore, Architecture 9.4). The settings stay as they are (FA-DS-07).
   */
  replaceAll(data: UserData, at: IsoTimestamp): Promise<void>;
  /**
   * Adds the given records or replaces stored ones with the same id, all in one go, and records
   * the change of user data once at `at` (import, Architecture 8.4). Removes nothing (FA-EI-07).
   */
  putAll(records: UserData, at: IsoTimestamp): Promise<void>;
};

/**
 * Write and read access to the snapshots inside a transaction (Architecture 7.3, 9).
 */
export type SnapshotRepository = {
  /** The snapshot with this id, or `undefined`. */
  get(id: string): Promise<Snapshot | undefined>;
  /** When and why each stored snapshot was taken, without reading the contents (retention). */
  keys(): Promise<readonly SnapshotKey[]>;
  add(snapshot: Snapshot): Promise<void>;
  delete(ids: readonly string[]): Promise<void>;
};

/**
 * Fields of the state data the services set; the time of a change of user data is recorded by
 * the repositories themselves (Architecture 7.4).
 */
export type AppStateChanges = Pick<
  AppState,
  | 'lastSnapshotAt'
  | 'lastDailyCheckDate'
  | 'lastFullBackupAt'
  | 'reminderSnoozedUntil'
  | 'dataLossNoticeSeenAt'
  | 'installHintDismissedAt'
>;

/**
 * Read and write access to the state data in `meta.state` (Architecture 7.4). They are no user
 * data, so writing them records no change.
 */
export type AppStateRepository = {
  get(): Promise<AppState>;
  /** Sets the given fields and keeps the others. */
  update(changes: AppStateChanges): Promise<void>;
};

/**
 * The history of the last imports in `meta.imports` (US-EI-06, E-86, Architecture 8.4). It stays
 * on the device and comes into no backup (AK-4).
 */
export type ImportHistoryRepository = {
  get(): Promise<ImportHistory>;
  put(history: ImportHistory): Promise<void>;
};

/**
 * What taking a snapshot needs inside a transaction (Architecture 9.1, 9.3): all user data, the
 * snapshots for the retention, the state data for the moment of the newest snapshot and the
 * imports in effect, which the snapshot remembers (E-86).
 */
export type SnapshotRepositories = {
  readonly userData: Pick<UserDataRepository, 'readAll'>;
  readonly snapshots: SnapshotRepository;
  readonly appState: AppStateRepository;
  readonly importHistory: ImportHistoryRepository;
};

/**
 * Repositories available inside a result transaction.
 */
export type ResultRepositories = SnapshotRepositories & {
  readonly matches: MatchRepository;
  /** Groups are only read: the participants and whether the group is active (Specification 3.6). */
  readonly groups: Pick<GroupRepository, 'listAll'>;
  /** Custom games are only read: whether the game is active (Specification 3.6). */
  readonly customGames: Pick<CustomGameRepository, 'listAll'>;
  /** The running match: its result ends it in the same transaction (FA-AB-08, US-AB-06 AK-2). */
  readonly session: Pick<SessionRepository, 'get' | 'delete'>;
  /** The running score pad: its result ends it in the same transaction (FA-NB-07). */
  readonly scorePad: Pick<ScorePadRepository, 'get' | 'delete'>;
  /** The settings are only read: no new Catan result with "Ich hasse Catan!" (US-SP-05 AK-6). */
  readonly settings: Pick<SettingsRepository, 'get'>;
};

/**
 * Storage of results. The result service sets the transaction boundary (Architecture 4.4):
 * storing the result of a running match and ending it happen completely or not at all.
 */
export type ResultStore = {
  /**
   * Runs `work` in one read-write transaction. If `work` throws, the transaction is rolled
   * back and the error is passed on. Inside `work`, only the repositories may be awaited.
   */
  transaction<T>(work: (repositories: ResultRepositories) => Promise<T>): Promise<T>;
};

/**
 * Repositories available inside a transaction of snapshots and exports (Architecture 8, 9).
 */
export type BackupRepositories = SnapshotRepositories & {
  readonly userData: UserDataRepository;
  /** The session is only read, to check the lock during a match (FA-AB-09, Architecture 10.4). */
  readonly session: Pick<SessionRepository, 'get'>;
  /** The score pad is only read: it locks like a match (FA-NB-02, Architecture 10.4). */
  readonly scorePad: Pick<ScorePadRepository, 'get'>;
  /**
   * The settings: a full backup contains them (FA-EI-09), an import may take them over
   * (FA-EI-10); a restore leaves them as they are (FA-DS-07).
   */
  readonly settings: SettingsRepository;
};

/**
 * Storage of snapshots and the source of exports. The backup and export services set the
 * transaction boundary: a restore and its snapshot "Vor Wiederherstellung" are written together
 * or not at all (Architecture 9.4).
 */
export type BackupStore = {
  /**
   * Runs `work` in one read-write transaction. If `work` throws, the transaction is rolled
   * back and the error is passed on. Inside `work`, only the repositories may be awaited.
   */
  transaction<T>(work: (repositories: BackupRepositories) => Promise<T>): Promise<T>;
};

/**
 * Source of new identifiers: UUID version 4 from `crypto.randomUUID()` (NFA-DH-05, ADR-011).
 */
export type IdGenerator = {
  newId(): string;
};

/**
 * Current time as a UTC timestamp (Architecture 7.1) and the conversion of a moment into the
 * date and time of day at the place of the device, as they are meant at the table.
 */
export type Clock = {
  now(): IsoTimestamp;
  /** Date and time of day of `at` in the time zone of the device, to the minute. */
  localDateTime(at: IsoTimestamp): LocalDateTime;
};

/**
 * How an export file leaves the device (US-EI-01 AK-4, Architecture 8.3): handed to another app
 * through the share menu of the system, or saved on the device.
 */
export type DeliveryMode = 'share' | 'save';

/**
 * What became of a delivered file. `cancelled` if the share menu was closed without a target.
 */
export type DeliveryOutcome = 'shared' | 'saved' | 'cancelled';

/**
 * An export file ready to leave the device: its name and its text (Architecture 8.1).
 */
export type ExportDocument = {
  readonly name: string;
  readonly text: string;
};

/**
 * Passing files on (Architecture 8.3), implemented in `infra/platform`. Data leave the device
 * only through it, always started by the user (NFA-DH-02).
 */
export type FileDelivery = {
  /**
   * Whether the device can hand a file to another app. Devices with a mouse save only
   * (decision of the Product Owner 03.12.2026).
   */
  canShareFiles(): boolean;
  /**
   * Whether saving goes through the share menu as well, because downloads do not work: in the
   * app on the home screen of an iPhone or iPad (ADR-034). Then one button does both.
   */
  savesThroughShareMenu(): boolean;
  /**
   * Shares or saves `document`. If sharing fails for another reason than a cancel, the file is
   * saved instead.
   */
  deliver(document: ExportDocument, mode: DeliveryMode): Promise<DeliveryOutcome>;
};

/**
 * An unexpected error as the diagnostics list it (K-9). Stays on the device (NFA-DH-01) and
 * holds no user data: only the error text, where it happened and the app version.
 */
export type ErrorLogEntry = {
  readonly at: IsoTimestamp;
  /** Address of the view, e.g. `#/partie`. */
  readonly address: string;
  /** Name and message of the error, e.g. `TypeError: x is undefined`. */
  readonly message: string;
  /** First line of the stack below the message, if there is one. */
  readonly origin?: string;
  readonly version: string;
};

/**
 * Storage of the recent unexpected errors (K-9). It is no user data in the sense of
 * Architecture 7.4, so writing it records no change.
 */
export type ErrorLogStore = {
  /**
   * Replaces the stored entries with the result of `change` in one read-write transaction.
   * The entries are ordered newest first.
   */
  update(change: (entries: readonly ErrorLogEntry[]) => readonly ErrorLogEntry[]): Promise<void>;
};

/**
 * A build of the app as the service worker stored it (Architecture 11.2): its cache, its
 * identifier, the version number for display and the version of its database schema (R8).
 */
export type StoredBuild = {
  readonly cache: string;
  readonly buildId: string;
  readonly version: string;
  readonly commit: string;
  readonly builtAt: string;
  readonly dbVersion: number;
};

/**
 * What the service worker reports (Architecture 11.2): the build the app runs, the newest stored
 * one and, right after a switch, the build to go back to (ADR-035).
 */
export type UpdateStatus = {
  readonly active: StoredBuild | null;
  readonly latest: StoredBuild | null;
  readonly rollback: StoredBuild | null;
};

/**
 * Talking to the service worker (Architecture 11.3, ADR-035), implemented in `infra/update`.
 * Every method copes without a service worker: it then reports `null` or `false`.
 */
export type UpdateChannel = {
  /** The stored builds, or `null` if no service worker of the new kind answers. */
  status(): Promise<UpdateStatus | null>;
  /** Asks the browser to look for a new build (only with network); never fails. */
  check(): Promise<void>;
  /** Moves the pointer to the build in `cache`; `false` if the service worker refused. */
  switchTo(cache: string): Promise<boolean>;
  /** Tells that this build opened the data; the way back then closes. */
  confirm(buildId: string): Promise<boolean>;
  /** Goes back to the previous build while the active one has not confirmed. */
  rollback(): Promise<boolean>;
  /** Loads the app anew, so the build behind the pointer runs. */
  reload(): void;
  /**
   * Calls `listener` when a new build was installed or another window switched (R6). Returns a
   * function that stops it.
   */
  onChange(listener: () => void): () => void;
};

/** What the app tells after it loaded anew on another build (design I4-D N1, S1). */
export type UpdateNote = {
  /** `updated` after an update, `back` after "Vorige Version starten". */
  readonly kind: 'updated' | 'back';
  /** Version number of the build that should run now. */
  readonly version: string;
  /** Version number of the build before an update; builds up to 0.5.0 did not write it. */
  readonly from?: string | undefined;
};

/**
 * Keeps a note across the reload of the window (Architecture 11.3), implemented in `infra/update`
 * with the storage of the browser tab. Never fails: without the storage there is no note.
 */
export type UpdateNotes = {
  leave(note: UpdateNote): void;
  /** The note left before the reload, once; afterwards `null`. */
  take(): UpdateNote | null;
};

/**
 * Keeping the screen on (US-NB-06, Architecture 12.5), implemented in `infra/platform` with the
 * Screen Wake Lock of the browser. Never fails: a device that cannot do it says so with
 * `isSupported`, a refusal, e.g. to save battery, with `isRefused`.
 */
export type ScreenKeeper = {
  /** Whether the browser can keep the screen on at all. */
  readonly isSupported: boolean;
  /**
   * Keeps the screen on from now on while the app is in the foreground, also after a return to
   * it. Returns a function that gives the screen back to the device.
   */
  readonly keepOn: () => () => void;
  /** Whether the device refuses at the moment although the screen should stay on. */
  readonly isRefused: () => boolean;
  /**
   * Calls `listener` when `isRefused` changes; returns a function that stops it. Both work
   * detached, as `useSyncExternalStore` calls them.
   */
  readonly onChange: (listener: () => void) => () => void;
};
