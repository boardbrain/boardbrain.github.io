import { aCustomGame } from '@tests/support/masterDataFakes';
import { describe, expect, it } from 'vitest';
import { toGameId, type CustomGame } from '@/core/model';
import type {
  ImportAnalysis,
  ImportDecision,
  ImportDecisions,
  ImportQuestion,
} from './importAnalysis';
import { NO_ANSWERS, questionPrint, settleAnswers, withAnswer } from './importAnswers';

const A = aCustomGame({ id: toGameId('00000000-0000-4000-8000-0000000000a1'), name: 'A' });
const B = aCustomGame({ id: toGameId('00000000-0000-4000-8000-0000000000a2'), name: 'B' });

function unknown(
  key: string,
  targets: readonly CustomGame[],
  decision?: ImportDecision,
): ImportQuestion {
  const question: ImportQuestion = {
    key,
    kind: 'game-unknown',
    imported: aCustomGame({ id: toGameId('00000000-0000-4000-8000-0000000000f1'), name: key }),
    targets: targets.map((record) => ({ record, redetermines: 0 })),
    isNameTaken: false,
  };
  if (decision === undefined) {
    return question;
  }
  // Only a map to one of the targets or a new name is allowed.
  const isAllowed =
    decision.kind === 'create' ||
    (decision.kind === 'map' && targets.some((t) => t.id === decision.to));
  return isAllowed
    ? { ...question, answer: decision }
    : { ...question, answerProblem: 'option-unknown' as const };
}

// A tiny import: the second question offers A only while the first one is assigned to A.
function analyze(decisions: ImportDecisions): ImportAnalysis {
  const first = decisions.get('first');
  const isToA = first?.kind === 'map' && first.to === A.id;
  return {
    questions: [
      unknown('first', [A, B], first),
      unknown('second', isToA ? [A] : [B], decisions.get('second')),
    ],
    settled: [],
    isComplete: false,
  };
}

describe('B1 of I4-F answers are kept while their question stays the same', () => {
  it('a changed earlier answer asks a changed later question again', () => {
    let { answers } = settleAnswers(
      withAnswer(NO_ANSWERS, 'first', { kind: 'map', to: A.id }),
      analyze,
    );
    ({ answers } = settleAnswers(
      withAnswer(answers, 'second', { kind: 'create', name: 'Neu' }),
      analyze,
    ));
    expect([...answers.decisions.keys()]).toEqual(['first', 'second']);
    // Assigned to A again: the second question stays the same, its answer too.
    ({ answers } = settleAnswers(withAnswer(answers, 'first', { kind: 'map', to: A.id }), analyze));
    expect([...answers.decisions.keys()]).toEqual(['first', 'second']);
    // Assigned to B: the second question offers other targets and is asked again.
    ({ answers } = settleAnswers(withAnswer(answers, 'first', { kind: 'map', to: B.id }), analyze));
    expect([...answers.decisions.keys()]).toEqual(['first']);
    expect([...answers.again]).toEqual(['second']);
    ({ answers } = settleAnswers(
      withAnswer(answers, 'second', { kind: 'create', name: 'Neu' }),
      analyze,
    ));
    expect([...answers.again]).toEqual([]);
  });

  it('an answer that is not allowed is dropped and asked again', () => {
    const { answers } = settleAnswers(
      withAnswer(NO_ANSWERS, 'second', { kind: 'map', to: A.id }),
      analyze,
    );
    expect(answers.decisions.has('second')).toBe(false);
    expect(answers.again.has('second')).toBe(true);
  });

  it('the print leaves out the answer', () => {
    const question = unknown('first', [A, B]);
    expect(questionPrint({ ...question, answer: { kind: 'create', name: 'X' } })).toBe(
      questionPrint(question),
    );
  });
});
