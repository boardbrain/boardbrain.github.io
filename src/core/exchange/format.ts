import type {
  CustomGame,
  GameId,
  Group,
  GroupId,
  IsoTimestamp,
  Match,
  MatchId,
  Person,
} from '@/core/model';

/**
 * Marker of a BoardBrain export file (Architecture 8.1).
 */
export const EXPORT_FORMAT = 'boardbrain-export';

/**
 * Version of the export format this app writes (Architecture 7.5, 8.2, NFA-DH-04). Every change
 * of the records raises it and adds a step to the migration chain in `read.ts`.
 */
export const CURRENT_FORMAT_VERSION = 1;

/**
 * All user data: persons, groups, custom games and matches with their results (FA-EI-09,
 * FA-DS-07). Catan is not part of it; it lives in the code (Architecture 8.1).
 */
export type UserData = {
  readonly persons: readonly Person[];
  readonly groups: readonly Group[];
  readonly games: readonly CustomGame[];
  readonly matches: readonly Match[];
};

/**
 * A partial export (FA-EI-02, Architecture 8.1): groups with all their matches, games with all
 * their matches across all groups, or selected matches of one group. The persons, groups and
 * custom games they need come along (FA-EI-08).
 */
export type PartialScope =
  | { readonly type: 'groups'; readonly ids: readonly GroupId[] }
  | { readonly type: 'games'; readonly ids: readonly GameId[] }
  | { readonly type: 'matches'; readonly groupId: GroupId; readonly ids: readonly MatchId[] };

/**
 * Scope of an export file (Architecture 8.1). `snapshot` is only used inside the app for
 * snapshots (Architecture 9.1).
 */
export type ExportScope = { readonly type: 'full' } | { readonly type: 'snapshot' } | PartialScope;

/**
 * Settings in a full backup (FA-EI-09). The settings come with I6; until then there are none, and
 * I6 adds its fields without a new format version: a reader ignores fields it does not know.
 */
export type ExportSettings = Readonly<Record<string, never>>;

/**
 * State of reminders in a full backup (FA-EI-09, Architecture 7.4). Hints follow with the
 * increment that shows the first one; a reader ignores fields it does not know.
 */
export type ExportAppState = {
  /** Last full backup before this one. */
  readonly lastFullBackupAt?: IsoTimestamp;
  /** "Später" at the export reminder hides it until then (US-EI-07 AK-2). */
  readonly reminderSnoozedUntil?: IsoTimestamp;
};

type ExportFileBase = {
  readonly format: typeof EXPORT_FORMAT;
  readonly formatVersion: number;
  /** Version of the app that wrote the file (Architecture 7.5). */
  readonly appVersion: string;
  readonly exportedAt: IsoTimestamp;
  readonly data: UserData;
};

/**
 * A full backup: all user data with settings and the state of reminders (US-EI-01 AK-1).
 */
export type FullBackupFile = ExportFileBase & {
  readonly scope: { readonly type: 'full' };
  readonly settings: ExportSettings;
  readonly appState: ExportAppState;
};

/**
 * A partial export or the content of a snapshot: no settings, no state of reminders (US-EI-02
 * AK-4, US-DS-01 AK-4).
 */
export type DataOnlyFile = ExportFileBase & {
  readonly scope: { readonly type: 'snapshot' } | PartialScope;
};

/**
 * An export file in the current format version (Architecture 8.1). Snapshots store the same
 * format (Architecture 9.1, ADR-013).
 */
export type ExportFile = FullBackupFile | DataOnlyFile;
