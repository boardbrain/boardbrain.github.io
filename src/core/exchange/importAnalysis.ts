import {
  cleanName,
  isSameName,
  localDayNumber,
  sortByName,
  type CustomGame,
  type GameId,
  type Group,
  type GroupBinding,
  type GroupId,
  type Match,
  type Person,
  type PersonId,
  type ScoringDirection,
} from '@/core/model';
import { checkStoredResult, withWinnersFromScores, type ResultRules } from '@/core/results';
import { assert, err, ok, type Result } from '@/core/shared';
import type { UserData } from './format';
import { differingFields, differingMatchFields, duplicateKey, mapMatch } from './importCompare';
import { isPossibleDuplicate } from './importDuplicates';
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
 * A setting of a custom game that can differ between the file and here (E-82).
 */
export type GameSetting = 'name' | 'scoring';

/**
 * Mine (`keep`) or the imported one (`take`).
 */
export type SettingChoice = 'keep' | 'take';

/**
 * A decision of the user on one question (Specification 3.9):
 * - `keep` / `take`: "Meine behalten" / "Importierte übernehmen" (K2);
 * - `settings`: for a changed custom game, mine or the imported value of every setting that
 *   differs (K2, E-82);
 * - `both`: "Beide behalten" (K4), the match of the file is added;
 * - `skip`: "Importierte überspringen" (K4): the match of the file is my match `with`; each of my
 *   matches stands for one match of the file at most (E-87);
 * - `map`: "Vorhandenem zuordnen" (K3) to the record with the id `to`; for a table also each of
 *   its persons not yet assigned to one member of the target (`persons`, imported id to local id);
 *   for a game without points whose matches of the file have points, `adoptScoring` lets my game
 *   count points from now on (E-84);
 * - `create`: "Neu anlegen" (K3) with this name.
 */
export type ImportDecision =
  | { readonly kind: 'keep' }
  | { readonly kind: 'take' }
  | { readonly kind: 'settings'; readonly name?: SettingChoice; readonly scoring?: SettingChoice }
  | { readonly kind: 'both' }
  | { readonly kind: 'skip'; readonly with: string }
  | {
      readonly kind: 'map';
      readonly to: string;
      readonly persons?: ReadonlyMap<string, string>;
      readonly adoptScoring?: true;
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
 * Why an option is not allowed (Specification 3.9 rule 9, US-EI-04 AK-5). The rules are those of
 * editing a game by hand (US-VW-07, E-82):
 * - `name-taken`: another record of this kind has the name (E-31);
 * - `matches-do-not-fit`: matches of the file have points, the game here has none;
 * - `local-matches-do-not-fit`: my matches have points, the imported game has none;
 * - `person-elsewhere`: a person of the table is already someone who does not sit at the target
 *   table;
 * - `persons-taken`: too many members of the target table are already given to other persons;
 * - `person-taken`: the person is already given to another imported person;
 * - `match-taken`: my match already stands for another match of the file (E-87).
 */
export type BlockReason =
  | 'name-taken'
  | 'matches-do-not-fit'
  | 'local-matches-do-not-fit'
  | 'person-elsewhere'
  | 'persons-taken'
  | 'person-taken'
  | 'match-taken';

/**
 * Why a decision is not taken: a blocked or unknown option, a setting of a game without a choice,
 * a name for "Neu anlegen" that is empty or taken, or persons of a table that are not each given
 * to a different free member.
 */
export type AnswerProblem =
  | 'option-blocked'
  | 'option-unknown'
  | 'choice-missing'
  | 'name-empty'
  | 'name-taken'
  | 'persons-invalid';

/**
 * A record to assign to, possibly blocked with the reason (US-EI-04 AK-5). If it is taken
 * (`person-taken`, `match-taken`), `takenBy` is the id of the imported record it is given to, so
 * the question can say to whom (B6 of I4-F).
 */
export type Choice<T> = {
  readonly record: T;
  readonly blockedBy?: BlockReason;
  readonly takenBy?: string;
};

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

/**
 * A game here to assign an unknown game to, with how many of its matches get other winners: the
 * winners follow the points in the direction of the game here (K-38, E-81). A game without points
 * whose only obstacle is that the matches of the file have points is `adoptable`: assigned with
 * `adoptScoring`, it counts points in the direction of the file from now on (E-84).
 */
export type GameChoice = Choice<CustomGame> & {
  readonly redetermines: number;
  readonly adoptable?: ScoringDirection;
};

/**
 * One setting of a changed custom game with its two options (E-82): each may be blocked with the
 * reason, and each names how many matches get other winners because the direction of the game
 * changes for them (K-38, E-81): with "mine" matches of the file, with "imported" mine.
 */
export type GameSettingQuestion = {
  readonly setting: GameSetting;
  readonly keepBlockedBy?: BlockReason;
  readonly takeBlockedBy?: BlockReason;
  readonly keepRedetermines: number;
  readonly takeRedetermines: number;
};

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
  | (QuestionBase<'game-changed', CustomGame> & {
      readonly local: CustomGame;
      /** Names of the settings that differ (US-EI-04 AK-1). */
      readonly differences: readonly GameSetting[];
      /** One per differing setting, answered with a `settings` decision (E-82). */
      readonly settings: readonly GameSettingQuestion[];
      /**
       * The game of the file may be another game than mine (US-EI-04 AK-8): my other games for
       * its matches new here, answered with `map`; "Neu anlegen" with `create`.
       */
      readonly targets: readonly GameChoice[];
      /** "Neu anlegen" needs another name than the one of the file. */
      readonly isNameTaken: boolean;
    })
  | UnknownQuestion<'game-unknown', CustomGame, GameChoice>
  | ChangedQuestion<'group-changed', Group>
  | UnknownQuestion<'group-unknown', Group, GroupChoice>
  | ChangedQuestion<'person-changed', Person>
  | UnknownQuestion<'person-unknown', Person, Choice<Person>>
  | ChangedQuestion<'match-changed', Match>
  | (QuestionBase<'match-duplicate', Match> & {
      /** My matches with the same table, game, day and winners; each one at most once (E-87). */
      readonly local: readonly Choice<Match>[];
    });

/**
 * A record of the file that is created without a question although there are data here: no
 * record here could be it (`nothing-to-assign`), e.g. no table with as many persons (Specification
 * 3.9 rule 2). The questions show it so that nothing happens unseen (F1 of I4-F).
 */
export type SettledRecord =
  | { readonly kind: 'game'; readonly record: CustomGame }
  | { readonly kind: 'group'; readonly record: Group }
  | { readonly kind: 'person'; readonly record: Person };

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
 * What happens to an imported custom game: as with other records, but a changed game here takes
 * the chosen settings (`game`, E-82).
 */
export type GameOutcome =
  | Exclude<RecordOutcome<GameId>, { readonly kind: 'take' }>
  | { readonly kind: 'take'; readonly game: CustomGame }
  /**
   * A game of the file with the id of a game of mine that is another game (US-EI-04 AK-8): created
   * with a new id; only its matches new here go to it.
   */
  | { readonly kind: 'split'; readonly name: string };

/**
 * What happens to an imported match: nothing (K1, "Meine behalten", "Importierte überspringen"),
 * replaces mine, or is added. `match` is the match as it would be stored here, its winners
 * following the points in the direction of its game here (K-38).
 */
export type MatchOutcome =
  | { readonly kind: 'unchanged' }
  | { readonly kind: 'skip' }
  | { readonly kind: 'take'; readonly match: Match }
  | { readonly kind: 'new'; readonly match: Match };

/**
 * The outcome of every imported record once all questions are answered.
 */
export type ImportResolution = {
  readonly games: ReadonlyMap<string, GameOutcome>;
  readonly groups: ReadonlyMap<string, RecordOutcome<GroupId>>;
  readonly persons: ReadonlyMap<string, RecordOutcome<PersonId>>;
  readonly matches: ReadonlyMap<string, MatchOutcome>;
  /** The id here of every imported person. */
  readonly personIds: ReadonlyMap<string, PersonId>;
  /**
   * My matches whose winners follow their points anew because their game takes the imported
   * direction (K-38, E-81), by id.
   */
  readonly redetermined: ReadonlyMap<string, Match>;
  /** My games without points that count points from now on (E-84), by id. */
  readonly adopted: ReadonlyMap<GameId, CustomGame>;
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
  /** Records of the steps so far that are created without a question (F1 of I4-F). */
  readonly settled: readonly SettledRecord[];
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
  readonly settled: SettledRecord[] = [];
  /** My games that take the points of a game of the file (E-84). */
  readonly adopted = new Map<GameId, CustomGame>();
  isOpen = false;
  readonly gameNames = new Map<string, string>();
  readonly groupNames = new Map<string, string>();
  readonly personNames = new Map<string, string>();
  readonly games = new Map<string, GameOutcome>();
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
  /** Every custom game here as it is after the import, with the chosen settings (E-82). */
  readonly gamesHere = new Map<string, CustomGame>();
  /** Games of the file with the id of mine that are another game (US-EI-04 AK-8). */
  readonly split = new Set<string>();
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
      this.gamesHere.set(game.id, game);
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

  /**
   * A match here as it is after the import: its winners follow its points in the direction its
   * game has then (K-38). Matches of supported games stay as they are.
   */
  localAfter(match: Match): Match {
    const group = this.localGroups.get(match.groupId);
    assert(group !== undefined, `the table ${match.groupId} of a match here exists`);
    return withWinnersFromScores(
      match,
      membersOf(group),
      this.gamesHere.get(match.gameId)?.scoring ?? null,
    );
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

// B6 of I4-F: a person here given to an imported person says to whom.
function takenFrom(walk: Walk, id: string): Pick<Choice<unknown>, 'blockedBy' | 'takenBy'> {
  const holder = walk.occupied.get(id);
  return holder === undefined ? {} : { blockedBy: 'person-taken', takenBy: holder };
}

function membersOf(group: Group): PersonId[] {
  return group.members.map((member) => member.personId);
}

/**
 * Matches of a custom game under the rules of another one: their winners follow the points in its
 * direction (K-38), whether they then keep all rules, and how many got other winners. The persons
 * are those of their table in `groups`.
 */
function underRules(
  matches: readonly Match[],
  rules: ResultRules,
  groups: ReadonlyMap<string, Group>,
): { readonly isFit: boolean; readonly redetermines: number } {
  let isFit = true;
  let redetermines = 0;
  for (const match of matches) {
    const group = groups.get(match.groupId);
    assert(group !== undefined, `the table ${match.groupId} of a match is known`);
    const participants = membersOf(group);
    const fitted = withWinnersFromScores(match, participants, rules.scoring);
    if (fitted !== match) {
      redetermines += 1;
    }
    isFit = isFit && checkStoredResult(fitted, participants, rules) === 'valid';
  }
  return { isFit, redetermines };
}

function isGameSetting(field: string): field is GameSetting {
  return field === 'name' || field === 'scoring';
}

// E-82: every setting that differs has a choice that is not blocked, and no other setting has one.
function settingsProblem(
  decision: ImportDecision,
  settings: readonly GameSettingQuestion[],
): AnswerProblem | undefined {
  if (decision.kind !== 'settings') {
    return 'option-unknown';
  }
  const asked = new Set(settings.map((question) => question.setting));
  if (
    (decision.name !== undefined && !asked.has('name')) ||
    (decision.scoring !== undefined && !asked.has('scoring'))
  ) {
    return 'option-unknown';
  }
  for (const question of settings) {
    const choice = decision[question.setting];
    if (choice === undefined) {
      return 'choice-missing';
    }
    const blockedBy = choice === 'keep' ? question.keepBlockedBy : question.takeBlockedBy;
    if (blockedBy !== undefined) {
      return 'option-blocked';
    }
  }
  return undefined;
}

// E-82: the options of one setting of a changed game, with the rules of editing a game by hand.
function settingQuestion(
  walk: Walk,
  setting: GameSetting,
  game: { readonly imported: CustomGame; readonly own: CustomGame },
  matches: { readonly imported: readonly Match[]; readonly own: readonly Match[] },
): GameSettingQuestion {
  const { imported, own } = game;
  if (setting === 'name') {
    return {
      setting,
      ...(isTaken(walk.gameNames, imported.name, own.id) ? { takeBlockedBy: 'name-taken' } : {}),
      keepRedetermines: 0,
      takeRedetermines: 0,
    };
  }
  const { catalog } = walk.input;
  // US-VW-07 AK-4: no game without points while results of it have points.
  const kept = underRules(matches.imported, catalog.customGameRules(own), walk.fileGroups);
  const taken = underRules(matches.own, catalog.customGameRules(imported), walk.localGroups);
  return {
    setting,
    ...(kept.isFit ? {} : { keepBlockedBy: 'matches-do-not-fit' }),
    ...(taken.isFit ? {} : { takeBlockedBy: 'local-matches-do-not-fit' }),
    keepRedetermines: kept.redetermines,
    takeRedetermines: taken.redetermines,
  };
}

// The game here with the chosen settings (E-82).
function chosenGame(own: CustomGame, imported: CustomGame, decision: ImportDecision): CustomGame {
  assert(decision.kind === 'settings', 'a changed game is answered with settings');
  const name = decision.name === 'take' ? imported.name : own.name;
  const scoring = decision.scoring === 'take' ? imported.scoring : own.scoring;
  return {
    id: own.id,
    name,
    archived: own.archived,
    ...(scoring === undefined ? {} : { scoring }),
    createdAt: own.createdAt,
    updatedAt: own.updatedAt,
  };
}

// E-84: a game here without points can take the points of a game of the file if that is the only
// obstacle: the matches of the file then fit, and my matches without points keep their winners.
function adoptionOf(
  walk: Walk,
  game: CustomGame,
  target: CustomGame,
  imported: readonly Match[],
): { readonly scoring: ScoringDirection; readonly redetermines: number } | undefined {
  const { scoring } = game;
  if (scoring === undefined || target.scoring !== undefined) {
    return undefined;
  }
  const rules = walk.input.catalog.customGameRules({ ...target, scoring });
  const theirs = underRules(imported, rules, walk.fileGroups);
  const mine = walk.input.local.matches.filter((match) => match.gameId === target.id);
  if (!theirs.isFit || !underRules(mine, rules, walk.localGroups).isFit) {
    return undefined;
  }
  return { scoring, redetermines: theirs.redetermines };
}

// The games here a game of the file can be assigned to, each with whether its matches fit (K3).
function gameTargets(walk: Walk, game: CustomGame, matches: readonly Match[]): GameChoice[] {
  const { catalog } = walk.input;
  return sortByName([...walk.gamesHere.values()]).map((target): GameChoice => {
    const under = underRules(matches, catalog.customGameRules(target), walk.fileGroups);
    if (under.isFit) {
      return { record: target, redetermines: under.redetermines };
    }
    const adoption = adoptionOf(walk, game, target, matches);
    return {
      record: target,
      blockedBy: 'matches-do-not-fit',
      redetermines: adoption?.redetermines ?? under.redetermines,
      ...(adoption === undefined ? {} : { adoptable: adoption.scoring }),
    };
  });
}

// "Neu anlegen" or one of my games (K3, US-EI-04 AK-8); `nameKey` is the key of the new game among
// the names.
function assignProblem(
  walk: Walk,
  decision: ImportDecision,
  targets: readonly GameChoice[],
  nameKey: string,
): AnswerProblem | undefined {
  if (decision.kind === 'create') {
    return newNameProblem(walk.gameNames, decision.name, nameKey);
  }
  if (decision.kind !== 'map') {
    return 'option-unknown';
  }
  const target = targets.find((choice) => choice.record.id === decision.to);
  if (target === undefined) {
    return 'option-unknown';
  }
  // E-84: a game without points takes them only when asked to, and only if that is all.
  if (decision.adoptScoring === true) {
    return target.adoptable === undefined ? 'option-unknown' : undefined;
  }
  return target.blockedBy === undefined ? undefined : 'option-blocked';
}

// The game here the matches of a game of the file go to, adopting the points if asked (E-84).
function assigned(
  walk: Walk,
  decision: Extract<ImportDecision, { readonly kind: 'map' }>,
  targets: readonly GameChoice[],
): CustomGame {
  const target = targets.find((choice) => choice.record.id === decision.to);
  assert(target !== undefined, 'the target game was checked');
  if (decision.adoptScoring === true && target.adoptable !== undefined) {
    const here = { ...target.record, scoring: target.adoptable };
    walk.adopted.set(here.id, here);
    walk.gamesHere.set(here.id, here);
    return here;
  }
  return target.record;
}

// K2 of a game (E-82): mine with the same id; its settings are chosen one by one, or the game of
// the file is another game (US-EI-04 AK-8, PO 08.12.2026).
function walkChangedGame(walk: Walk, game: CustomGame, own: CustomGame): void {
  const { local, catalog } = walk.input;
  const key = `game:${game.id}`;
  const imported = walk.input.file.matches.filter((match) => match.gameId === game.id);
  walk.gameIds.set(game.id, own.id);
  const differences = differingFields(game, own, RECORD_META);
  if (differences.length === 0) {
    walk.games.set(game.id, { kind: 'unchanged' });
    walk.gameRules.set(game.id, catalog.customGameRules(own));
    return;
  }
  // A custom game has no other content than its settings (E-82).
  const settingNames = differences.filter(isGameSetting);
  assert(settingNames.length === differences.length, 'only settings of a game differ');
  const ownMatches = local.matches.filter((match) => match.gameId === own.id);
  const settings = settingNames.map((setting) =>
    settingQuestion(walk, setting, { imported: game, own }, { imported, own: ownMatches }),
  );
  // Only the matches new here go to another game; mine stay with my game.
  const localIds = new Set(local.matches.map((match) => match.id));
  const newHere = imported.filter((match) => !localIds.has(match.id));
  const targets = gameTargets(walk, game, newHere).filter((choice) => choice.record.id !== own.id);
  const nameKey = `other:${game.id}`;
  const isNameTaken = isTaken(walk.gameNames, game.name, nameKey);
  const answer = walk.decide(key, (decision) =>
    decision.kind === 'settings'
      ? settingsProblem(decision, settings)
      : assignProblem(walk, decision, targets, nameKey),
  );
  walk.questions.push({
    key,
    kind: 'game-changed',
    imported: game,
    local: own,
    differences: settingNames,
    settings,
    targets,
    isNameTaken,
    ...answer,
  });
  const decision = answer.answer;
  if (decision?.kind === 'create') {
    const name = cleanName(decision.name);
    walk.split.add(game.id);
    walk.games.set(game.id, { kind: 'split', name });
    walk.gameNames.set(nameKey, name);
    walk.gameRules.set(game.id, catalog.customGameRules(game));
    return;
  }
  if (decision?.kind === 'map') {
    const here = assigned(walk, decision, targets);
    walk.split.add(game.id);
    walk.games.set(game.id, { kind: 'map', to: here.id });
    walk.gameIds.set(game.id, here.id);
    walk.gameRules.set(game.id, catalog.customGameRules(here));
    return;
  }
  const chosen = decision === undefined ? own : chosenGame(own, game, decision);
  const isUnchanged = differingFields(chosen, own, RECORD_META).length === 0;
  walk.games.set(game.id, isUnchanged ? { kind: 'unchanged' } : { kind: 'take', game: chosen });
  walk.gameRules.set(game.id, catalog.customGameRules(chosen));
  walk.gameNames.set(own.id, chosen.name);
  walk.gamesHere.set(own.id, chosen);
}

function walkGames(walk: Walk): void {
  const { file, catalog } = walk.input;
  const fileMatchesOf = (id: string): Match[] => file.matches.filter((m) => m.gameId === id);
  // Changed games first: their settings decide what an unknown game can be assigned to (E-82).
  const ordered = [
    ...sortByName(file.games.filter((game) => walk.localGames.has(game.id))),
    ...sortByName(file.games.filter((game) => !walk.localGames.has(game.id))),
  ];
  for (const game of ordered) {
    const own = walk.localGames.get(game.id);
    if (own !== undefined) {
      walkChangedGame(walk, game, own);
      continue;
    }
    const key = `game:${game.id}`;
    const imported = fileMatchesOf(game.id);
    const targets = gameTargets(walk, game, imported);
    const isNameTaken = isTaken(walk.gameNames, game.name, game.id);
    const create = (name: string): void => {
      walk.games.set(game.id, { kind: 'create', name });
      walk.gameNames.set(game.id, name);
      walk.gameIds.set(game.id, game.id);
      walk.gameRules.set(game.id, catalog.customGameRules(game));
    };
    // US-EI-03 AK-9: into empty data without asking; nothing to assign to and a free name: new.
    if (walk.isLocalEmpty || (targets.length === 0 && !isNameTaken)) {
      create(game.name);
      if (!walk.isLocalEmpty) {
        walk.settled.push({ kind: 'game', record: game });
      }
      continue;
    }
    const answer = walk.decide(key, (decision) => assignProblem(walk, decision, targets, game.id));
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
      const here = assigned(walk, decision, targets);
      walk.games.set(game.id, { kind: 'map', to: here.id });
      walk.gameIds.set(game.id, here.id);
      walk.gameRules.set(game.id, catalog.customGameRules(here));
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
      choices: targetIds.map((id) => ({ record: id, ...takenFrom(walk, id) })),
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
      // PO 08.12.2026: the colours of a table are mine; they never count as a difference.
      const differences = differingFields(mapped, own, [...RECORD_META, 'members']);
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
      if (!walk.isLocalEmpty) {
        walk.settled.push({ kind: 'group', record: group });
      }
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
      ...takenFrom(walk, target.id),
    }));
    const isNameTaken = isTaken(walk.personNames, person.name, person.id);
    const create = (name: string): void => {
      walk.persons.set(person.id, { kind: 'create', name });
      walk.personNames.set(person.id, name);
      walk.personIds.set(person.id, person.id);
    };
    if (walk.isLocalEmpty || (targets.length === 0 && !isNameTaken)) {
      create(person.name);
      if (!walk.isLocalEmpty) {
        walk.settled.push({ kind: 'person', record: person });
      }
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

// K-38: my matches whose game takes the imported direction, with their new winners.
function redeterminedMatches(walk: Walk): Map<string, Match> {
  const redetermined = new Map<string, Match>();
  for (const match of walk.input.local.matches) {
    const after = walk.localAfter(match);
    if (after !== match) {
      redetermined.set(match.id, after);
    }
  }
  return redetermined;
}

type DuplicateAsked = {
  readonly id: string;
  readonly key: string;
  readonly mapped: Match;
  readonly similar: readonly Match[];
};

function walkMatches(walk: Walk): void {
  const { file, local, catalog } = walk.input;
  // By table, game, winners and day, so a match of the file looks at three days only (R12).
  const duplicates = new Map<string, Match[]>();
  const keyOn = (match: Match, day: number): string => `${duplicateKey(match)}|${String(day)}`;
  for (const match of local.matches) {
    const after = walk.localAfter(match);
    const key = keyOn(after, localDayNumber(after.date));
    const list = duplicates.get(key);
    if (list === undefined) {
      duplicates.set(key, [after]);
    } else {
      list.push(after);
    }
  }
  // K4: the same day, or across midnight the day before or after (E-90).
  const possibleDuplicates = (match: Match): Match[] => {
    const day = localDayNumber(match.date);
    return [day - 1, day, day + 1]
      .flatMap((each) => duplicates.get(keyOn(match, each)) ?? [])
      .filter((mine) => isPossibleDuplicate(match, mine));
  };
  const localMatches = new Map(local.matches.map((match) => [match.id, walk.localAfter(match)]));
  const personOf = (id: PersonId): PersonId => {
    const mapped = walk.personIds.get(id);
    assert(mapped !== undefined, 'every person of the file has an id here');
    return mapped;
  };
  // K4 is asked after all matches are mapped: which of my matches stands for which match of the
  // file depends on the answers to all of them (E-87).
  const asked: DuplicateAsked[] = [];
  for (const match of file.matches) {
    const key = `match:${match.id}`;
    const group = walk.fileGroups.get(match.groupId);
    const groupId = walk.groupIds.get(match.groupId);
    assert(group !== undefined && groupId !== undefined, 'every table of the file is decided');
    const participants = membersOf(group);
    const own = localMatches.get(match.id);
    // US-EI-04 AK-8: a match here of a game of the file that is another game stays at its game.
    const kept = walk.split.has(match.gameId) ? own?.gameId : undefined;
    const gameId = kept ?? walk.gameIds.get(match.gameId) ?? match.gameId;
    const keptGame = kept === undefined ? undefined : walk.gamesHere.get(kept);
    const customRules =
      kept === undefined
        ? walk.gameRules.get(match.gameId)
        : keptGame === undefined
          ? undefined
          : catalog.customGameRules(keptGame);
    const rules = customRules ?? catalog.builtIn.get(gameId)?.rules;
    assert(rules !== undefined, 'every game of the file is decided or supported');
    const personsHere = participants.map(personOf);
    const asFiled = mapMatch(match, participants, { groupId, gameId, personOf });
    // K-38: the winners follow the points in the direction of the custom game here.
    const mapped =
      customRules === undefined
        ? asFiled
        : withWinnersFromScores(asFiled, personsHere, customRules.scoring);
    // Specification 3.9 rule 9: the blocked options of the games leave no match that breaks the
    // rules of its game here; a match kept at my game may not fit it, then it cannot be taken.
    const isFit = checkStoredResult(mapped, personsHere, rules) === 'valid';
    assert(isFit || kept !== undefined, `the match ${match.id} keeps the rules of its game here`);
    if (own !== undefined) {
      const differences = differingMatchFields(mapped, own);
      if (differences.length === 0) {
        walk.matches.set(match.id, { kind: 'unchanged' });
        continue;
      }
      const takeBlockedBy = isFit ? undefined : 'matches-do-not-fit';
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
    // A game created by the import has no matches here to be the same as.
    const similar =
      walk.games.get(match.gameId)?.kind === 'split' ? [] : possibleDuplicates(mapped);
    if (similar.length === 0) {
      walk.matches.set(match.id, { kind: 'new', match: mapped });
      continue;
    }
    asked.push({ id: match.id, key, mapped, similar });
  }
  askDuplicates(walk, asked);
}

// E-87: each of my matches stands for one match of the file at most. A match taken by the answer
// to another question is blocked, whatever the order, so two answers never claim the same match.
function askDuplicates(walk: Walk, asked: readonly DuplicateAsked[]): void {
  const claims = new Map<string, string[]>();
  for (const { key } of asked) {
    const decision = walk.decisions.get(key);
    if (decision?.kind === 'skip') {
      claims.set(decision.with, [...(claims.get(decision.with) ?? []), key]);
    }
  }
  for (const { id, key, mapped, similar } of asked) {
    const local = similar.map((match): Choice<Match> => {
      const other = (claims.get(match.id) ?? []).find((claim) => claim !== key);
      return other === undefined
        ? { record: match }
        : { record: match, blockedBy: 'match-taken', takenBy: other.slice('match:'.length) };
    });
    const answer = walk.decide(key, (decision) => {
      if (decision.kind === 'both') {
        return undefined;
      }
      if (decision.kind !== 'skip') {
        return 'option-unknown';
      }
      const choice = local.find((candidate) => candidate.record.id === decision.with);
      if (choice === undefined) {
        return 'option-unknown';
      }
      return choice.blockedBy === undefined ? undefined : 'option-blocked';
    });
    walk.questions.push({ key, kind: 'match-duplicate', imported: mapped, local, ...answer });
    walk.matches.set(
      id,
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
      return { questions: walk.questions, settled: walk.settled, isComplete: false };
    }
  }
  return {
    questions: walk.questions,
    settled: walk.settled,
    isComplete: true,
    resolution: {
      games: walk.games,
      groups: walk.groups,
      persons: walk.persons,
      matches: walk.matches,
      personIds: walk.personIds,
      redetermined: redeterminedMatches(walk),
      adopted: walk.adopted,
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
  const { questions, settled, isComplete } = resolveImport(input, decisions);
  return { questions, settled, isComplete };
}
