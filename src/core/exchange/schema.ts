import * as v from 'valibot';
import {
  CATAN_COLOR_KEYS,
  GROUP_COLOR_KEYS,
  parseGameId,
  parseGroupId,
  parseLocalDate,
  parseLocalTime,
  parseMatchId,
  parsePersonId,
  type CustomGame,
  type GameId,
  type Group,
  type GroupId,
  type LocalDate,
  type LocalTime,
  type Match,
  type MatchId,
  type Person,
  type PersonId,
} from '@/core/model';
import { knownSettings, type SettingsChanges } from '@/core/settings';
import { EXPORT_FORMAT, type ExportFile } from './format';

// Architecture 8.2: the complete check of an export file in the current format version. Records
// are strict: a field this app does not know rejects the file, so no data are dropped silently;
// a change of the records raises the format version instead. Settings and the state of
// reminders ignore unknown fields, so I6 added settings without a new version; a setting with a
// value this app does not know, e.g. a design of a newer version, is left out instead of rejecting
// the backup (`knownSettings`).
//
// Every schema `satisfies` the type of the model, so the compiler reports a schema that no longer
// fits it; `schema.test.ts` also checks that both have the same fields.

const PERSON_ID = v.custom<PersonId>(
  (input) => typeof input === 'string' && parsePersonId(input).ok,
);
const GROUP_ID = v.custom<GroupId>((input) => typeof input === 'string' && parseGroupId(input).ok);
const GAME_ID = v.custom<GameId>((input) => typeof input === 'string' && parseGameId(input).ok);
const MATCH_ID = v.custom<MatchId>((input) => typeof input === 'string' && parseMatchId(input).ok);
const LOCAL_DATE = v.custom<LocalDate>(
  (input) => typeof input === 'string' && parseLocalDate(input).ok,
);
const LOCAL_TIME = v.custom<LocalTime>(
  (input) => typeof input === 'string' && parseLocalTime(input).ok,
);
const TIMESTAMP = v.pipe(v.string(), v.isoTimestamp());
const NAME = v.pipe(v.string(), v.nonEmpty());
const WHOLE_NUMBER = v.pipe(v.number(), v.integer());
const COUNTING_NUMBER = v.pipe(v.number(), v.integer(), v.minValue(1));

// A value per person. Valibot types a record with checked keys as partial, which the model is
// not; so the keys are plain strings, checked as person ids afterwards.
function perPerson<T extends v.GenericSchema>(
  value: T,
): v.GenericSchema<unknown, Record<string, v.InferOutput<T>>> {
  return v.pipe(
    v.record(v.string(), value),
    v.check((record) => Object.keys(record).every((key) => parsePersonId(key).ok)),
  );
}

/**
 * A person in an export file (Architecture 7.1).
 */
export const PERSON_SCHEMA = v.strictObject({
  id: PERSON_ID,
  name: NAME,
  archived: v.boolean(),
  createdAt: TIMESTAMP,
  updatedAt: TIMESTAMP,
}) satisfies v.GenericSchema<unknown, Person>;

/**
 * A custom game in an export file (Architecture 7.1).
 */
export const CUSTOM_GAME_SCHEMA = v.strictObject({
  id: GAME_ID,
  name: NAME,
  archived: v.boolean(),
  scoring: v.exactOptional(v.picklist(['highest-wins', 'lowest-wins'])),
  createdAt: TIMESTAMP,
  updatedAt: TIMESTAMP,
}) satisfies v.GenericSchema<unknown, CustomGame>;

/**
 * A group in an export file (Architecture 7.1); 2 to 12 members (FA-PG-09).
 */
export const GROUP_SCHEMA = v.strictObject({
  id: GROUP_ID,
  name: NAME,
  archived: v.boolean(),
  binding: v.variant('kind', [
    v.strictObject({ kind: v.literal('global'), excludesCatan: v.exactOptional(v.boolean()) }),
    v.strictObject({ kind: v.literal('game'), gameId: GAME_ID }),
  ]),
  members: v.pipe(
    v.array(
      v.strictObject({
        personId: PERSON_ID,
        groupColor: v.picklist(GROUP_COLOR_KEYS),
        catanColor: v.exactOptional(v.picklist(CATAN_COLOR_KEYS)),
      }),
    ),
    v.minLength(2),
    v.maxLength(12),
  ),
  createdAt: TIMESTAMP,
  updatedAt: TIMESTAMP,
}) satisfies v.GenericSchema<unknown, Group>;

/**
 * A match with its result in an export file (Architecture 7.1). The rules of a result
 * (`core/results`) are checked by the import (I4-E).
 */
export const MATCH_SCHEMA = v.strictObject({
  id: MATCH_ID,
  groupId: GROUP_ID,
  gameId: GAME_ID,
  date: LOCAL_DATE,
  time: v.exactOptional(LOCAL_TIME),
  recordedAt: TIMESTAMP,
  edition: v.exactOptional(v.string()),
  mode: v.exactOptional(v.string()),
  winnerIds: v.pipe(v.array(PERSON_ID), v.minLength(1)),
  scores: v.exactOptional(perPerson(WHOLE_NUMBER)),
  places: v.exactOptional(perPerson(COUNTING_NUMBER)),
  rounds: v.exactOptional(v.array(perPerson(WHOLE_NUMBER))),
  target: v.exactOptional(
    v.strictObject({ kind: v.picklist(['points', 'rounds']), value: COUNTING_NUMBER }),
  ),
  catanColors: v.exactOptional(perPerson(v.picklist(CATAN_COLOR_KEYS))),
  durationMinutes: v.exactOptional(COUNTING_NUMBER),
  notes: v.exactOptional(v.string()),
  updatedAt: TIMESTAMP,
}) satisfies v.GenericSchema<unknown, Match>;

const DATA = v.strictObject({
  persons: v.array(PERSON_SCHEMA),
  groups: v.array(GROUP_SCHEMA),
  games: v.array(CUSTOM_GAME_SCHEMA),
  matches: v.array(MATCH_SCHEMA),
});

const ENVELOPE = {
  format: v.literal(EXPORT_FORMAT),
  formatVersion: COUNTING_NUMBER,
  appVersion: v.string(),
  exportedAt: TIMESTAMP,
  data: DATA,
};

const PARTIAL_SCOPES = [
  v.strictObject({ type: v.literal('groups'), ids: v.pipe(v.array(GROUP_ID), v.minLength(1)) }),
  v.strictObject({ type: v.literal('games'), ids: v.pipe(v.array(GAME_ID), v.minLength(1)) }),
  v.strictObject({
    type: v.literal('matches'),
    groupId: GROUP_ID,
    ids: v.pipe(v.array(MATCH_ID), v.minLength(1)),
  }),
] as const;

/**
 * A complete export file in the current format version (Architecture 8.1, 8.2): a full backup
 * with settings and the state of reminders, or a partial export or snapshot without them.
 */
export const EXPORT_FILE_SCHEMA = v.union([
  v.strictObject({
    ...ENVELOPE,
    scope: v.strictObject({ type: v.literal('full') }),
    settings: v.pipe(
      v.record(v.string(), v.unknown()),
      v.transform((input): SettingsChanges => knownSettings(input)),
    ),
    appState: v.object({
      lastFullBackupAt: v.exactOptional(TIMESTAMP),
      reminderSnoozedUntil: v.exactOptional(TIMESTAMP),
    }),
  }),
  v.strictObject({
    ...ENVELOPE,
    scope: v.variant('type', [v.strictObject({ type: v.literal('snapshot') }), ...PARTIAL_SCOPES]),
  }),
]) satisfies v.GenericSchema<unknown, ExportFile>;
