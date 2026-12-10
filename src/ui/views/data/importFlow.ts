import {
  NO_ANSWERS,
  questionPrint,
  settleAnswers,
  suggestedDuplicate,
  withAnswer,
  type Choice,
  type GameChoice,
  type GameSetting,
  type GroupChoice,
  type ImportAnalysis,
  type ImportAnswers,
  type ImportDecision,
  type ImportDecisions,
  type ImportQuestion,
  type MemberChoice,
  type SettingChoice,
  type SettledRecord,
} from '@/core/exchange';
import { isSameName, type Match, type Person } from '@/core/model';

/** The steps of the questions in their order (Architecture 8.4, design I4-F). */
export const IMPORT_STEPS = ['games', 'groups', 'persons', 'matches'] as const;

/** One step of the questions. */
export type ImportStep = (typeof IMPORT_STEPS)[number];

/** A question about a table of the file whose id is unknown here (K3). */
export type TableQuestion = Extract<ImportQuestion, { readonly kind: 'group-unknown' }>;

/** A question about a match of the file that may be one of mine (K4). */
export type DuplicateQuestion = Extract<ImportQuestion, { readonly kind: 'match-duplicate' }>;

/**
 * A table chosen for a table of the file whose persons are not all assigned yet ("Wer ist wer?",
 * US-EI-05 AK-2). It becomes a decision once every person has a member; until then it is held
 * here, because an incomplete decision is not valid (Specification 3.9 rule 3).
 */
export type TableDraft = {
  readonly to: string;
  /** Imported person id to the member here. */
  readonly persons: ReadonlyMap<string, string>;
  /** The question as it was when the table was chosen (B1). */
  readonly print: string;
};

/** A question about one of my games that differs from the game of the file (K2, E-82). */
export type GameChangedQuestion = Extract<ImportQuestion, { readonly kind: 'game-changed' }>;

/**
 * The settings of a changed game chosen so far (US-EI-04 AK-6); a decision once every differing
 * setting is chosen.
 */
export type SettingsDraft = {
  readonly choices: ReadonlyMap<GameSetting, SettingChoice>;
  readonly print: string;
};

/**
 * The answers of the questions so far (B1 of I4-F), the tables being assigned and the games whose
 * settings are being chosen.
 */
export type FlowAnswers = {
  readonly answers: ImportAnswers;
  readonly drafts: ReadonlyMap<string, TableDraft>;
  readonly settings: ReadonlyMap<string, SettingsDraft>;
};

/** No answers yet. */
export const NO_FLOW_ANSWERS: FlowAnswers = {
  answers: NO_ANSWERS,
  drafts: new Map(),
  settings: new Map(),
};

/**
 * The step of a question: games, tables, persons, matches (Architecture 8.4).
 */
export function stepOf(question: ImportQuestion): ImportStep {
  switch (question.kind) {
    case 'game-changed':
    case 'game-unknown':
      return 'games';
    case 'group-changed':
    case 'group-unknown':
      return 'groups';
    case 'person-changed':
    case 'person-unknown':
      return 'persons';
    case 'match-changed':
    case 'match-duplicate':
      return 'matches';
  }
}

/**
 * The step of a record created without a question (F1 of I4-F).
 */
export function settledStep(record: SettledRecord): ImportStep {
  switch (record.kind) {
    case 'game':
      return 'games';
    case 'group':
      return 'groups';
    case 'person':
      return 'persons';
  }
}

function isTable(question: ImportQuestion): question is TableQuestion {
  return question.kind === 'group-unknown';
}

// A draft stays while its question asks the same, has no answer and its table is allowed; persons
// given to someone else meanwhile are dropped from it.
function keptDraft(question: ImportQuestion | undefined, draft: TableDraft): TableDraft | null {
  if (
    question === undefined ||
    !isTable(question) ||
    question.answer !== undefined ||
    questionPrint(question) !== draft.print
  ) {
    return null;
  }
  const target = question.targets.find((choice) => choice.record.id === draft.to);
  if (target === undefined || target.blockedBy !== undefined) {
    return null;
  }
  const persons = new Map(
    [...draft.persons].filter(([person, local]) =>
      target.members.some(
        (member) =>
          member.person.id === person &&
          member.choices.some(
            (choice) => choice.record === local && choice.blockedBy === undefined,
          ),
      ),
    ),
  );
  return { ...draft, persons };
}

/**
 * Brings the answers in line with the questions after a change (B1 of I4-F): answers and tables
 * being assigned whose question changed are dropped and asked again ("Neu gefragt").
 */
export function settleFlow(
  flow: FlowAnswers,
  analyze: (decisions: ImportDecisions) => ImportAnalysis,
): { readonly flow: FlowAnswers; readonly analysis: ImportAnalysis } {
  const settled = settleAnswers(flow.answers, analyze);
  const again = new Set(settled.answers.again);
  const drafts = new Map<string, TableDraft>();
  for (const [key, draft] of flow.drafts) {
    const question = settled.analysis.questions.find((candidate) => candidate.key === key);
    const kept = keptDraft(question, draft);
    if (kept === null) {
      again.add(key);
    } else {
      drafts.set(key, kept);
    }
  }
  const settings = new Map<string, SettingsDraft>();
  for (const [key, draft] of flow.settings) {
    const question = settled.analysis.questions.find((candidate) => candidate.key === key);
    if (
      question?.kind === 'game-changed' &&
      question.answer === undefined &&
      questionPrint(question) === draft.print
    ) {
      settings.set(key, draft);
    } else {
      again.add(key);
    }
  }
  return {
    flow: { answers: { ...settled.answers, again }, drafts, settings },
    analysis: settled.analysis,
  };
}

function without<T>(drafts: ReadonlyMap<string, T>, key: string): Map<string, T> {
  const next = new Map(drafts);
  next.delete(key);
  return next;
}

function withoutDecision(answers: ImportAnswers, key: string): ImportAnswers {
  const decisions = new Map(answers.decisions);
  decisions.delete(key);
  const prints = new Map(answers.prints);
  prints.delete(key);
  const again = new Set(answers.again);
  again.delete(key);
  return { decisions, prints, again };
}

/**
 * The answers with a decision for a question; it is no longer asked again.
 */
export function answered(flow: FlowAnswers, key: string, decision: ImportDecision): FlowAnswers {
  return {
    answers: withAnswer(flow.answers, key, decision),
    drafts: without(flow.drafts, key),
    settings: without(flow.settings, key),
  };
}

/**
 * The answers without the decision for a question: asked again from the start, e.g. a game of mine
 * that is the same game again after "Eigenes Spiel wählen" (US-EI-04 AK-8).
 */
export function unanswered(flow: FlowAnswers, key: string): FlowAnswers {
  return {
    answers: withoutDecision(flow.answers, key),
    drafts: without(flow.drafts, key),
    settings: without(flow.settings, key),
  };
}

function isComplete(target: GroupChoice, persons: ReadonlyMap<string, string>): boolean {
  return target.members.every(
    (member) => member.fixedTo !== undefined || persons.has(member.person.id),
  );
}

function tableAnswer(
  flow: FlowAnswers,
  question: TableQuestion,
  target: GroupChoice,
  persons: ReadonlyMap<string, string>,
): FlowAnswers {
  if (isComplete(target, persons)) {
    return answered(flow, question.key, {
      kind: 'map',
      to: target.record.id,
      ...(persons.size === 0 ? {} : { persons }),
    });
  }
  const drafts = new Map(flow.drafts);
  drafts.set(question.key, { to: target.record.id, persons, print: questionPrint(question) });
  return { ...flow, answers: withoutDecision(flow.answers, question.key), drafts };
}

/**
 * The value of a setting of a changed game chosen so far: mine (`keep`) or the file's (`take`).
 */
export function chosenSetting(
  flow: FlowAnswers,
  question: GameChangedQuestion,
  setting: GameSetting,
): SettingChoice | undefined {
  const decision = question.answer;
  if (decision?.kind === 'settings') {
    return decision[setting];
  }
  return flow.settings.get(question.key)?.choices.get(setting);
}

/**
 * Chooses mine or the file's value of one setting of a changed game (US-EI-04 AK-6, E-82); once
 * every differing setting is chosen, the game is answered.
 */
export function chooseSetting(
  flow: FlowAnswers,
  question: GameChangedQuestion,
  setting: GameSetting,
  choice: SettingChoice,
): FlowAnswers {
  const choices = new Map<GameSetting, SettingChoice>();
  for (const each of question.differences) {
    const value = each === setting ? choice : chosenSetting(flow, question, each);
    if (value !== undefined) {
      choices.set(each, value);
    }
  }
  if (question.differences.every((each) => choices.has(each))) {
    const name = choices.get('name');
    const scoring = choices.get('scoring');
    return answered(flow, question.key, {
      kind: 'settings',
      ...(name === undefined ? {} : { name }),
      ...(scoring === undefined ? {} : { scoring }),
    });
  }
  const settings = new Map(flow.settings);
  settings.set(question.key, { choices, print: questionPrint(question) });
  return { ...flow, answers: withoutDecision(flow.answers, question.key), settings };
}

/**
 * The table here a table of the file is assigned to, answered or still being assigned.
 */
export function chosenTable(flow: FlowAnswers, question: TableQuestion): GroupChoice | undefined {
  const decision = question.answer;
  const to = decision?.kind === 'map' ? decision.to : flow.drafts.get(question.key)?.to;
  return question.targets.find((target) => target.record.id === to);
}

function personsOf(flow: FlowAnswers, question: TableQuestion): ReadonlyMap<string, string> {
  const decision = question.answer;
  if (decision?.kind === 'map') {
    return decision.persons ?? new Map<string, string>();
  }
  return flow.drafts.get(question.key)?.persons ?? new Map<string, string>();
}

/**
 * Assigns a table of the file to a table here (US-EI-05 AK-1). Its persons are assigned after it
 * ("Wer ist wer?"); persons already given stay if they sit at the same table.
 */
export function chooseTable(
  flow: FlowAnswers,
  question: TableQuestion,
  target: GroupChoice,
): FlowAnswers {
  const before = chosenTable(flow, question);
  const persons = before?.record.id === target.record.id ? personsOf(flow, question) : new Map();
  return tableAnswer(flow, question, target, persons);
}

/**
 * Who a person of a table of the file is here, among the members of the chosen table (US-EI-05
 * AK-2). A member given to another person of the table swaps with this one (E1 asks first).
 */
export function chooseMember(
  flow: FlowAnswers,
  question: TableQuestion,
  personId: string,
  localId: string,
): FlowAnswers {
  const target = chosenTable(flow, question);
  if (target === undefined) {
    return flow;
  }
  const persons = new Map(personsOf(flow, question));
  const before = persons.get(personId);
  const holder = [...persons].find(([person, local]) => person !== personId && local === localId);
  if (holder !== undefined) {
    if (before === undefined) {
      persons.delete(holder[0]);
    } else {
      persons.set(holder[0], before);
    }
  }
  persons.set(personId, localId);
  return tableAnswer(flow, question, target, persons);
}

/**
 * The person of the same table of the file a member here is given to, other than `personId`.
 */
export function memberHolder(
  flow: FlowAnswers,
  question: TableQuestion,
  personId: string,
  localId: string,
): string | undefined {
  return [...personsOf(flow, question)].find(
    ([person, local]) => person !== personId && local === localId,
  )?.[0];
}

/**
 * The person here a person of the file is given to at an assigned table ("Wer ist wer?"), or
 * `undefined` if none (L7 of PO 08.12.2026).
 */
export function assignedHere(analysis: ImportAnalysis, personId: string): string | undefined {
  for (const question of analysis.questions) {
    const decision = question.answer;
    if (question.kind !== 'group-unknown' || decision?.kind !== 'map') {
      continue;
    }
    const member = question.targets
      .find((target) => target.record.id === decision.to)
      ?.members.find((each) => each.person.id === personId);
    if (member !== undefined) {
      return member.fixedTo ?? decision.persons?.get(personId);
    }
  }
  return undefined;
}

/**
 * One card of a step: a question, or a person of a table assigned here ("Wer ist wer?").
 */
export type ImportItem =
  | { readonly kind: 'question'; readonly key: string; readonly question: ImportQuestion }
  | {
      readonly kind: 'member';
      readonly key: string;
      readonly question: TableQuestion;
      readonly target: GroupChoice;
      readonly member: MemberChoice;
      /** The member here, if given. */
      readonly chosen: string | undefined;
    };

function matchOrder(a: Match, b: Match): number {
  const at = (match: Match): string => `${match.date}T${match.time ?? '99:99'}`;
  return at(a).localeCompare(at(b));
}

/**
 * The cards of a step in their order: tables with their persons below them, matches by time.
 */
export function stepItems(
  analysis: ImportAnalysis,
  flow: FlowAnswers,
  step: ImportStep,
): ImportItem[] {
  const questions = analysis.questions.filter((question) => stepOf(question) === step);
  if (step === 'matches') {
    questions.sort((a, b) => {
      const first = a.kind === 'match-duplicate' || a.kind === 'match-changed' ? a.imported : null;
      const second = b.kind === 'match-duplicate' || b.kind === 'match-changed' ? b.imported : null;
      return first === null || second === null ? 0 : matchOrder(first, second);
    });
  }
  return questions.flatMap((question): ImportItem[] => {
    const own: ImportItem = { kind: 'question', key: question.key, question };
    if (!isTable(question)) {
      return [own];
    }
    const target = chosenTable(flow, question);
    if (target === undefined) {
      return [own];
    }
    const persons = personsOf(flow, question);
    return [
      own,
      ...target.members.map((member): ImportItem => ({
        kind: 'member',
        key: `${question.key}|${member.person.id}`,
        question,
        target,
        member,
        chosen: member.fixedTo ?? persons.get(member.person.id),
      })),
    ];
  });
}

/**
 * Whether a card is answered: a table once a table is chosen, its persons each on their own.
 */
export function isItemDone(item: ImportItem, flow: FlowAnswers): boolean {
  if (item.kind === 'member') {
    return item.chosen !== undefined;
  }
  if (isTable(item.question)) {
    // Created anew or assigned (its persons are cards of their own).
    return (
      item.question.answer?.kind === 'create' || chosenTable(flow, item.question) !== undefined
    );
  }
  return item.question.answer !== undefined;
}

/**
 * The steps that ask or show something so far, in their order; a later step shows once the steps
 * before are answered (Architecture 8.4). A step with only records created without a question
 * shows them, too, so that nothing happens unseen (F1, L5 of PO 08.12.2026).
 */
export function askedSteps(analysis: ImportAnalysis): ImportStep[] {
  return IMPORT_STEPS.filter(
    (step) =>
      analysis.questions.some((question) => stepOf(question) === step) ||
      analysis.settled.some((record) => settledStep(record) === step),
  );
}

/**
 * The next step after `step` that asks something, or `null` if all are answered.
 */
export function nextStep(analysis: ImportAnalysis, step: ImportStep): ImportStep | null {
  const at = IMPORT_STEPS.indexOf(step);
  return askedSteps(analysis).find((candidate) => IMPORT_STEPS.indexOf(candidate) > at) ?? null;
}

/**
 * What the bar of the steps shows for one step: done and all cards, for the current step and the
 * ones after it that ask something already (design I4-F round 5, no ✓).
 */
export type StepState = {
  readonly step: ImportStep;
  readonly place: 'past' | 'now' | 'later';
  readonly count: { readonly done: number; readonly all: number } | null;
};

/**
 * The bar of the steps.
 */
export function stepStates(
  analysis: ImportAnalysis,
  flow: FlowAnswers,
  current: ImportStep,
): StepState[] {
  const at = IMPORT_STEPS.indexOf(current);
  return IMPORT_STEPS.map((step, index) => {
    const place = index < at ? 'past' : index === at ? 'now' : 'later';
    const items = stepItems(analysis, flow, step);
    const count =
      place === 'past' || items.length === 0
        ? null
        : { done: items.filter((item) => isItemDone(item, flow)).length, all: items.length };
    return { step, place, count };
  });
}

/**
 * A suggestion for a card (F4 of I4-F): the same name or the closest match; nothing is preset,
 * it only stands first (US-EI-05 AK-1).
 */
export type Proposal =
  | { readonly kind: 'game'; readonly target: GameChoice }
  | { readonly kind: 'table'; readonly target: GroupChoice }
  | { readonly kind: 'person'; readonly target: Choice<Person> }
  | { readonly kind: 'member'; readonly localId: string }
  | { readonly kind: 'match'; readonly match: Match };

/**
 * Whether a game here can be chosen: free, or only without points so far (E-84, asked first).
 */
export function isGameOpen(target: GameChoice): boolean {
  return target.blockedBy === undefined || target.adoptable !== undefined;
}

/**
 * The suggestion for a card, if any.
 * @param nameOf The name of a person here.
 */
export function proposalOf(
  item: ImportItem,
  flow: FlowAnswers,
  nameOf: (id: string) => string,
): Proposal | undefined {
  if (item.kind === 'member') {
    const persons = personsOf(flow, item.question);
    const used = new Set(
      [...persons].filter(([person]) => person !== item.member.person.id).map(([, local]) => local),
    );
    const choice = item.member.choices.find(
      (candidate) =>
        candidate.blockedBy === undefined &&
        !used.has(candidate.record) &&
        isSameName(nameOf(candidate.record), item.member.person.name),
    );
    return choice === undefined ? undefined : { kind: 'member', localId: choice.record };
  }
  const question = item.question;
  switch (question.kind) {
    case 'game-unknown': {
      const target = question.targets.find(
        (choice) => isGameOpen(choice) && isSameName(choice.record.name, question.imported.name),
      );
      return target === undefined ? undefined : { kind: 'game', target };
    }
    case 'group-unknown': {
      const target = question.targets.find(
        (choice) =>
          choice.blockedBy === undefined && isSameName(choice.record.name, question.imported.name),
      );
      return target === undefined ? undefined : { kind: 'table', target };
    }
    case 'person-unknown': {
      const target = question.targets.find(
        (choice) =>
          choice.blockedBy === undefined && isSameName(choice.record.name, question.imported.name),
      );
      return target === undefined ? undefined : { kind: 'person', target };
    }
    case 'match-duplicate': {
      const match = suggestedDuplicate(question);
      return match === undefined ? undefined : { kind: 'match', match };
    }
    case 'game-changed':
    case 'group-changed':
    case 'match-changed':
    case 'person-changed':
      return undefined;
  }
}

/**
 * The id here a card is answered with: the record assigned, or `undefined` if none or new.
 */
export function chosenId(item: ImportItem, flow: FlowAnswers): string | undefined {
  if (item.kind === 'member') {
    return item.chosen;
  }
  const question = item.question;
  if (isTable(question)) {
    return chosenTable(flow, question)?.record.id;
  }
  const decision = question.answer;
  if (decision?.kind === 'map') {
    return decision.to;
  }
  return decision?.kind === 'skip' ? decision.with : undefined;
}

/**
 * The id a suggestion stands for.
 */
export function proposalId(proposal: Proposal): string {
  switch (proposal.kind) {
    case 'game':
    case 'table':
    case 'person':
      return proposal.target.record.id;
    case 'member':
      return proposal.localId;
    case 'match':
      return proposal.match.id;
  }
}

/**
 * The name "Neu anlegen" proposes (N1 of I4-F): the name of the file, or the first free one with
 * a number ("Skyjo 2").
 * @param problemOf The problem of the question once created with a name.
 */
export function freeName(name: string, problemOf: (name: string) => string | undefined): string {
  for (let number = 1; ; number += 1) {
    const candidate = number === 1 ? name : `${name} ${String(number)}`;
    if (problemOf(candidate) !== 'name-taken') {
      return candidate;
    }
  }
}
