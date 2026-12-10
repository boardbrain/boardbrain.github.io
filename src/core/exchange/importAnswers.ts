import type {
  ImportAnalysis,
  ImportDecision,
  ImportDecisions,
  ImportQuestion,
} from './importAnalysis';

/**
 * The answers given so far while the questions are asked (B1 of I4-F): the decisions, the shape of
 * each question when it was answered, and the questions asked again because an earlier answer
 * changed them ("Neu gefragt"). Held only in memory (US-EI-05 AK-4).
 */
export type ImportAnswers = {
  readonly decisions: ImportDecisions;
  /** The print of each question as it was when answered. */
  readonly prints: ReadonlyMap<string, string>;
  /** Keys of questions whose answer was dropped; cleared when answered again. */
  readonly again: ReadonlySet<string>;
};

/**
 * No answers yet.
 */
export const NO_ANSWERS: ImportAnswers = {
  decisions: new Map(),
  prints: new Map(),
  again: new Set(),
};

// Parts of a question that depend on answers of the same step (who took a person or a match) do
// not change what is asked; leaving them out keeps answers that are still valid.
const SIBLING_BLOCKS = new Set(['person-taken', 'match-taken']);

/**
 * What a question asks: its record and every option with its rule, without the answer and without
 * blocks that only come from answers to its neighbours (B1 of I4-F). Equal prints mean the same
 * question.
 */
export function questionPrint(question: ImportQuestion): string {
  return JSON.stringify(question, (key, value: unknown) => {
    if (key === 'answer' || key === 'answerProblem' || key === 'takenBy') {
      return undefined;
    }
    if (key === 'blockedBy' && typeof value === 'string' && SIBLING_BLOCKS.has(value)) {
      return undefined;
    }
    return value;
  });
}

/**
 * Brings the answers in line with the questions after a change (B1 of I4-F, Architecture 8.4):
 * an answer is kept only while its question asks the same and the answer is still allowed;
 * otherwise it is dropped and the question is asked again. Repeats until nothing changes, because
 * dropping one answer can change later questions.
 */
export function settleAnswers(
  answers: ImportAnswers,
  analyze: (decisions: ImportDecisions) => ImportAnalysis,
): { readonly answers: ImportAnswers; readonly analysis: ImportAnalysis } {
  const decisions = new Map(answers.decisions);
  const prints = new Map(answers.prints);
  const again = new Set(answers.again);
  for (;;) {
    const analysis = analyze(decisions);
    let isDropped = false;
    for (const question of analysis.questions) {
      if (!decisions.has(question.key)) {
        continue;
      }
      const print = questionPrint(question);
      const before = prints.get(question.key);
      if (question.answerProblem !== undefined || (before !== undefined && before !== print)) {
        decisions.delete(question.key);
        prints.delete(question.key);
        again.add(question.key);
        isDropped = true;
        break;
      }
      prints.set(question.key, print);
      again.delete(question.key);
    }
    if (!isDropped) {
      return { answers: { decisions, prints, again }, analysis };
    }
  }
}

/**
 * The answers with one more decision; the question is no longer asked again.
 */
export function withAnswer(
  answers: ImportAnswers,
  key: string,
  decision: ImportDecision,
): ImportAnswers {
  const decisions = new Map(answers.decisions);
  decisions.set(key, decision);
  const prints = new Map(answers.prints);
  prints.delete(key);
  const again = new Set(answers.again);
  again.delete(key);
  return { decisions, prints, again };
}
