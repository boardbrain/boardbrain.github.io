import {
  cleanName,
  colorSchemeOf,
  GROUP_MAX_PLAYERS_WITH_COLORS,
  GROUP_SIZE,
  isSameName,
  type CustomGame,
  type GameId,
  type Group,
  type Match,
} from '@/core/model';
import { checkStoredResult, type ResultRules } from '@/core/results';
import type { UserData } from './format';

/**
 * A supported game such as Catan, as the import needs to know it (Architecture 8.4). `core` knows
 * no game (ADR-028); the app passes the modules in.
 */
export type BuiltInGame = {
  /** Name in the UI language; no custom game may have it (US-SP-02 AK-2). */
  readonly name: string;
  readonly rules: ResultRules;
  /** Fewest and most participants (FA-PG-10). */
  readonly playerCount: { readonly min: number; readonly max: number };
};

/**
 * The games the import checks results against (Architecture 8.4): the supported games and the
 * rules of a custom game, which depend on its setting for points (FA-SP-07).
 */
export type GameCatalog = {
  readonly builtIn: ReadonlyMap<GameId, BuiltInGame>;
  customGameRules(game: CustomGame): ResultRules;
};

/**
 * A rule a set of user data breaks (R1 of I4-E). The key names the rule and the record, so the
 * import can tell a problem it would add from one that was there before.
 */
export type IntegrityProblem = {
  readonly key: string;
  /** An edition or mode this app does not know: a newer version wrote it (R9). */
  readonly isUnknownOption: boolean;
};

type Named = { readonly id: string; readonly name: string };

function problem(key: string): IntegrityProblem {
  return { key, isUnknownOption: false };
}

function duplicateIds(kind: string, records: readonly { readonly id: string }[]): string[] {
  const seen = new Set<string>();
  return records.flatMap((record) => {
    const isDuplicate = seen.has(record.id);
    seen.add(record.id);
    return isDuplicate ? [`${kind}-id:${record.id}`] : [];
  });
}

// Specification 3.4, E-31: names are stored cleaned and are unique, ignoring case and surrounding
// spaces; `reserved` are names no record of this kind may have, such as "Catan" for games.
function nameProblems(
  kind: string,
  records: readonly Named[],
  reserved: readonly string[] = [],
): string[] {
  const keys: string[] = [];
  for (const record of records) {
    if (record.name === '' || cleanName(record.name) !== record.name) {
      keys.push(`${kind}-name-form:${record.id}`);
    }
    const isTaken =
      reserved.some((name) => isSameName(name, record.name)) ||
      records.some((other) => other !== record && isSameName(other.name, record.name));
    if (isTaken) {
      keys.push(`${kind}-name:${record.id}`);
    }
  }
  return keys;
}

type GroupContext = {
  readonly personIds: ReadonlySet<string>;
  readonly games: ReadonlyMap<string, CustomGame>;
  readonly catalog: GameCatalog;
};

// FA-PG-09, FA-PG-10, Specification 3.3: size, members, binding and colours of a group.
function groupProblems(group: Group, context: GroupContext): string[] {
  const { members, binding } = group;
  const keys: string[] = [];
  const memberIds = members.map((member) => member.personId);
  if (members.length < GROUP_SIZE.min || members.length > GROUP_SIZE.max) {
    keys.push(`group-size:${group.id}`);
  }
  if (
    new Set(memberIds).size !== memberIds.length ||
    !memberIds.every((id) => context.personIds.has(id))
  ) {
    keys.push(`group-members:${group.id}`);
  }
  let boundGame: { readonly maxPlayers: number; readonly hasPlayerColors: boolean } | null = null;
  if (binding.kind === 'game') {
    const builtIn = context.catalog.builtIn.get(binding.gameId);
    if (builtIn !== undefined) {
      boundGame = {
        maxPlayers: builtIn.playerCount.max,
        hasPlayerColors: builtIn.rules.playerColors !== null,
      };
    } else if (context.games.has(binding.gameId)) {
      boundGame = { maxPlayers: GROUP_SIZE.max, hasPlayerColors: false };
    } else {
      return [...keys, `group-binding:${group.id}`];
    }
    if (members.length > boundGame.maxPlayers) {
      keys.push(`group-binding:${group.id}`);
    }
  }
  const scheme = colorSchemeOf({
    memberCount: members.length,
    boundGame,
    maxPlayersWithColors: GROUP_MAX_PLAYERS_WITH_COLORS,
    excludesCatan: binding.kind === 'global' && binding.excludesCatan === true,
  });
  const catanColors = members.flatMap((member) =>
    member.catanColor === undefined ? [] : [member.catanColor],
  );
  const hasValidColors =
    members.every((member) => (scheme === 'group-only') === (member.catanColor === undefined)) &&
    (scheme !== 'catan-only' ||
      members.every((member) => member.groupColor === member.catanColor)) &&
    new Set(members.map((member) => member.groupColor)).size === members.length &&
    new Set(catanColors).size === catanColors.length;
  if (!hasValidColors) {
    keys.push(`group-colors:${group.id}`);
  }
  return keys;
}

// Specification 3.6: a match belongs to a group and a game, all members take part (E-41), and its
// result keeps the rules of its game.
function matchProblems(
  match: Match,
  groups: ReadonlyMap<string, Group>,
  context: GroupContext,
): IntegrityProblem[] {
  const group = groups.get(match.groupId);
  const builtIn = context.catalog.builtIn.get(match.gameId);
  const custom = context.games.get(match.gameId);
  if (group === undefined || (builtIn === undefined && custom === undefined)) {
    return [problem(`match-ref:${match.id}`)];
  }
  const participants = group.members.map((member) => member.personId);
  const problems: IntegrityProblem[] = [];
  if (
    builtIn !== undefined &&
    (participants.length < builtIn.playerCount.min || participants.length > builtIn.playerCount.max)
  ) {
    problems.push(problem(`match-players:${match.id}`));
  }
  const rules =
    builtIn?.rules ?? (custom === undefined ? undefined : context.catalog.customGameRules(custom));
  const check = rules === undefined ? 'invalid' : checkStoredResult(match, participants, rules);
  if (check !== 'valid') {
    problems.push({ key: `match-result:${match.id}`, isUnknownOption: check === 'unknown-option' });
  }
  return problems;
}

/**
 * Every rule of the app that a set of user data breaks (R1 of I4-E, Architecture 8.4): ids unique
 * per kind, no custom game with the id or name of a supported game, names stored cleaned and
 * unique (E-31), groups of 2 to 12 existing persons with a binding they fit and colours that fit
 * the binding (Specification 3.3, 3.4), matches of an existing group and game whose results keep
 * the rules of the game (Specification 3.6). A match whose game no longer fits the binding of its
 * group is allowed (E-48). Empty for data the app could have written.
 */
export function integrityProblems(data: UserData, catalog: GameCatalog): IntegrityProblem[] {
  const { persons, groups, games, matches } = data;
  const builtInNames = [...catalog.builtIn.values()].map((game) => game.name);
  const context: GroupContext = {
    personIds: new Set(persons.map((person) => person.id)),
    games: new Map(games.map((game) => [game.id, game])),
    catalog,
  };
  const groupsById = new Map(groups.map((group) => [group.id, group]));
  return [
    ...duplicateIds('person', persons),
    ...duplicateIds('group', groups),
    ...duplicateIds('game', games),
    ...duplicateIds('match', matches),
    ...games.flatMap((game) =>
      catalog.builtIn.has(game.id) ? [`game-id-builtin:${game.id}`] : [],
    ),
    ...nameProblems('person', persons),
    ...nameProblems('group', groups),
    ...nameProblems('game', games, builtInNames),
    ...groups.flatMap((group) => groupProblems(group, context)),
  ]
    .map(problem)
    .concat(matches.flatMap((match) => matchProblems(match, groupsById, context)));
}
