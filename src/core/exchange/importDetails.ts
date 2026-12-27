import { compareNames, type GroupBinding, type ScoringDirection } from '@/core/model';
import type { UserData } from './format';
import { differingFields, differingMatchFields } from './importCompare';

/**
 * A record of the file assigned to one of mine (K3), with its name in the file.
 */
export type ImportMapping = {
  /** The id of mine it is assigned to. */
  readonly to: string;
  readonly name: string;
};

/**
 * The records of the file assigned to mine, per kind (K3).
 */
export type ImportMappings = {
  readonly persons: readonly ImportMapping[];
  readonly groups: readonly ImportMapping[];
  readonly games: readonly ImportMapping[];
};

/**
 * A person, table or game in the details of an import (US-EI-06 AK-3): new, changed or assigned
 * to one of mine (K3), with its name at the moment of the import.
 */
export type ImportedEntry = {
  readonly id: string;
  /** Its name after the import. */
  readonly name: string;
  readonly change: 'new' | 'changed' | 'mapped';
  /** Changed: its name before the import; assigned: its name in the file. Only if it differs. */
  readonly otherName?: string;
  /** Changed: the fields the import changed, e.g. `name`, `scoring`, `binding`, `members`. */
  readonly fields?: readonly string[];
};

/**
 * A game in the details of an import, with its points after the import if it is new or they
 * changed; missing means it counts no points.
 */
export type ImportedGame = ImportedEntry & { readonly scoring?: ScoringDirection };

/**
 * A table in the details of an import, with what it plays after the import if it is new or that
 * changed.
 */
export type ImportedGroup = ImportedEntry & { readonly binding?: GroupBinding };

/**
 * What an import took over, record by record (US-EI-06 AK-3, PO 09.12.2026), kept in the history
 * of the imports: names and values as they were at the moment of the import.
 */
export type ImportDetails = {
  readonly persons: readonly ImportedEntry[];
  readonly groups: readonly ImportedGroup[];
  readonly games: readonly ImportedGame[];
  /** Per changed match of mine, by id, the fields the import changed, e.g. `winnerIds`. */
  readonly matchFields: Readonly<Record<string, readonly string[]>>;
};

// Architecture 8.4: the archive status and the moments are no content; the archive status stays
// local anyway (Specification 3.9 rule 7).
const RECORD_META = ['archived', 'createdAt', 'updatedAt'];

const CHANGE_ORDER: Readonly<Record<ImportedEntry['change'], number>> = {
  new: 0,
  changed: 1,
  mapped: 2,
};

type Named = { readonly id: string; readonly name: string };

/**
 * @param complete Adds what a kind keeps besides; `record` is missing for one assigned to mine.
 */
function entriesOf<T extends Named, E extends ImportedEntry>(
  written: readonly T[],
  local: readonly T[],
  mapped: readonly ImportMapping[],
  complete: (entry: ImportedEntry, record: T | undefined) => E,
): E[] {
  const before = new Map(local.map((record) => [record.id, record]));
  const changes = written.flatMap((record): E[] => {
    const own = before.get(record.id);
    if (own === undefined) {
      return [complete({ id: record.id, name: record.name, change: 'new' }, record)];
    }
    const fields = differingFields(record, own, RECORD_META);
    if (fields.length === 0) {
      return [];
    }
    return [
      complete(
        {
          id: record.id,
          name: record.name,
          change: 'changed',
          ...(own.name === record.name ? {} : { otherName: own.name }),
          fields,
        },
        record,
      ),
    ];
  });
  // A game of mine that takes the points of the file it is assigned to is named once, as changed.
  const listed = new Set(changes.map((entry) => entry.id));
  const assigned = mapped.flatMap((mapping): E[] => {
    const own = before.get(mapping.to);
    if (own === undefined || own.name === mapping.name || listed.has(own.id)) {
      return [];
    }
    return [
      complete(
        { id: own.id, name: own.name, change: 'mapped', otherName: mapping.name },
        undefined,
      ),
    ];
  });
  return [...changes, ...assigned].sort(
    (one, other) =>
      CHANGE_ORDER[one.change] - CHANGE_ORDER[other.change] || compareNames(one.name, other.name),
  );
}

// New, or the field changed: its value after the import is worth naming.
function names(entry: ImportedEntry, field: string): boolean {
  return entry.change === 'new' || (entry.fields?.includes(field) ?? false);
}

/**
 * What an import took over, record by record (US-EI-06 AK-3, PO 09.12.2026): the persons, tables
 * and games it added or changed, with what changed, those of the file assigned to mine under
 * another name, and the fields of each changed match.
 * @param local The data before the import.
 * @param written The records the import writes (Phase 4).
 * @param mapped The records of the file assigned to mine.
 */
export function importDetails(
  local: UserData,
  written: UserData,
  mapped: ImportMappings,
): ImportDetails {
  const ownMatches = new Map(local.matches.map((match) => [match.id, match]));
  const matchFields: Record<string, readonly string[]> = {};
  for (const match of written.matches) {
    const own = ownMatches.get(match.id);
    if (own !== undefined) {
      matchFields[match.id] = differingMatchFields(match, own);
    }
  }
  return {
    persons: entriesOf(written.persons, local.persons, mapped.persons, (entry) => entry),
    groups: entriesOf(written.groups, local.groups, mapped.groups, (entry, group): ImportedGroup =>
      group !== undefined && names(entry, 'binding') ? { ...entry, binding: group.binding } : entry,
    ),
    games: entriesOf(written.games, local.games, mapped.games, (entry, game): ImportedGame =>
      game?.scoring !== undefined && names(entry, 'scoring')
        ? { ...entry, scoring: game.scoring }
        : entry,
    ),
    matchFields,
  };
}
