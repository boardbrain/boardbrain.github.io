import * as v from 'valibot';
import type { GameId } from '@/core/model';
import { assert, err, ok, type Result } from '@/core/shared';
import { CURRENT_FORMAT_VERSION, EXPORT_FORMAT, type ExportFile, type UserData } from './format';
import { EXPORT_FILE_SCHEMA } from './schema';

/**
 * Why an export file cannot be read (Specification 3.9 rule 6, US-EI-03 AK-4, AK-10):
 * - `not-an-export`: no BoardBrain export file at all, e.g. another JSON file;
 * - `format-newer`: written by a newer app; the user is asked to update the app;
 * - `file-invalid`: damaged or incomplete; it is rejected completely.
 */
export type ExportReadError = 'not-an-export' | 'format-newer' | 'file-invalid';

/**
 * Turns a file of one format version into the next version (Architecture 8.2).
 */
export type FormatMigration = (file: Readonly<Record<string, unknown>>) => unknown;

/**
 * The current format version and the steps from every older version to the next one
 * (Architecture 8.2, NFA-DH-04).
 */
export type FormatChain = {
  readonly currentVersion: number;
  /** The step from the version of the key to the next one. */
  readonly migrations: Readonly<Partial<Record<number, FormatMigration>>>;
};

/**
 * The migration chain of this app. The first change of the format adds `1: fromVersion1`.
 */
export const FORMAT_CHAIN: FormatChain = {
  currentVersion: CURRENT_FORMAT_VERSION,
  migrations: {},
};

/**
 * What reading needs to know besides the file: the ids of the supported games such as Catan,
 * which matches refer to without a record in the file (Architecture 8.1).
 */
export type ReadContext = {
  readonly builtInGameIds: ReadonlySet<GameId>;
};

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasUniqueIds(records: readonly { readonly id: string }[]): boolean {
  return new Set(records.map((record) => record.id)).size === records.length;
}

// Every reference within the file resolves, so the app never meets a match without its group
// or a member without the person. All scopes take the records they need along (FA-EI-08).
function isConsistent(data: UserData, context: ReadContext): boolean {
  const { persons, groups, games, matches } = data;
  if (![persons, groups, games, matches].every(hasUniqueIds)) {
    return false;
  }
  const personIds = new Set<string>(persons.map((person) => person.id));
  const gameIds = new Set<string>([...games.map((game) => game.id), ...context.builtInGameIds]);
  const membersOf = new Map(
    groups.map((group) => [
      group.id,
      new Set<string>(group.members.map((member) => member.personId)),
    ]),
  );
  const hasConsistentGroups = groups.every((group) => {
    const members = group.members.map((member) => member.personId);
    return (
      new Set(members).size === members.length &&
      members.every((id) => personIds.has(id)) &&
      (group.binding.kind === 'global' || gameIds.has(group.binding.gameId))
    );
  });
  return (
    hasConsistentGroups &&
    matches.every((match) => {
      const members = membersOf.get(match.groupId);
      if (members === undefined || !gameIds.has(match.gameId)) {
        return false;
      }
      const isMember = (id: string): boolean => members.has(id);
      const keys = [
        ...Object.keys(match.scores ?? {}),
        ...Object.keys(match.places ?? {}),
        ...Object.keys(match.catanColors ?? {}),
        ...(match.rounds ?? []).flatMap((round) => Object.keys(round)),
      ];
      return match.winnerIds.every(isMember) && keys.every(isMember);
    })
  );
}

/**
 * Reads an export file or the content of a snapshot (Architecture 8.2, 9.4): checks the marker
 * and the format version, brings an older version step by step to the current one, checks the
 * complete content with the schema and checks that every reference within the file resolves.
 * A newer version is rejected (US-EI-03 AK-4), a damaged or incomplete file completely
 * (Specification 3.9 rule 6).
 * @param raw The parsed JSON of the file.
 * @param chain Only tests pass another chain.
 */
export function readExportFile(
  raw: unknown,
  context: ReadContext,
  chain: FormatChain = FORMAT_CHAIN,
): Result<ExportFile, ExportReadError> {
  if (!isRecord(raw) || raw.format !== EXPORT_FORMAT) {
    return err('not-an-export');
  }
  const version = raw.formatVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return err('file-invalid');
  }
  if (version > chain.currentVersion) {
    return err('format-newer');
  }
  let file: unknown = raw;
  for (let step = version; step < chain.currentVersion; step += 1) {
    const migrate = chain.migrations[step];
    assert(migrate !== undefined, `the chain has a step from format version ${String(step)}`);
    if (!isRecord(file)) {
      return err('file-invalid');
    }
    file = migrate(file);
  }
  const parsed = v.safeParse(EXPORT_FILE_SCHEMA, file);
  if (!parsed.success || !isConsistent(parsed.output.data, context)) {
    return err('file-invalid');
  }
  assert(
    parsed.output.formatVersion === chain.currentVersion,
    'every step of the chain sets the format version it produces',
  );
  return ok(parsed.output);
}
