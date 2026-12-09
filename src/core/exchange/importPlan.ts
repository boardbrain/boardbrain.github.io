import {
  colorSchemeOf,
  GROUP_MAX_PLAYERS_WITH_COLORS,
  normalizeColors,
  type CustomGame,
  type GameId,
  type Group,
  type GroupBinding,
  type GroupId,
  type GroupMember,
  type IsoTimestamp,
  type Match,
  type Person,
  type PersonId,
} from '@/core/model';
import { assert, err, ok, type Result } from '@/core/shared';
import type { UserData } from './format';
import type { ImportMapping, ImportMappings } from './importDetails';
import {
  resolveImport,
  type GameOutcome,
  type ImportDecisions,
  type ImportInput,
  type ImportResolution,
  type RecordOutcome,
} from './importAnalysis';
import { integrityProblems } from './integrity';

/**
 * How many records of one kind the import adds, updates, skips and assigns to existing ones
 * (US-EI-03 AK-6).
 */
export type KindSummary = {
  readonly added: number;
  readonly updated: number;
  /** Identical (K1), "Meine behalten" or "Importierte überspringen". */
  readonly skipped: number;
  /** Assigned to an existing record (K3). */
  readonly mapped: number;
};

/**
 * The summary of an import (US-EI-03 AK-6).
 */
export type ImportSummary = {
  readonly persons: KindSummary;
  readonly groups: KindSummary;
  readonly games: KindSummary;
  readonly matches: KindSummary & {
    /**
     * My matches whose winners follow their points anew because their game takes the imported
     * direction (K-38, E-81).
     */
    readonly redetermined: number;
  };
};

/**
 * Phase 4 of the import (Architecture 8.4): the records to write and the summary.
 */
export type ImportPlan = {
  /** Records to add or to replace; never fewer records than before (US-EI-03 AK-3). */
  readonly records: UserData;
  readonly summary: ImportSummary;
  /**
   * My games without points that count points from now on (E-84), as they are after the import;
   * they are among `records` too. The UI names them first on "Das passiert" (E1 of I4-F).
   */
  readonly adopted: readonly CustomGame[];
  /** Whether the import changes anything; without changes it writes nothing (F5 of I4-E). */
  readonly hasChanges: boolean;
  /** The records of the file assigned to mine (K3), for the history (US-EI-06 AK-3). */
  readonly mapped: ImportMappings;
};

/**
 * What planning needs besides the input: the moment of the import and new ids for tables created
 * with assigned persons (ADR-036) and for games split from mine (US-EI-04 AK-8).
 */
export type PlanContext = {
  readonly now: IsoTimestamp;
  readonly newGroupId: () => GroupId;
  /** For a game of the file with the id of mine that is another game (US-EI-04 AK-8). */
  readonly newGameId: () => GameId;
};

/**
 * Error code when a question has no valid answer yet.
 */
export type DecisionsIncompleteError = 'decisions-incomplete';

// R8 of I4-E: a moment from another device never lies after the import, even if its clock runs
// ahead.
function notAfter(at: IsoTimestamp, now: IsoTimestamp): IsoTimestamp {
  return Date.parse(at) > Date.parse(now) ? now : at;
}

type Counter = { added: number; updated: number; skipped: number; mapped: number };

function counter(): Counter {
  return { added: 0, updated: 0, skipped: 0, mapped: 0 };
}

function count<Id>(counts: Counter, outcome: RecordOutcome<Id> | GameOutcome): void {
  switch (outcome.kind) {
    case 'unchanged':
      counts.skipped += 1;
      return;
    case 'take':
      counts.updated += 1;
      return;
    case 'map':
      counts.mapped += 1;
      return;
    case 'create':
    case 'split':
      counts.added += 1;
  }
}

// K3: the records of the file assigned to one of mine, with their name in the file.
function mappingsOf(
  records: readonly { readonly id: string; readonly name: string }[],
  outcomes: ReadonlyMap<string, RecordOutcome<string> | GameOutcome>,
): ImportMapping[] {
  return records.flatMap((record) => {
    const outcome = outcomes.get(record.id);
    return outcome?.kind === 'map' ? [{ to: outcome.to, name: record.name }] : [];
  });
}

function outcomeOf<O>(outcomes: ReadonlyMap<string, O>, id: string): O {
  const outcome = outcomes.get(id);
  assert(outcome !== undefined, `record ${id} of the file is decided`);
  return outcome;
}

function own<T extends { readonly id: string }>(records: readonly T[], id: string): T {
  const found = records.find((record) => record.id === id);
  assert(found !== undefined, `record ${id} exists here`);
  return found;
}

function plannedGames(
  input: ImportInput,
  resolution: ImportResolution,
  context: PlanContext,
  counts: Counter,
): { readonly games: CustomGame[]; readonly newIds: ReadonlyMap<string, GameId> } {
  const { now } = context;
  const newIds = new Map<string, GameId>();
  const games = input.file.games.flatMap((game): CustomGame[] => {
    const outcome = outcomeOf(resolution.games, game.id);
    count(counts, outcome);
    if (outcome.kind === 'create') {
      return [
        { ...game, name: outcome.name, createdAt: notAfter(game.createdAt, now), updatedAt: now },
      ];
    }
    if (outcome.kind === 'split') {
      // US-EI-04 AK-8: another game than mine with the same id gets a new id.
      const id = context.newGameId();
      newIds.set(game.id, id);
      return [{ ...game, id, name: outcome.name, archived: false, createdAt: now, updatedAt: now }];
    }
    if (outcome.kind === 'take') {
      // E-82: my game with the chosen settings; Specification 3.9 rule 7: the local archive
      // status and creation stay.
      return [{ ...outcome.game, updatedAt: now }];
    }
    return [];
  });
  return { games, newIds };
}

// E-84: my games that take the points of a game of the file. A game the file changes as well is
// written once, with both.
function withAdopted(
  games: readonly CustomGame[],
  resolution: ImportResolution,
  now: IsoTimestamp,
): { readonly games: CustomGame[]; readonly adopted: CustomGame[] } {
  const adopted = [...resolution.adopted.values()].map((game) => ({ ...game, updatedAt: now }));
  const written = new Map(games.map((game) => [game.id, game]));
  for (const game of adopted) {
    const taken = written.get(game.id);
    const { scoring } = game;
    written.set(
      game.id,
      taken === undefined || scoring === undefined ? game : { ...taken, scoring },
    );
  }
  return { games: [...written.values()], adopted };
}

function plannedPersons(
  input: ImportInput,
  resolution: ImportResolution,
  now: IsoTimestamp,
  counts: Counter,
): Person[] {
  return input.file.persons.flatMap((person): Person[] => {
    const outcome = outcomeOf(resolution.persons, person.id);
    count(counts, outcome);
    if (outcome.kind === 'create') {
      return [
        {
          ...person,
          name: outcome.name,
          createdAt: notAfter(person.createdAt, now),
          updatedAt: now,
        },
      ];
    }
    if (outcome.kind === 'take') {
      return [{ ...own(input.local.persons, person.id), name: person.name, updatedAt: now }];
    }
    return [];
  });
}

// PO 08.12.2026: the colours of a table here are never taken from a file; with another binding
// they only change where they no longer fit its colour scheme (Specification 3.3).
function keptColors(input: ImportInput, local: Group, binding: GroupBinding): GroupMember[] {
  const builtIn = binding.kind === 'game' ? input.catalog.builtIn.get(binding.gameId) : undefined;
  const scheme = colorSchemeOf({
    memberCount: local.members.length,
    boundGame:
      binding.kind === 'game'
        ? { hasPlayerColors: builtIn !== undefined && builtIn.rules.playerColors !== null }
        : null,
    maxPlayersWithColors: GROUP_MAX_PLAYERS_WITH_COLORS,
    excludesCatan: binding.kind === 'global' && binding.excludesCatan === true,
  });
  const colors = normalizeColors(local.members, scheme);
  return local.members.map((member, index): GroupMember => {
    const fitted = colors[index];
    assert(fitted !== undefined, 'one colour entry per member');
    return { personId: member.personId, ...fitted };
  });
}

function plannedGroups(
  input: ImportInput,
  resolution: ImportResolution,
  context: PlanContext & { readonly newGameIds: ReadonlyMap<string, GameId> },
  counts: Counter,
): { readonly groups: Group[]; readonly newIds: ReadonlyMap<string, GroupId> } {
  const { now } = context;
  const newIds = new Map<string, GroupId>();
  const personOf = (id: PersonId): PersonId => {
    const mapped = resolution.personIds.get(id);
    assert(mapped !== undefined, 'every person of the file has an id here');
    return mapped;
  };
  const gameOf = (id: GameId): GameId => {
    const outcome = resolution.games.get(id);
    return outcome?.kind === 'map' ? outcome.to : (context.newGameIds.get(id) ?? id);
  };
  const groups = input.file.groups.flatMap((group): Group[] => {
    const outcome = outcomeOf(resolution.groups, group.id);
    count(counts, outcome);
    if (outcome.kind !== 'create' && outcome.kind !== 'take') {
      return [];
    }
    const binding =
      group.binding.kind === 'game'
        ? { kind: 'game' as const, gameId: gameOf(group.binding.gameId) }
        : group.binding;
    const members = group.members.map((member) => ({
      ...member,
      personId: personOf(member.personId),
    }));
    if (outcome.kind === 'take') {
      const local = own(input.local.groups, group.id);
      return [
        {
          ...local,
          name: group.name,
          binding,
          members: keptColors(input, local, binding),
          updatedAt: now,
        },
      ];
    }
    // ADR-036: a table with persons assigned to others here gets a new id, so the same id never
    // stands for tables with different persons on two devices.
    const isSamePersons = group.members.every(
      (member) => personOf(member.personId) === member.personId,
    );
    const id = isSamePersons ? group.id : context.newGroupId();
    if (id !== group.id) {
      newIds.set(group.id, id);
    }
    return [
      {
        ...group,
        id,
        name: outcome.name,
        binding,
        members,
        createdAt: notAfter(group.createdAt, now),
        updatedAt: now,
      },
    ];
  });
  return { groups, newIds };
}

function plannedMatches(
  input: ImportInput,
  resolution: ImportResolution,
  newIds: {
    readonly groups: ReadonlyMap<string, GroupId>;
    readonly games: ReadonlyMap<string, GameId>;
  },
  now: IsoTimestamp,
): { readonly matches: Match[]; readonly summary: ImportSummary['matches'] } {
  const counts = { ...counter(), redetermined: 0 };
  const localMatches = new Map(input.local.matches.map((match) => [match.id, match]));
  const matches = input.file.matches.flatMap((match): Match[] => {
    const outcome = resolution.matches.get(match.id);
    assert(outcome !== undefined, `match ${match.id} of the file is decided`);
    switch (outcome.kind) {
      case 'unchanged':
      case 'skip':
        counts.skipped += 1;
        return [];
      case 'take':
      case 'new': {
        if (outcome.kind === 'take') {
          counts.updated += 1;
        } else {
          counts.added += 1;
        }
        const { match: mapped } = outcome;
        // "Importierte übernehmen" keeps when the match was entered here, like `createdAt`.
        const recordedAt =
          localMatches.get(mapped.id)?.recordedAt ?? notAfter(mapped.recordedAt, now);
        // US-EI-04 AK-8: a match new here of a game split from mine goes to the new game.
        const newGame = outcome.kind === 'new' ? newIds.games.get(match.gameId) : undefined;
        return [
          {
            ...mapped,
            groupId: newIds.groups.get(mapped.groupId) ?? mapped.groupId,
            ...(newGame === undefined ? {} : { gameId: newGame }),
            recordedAt,
            updatedAt: now,
          },
        ];
      }
    }
  });
  // K-38: my matches of a game that takes the imported direction, unless the file replaces them.
  const replaced = new Set(matches.map((match) => match.id));
  for (const match of resolution.redetermined.values()) {
    if (!replaced.has(match.id)) {
      counts.redetermined += 1;
      matches.push({ ...match, updatedAt: now });
    }
  }
  return { matches, summary: counts };
}

function merged(local: UserData, records: UserData): UserData {
  const replace = <T extends { readonly id: string }>(
    current: readonly T[],
    written: readonly T[],
  ): T[] => {
    const ids = new Set(written.map((record) => record.id));
    return [...current.filter((record) => !ids.has(record.id)), ...written];
  };
  return {
    persons: replace(local.persons, records.persons),
    groups: replace(local.groups, records.groups),
    games: replace(local.games, records.games),
    matches: replace(local.matches, records.matches),
  };
}

/**
 * Phase 4 of the import (Architecture 8.4): once every question has a valid answer, the records
 * to add or replace and the summary (US-EI-03 AK-6). New records keep their id, creation and
 * archive status from the file (Specification 3.9 rules 7, 8); replaced ones keep their local
 * archive status and creation; `updatedAt` is the moment of the import (R8 of I4-E). It never
 * removes a record (AK-3). As a last check the data after the import must not break any rule of
 * the app that the data before did not break (R1).
 * @throws {InvariantError} if the data after the import would break a rule: a programming error,
 *   and nothing is written.
 */
export function planImport(
  input: ImportInput,
  decisions: ImportDecisions,
  context: PlanContext,
): Result<ImportPlan, DecisionsIncompleteError> {
  const { resolution } = resolveImport(input, decisions);
  if (resolution === undefined) {
    return err('decisions-incomplete');
  }
  const { now } = context;
  const counts = { persons: counter(), groups: counter(), games: counter() };
  const plannedGameList = plannedGames(input, resolution, context, counts.games);
  const { games, adopted } = withAdopted(plannedGameList.games, resolution, now);
  const persons = plannedPersons(input, resolution, now, counts.persons);
  const { groups, newIds } = plannedGroups(
    input,
    resolution,
    { ...context, newGameIds: plannedGameList.newIds },
    counts.groups,
  );
  const planned = plannedMatches(
    input,
    resolution,
    { groups: newIds, games: plannedGameList.newIds },
    now,
  );
  const records: UserData = { persons, groups, games, matches: planned.matches };
  const before = new Set(
    integrityProblems(input.local, input.catalog).map((problem) => problem.key),
  );
  const added = integrityProblems(merged(input.local, records), input.catalog).filter(
    (problem) => !before.has(problem.key),
  );
  assert(
    added.length === 0,
    `the import keeps every rule (${added.map((problem) => problem.key).join(', ')})`,
  );
  return ok({
    records,
    summary: { ...counts, matches: planned.summary },
    adopted,
    hasChanges: [persons, groups, games, planned.matches].some((list) => list.length > 0),
    mapped: {
      persons: mappingsOf(input.file.persons, resolution.persons),
      groups: mappingsOf(input.file.groups, resolution.groups),
      games: mappingsOf(input.file.games, resolution.games),
    },
  });
}
