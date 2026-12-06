import { aGroup, aPerson, aCustomGame } from '@tests/support/masterDataFakes';
import { aMatch } from '@tests/support/resultFakes';
import {
  ANNA,
  BEN,
  BUILT_IN_GAME_ID,
  CLARA,
  DUO,
  DUO_UNO,
  OLD_TABLE,
  QUIZ,
  SKYJO,
  SKYJO_PAD,
  SKYJO_TABLE,
  sampleUserData,
  TEST_CATALOG,
  UNO,
} from '@tests/support/exchangeFakes';
import { describe, expect, it } from 'vitest';
import { toGameId, toGroupId, toMatchId, toPersonId, type GroupId, type Match } from '@/core/model';
import {
  analyzeImport,
  checkImportConflicts,
  NO_DECISIONS,
  planImport,
  type ImportAnalysis,
  type ImportDecision,
  type ImportPlan,
  type ImportQuestion,
  type UserData,
} from './index';

const NOW = '2026-12-06T18:00:00.000Z';
const EMPTY: UserData = { persons: [], groups: [], games: [], matches: [] };

// The friends' device: their own Anna and Ben with other ids, their table, their Uno.
const F_ANNA = toPersonId('00000000-0000-4000-8000-0000000000f1');
const F_BEN = toPersonId('00000000-0000-4000-8000-0000000000f2');
const F_TABLE = toGroupId('00000000-0000-4000-8000-0000000000f3');
const F_UNO = toGameId('00000000-0000-4000-8000-0000000000f4');
const F_UNO_MATCH = toMatchId('00000000-0000-4000-8000-0000000000f5');
const F_CATAN_MATCH = toMatchId('00000000-0000-4000-8000-0000000000f6');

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
    matches: [
      aMatch({ id: F_UNO_MATCH, groupId: F_TABLE, gameId: F_UNO, winnerIds: [F_ANNA] }),
      aMatch({
        id: F_CATAN_MATCH,
        groupId: F_TABLE,
        gameId: BUILT_IN_GAME_ID,
        edition: 'base',
        winnerIds: [F_BEN],
        scores: { [F_ANNA]: 6, [F_BEN]: 10 },
        recordedAt: '2026-10-07T21:00:00.000Z',
      }),
    ],
  };
}

function analyze(
  file: UserData,
  local: UserData,
  decisions: Record<string, ImportDecision> = {},
): ImportAnalysis {
  return analyzeImport({ file, local, catalog: TEST_CATALOG }, new Map(Object.entries(decisions)));
}

function groupIds(): () => GroupId {
  let counter = 0;
  return () => {
    counter += 1;
    return toGroupId(`00000000-0000-4000-8000-0000000009${String(counter).padStart(2, '0')}`);
  };
}

function plan(
  file: UserData,
  local: UserData,
  decisions: Record<string, ImportDecision> = {},
): ImportPlan {
  const planned = planImport(
    { file, local, catalog: TEST_CATALOG },
    new Map(Object.entries(decisions)),
    { now: NOW, newGroupId: groupIds() },
  );
  if (!planned.ok) {
    throw new Error(planned.error);
  }
  return planned.value;
}

function merged(local: UserData, records: UserData): UserData {
  const put = <T extends { readonly id: string }>(a: readonly T[], b: readonly T[]): T[] => [
    ...a.filter((record) => !b.some((written) => written.id === record.id)),
    ...b,
  ];
  return {
    persons: put(local.persons, records.persons),
    groups: put(local.groups, records.groups),
    games: put(local.games, records.games),
    matches: put(local.matches, records.matches),
  };
}

function only<K extends ImportQuestion['kind']>(
  analysis: ImportAnalysis,
  kind: K,
): Extract<ImportQuestion, { kind: K }> {
  const found = analysis.questions.filter(
    (question): question is Extract<ImportQuestion, { kind: K }> => question.kind === kind,
  );
  expect(found).toHaveLength(1);
  const [question] = found;
  if (question === undefined) throw new Error(`a question ${kind}`);
  return question;
}

function changed(data: UserData, change: (data: UserData) => Partial<UserData>): UserData {
  return { ...data, ...change(data) };
}

function withMatch(data: UserData, id: string, change: Partial<Match>): UserData {
  return changed(data, ({ matches }) => ({
    matches: matches.map((match) => (match.id === id ? { ...match, ...change } : match)),
  }));
}

// The friends' file with Uno assigned to my Uno and their table to mine.
const FRIENDS_MAPPED = {
  [`game:${F_UNO}`]: { kind: 'map', to: UNO },
  [`group:${F_TABLE}`]: {
    kind: 'map',
    to: DUO,
    persons: new Map<string, string>([
      [F_ANNA, ANNA],
      [F_BEN, BEN],
    ]),
  },
} satisfies Record<string, ImportDecision>;

describe('US-EI-03 Import data', () => {
  it('AK-9: takes everything into empty data without asking, with its ids', () => {
    const file = sampleUserData();
    expect(analyze(file, EMPTY)).toEqual({ questions: [], isComplete: true });
    const { records, summary, hasChanges } = plan(file, EMPTY);
    expect(hasChanges).toBe(true);
    expect(records.persons.map((person) => person.id)).toEqual(file.persons.map((p) => p.id));
    expect(records.groups).toEqual(file.groups.map((group) => ({ ...group, updatedAt: NOW })));
    expect(records.matches).toEqual(file.matches.map((match) => ({ ...match, updatedAt: NOW })));
    expect(summary.matches).toEqual({ added: 4, updated: 0, skipped: 0, mapped: 0, unfit: 0 });
    expect(summary.persons).toEqual({ added: 4, updated: 0, skipped: 0, mapped: 0 });
  });

  it('AK-2: skips records that are already here without asking (K1)', () => {
    const local = sampleUserData();
    expect(analyze(sampleUserData(), local)).toEqual({ questions: [], isComplete: true });
    const { hasChanges, summary } = plan(sampleUserData(), local);
    expect(hasChanges).toBe(false);
    expect(summary.groups).toEqual({ added: 0, updated: 0, skipped: 3, mapped: 0 });
    expect(summary.matches.skipped).toBe(4);
  });

  it('AK-3: keeps every record here, also those the file does not name', () => {
    const local = sampleUserData();
    const file = friendsFile();
    const decisions = { ...FRIENDS_MAPPED, [`match:${F_UNO_MATCH}`]: { kind: 'both' } } as const;
    const after = merged(local, plan(file, local, decisions).records);
    for (const kind of ['persons', 'groups', 'games', 'matches'] as const) {
      expect(after[kind]).toEqual(expect.arrayContaining([...local[kind]]));
    }
  });

  it('R8: new records keep creation from the file, the change is the moment of the import', () => {
    const file = changed(sampleUserData(), ({ persons }) => ({
      persons: persons.map((person) => ({
        ...person,
        createdAt: '2026-01-01T10:00:00.000Z',
        updatedAt: '2026-02-01T10:00:00.000Z',
      })),
    }));
    const [person] = plan(file, EMPTY).records.persons;
    expect(person).toMatchObject({ createdAt: '2026-01-01T10:00:00.000Z', updatedAt: NOW });
  });

  it('R8: a moment of another device after the import becomes the moment of the import', () => {
    const file = withMatch(sampleUserData(), DUO_UNO, { recordedAt: '2027-01-01T10:00:00.000Z' });
    const match = plan(file, EMPTY).records.matches.find((m) => m.id === DUO_UNO);
    expect(match?.recordedAt).toBe(NOW);
  });

  it('R8, US-EI-05 AK-7: a moment of entry from the future still gives K1 when imported again', () => {
    const file = withMatch(sampleUserData(), DUO_UNO, { recordedAt: '2027-01-01T10:00:00.000Z' });
    const after = merged(EMPTY, plan(file, EMPTY).records);
    expect(analyze(file, after).questions).toEqual([]);
    expect(plan(file, after).hasChanges).toBe(false);
  });

  it('R8: "Importierte übernehmen" keeps when the match was entered here', () => {
    const local = sampleUserData();
    const file = withMatch(sampleUserData(), DUO_UNO, {
      notes: 'Sehr knapp',
      recordedAt: '2026-11-30T10:00:00.000Z',
    });
    expect(only(analyze(file, local), 'match-changed').differences).toEqual(['notes']);
    const [taken] = plan(file, local, { [`match:${DUO_UNO}`]: { kind: 'take' } }).records.matches;
    expect(taken?.recordedAt).toBe(local.matches.find((m) => m.id === DUO_UNO)?.recordedAt);
  });

  it('F5: an import without anything new changes nothing', () => {
    const local = sampleUserData();
    const file = changed(sampleUserData(), ({ persons }) => ({
      persons: persons.map((person) => ({ ...person, updatedAt: '2027-01-01T00:00:00.000Z' })),
    }));
    expect(plan(file, local).hasChanges).toBe(false);
  });
});

describe('US-EI-04 Resolve conflicts one by one', () => {
  it('AK-1: shows the fields of a changed record and offers to keep mine or take theirs', () => {
    const local = sampleUserData();
    const file = withMatch(sampleUserData(), DUO_UNO, { notes: 'Sehr knapp' });
    const question = only(analyze(file, local), 'match-changed');
    expect(question).toMatchObject({ key: `match:${DUO_UNO}`, differences: ['notes'] });
    expect(question.takeBlockedBy).toBeUndefined();
    expect(analyze(file, local).isComplete).toBe(false);

    const taken = plan(file, local, { [`match:${DUO_UNO}`]: { kind: 'take' } });
    expect(taken.records.matches).toEqual([
      expect.objectContaining({ id: DUO_UNO, notes: 'Sehr knapp', updatedAt: NOW }),
    ]);
    expect(taken.summary.matches).toMatchObject({ updated: 1, skipped: 3 });
    const kept = plan(file, local, { [`match:${DUO_UNO}`]: { kind: 'keep' } });
    expect(kept.hasChanges).toBe(false);
  });

  it('AK-1: a changed person keeps its archive status and creation here', () => {
    const local = changed(sampleUserData(), ({ persons }) => ({
      persons: persons.map((p) => (p.id === BEN ? { ...p, archived: true } : p)),
    }));
    const file = changed(sampleUserData(), ({ persons }) => ({
      persons: persons.map((p) =>
        p.id === BEN ? { ...p, name: 'Benjamin', createdAt: '2026-01-01T00:00:00.000Z' } : p,
      ),
    }));
    expect(only(analyze(file, local), 'person-changed').differences).toEqual(['name']);
    const { records } = plan(file, local, { [`person:${BEN}`]: { kind: 'take' } });
    expect(records.persons).toEqual([
      { ...aPerson({ id: BEN, name: 'Benjamin', archived: true }), updatedAt: NOW },
    ]);
  });

  it('AK-3: every conflict is its own question', () => {
    const local = sampleUserData();
    const file = withMatch(withMatch(sampleUserData(), DUO_UNO, { notes: 'a' }), SKYJO_PAD, {
      notes: 'b',
    });
    const analysis = analyze(file, local, { [`match:${DUO_UNO}`]: { kind: 'take' } });
    expect(analysis.questions.map((question) => question.key)).toEqual([
      `match:${DUO_UNO}`,
      `match:${SKYJO_PAD}`,
    ]);
    expect(analysis.isComplete).toBe(false);
  });

  it('AK-4: records that differ only in the archive status are identical; mine stays', () => {
    const local = sampleUserData();
    const file = changed(sampleUserData(), ({ persons, groups, games }) => ({
      persons: persons.map((p) => ({ ...p, archived: !p.archived })),
      groups: groups.map((g) => ({ ...g, archived: !g.archived })),
      games: games.map((g) => ({ ...g, archived: !g.archived })),
    }));
    expect(analyze(file, local)).toEqual({ questions: [], isComplete: true });
    expect(plan(file, local).hasChanges).toBe(false);
  });

  it('R7: the order of the winners does not count', () => {
    const local = withMatch(sampleUserData(), DUO_UNO, { winnerIds: [ANNA, BEN] });
    const file = withMatch(sampleUserData(), DUO_UNO, { winnerIds: [BEN, ANNA] });
    expect(analyze(file, local).questions).toEqual([]);
  });

  it('R7: the order of the rounds counts', () => {
    const local = sampleUserData();
    const pad = local.matches.find((match) => match.id === SKYJO_PAD);
    const file = withMatch(sampleUserData(), SKYJO_PAD, {
      rounds: [...(pad?.rounds ?? [])].reverse(),
    });
    expect(only(analyze(file, local), 'match-changed').differences).toEqual(['rounds']);
  });

  it('AK-2: offers both or skipping for a possible duplicate (K4)', () => {
    const local = sampleUserData();
    const file = friendsFile();
    const analysis = analyze(file, local, FRIENDS_MAPPED);
    const question = only(analysis, 'match-duplicate');
    expect(question.local.map((match) => match.id)).toEqual([DUO_UNO]);
    expect(question.imported).toMatchObject({ groupId: DUO, gameId: UNO, winnerIds: [ANNA] });

    const both = plan(file, local, {
      ...FRIENDS_MAPPED,
      [`match:${F_UNO_MATCH}`]: { kind: 'both' },
    });
    expect(both.summary.matches).toMatchObject({ added: 2, skipped: 0 });
    const skipped = plan(file, local, {
      ...FRIENDS_MAPPED,
      [`match:${F_UNO_MATCH}`]: { kind: 'skip' },
    });
    expect(skipped.summary.matches).toMatchObject({ added: 1, skipped: 1 });
    expect(skipped.records.matches.map((match) => match.id)).toEqual([F_CATAN_MATCH]);
  });

  it('AK-5: blocks taking a name another record has, keeping mine stays possible', () => {
    const local = sampleUserData();
    const file = changed(sampleUserData(), ({ persons }) => ({
      persons: persons.map((p) => (p.id === BEN ? { ...p, name: 'clara' } : p)),
    }));
    const question = only(analyze(file, local), 'person-changed');
    expect(question.takeBlockedBy).toBe('name-taken');
    expect(
      analyze(file, local, { [`person:${BEN}`]: { kind: 'take' } }).questions[0]?.answerProblem,
    ).toBe('option-blocked');
    expect(analyze(file, local, { [`person:${BEN}`]: { kind: 'keep' } }).isComplete).toBe(true);
  });

  it('AK-5: blocks taking a game whose rules my matches would break', () => {
    const local = sampleUserData();
    const file = changed(sampleUserData(), ({ games }) => ({
      games: games.map((g) => (g.id === SKYJO ? { ...g, scoring: 'highest-wins' as const } : g)),
    }));
    const question = only(analyze(file, local), 'game-changed');
    expect(question).toMatchObject({
      differences: ['scoring'],
      takeBlockedBy: 'local-matches-do-not-fit',
    });
  });

  it('AK-5: keeping my game leaves out the matches of the file that break its rules', () => {
    const local = changed(sampleUserData(), ({ games, matches }) => ({
      games: games.map((g) => (g.id === SKYJO ? { ...g, scoring: 'highest-wins' as const } : g)),
      matches: matches.filter((match) => match.id !== SKYJO_PAD),
    }));
    const file = sampleUserData();
    const question = only(analyze(file, local), 'game-changed');
    expect(question).toMatchObject({ unfitIfKept: 1 });
    expect(question.takeBlockedBy).toBeUndefined();
    const kept = plan(file, local, { [`game:${SKYJO}`]: { kind: 'keep' } });
    expect(kept.summary.matches).toMatchObject({ added: 0, unfit: 1, skipped: 4 });
    const taken = plan(file, local, { [`game:${SKYJO}`]: { kind: 'take' } });
    expect(taken.summary.matches).toMatchObject({ added: 1, unfit: 0 });
    expect(taken.records.games).toEqual([
      expect.objectContaining({ id: SKYJO, scoring: 'lowest-wins', updatedAt: NOW }),
    ]);
  });
});

describe('US-EI-05 Assign imported data to data here', () => {
  it('Architecture 8.4: asks games first, then tables, then matches', () => {
    const local = sampleUserData();
    const file = friendsFile();
    expect(analyze(file, local).questions.map((question) => question.kind)).toEqual([
      'game-unknown',
    ]);
    expect(
      analyze(file, local, { [`game:${F_UNO}`]: { kind: 'map', to: UNO } }).questions.map(
        (question) => question.kind,
      ),
    ).toEqual(['game-unknown', 'group-unknown']);
  });

  it('AK-1: offers the tables with as many members, whatever their binding, nothing preselected', () => {
    const local = sampleUserData();
    const file = friendsFile();
    const question = only(
      analyze(file, local, { [`game:${F_UNO}`]: { kind: 'map', to: UNO } }),
      'group-unknown',
    );
    expect(question.answer).toBeUndefined();
    expect(question.targets.map((target) => [target.record.id, target.blockedBy])).toEqual([
      [OLD_TABLE, undefined],
      [DUO, undefined],
      [SKYJO_TABLE, undefined],
    ]);
    expect(question.isNameTaken).toBe(false);
  });

  it('AK-2: every person of the table goes to a different member of the target', () => {
    const local = sampleUserData();
    const file = friendsFile();
    const decide = (persons: Map<string, string>): ImportQuestion | undefined =>
      analyze(file, local, {
        [`game:${F_UNO}`]: { kind: 'map', to: UNO },
        [`group:${F_TABLE}`]: { kind: 'map', to: DUO, persons },
      }).questions.find((question) => question.kind === 'group-unknown');
    expect(decide(new Map([[F_ANNA, ANNA]]))?.answerProblem).toBe('persons-invalid');
    expect(
      decide(
        new Map([
          [F_ANNA, ANNA],
          [F_BEN, ANNA],
        ]),
      )?.answerProblem,
    ).toBe('persons-invalid');
    expect(
      decide(
        new Map([
          [F_ANNA, ANNA],
          [F_BEN, CLARA],
        ]),
      )?.answerProblem,
    ).toBe('persons-invalid');
    expect(
      decide(
        new Map([
          [F_ANNA, BEN],
          [F_BEN, ANNA],
        ]),
      )?.answer,
    ).toBeDefined();
  });

  it('AK-2: a table is mapped, its matches go to my table with my persons', () => {
    const local = sampleUserData();
    const file = friendsFile();
    const decisions = { ...FRIENDS_MAPPED, [`match:${F_UNO_MATCH}`]: { kind: 'both' } } as const;
    const { records, summary } = plan(file, local, decisions);
    expect(records.persons).toEqual([]);
    expect(records.groups).toEqual([]);
    expect(records.games).toEqual([]);
    expect(records.matches).toEqual([
      expect.objectContaining({ id: F_UNO_MATCH, groupId: DUO, gameId: UNO, winnerIds: [ANNA] }),
      expect.objectContaining({
        id: F_CATAN_MATCH,
        groupId: DUO,
        gameId: BUILT_IN_GAME_ID,
        winnerIds: [BEN],
        scores: { [ANNA]: 6, [BEN]: 10 },
      }),
    ]);
    expect(summary).toMatchObject({
      persons: { mapped: 2 },
      groups: { mapped: 1 },
      games: { mapped: 1 },
    });
  });

  it('AK-3: a person outside a mapped table can be assigned or created', () => {
    const local = sampleUserData();
    const loner = toPersonId('00000000-0000-4000-8000-0000000000f7');
    const file: UserData = { ...EMPTY, persons: [aPerson({ id: loner, name: 'Ben' })] };
    const question = only(analyze(file, local), 'person-unknown');
    expect(question.isNameTaken).toBe(true);
    expect(question.targets.map((target) => target.record.name)).toEqual([
      'Anna',
      'Ben',
      'Clara',
      'David',
    ]);
    const answer = (decision: ImportDecision): ImportAnalysis =>
      analyze(file, local, { [`person:${loner}`]: decision });
    expect(answer({ kind: 'create', name: ' ben ' }).questions[0]?.answerProblem).toBe(
      'name-taken',
    );
    expect(answer({ kind: 'create', name: '  ' }).questions[0]?.answerProblem).toBe('name-empty');
    expect(answer({ kind: 'map', to: CLARA }).isComplete).toBe(true);
    expect(answer({ kind: 'map', to: loner }).questions[0]?.answerProblem).toBe('option-unknown');
    const created = plan(file, local, {
      [`person:${loner}`]: { kind: 'create', name: ' Ben B. ' },
    });
    expect(created.records.persons).toEqual([
      expect.objectContaining({ id: loner, name: 'Ben B.' }),
    ]);
  });

  it('AK-3: an unknown game without anything to assign to and with a free name is created', () => {
    const local = changed(sampleUserData(), () => ({ games: [], matches: [] }));
    const file = changed(sampleUserData(), ({ games }) => ({
      persons: [],
      groups: [],
      matches: [],
      games: games.map((game) => ({ ...game })),
    }));
    expect(analyze(file, { ...EMPTY, persons: local.persons })).toEqual({
      questions: [],
      isComplete: true,
    });
  });

  it('AK-3: an unknown game whose matches break the rules of a target cannot be assigned to it', () => {
    const local = sampleUserData();
    const scored = toGameId('00000000-0000-4000-8000-0000000000f8');
    const file = changed(friendsFile(), ({ games, matches }) => ({
      games: [...games, aCustomGame({ id: scored, name: 'Würfeln', scoring: 'highest-wins' })],
      matches: [
        ...matches,
        aMatch({
          id: toMatchId('00000000-0000-4000-8000-0000000000f9'),
          groupId: F_TABLE,
          gameId: scored,
          winnerIds: [F_ANNA],
          scores: { [F_ANNA]: 20, [F_BEN]: 3 },
        }),
      ],
    }));
    const question = analyze(file, local).questions.find((q) => q.key === `game:${scored}`);
    expect(
      question?.kind === 'game-unknown' && question.targets.map((t) => [t.record.id, t.blockedBy]),
    ).toEqual([
      [QUIZ, undefined],
      [SKYJO, 'matches-do-not-fit'],
      [UNO, 'matches-do-not-fit'],
    ]);
  });

  it('AK-4: nothing is remembered: the same file asks again', () => {
    const local = sampleUserData();
    const file = friendsFile();
    const decisions = { ...FRIENDS_MAPPED, [`match:${F_UNO_MATCH}`]: { kind: 'skip' } } as const;
    const after = merged(local, plan(file, local, decisions).records);
    expect(analyze(file, after).questions.map((question) => question.kind)).toEqual([
      'game-unknown',
    ]);
  });

  it('AK-5: Catan is recognised by its id', () => {
    const local = sampleUserData();
    const file = friendsFile();
    expect(analyze(file, local).questions.every((q) => q.imported.id !== BUILT_IN_GAME_ID)).toBe(
      true,
    );
    expect(
      plan(file, local, { ...FRIENDS_MAPPED, [`match:${F_UNO_MATCH}`]: { kind: 'skip' } }).records
        .games,
    ).toEqual([]);
  });

  it('AK-7, rule 8: the same file with the same assignment is identical, another one differs', () => {
    const local = sampleUserData();
    const file = friendsFile();
    const decisions = { ...FRIENDS_MAPPED, [`match:${F_UNO_MATCH}`]: { kind: 'both' } } as const;
    const after = merged(local, plan(file, local, decisions).records);
    expect(plan(file, after, FRIENDS_MAPPED).hasChanges).toBe(false);

    const swapped = {
      ...FRIENDS_MAPPED,
      [`group:${F_TABLE}`]: {
        kind: 'map',
        to: DUO,
        persons: new Map<string, string>([
          [F_ANNA, BEN],
          [F_BEN, ANNA],
        ]),
      },
    } satisfies Record<string, ImportDecision>;
    expect(
      analyze(file, after, swapped)
        .questions.filter((question) => question.kind === 'match-changed')
        .map((question) => question.key),
    ).toEqual([`match:${F_UNO_MATCH}`, `match:${F_CATAN_MATCH}`]);
  });
});

describe('F1 of I4-E: one assignment per person, ADR-036', () => {
  const OTHER = toGroupId('00000000-0000-4000-8000-0000000000e1');
  const F_CLARA = toPersonId('00000000-0000-4000-8000-0000000000e2');

  // The friends' table plus a second table of their Anna with their Clara.
  function twoTables(): UserData {
    const file = friendsFile();
    return {
      ...file,
      persons: [...file.persons, aPerson({ id: F_CLARA, name: 'Clara' })],
      groups: [
        ...file.groups,
        aGroup({
          id: OTHER,
          name: 'Zweierrunde',
          members: [
            { personId: F_ANNA, groupColor: 'red', catanColor: 'red' },
            { personId: F_CLARA, groupColor: 'blue', catanColor: 'blue' },
          ],
        }),
      ],
    };
  }

  it('a person assigned at one table is fixed at the next; tables without her are blocked', () => {
    const annaAndClara = aGroup({
      id: toGroupId('00000000-0000-4000-8000-0000000000e5'),
      name: 'Anna & Clara',
      members: [
        { personId: ANNA, groupColor: 'red', catanColor: 'red' },
        { personId: CLARA, groupColor: 'blue', catanColor: 'blue' },
      ],
    });
    const local = changed(sampleUserData(), ({ groups }) => ({
      groups: [...groups, annaAndClara],
    }));
    const question = analyze(twoTables(), local, FRIENDS_MAPPED).questions.find(
      (q) => q.key === `group:${OTHER}`,
    );
    if (question?.kind !== 'group-unknown') throw new Error('a table question');
    expect(question.targets.map((target) => [target.record.id, target.blockedBy])).toEqual([
      [OLD_TABLE, 'person-elsewhere'],
      [DUO, 'persons-taken'],
      [annaAndClara.id, undefined],
      [SKYJO_TABLE, 'person-elsewhere'],
    ]);
    const target = question.targets.find((choice) => choice.record.id === annaAndClara.id);
    expect(target?.members.map((member) => [member.person.id, member.fixedTo])).toEqual([
      [F_ANNA, ANNA],
      [F_CLARA, undefined],
    ]);
    expect(target?.members[1]?.choices).toEqual([
      { record: ANNA, blockedBy: 'person-taken' },
      { record: CLARA },
    ]);
    const decided = analyze(twoTables(), local, {
      ...FRIENDS_MAPPED,
      [`group:${OTHER}`]: {
        kind: 'map',
        to: annaAndClara.id,
        persons: new Map([[F_CLARA, CLARA]]),
      },
      [`match:${F_UNO_MATCH}`]: { kind: 'skip' },
    });
    expect(decided.isComplete).toBe(true);
  });

  it('a table whose free members are all taken is blocked', () => {
    const local = sampleUserData();
    const file = twoTables();
    const fixedAnna = changed(file, ({ groups }) => ({
      groups: groups.map((group) =>
        group.id === OTHER
          ? {
              ...group,
              members: group.members.map((m) =>
                m.personId === F_ANNA ? { ...m, personId: F_BEN } : m,
              ),
            }
          : group,
      ),
    }));
    const question = analyze(fixedAnna, local, FRIENDS_MAPPED).questions.find(
      (q) => q.key === `group:${OTHER}`,
    );
    if (question?.kind !== 'group-unknown') throw new Error('a table question');
    expect(question.targets.find((t) => t.record.id === DUO)?.blockedBy).toBe('persons-taken');
  });

  it('a person known here stays this person', () => {
    const local = sampleUserData();
    const file = changed(friendsFile(), ({ persons, groups, matches }) => ({
      persons: [aPerson({ id: ANNA, name: 'Anna' }), ...persons.filter((p) => p.id !== F_ANNA)],
      groups: groups.map((g) => ({
        ...g,
        members: g.members.map((m) => (m.personId === F_ANNA ? { ...m, personId: ANNA } : m)),
      })),
      matches: matches.map((m) => ({
        ...m,
        winnerIds: m.winnerIds.map((id) => (id === F_ANNA ? ANNA : id)),
        ...(m.scores === undefined ? {} : { scores: { [ANNA]: 6, [F_BEN]: 10 } }),
      })),
    }));
    const question = analyze(file, local, {
      [`game:${F_UNO}`]: { kind: 'map', to: UNO },
    }).questions.find((q) => q.kind === 'group-unknown');
    if (question?.kind !== 'group-unknown') throw new Error('a table question');
    expect(question.targets.map((target) => [target.record.id, target.blockedBy])).toEqual([
      [OLD_TABLE, 'person-elsewhere'],
      [DUO, undefined],
      [SKYJO_TABLE, 'person-elsewhere'],
    ]);
  });

  it('ADR-036: a new table with assigned persons gets a new id, one with new persons keeps it', () => {
    const local = sampleUserData();
    const file = friendsFile();
    const create = {
      [`game:${F_UNO}`]: { kind: 'map', to: UNO },
      [`group:${F_TABLE}`]: { kind: 'create', name: 'Freitagsrunde' },
      [`person:${F_ANNA}`]: { kind: 'map', to: ANNA },
      [`person:${F_BEN}`]: { kind: 'create', name: 'Ben F.' },
    } satisfies Record<string, ImportDecision>;
    const { records } = plan(file, local, create);
    const [group] = records.groups;
    expect(group?.id).toBe(toGroupId('00000000-0000-4000-8000-000000000901'));
    expect(group?.members.map((m) => m.personId)).toEqual([ANNA, F_BEN]);
    expect(records.matches.every((match) => match.groupId === group?.id)).toBe(true);

    const allNew = plan(file, local, {
      ...create,
      [`person:${F_ANNA}`]: { kind: 'create', name: 'Anna F.' },
    });
    expect(allNew.records.groups.map((g) => g.id)).toEqual([F_TABLE]);
  });

  it('ADR-036: a table here with the same id but other persons rejects the file', () => {
    const local = sampleUserData();
    const file = changed(sampleUserData(), ({ groups }) => ({
      groups: groups.map((g) =>
        g.id === DUO
          ? {
              ...g,
              members: g.members.map((m) => (m.personId === BEN ? { ...m, personId: CLARA } : m)),
            }
          : g,
      ),
    }));
    expect(checkImportConflicts(file, local)).toEqual({ ok: false, error: 'file-conflicts' });
    expect(checkImportConflicts(sampleUserData(), local)).toEqual({ ok: true, value: undefined });
  });
});

describe('F2 of I4-E: the binding does not limit assigning a table', () => {
  it('a table bound to Skyjo takes Catan matches of the file (E-48)', () => {
    const local = sampleUserData();
    const file = friendsFile();
    const decisions = {
      [`game:${F_UNO}`]: { kind: 'map', to: UNO },
      [`group:${F_TABLE}`]: {
        kind: 'map',
        to: SKYJO_TABLE,
        persons: new Map<string, string>([
          [F_ANNA, BEN],
          [F_BEN, CLARA],
        ]),
      },
    } satisfies Record<string, ImportDecision>;
    const { records } = plan(file, local, decisions);
    expect(records.matches.map((match) => [match.groupId, match.gameId])).toEqual([
      [SKYJO_TABLE, UNO],
      [SKYJO_TABLE, BUILT_IN_GAME_ID],
    ]);
  });
});

describe('Decisions', () => {
  it('an unknown option or an option of another kind is no answer', () => {
    const local = sampleUserData();
    const file = withMatch(sampleUserData(), DUO_UNO, { notes: 'x' });
    expect(
      analyze(file, local, { [`match:${DUO_UNO}`]: { kind: 'both' } }).questions[0]?.answerProblem,
    ).toBe('option-unknown');
  });

  it('planning without all answers is refused', () => {
    expect(
      planImport(
        { file: friendsFile(), local: sampleUserData(), catalog: TEST_CATALOG },
        NO_DECISIONS,
        {
          now: NOW,
          newGroupId: groupIds(),
        },
      ),
    ).toEqual({ ok: false, error: 'decisions-incomplete' });
  });

  it('a name chosen earlier in the same import is taken for later ones', () => {
    const local = sampleUserData();
    const first = toPersonId('00000000-0000-4000-8000-0000000000e3');
    const second = toPersonId('00000000-0000-4000-8000-0000000000e4');
    const file: UserData = {
      ...EMPTY,
      persons: [aPerson({ id: first, name: 'Anna' }), aPerson({ id: second, name: 'Ben' })],
    };
    const analysis = analyze(file, local, {
      [`person:${first}`]: { kind: 'create', name: 'Neu' },
      [`person:${second}`]: { kind: 'create', name: 'neu' },
    });
    expect(analysis.questions.map((q) => q.answerProblem)).toEqual([undefined, 'name-taken']);
  });
});
