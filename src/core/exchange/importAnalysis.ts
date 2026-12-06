import {
  cleanName,
  isSameName,
  sortByName,
  type CustomGame,
  type GameId,
  type Group,
  type GroupBinding,
  type GroupId,
  type Match,
  type Person,
  type PersonId,
} from '@/core/model';
import { checkStoredResult, type ResultRules } from '@/core/results';
import { assert, err, ok, type Result } from '@/core/shared';
import type { UserData } from './format';
import { differingFields, differingMatchFields, duplicateKey, mapMatch } from './importCompare';
import type { GameCatalog } from './integrity';

/**
 * What the import compares: the chosen part of the file, the data on this device and the games
 * (Architecture 8.4).
 */
export type ImportInput = {
  /** The data of the file the user chose (`selectImportData`, F6 of I4-E). */
  readonly file: UserData;
  readonly local: UserData;
  readonly catalog: GameCatalog;
};

/**
 * A decision of the user on one question (Specification 3.9):
 * - `keep` / `take`: "Meine behalten" / "Importierte übernehmen" (K2);
 * - `both` / `skip`: "Beide behalten" / "Importierte überspringen" (K4);
 * - `map`: "Vorhandenem zuordnen" (K3) to the record with the id `to`; for a table also each of
 *   its persons not yet assigned to one member of the target (`persons`, imported id to local id);
 * - `create`: "Neu anlegen" (K3) with this name.
 */
export type ImportDecision =
  | { readonly kind: 'keep' }
  | { readonly kind: 'take' }
  | { readonly kind: 'both' }
  | { readonly kind: 'skip' }
  | {
      readonly kind: 'map';
      readonly to: string;
      readonly persons?: ReadonlyMap<string, string>;
    }
  | { readonly kind: 'create'; readonly name: string };

/**
 * The decisions so far, by the key of their question. Held only in memory and never stored
 * (Specification 3.9 rule 3, US-EI-05 AK-4).
 */
export type ImportDecisions = ReadonlyMap<string, ImportDecision>;

/**
 * No decision yet.
 */
export const NO_DECISIONS: ImportDecisions = new Map();

/**
 * Why an option is not allowed (Specification 3.9 rule 9, US-EI-04 AK-5):
 * - `name-taken`: another record of this kind has the name (E-31);
 * - `matches-do-not-fit`: matches of the file break the rules of the target game, e.g. points
 *   for a game without points;
 * - `local-matches-do-not-fit`: my matches would break the rules of the imported game;
 * - `person-elsewhere`: a person of the table is already someone who does not sit at the target
 *   table;
 * - `persons-taken`: too many members of the target table are already given to other persons;
 * - `person-taken`: the person is already given to another imported person;
 * - `result-does-not-fit`: the imported result breaks the rules of its game here.
 */
export type BlockReason =
  | 'name-taken'
  | 'matches-do-not-fit'
  | 'local-matches-do-not-fit'
  | 'person-elsewhere'
  | 'persons-taken'
  | 'person-taken'
  | 'result-does-not-fit';

/**
 * Why a decision is not taken: a blocked or unknown option, a name for "Neu anlegen" that is
 * empty or taken, or persons of a table that are not each given to a different free member.
 */
export type AnswerProblem =
  'option-blocked' | 'option-unknown' | 'name-empty' | 'name-taken' | 'persons-invalid';

/**
 * A record to assign to, possibly blocked with the reason (US-EI-04 AK-5).
 */
export type Choice<T> = { readonly record: T; readonly blockedBy?: BlockReason };

/**
 * A person of a table that is assigned to a table here (US-EI-05 AK-2): already fixed, because
 * the person exists here or was assigned before, or to choose among the members of the target.
 */
export type MemberChoice = {
  readonly person: Person;
  readonly fixedTo?: PersonId;
  readonly choices: readonly Choice<PersonId>[];
};

/**
 * A table to assign to, with the choice for each of the imported persons.
 */
export type GroupChoice = Choice<Group> & { readonly members: readonly MemberChoice[] };

type QuestionBase<K extends string, R> = {
  /** Key of the decision in {@link ImportDecisions}. */
  readonly key: string;
  readonly kind: K;
  /** The imported record; a match as it would be stored here. */
  readonly imported: R;
  /** The decision, if one is given and valid; nothing is preselected (US-EI-05 AK-1). */
  readonly answer?: ImportDecision;
  readonly answerProblem?: AnswerProblem;
};

type ChangedQuestion<K extends string, R> = QuestionBase<K, R> & {
  readonly local: R;
  /** Names of the fields that differ (US-EI-04 AK-1). */
  readonly differences: readonly string[];
  readonly takeBlockedBy?: BlockReason;
};

type UnknownQuestion<K extends string, R, C> = QuestionBase<K, R> & {
  readonly targets: readonly C[];
  /** "Neu anlegen" needs another name (Specification 3.9 rule 9). */
  readonly isNameTaken: boolean;
};

/**
 * A question of the import, in the order of Architecture 8.4: custom games, tables with their
 * persons, the other persons, matches. `*-changed` is K2, `*-unknown` K3, `match-duplicate` K4.
 */
export type ImportQuestion =
  | (ChangedQuestion<'game-changed', CustomGame> & {
      /** Matches of the file that break the rules of my game; "Meine behalten" leaves them out. */
      readonly unfitIfKept: number;
    })
  | UnknownQuestion<'game-unknown', CustomGame, Choice<CustomGame>>
  | ChangedQuestion<'group-changed', Group>
  | UnknownQuestion<'group-unknown', Group, GroupChoice>
  | ChangedQuestion<'person-changed', Person>
  | UnknownQuestion<'person-unknown', Person, Choice<Person>>
  | ChangedQuestion<'match-changed', Match>
  | (QuestionBase<'match-duplicate', Match> & { readonly local: readonly Match[] });

/**
 * What happens to an imported person, table or custom game: nothing (K1, "Meine behalten"),
 * "Importierte übernehmen", assigned to an existing one, or created.
 */
export type RecordOutcome<Id> =
  | { readonly kind: 'unchanged' }
  | { readonly kind: 'take' }
  | { readonly kind: 'map'; readonly to: Id }
  | { readonly kind: 'create'; readonly name: string };

/**
 * What happens to an imported match: nothing (K1, "Meine behalten", "Importierte überspringen"),
 * replaces mine, is added, or is left out because it breaks the rules of my game that was kept.
 * `match` is the match as it would be stored here.
 */
export type MatchOutcome =
  | { readonly kind: 'unchanged' }
  | { readonly kind: 'skip' }
  | { readonly kind: 'unfit' }
  | { readonly kind: 'take'; readonly match: Match }
  | { readonly kind: 'new'; readonly match: Match };

/**
 * The outcome of every imported record once all questions are answered.
 */
export type ImportResolution = {
  readonly games: ReadonlyMap<string, RecordOutcome<GameId>>;
  readonly groups: ReadonlyMap<string, RecordOutcome<GroupId>>;
  readonly persons: ReadonlyMap<string, RecordOutcome<PersonId>>;
  readonly matches: ReadonlyMap<string, MatchOutcome>;
  /** The id here of every imported person. */
  readonly personIds: ReadonlyMap<string, PersonId>;
};

/**
 * The questions of an import so far and whether all are answered.
 */
export type ImportAnalysis = {
  /**
   * The questions in their order. Questions of a later step appear once every question of the
   * steps before has a valid answer, because the answers change them (Architecture 8.4).
   */
  readonly questions: readonly ImportQuestion[];
  readonly isComplete: boolean;
};

/**
 * Error code for a file whose table has an id that exists here with other persons. BoardBrain
 * never writes such a file (ADR-036); nothing of it is imported.
 */
export type FileConflictError = 'file-conflicts';

// Specification 3.9 rule 7, Architecture 8.4: these fields never count as content.
const RECORD_META = ['archived', 'createdAt', 'updatedAt'];

/**
 * Whether there are no persons, tables, custom games and matches (US-EI-03 AK-9).
 */
export function isEmptyUserData(data: UserData): boolean {
  return (
    data.persons.length === 0 &&
    data.groups.length === 0 &&
    data.games.length === 0 &&
    data.matches.length === 0
  );
}

/**
 * Checks that every table of the file that exists here has the same persons (ADR-036). Members of
 * a table never change, and a table created by an import with assigned persons gets a new id, so
 * only a file not written by BoardBrain can break this.
 */
export function checkImportConflicts(
  file: UserData,
  local: UserData,
): Result<void, FileConflictError> {
  const localGroups = new Map(local.groups.map((group) => [group.id, group]));
  const personsOf = (group: Group): string =>
    group.members
      .map((member) => member.personId)
      .sort()
      .join();
  const hasConflict = file.groups.some((group) => {
    const own = localGroups.get(group.id);
    return own !== undefined && personsOf(own) !== personsOf(group);
  });
  return hasConflict ? err('file-conflicts') : ok(undefined);
}

class Walk {
  readonly questions: ImportQuestion[] = [];
  isOpen = false;
  readonly gameNames = new Map<string, string>();
  readonly groupNames = new Map<string, string>();
  readonly personNames = new Map<string, string>();
  readonly games = new Map<string, RecordOutcome<GameId>>();
  readonly groups = new Map<string, RecordOutcome<GroupId>>();
  readonly persons = new Map<string, RecordOutcome<PersonId>>();
  readonly matches = new Map<string, MatchOutcome>();
  /** Id here and rules of every imported custom game. */
  readonly gameIds = new Map<string, GameId>();
  readonly gameRules = new Map<string, ResultRules>();
  readonly groupIds = new Map<string, GroupId>();
  /** Id here of every imported person known so far. */
  readonly personIds = new Map<string, PersonId>();
  /** Persons here already given to an imported person, with that person (US-EI-05 AK-2). */
  readonly occupied = new Map<string, string>();
  readonly isLocalEmpty: boolean;
  readonly localGames: ReadonlyMap<string, CustomGame>;
  readonly localGroups: ReadonlyMap<string, Group>;
  readonly localPersons: ReadonlyMap<string, Person>;
  readonly fileGroups: ReadonlyMap<string, Group>;
  readonly filePersons: ReadonlyMap<string, Person>;

  readonly input: ImportInput;
  readonly decisions: ImportDecisions;

  constructor(input: ImportInput, decisions: ImportDecisions) {
    this.input = input;
    this.decisions = decisions;
    const { file, local, catalog } = input;
    this.isLocalEmpty = isEmptyUserData(local);
    this.localGames = new Map(local.games.map((game) => [game.id, game]));
    this.localGroups = new Map(local.groups.map((group) => [group.id, group]));
    this.localPersons = new Map(local.persons.map((person) => [person.id, person]));
    this.fileGroups = new Map(file.groups.map((group) => [group.id, group]));
    this.filePersons = new Map(file.persons.map((person) => [person.id, person]));
    for (const [id, game] of catalog.builtIn) {
      this.gameNames.set(id, game.name);
    }
    for (const game of local.games) {
      this.gameNames.set(game.id, game.name);
    }
    for (const group of local.groups) {
      this.groupNames.set(group.id, group.name);
    }
    for (const person of local.persons) {
      this.personNames.set(person.id, person.name);
    }
    // US-EI-05, ADR-036: a person known here by id stays this person.
    for (const person of file.persons) {
      if (this.localPersons.has(person.id)) {
        this.personIds.set(person.id, person.id);
        this.occupied.set(person.id, person.id);
      }
    }
  }

  /** The decision for a question if it is valid; otherwise the step stays open. */
  decide(
    key: string,
    check: (decision: ImportDecision) => AnswerProblem | undefined,
  ): { answer?: ImportDecision; answerProblem?: AnswerProblem } {
    const decision = this.decisions.get(key);
    if (decision === undefined) {
      this.isOpen = true;
      return {};
    }
    const problem = check(decision);
    if (problem !== undefined) {
      this.isOpen = true;
      return { answerProblem: problem };
    }
    return { answer: decision };
  }
}

function isTaken(names: ReadonlyMap<string, string>, name: string, ownId: string): boolean {
  for (const [id, other] of names) {
    if (id !== ownId && isSameName(other, name)) {
      return true;
    }
  }
  return false;
}

function newNameProblem(
  names: ReadonlyMap<string, string>,
  name: string,
  ownId: string,
): AnswerProblem | undefined {
  const cleaned = cleanName(name);
  if (cleaned === '') {
    return 'name-empty';
  }
  return isTaken(names, cleaned, ownId) ? 'name-taken' : undefined;
}

function keepOrTake(takeBlockedBy: BlockReason | undefined) {
  return (decision: ImportDecision): AnswerProblem | undefined => {
    if (decision.kind === 'keep') {
      return undefined;
    }
    if (decision.kind === 'take') {
      return takeBlockedBy === undefined ? undefined : 'option-blocked';
    }
    return 'option-unknown';
  };
}

function blocked(reason: BlockReason | undefined): { readonly blockedBy?: BlockReason } {
  return reason === undefined ? {} : { blockedBy: reason };
}

function membersOf(group: Group): PersonId[] {
  return group.members.map((member) => member.personId);
}

// Whether matches keep the rules of a game; the persons are those of their table in `groups`.
function fitAll(
  matches: readonly Match[],
  rules: ResultRules,
  groups: ReadonlyMap<string, Group>,
): boolean {
  return matches.every((match) => {
    const group = groups.get(match.groupId);
    return group !== undefined && checkStoredResult(match, membersOf(group), rules) === 'valid';
  });
}

function walkGames(walk: Walk): void {
  const { file, local, catalog } = walk.input;
  const fileMatchesOf = (id: string): Match[] => file.matches.filter((m) => m.gameId === id);
  for (const game of sortByName(file.games)) {
    const key = `game:${game.id}`;
    const imported = fileMatchesOf(game.id);
    const importedRules = catalog.customGameRules(game);
    const own = walk.localGames.get(game.id);
    if (own !== undefined) {
      walk.gameIds.set(game.id, own.id);
      const ownRules = catalog.customGameRules(own);
      const differences = differingFields(game, own, RECORD_META);
      if (differences.length === 0) {
        walk.games.set(game.id, { kind: 'unchanged' });
        walk.gameRules.set(game.id, ownRules);
        continue;
      }
      const ownMatches = local.matches.filter((match) => match.gameId === own.id);
      let takeBlockedBy: BlockReason | undefined;
      if (isTaken(walk.gameNames, game.name, own.id)) {
        takeBlockedBy = 'name-taken';
      } else if (!fitAll(ownMatches, importedRules, walk.localGroups)) {
        takeBlockedBy = 'local-matches-do-not-fit';
      }
      const unfitIfKept = imported.filter(
        (match) => !fitAll([match], ownRules, walk.fileGroups),
      ).length;
      const answer = walk.decide(key, keepOrTake(takeBlockedBy));
      walk.questions.push({
        key,
        kind: 'game-changed',
        imported: game,
        local: own,
        differences,
        ...(takeBlockedBy === undefined ? {} : { takeBlockedBy }),
        unfitIfKept,
        ...answer,
      });
      const isTake = answer.answer?.kind === 'take';
      walk.games.set(game.id, { kind: isTake ? 'take' : 'unchanged' });
      walk.gameRules.set(game.id, isTake ? importedRules : ownRules);
      if (isTake) {
        walk.gameNames.set(own.id, game.name);
      }
      continue;
    }
    const targets = sortByName(local.games).map((target): Choice<CustomGame> => ({
      record: target,
      ...blocked(
        fitAll(imported, catalog.customGameRules(target), walk.fileGroups)
          ? undefined
          : 'matches-do-not-fit',
      ),
    }));
    const isNameTaken = isTaken(walk.gameNames, game.name, game.id);
    const create = (name: string): void => {
      walk.games.set(game.id, { kind: 'create', name });
      walk.gameNames.set(game.id, name);
      walk.gameIds.set(game.id, game.id);
      walk.gameRules.set(game.id, importedRules);
    };
    // US-EI-03 AK-9: into empty data without asking; nothing to assign to and a free name: new.
    if (walk.isLocalEmpty || (targets.length === 0 && !isNameTaken)) {
      create(game.name);
      continue;
    }
    const answer = walk.decide(key, (decision) => {
      if (decision.kind === 'create') {
        return newNameProblem(walk.gameNames, decision.name, game.id);
      }
      if (decision.kind !== 'map') {
        return 'option-unknown';
      }
      const target = targets.find((choice) => choice.record.id === decision.to);
      if (target === undefined) {
        return 'option-unknown';
      }
      return target.blockedBy === undefined ? undefined : 'option-blocked';
    });
    walk.questions.push({
      key,
      kind: 'game-unknown',
      imported: game,
      targets,
      isNameTaken,
      ...answer,
    });
    const decision = answer.answer;
    if (decision?.kind === 'create') {
      create(cleanName(decision.name));
    } else if (decision?.kind === 'map') {
      const target = targets.find((choice) => choice.record.id === decision.to);
      assert(target !== undefined, 'the target game was checked');
      walk.games.set(game.id, { kind: 'map', to: target.record.id });
      walk.gameIds.set(game.id, target.record.id);
      walk.gameRules.set(game.id, catalog.customGameRules(target.record));
    }
  }
}

function mappedBinding(walk: Walk, binding: GroupBinding): GroupBinding {
  if (binding.kind === 'global') {
    return binding;
  }
  return { kind: 'game', gameId: walk.gameIds.get(binding.gameId) ?? binding.gameId };
}

function groupChoice(walk: Walk, imported: Group, target: Group): GroupChoice {
  const targetIds = membersOf(target);
  const fixed = imported.members.map((member) => walk.personIds.get(member.personId));
  const isElsewhere = fixed.some((id) => id !== undefined && !targetIds.includes(id));
  const free = targetIds.filter((id) => !walk.occupied.has(id)).length;
  const open = fixed.filter((id) => id === undefined).length;
  let reason: BlockReason | undefined;
  if (isElsewhere) {
    reason = 'person-elsewhere';
  } else if (open > free) {
    reason = 'persons-taken';
  }
  const members = imported.members.map((member, index): MemberChoice => {
    const person = walk.filePersons.get(member.personId);
    assert(person !== undefined, 'every member of a table in the file is a person of the file');
    const fixedTo = fixed[index];
    if (fixedTo !== undefined) {
      return { person, fixedTo, choices: [] };
    }
    return {
      person,
      choices: targetIds.map((id) => ({
        record: id,
        ...blocked(walk.occupied.has(id) ? 'person-taken' : undefined),
      })),
    };
  });
  return { record: target, ...blocked(reason), members };
}

// US-EI-05 AK-2: every person not yet fixed goes to a different free member of the target.
function personsProblem(
  walk: Walk,
  choice: GroupChoice,
  persons: ReadonlyMap<string, string>,
): AnswerProblem | undefined {
  const targetIds = membersOf(choice.record);
  const used = new Set<string>();
  for (const member of choice.members) {
    const given = persons.get(member.person.id);
    if (member.fixedTo !== undefined) {
      if (given !== undefined && given !== member.fixedTo) {
        return 'persons-invalid';
      }
      continue;
    }
    if (
      given === undefined ||
      !targetIds.some((id) => id === given) ||
      walk.occupied.has(given) ||
      used.has(given)
    ) {
      return 'persons-invalid';
    }
    used.add(given);
  }
  return undefined;
}

function walkGroups(walk: Walk): void {
  const { file, local } = walk.input;
  for (const group of sortByName(file.groups)) {
    const key = `group:${group.id}`;
    const own = walk.localGroups.get(group.id);
    if (own !== undefined) {
      walk.groupIds.set(group.id, own.id);
      const mapped: Group = { ...group, binding: mappedBinding(walk, group.binding) };
      const differences = differingFields(mapped, own, RECORD_META);
      if (differences.length === 0) {
        walk.groups.set(group.id, { kind: 'unchanged' });
        continue;
      }
      const takeBlockedBy = isTaken(walk.groupNames, group.name, own.id) ? 'name-taken' : undefined;
      const answer = walk.decide(key, keepOrTake(takeBlockedBy));
      walk.questions.push({
        key,
        kind: 'group-changed',
        imported: mapped,
        local: own,
        differences,
        ...(takeBlockedBy === undefined ? {} : { takeBlockedBy }),
        ...answer,
      });
      const isTake = answer.answer?.kind === 'take';
      walk.groups.set(group.id, { kind: isTake ? 'take' : 'unchanged' });
      if (isTake) {
        walk.groupNames.set(own.id, group.name);
      }
      continue;
    }
    // Specification 3.9 rule 2, F2 of I4-E: tables with as many members; the binding does not
    // count, as with results whose game no longer fits it (E-48).
    const targets = sortByName(
      local.groups.filter((target) => target.members.length === group.members.length),
    ).map((target) => groupChoice(walk, group, target));
    const isNameTaken = isTaken(walk.groupNames, group.name, group.id);
    const create = (name: string): void => {
      walk.groups.set(group.id, { kind: 'create', name });
      walk.groupNames.set(group.id, name);
      walk.groupIds.set(group.id, group.id);
    };
    if (walk.isLocalEmpty || (targets.length === 0 && !isNameTaken)) {
      create(group.name);
      continue;
    }
    const answer = walk.decide(key, (decision) => {
      if (decision.kind === 'create') {
        return newNameProblem(walk.groupNames, decision.name, group.id);
      }
      if (decision.kind !== 'map') {
        return 'option-unknown';
      }
      const choice = targets.find((target) => target.record.id === decision.to);
      if (choice === undefined) {
        return 'option-unknown';
      }
      if (choice.blockedBy !== undefined) {
        return 'option-blocked';
      }
      return personsProblem(walk, choice, decision.persons ?? new Map());
    });
    walk.questions.push({
      key,
      kind: 'group-unknown',
      imported: group,
      targets,
      isNameTaken,
      ...answer,
    });
    const decision = answer.answer;
    if (decision?.kind === 'create') {
      create(cleanName(decision.name));
    } else if (decision?.kind === 'map') {
      const choice = targets.find((target) => target.record.id === decision.to);
      assert(choice !== undefined, 'the target table was checked');
      for (const member of choice.members) {
        if (member.fixedTo !== undefined) {
          continue;
        }
        const given = decision.persons?.get(member.person.id);
        const target = choice.record.members.find((candidate) => candidate.personId === given);
        assert(target !== undefined, 'the persons were checked');
        walk.personIds.set(member.person.id, target.personId);
        walk.occupied.set(target.personId, member.person.id);
      }
      walk.groups.set(group.id, { kind: 'map', to: choice.record.id });
      walk.groupIds.set(group.id, choice.record.id);
    }
  }
}

function walkPersons(walk: Walk): void {
  const { file, local } = walk.input;
  for (const person of sortByName(file.persons)) {
    const key = `person:${person.id}`;
    const own = walk.localPersons.get(person.id);
    if (own !== undefined) {
      const differences = differingFields(person, own, RECORD_META);
      if (differences.length === 0) {
        walk.persons.set(person.id, { kind: 'unchanged' });
        continue;
      }
      const takeBlockedBy = isTaken(walk.personNames, person.name, own.id)
        ? 'name-taken'
        : undefined;
      const answer = walk.decide(key, keepOrTake(takeBlockedBy));
      walk.questions.push({
        key,
        kind: 'person-changed',
        imported: person,
        local: own,
        differences,
        ...(takeBlockedBy === undefined ? {} : { takeBlockedBy }),
        ...answer,
      });
      const isTake = answer.answer?.kind === 'take';
      walk.persons.set(person.id, { kind: isTake ? 'take' : 'unchanged' });
      if (isTake) {
        walk.personNames.set(own.id, person.name);
      }
      continue;
    }
    const assigned = walk.personIds.get(person.id);
    if (assigned !== undefined) {
      // Given to a member of a table in the step before.
      walk.persons.set(person.id, { kind: 'map', to: assigned });
      continue;
    }
    const targets = sortByName(local.persons).map((target): Choice<Person> => ({
      record: target,
      ...blocked(walk.occupied.has(target.id) ? 'person-taken' : undefined),
    }));
    const isNameTaken = isTaken(walk.personNames, person.name, person.id);
    const create = (name: string): void => {
      walk.persons.set(person.id, { kind: 'create', name });
      walk.personNames.set(person.id, name);
      walk.personIds.set(person.id, person.id);
    };
    if (walk.isLocalEmpty || (targets.length === 0 && !isNameTaken)) {
      create(person.name);
      continue;
    }
    const answer = walk.decide(key, (decision) => {
      if (decision.kind === 'create') {
        return newNameProblem(walk.personNames, decision.name, person.id);
      }
      if (decision.kind !== 'map') {
        return 'option-unknown';
      }
      const target = targets.find((choice) => choice.record.id === decision.to);
      if (target === undefined) {
        return 'option-unknown';
      }
      return target.blockedBy === undefined ? undefined : 'option-blocked';
    });
    walk.questions.push({
      key,
      kind: 'person-unknown',
      imported: person,
      targets,
      isNameTaken,
      ...answer,
    });
    const decision = answer.answer;
    if (decision?.kind === 'create') {
      create(cleanName(decision.name));
    } else if (decision?.kind === 'map') {
      const target = targets.find((choice) => choice.record.id === decision.to);
      assert(target !== undefined, 'the target person was checked');
      walk.persons.set(person.id, { kind: 'map', to: target.record.id });
      walk.personIds.set(person.id, target.record.id);
      walk.occupied.set(target.record.id, person.id);
    }
  }
}

function walkMatches(walk: Walk): void {
  const { file, local, catalog } = walk.input;
  const duplicates = new Map<string, Match[]>();
  for (const match of local.matches) {
    const key = duplicateKey(match);
    duplicates.set(key, [...(duplicates.get(key) ?? []), match]);
  }
  const localMatches = new Map(local.matches.map((match) => [match.id, match]));
  const personOf = (id: PersonId): PersonId => {
    const mapped = walk.personIds.get(id);
    assert(mapped !== undefined, 'every person of the file has an id here');
    return mapped;
  };
  for (const match of file.matches) {
    const key = `match:${match.id}`;
    const group = walk.fileGroups.get(match.groupId);
    const groupId = walk.groupIds.get(match.groupId);
    assert(group !== undefined && groupId !== undefined, 'every table of the file is decided');
    const participants = membersOf(group);
    const rules = walk.gameRules.get(match.gameId) ?? catalog.builtIn.get(match.gameId)?.rules;
    assert(rules !== undefined, 'every game of the file is decided or supported');
    const mapped = mapMatch(match, participants, {
      groupId,
      gameId: walk.gameIds.get(match.gameId) ?? match.gameId,
      personOf,
    });
    const isFit = checkStoredResult(mapped, participants.map(personOf), rules) === 'valid';
    const own = localMatches.get(match.id);
    if (own !== undefined) {
      const differences = differingMatchFields(mapped, own);
      if (differences.length === 0) {
        walk.matches.set(match.id, { kind: 'unchanged' });
        continue;
      }
      const takeBlockedBy = isFit ? undefined : 'result-does-not-fit';
      const answer = walk.decide(key, keepOrTake(takeBlockedBy));
      walk.questions.push({
        key,
        kind: 'match-changed',
        imported: mapped,
        local: own,
        differences,
        ...(takeBlockedBy === undefined ? {} : { takeBlockedBy }),
        ...answer,
      });
      walk.matches.set(
        match.id,
        answer.answer?.kind === 'take' ? { kind: 'take', match: mapped } : { kind: 'unchanged' },
      );
      continue;
    }
    if (!isFit) {
      // Only possible after "Meine behalten" for a game whose rules differ; its question names
      // how many matches stay out (`unfitIfKept`).
      walk.matches.set(match.id, { kind: 'unfit' });
      continue;
    }
    const similar = duplicates.get(duplicateKey(mapped)) ?? [];
    if (similar.length === 0) {
      walk.matches.set(match.id, { kind: 'new', match: mapped });
      continue;
    }
    const answer = walk.decide(key, (decision) =>
      decision.kind === 'both' || decision.kind === 'skip' ? undefined : 'option-unknown',
    );
    walk.questions.push({
      key,
      kind: 'match-duplicate',
      imported: mapped,
      local: similar,
      ...answer,
    });
    walk.matches.set(
      match.id,
      answer.answer?.kind === 'both' ? { kind: 'new', match: mapped } : { kind: 'skip' },
    );
  }
}

/**
 * Phases 2 and 3 of the import (Architecture 8.4) with the outcome of every record once all
 * questions are answered. Internal to `core/exchange`; the UI uses {@link analyzeImport}.
 */
export function resolveImport(
  input: ImportInput,
  decisions: ImportDecisions,
): ImportAnalysis & { readonly resolution?: ImportResolution } {
  const walk = new Walk(input, decisions);
  for (const step of [walkGames, walkGroups, walkPersons, walkMatches]) {
    step(walk);
    if (walk.isOpen) {
      return { questions: walk.questions, isComplete: false };
    }
  }
  return {
    questions: walk.questions,
    isComplete: true,
    resolution: {
      games: walk.games,
      groups: walk.groups,
      persons: walk.persons,
      matches: walk.matches,
      personIds: walk.personIds,
    },
  };
}

/**
 * Phases 2 and 3 of the import (Architecture 8.4, Specification 3.9): classifies every record of
 * the chosen part of the file as new, K1, K2, K3 or K4 and gives the questions with their
 * options, each allowed or blocked with the reason (US-EI-04 AK-5). Identical records are skipped
 * without asking (US-EI-03 AK-2); into empty data everything is taken over without asking (AK-9).
 * Every conflict is its own question (US-EI-04 AK-3), nothing is preselected (US-EI-05 AK-1), and
 * the decisions live only in memory (AK-4). Writes nothing (US-EI-03 AK-5).
 */
export function analyzeImport(input: ImportInput, decisions: ImportDecisions): ImportAnalysis {
  const { questions, isComplete } = resolveImport(input, decisions);
  return { questions, isComplete };
}
