import { aCustomGame, aGroup, aPerson } from '@tests/support/masterDataFakes';
import { aMatch } from '@tests/support/resultFakes';
import { ANNA, BEN, DUO, sampleUserData, TEST_CATALOG, UNO } from '@tests/support/exchangeFakes';
import { describe, expect, it } from 'vitest';
import {
  analyzeImport,
  type ImportAnalysis,
  type ImportDecisions,
  type ImportQuestion,
  type UserData,
} from '@/core/exchange';
import { toGameId, toGroupId, toMatchId, toPersonId } from '@/core/model';
import {
  answered,
  askedSteps,
  assignedHere,
  chooseMember,
  chooseSetting,
  chooseTable,
  chosenId,
  chosenSetting,
  chosenTable,
  freeName,
  isItemDone,
  memberHolder,
  nextStep,
  NO_FLOW_ANSWERS,
  proposalId,
  proposalOf,
  settleFlow,
  stepItems,
  stepStates,
  type FlowAnswers,
  type GameChangedQuestion,
  type TableQuestion,
} from './importFlow';

// The friends' device: their own Anna and Ben with other ids, their table, their Uno.
const F_ANNA = toPersonId('00000000-0000-4000-8000-0000000000f1');
const F_BEN = toPersonId('00000000-0000-4000-8000-0000000000f2');
const F_TABLE = toGroupId('00000000-0000-4000-8000-0000000000f3');
const F_UNO = toGameId('00000000-0000-4000-8000-0000000000f4');
const F_MATCH = toMatchId('00000000-0000-4000-8000-0000000000f5');

function friendsFile(): UserData {
  return {
    persons: [aPerson({ id: F_ANNA, name: 'Anna' }), aPerson({ id: F_BEN, name: 'Ben' })],
    games: [aCustomGame({ id: F_UNO, name: 'Uno' })],
    groups: [
      aGroup({
        id: F_TABLE,
        name: 'Freitagsrunde',
        members: [
          { personId: F_ANNA, groupColor: 'green', catanColor: 'white' },
          { personId: F_BEN, groupColor: 'yellow', catanColor: 'orange' },
        ],
      }),
    ],
    matches: [aMatch({ id: F_MATCH, groupId: F_TABLE, gameId: F_UNO, winnerIds: [F_ANNA] })],
  };
}

function analyzerOf(file: UserData): (decisions: ImportDecisions) => ImportAnalysis {
  return (decisions) =>
    analyzeImport({ file, local: sampleUserData(), catalog: TEST_CATALOG }, decisions);
}

const analyze = analyzerOf(friendsFile());

// Uno of the file is my Uno; later steps are asked once the games are answered.
const GAME_KEY = `game:${F_UNO}`;
const GAMES_DONE = answered(NO_FLOW_ANSWERS, GAME_KEY, { kind: 'map', to: UNO });

function current(flow: FlowAnswers = GAMES_DONE): ImportAnalysis {
  return settleFlow(flow, analyze).analysis;
}

function table(analysis: ImportAnalysis): TableQuestion {
  const found = analysis.questions.find(
    (question): question is TableQuestion => question.kind === 'group-unknown',
  );
  if (found === undefined) throw new Error('a table question');
  return found;
}

function duo(question: TableQuestion): TableQuestion['targets'][number] {
  const target = question.targets.find((choice) => choice.record.id === DUO);
  if (target === undefined) throw new Error('the table Anna & Ben as a choice');
  return target;
}

function question(analysis: ImportAnalysis, kind: ImportQuestion['kind']): ImportQuestion {
  const found = analysis.questions.find((each) => each.kind === kind);
  if (found === undefined) throw new Error(`a question ${kind}`);
  return found;
}

// The table of the file assigned to "Anna & Ben", without its persons yet.
function withTable(): FlowAnswers {
  const question = table(current());
  return settleFlow(chooseTable(GAMES_DONE, question, duo(question)), analyze).flow;
}

describe('I4-F import pages: steps', () => {
  it('asks games, tables and matches in this order; persons come with their table', () => {
    expect(askedSteps(current(NO_FLOW_ANSWERS))).toEqual(['games']);
    expect(nextStep(current(NO_FLOW_ANSWERS), 'games')).toBeNull();
    const analysis = current();
    expect(askedSteps(analysis)).toEqual(['games', 'groups']);
    expect(nextStep(analysis, 'games')).toBe('groups');
    expect(nextStep(analysis, 'groups')).toBeNull();
  });

  it('L5 of PO 08.12.2026: a step with only records created without a question is shown', () => {
    const only: ImportAnalysis = {
      questions: [],
      settled: [{ kind: 'group', record: aGroup({ name: 'Große Runde' }) }],
      isComplete: true,
    };
    expect(askedSteps(only)).toEqual(['groups']);
    expect(nextStep(only, 'games')).toBe('groups');
    expect(nextStep(only, 'groups')).toBeNull();
  });

  it('the bar counts done and all cards of the current and later steps', () => {
    const states = stepStates(current(), GAMES_DONE, 'groups');
    expect(states).toEqual([
      { step: 'games', place: 'past', count: null },
      { step: 'groups', place: 'now', count: { done: 0, all: 1 } },
      { step: 'persons', place: 'later', count: null },
      { step: 'matches', place: 'later', count: null },
    ]);
  });
});

describe('US-EI-05 AK-1/AK-2 of I4-F: a table and "Wer ist wer?"', () => {
  it('a chosen table is a draft until every person is given; its persons follow it', () => {
    const flow = withTable();
    const analysis = current(flow);
    const question = table(analysis);
    expect(question.answer).toBeUndefined();
    expect(chosenTable(flow, question)?.record.id).toBe(DUO);
    const items = stepItems(analysis, flow, 'groups');
    expect(items.map((item) => item.key)).toEqual([
      question.key,
      `${question.key}|${F_ANNA}`,
      `${question.key}|${F_BEN}`,
    ]);
    expect(items.map((item) => isItemDone(item, flow))).toEqual([true, false, false]);
  });

  it('once every person is given, the table is answered', () => {
    let flow = withTable();
    const question = table(current(flow));
    flow = chooseMember(flow, question, F_ANNA, ANNA);
    flow = chooseMember(flow, question, F_BEN, BEN);
    const settled = settleFlow(flow, analyze);
    // L7 of PO 08.12.2026: who a person of the file is here, named on the persons step.
    expect(assignedHere(settled.analysis, F_ANNA)).toBe(ANNA);
    expect(assignedHere(current(withTable()), F_ANNA)).toBeUndefined();
    expect(table(settled.analysis).answer).toEqual({
      kind: 'map',
      to: DUO,
      persons: new Map([
        [F_ANNA, ANNA],
        [F_BEN, BEN],
      ]),
    });
    expect(settled.flow.drafts.size).toBe(0);
  });

  it('E1: a member given to another person swaps with the one before', () => {
    let flow = withTable();
    const question = table(current(flow));
    flow = chooseMember(flow, question, F_ANNA, ANNA);
    expect(memberHolder(flow, question, F_BEN, ANNA)).toBe(F_ANNA);
    // Ben takes Anna's member; Anna had nobody else before, so she is open again.
    flow = chooseMember(flow, question, F_BEN, ANNA);
    expect(memberHolder(flow, question, F_BEN, ANNA)).toBeUndefined();
    expect(flow.drafts.get(question.key)?.persons).toEqual(new Map([[F_BEN, ANNA]]));
    // Anna takes Ben's member; then Ben takes it back and Anna gets what Ben had.
    flow = chooseMember(flow, question, F_ANNA, BEN);
    flow = chooseMember(flow, table(current(flow)), F_BEN, BEN);
    expect(table(current(flow)).answer).toEqual({
      kind: 'map',
      to: DUO,
      persons: new Map([
        [F_ANNA, ANNA],
        [F_BEN, BEN],
      ]),
    });
  });

  it('choosing the same table again keeps the persons, another table starts anew', () => {
    let flow = withTable();
    const question = table(current(flow));
    flow = chooseMember(flow, question, F_ANNA, ANNA);
    flow = chooseTable(flow, question, duo(question));
    expect(flow.drafts.get(question.key)?.persons.get(F_ANNA)).toBe(ANNA);
  });

  it('a table created anew is answered; its persons are asked in their own step', () => {
    const key = table(current()).key;
    const flow = answered(GAMES_DONE, key, { kind: 'create', name: 'Freitagsrunde 2' });
    const analysis = current(flow);
    const items = stepItems(analysis, flow, 'groups');
    expect(items.map((item) => [item.key, isItemDone(item, flow)])).toEqual([[key, true]]);
    expect(stepStates(analysis, flow, 'groups')[1]?.count).toEqual({ done: 1, all: 1 });
  });

  it('a person without a chosen table changes nothing', () => {
    const question = table(current());
    expect(chooseMember(GAMES_DONE, question, F_ANNA, ANNA)).toBe(GAMES_DONE);
  });

  it('B1: a draft whose question is gone is asked again', () => {
    const flow = withTable();
    const [key] = [...flow.drafts.keys()];
    const gone = settleFlow(flow, analyzerOf({ ...friendsFile(), groups: [], matches: [] }));
    expect(gone.flow.drafts.size).toBe(0);
    expect(key !== undefined && gone.flow.answers.again.has(key)).toBe(true);
  });
});

describe('F4 of I4-F: proposals', () => {
  it('the same name stands first, nothing is preset', () => {
    const [game] = stepItems(current(NO_FLOW_ANSWERS), NO_FLOW_ANSWERS, 'games');
    if (game === undefined) throw new Error('a game card');
    const proposal = proposalOf(game, NO_FLOW_ANSWERS, () => '');
    expect(proposal === undefined ? undefined : proposalId(proposal)).toBe(UNO);
    expect(chosenId(game, NO_FLOW_ANSWERS)).toBeUndefined();
  });

  it('a person of a table gets a member with the same name that is still free', () => {
    let flow = withTable();
    const nameOf = (id: string): string =>
      sampleUserData().persons.find((person) => person.id === id)?.name ?? '';
    const member = stepItems(current(flow), flow, 'groups')[1];
    if (member === undefined) throw new Error('a member card');
    const proposal = proposalOf(member, flow, nameOf);
    expect(proposal === undefined ? undefined : proposalId(proposal)).toBe(ANNA);
    // Given to Ben already, Anna's member is no longer proposed for Anna.
    flow = chooseMember(flow, table(current(flow)), F_BEN, ANNA);
    const again = stepItems(current(flow), flow, 'groups')[1];
    if (again === undefined) throw new Error('a member card');
    expect(proposalOf(again, flow, nameOf)).toBeUndefined();
  });

  it('a table without a same name has no proposal', () => {
    const [card] = stepItems(current(), GAMES_DONE, 'groups');
    if (card === undefined) throw new Error('a table card');
    expect(proposalOf(card, GAMES_DONE, () => '')).toBeUndefined();
  });
});

describe('US-EI-04 AK-6 of I4-F: settings of a changed game', () => {
  const changed = analyzerOf({
    persons: [],
    groups: [],
    games: [aCustomGame({ id: UNO, name: 'Uno Flip', scoring: 'highest-wins' })],
    matches: [],
  });

  it('each setting on its own; answered once all are chosen', () => {
    const first = settleFlow(NO_FLOW_ANSWERS, changed);
    const asked = question(first.analysis, 'game-changed');
    if (asked.kind !== 'game-changed') throw new Error('a changed game');
    const game: GameChangedQuestion = asked;
    let flow = chooseSetting(NO_FLOW_ANSWERS, game, 'name', 'keep');
    expect(chosenSetting(flow, game, 'name')).toBe('keep');
    expect(flow.answers.decisions.size).toBe(0);
    flow = settleFlow(flow, changed).flow;
    expect(flow.settings.size).toBe(1);
    flow = chooseSetting(flow, game, 'scoring', 'take');
    const settled = settleFlow(flow, changed);
    const done = question(settled.analysis, 'game-changed');
    expect(done.answer).toEqual({ kind: 'settings', name: 'keep', scoring: 'take' });
    expect(done.kind === 'game-changed' && chosenSetting(flow, done, 'scoring')).toBe('take');
    expect(settled.flow.settings.size).toBe(0);
  });

  it('a draft whose game no longer differs is asked again', () => {
    const asked = question(settleFlow(NO_FLOW_ANSWERS, changed).analysis, 'game-changed');
    if (asked.kind !== 'game-changed') throw new Error('a changed game');
    const flow = chooseSetting(NO_FLOW_ANSWERS, asked, 'name', 'keep');
    const same = analyzerOf({ persons: [], groups: [], games: [], matches: [] });
    const settled = settleFlow(flow, same);
    expect(settled.flow.settings.size).toBe(0);
    expect(settled.flow.answers.again.has(asked.key)).toBe(true);
  });
});

describe('answers', () => {
  it('an answer clears drafts of the same question', () => {
    const flow = withTable();
    const question = table(current(flow));
    const next = answered(flow, question.key, { kind: 'create', name: 'Freitagsrunde' });
    expect(next.drafts.size).toBe(0);
    expect(table(current(next)).answer).toEqual({ kind: 'create', name: 'Freitagsrunde' });
    expect(chosenId({ kind: 'question', key: question.key, question }, next)).toBeUndefined();
  });
});

describe('N1 of I4-F: free name', () => {
  it('the name of the file, or the first free one with a number', () => {
    const taken = new Set(['Skyjo', 'Skyjo 2']);
    const problemOf = (name: string): string | undefined =>
      taken.has(name) ? 'name-taken' : undefined;
    expect(freeName('Skyjo', problemOf)).toBe('Skyjo 3');
    expect(freeName('Uno', problemOf)).toBe('Uno');
  });
});
