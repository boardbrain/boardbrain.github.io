import { aGroup, aPerson, aCustomGame } from '@tests/support/masterDataFakes';
import { aMatch } from '@tests/support/resultFakes';
import {
  ANNA,
  BEN,
  BUILT_IN_GAME_ID,
  CLARA,
  DUO,
  DUO_CATAN,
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
import {
  parseLocalDate,
  parseLocalTime,
  sortByName,
  toGameId,
  toGroupId,
  toMatchId,
  toPersonId,
  type GameId,
  type Group,
  type GroupId,
  type Match,
} from '@/core/model';
import {
  analyzeImport,
  checkImportConflicts,
  NO_DECISIONS,
  planImport,
  type Choice,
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

const FRIENDS_CATAN_TIME = (() => {
  const parsed = parseLocalTime('20:00');
  if (!parsed.ok) throw new Error('a time');
  return parsed.value;
})();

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
        // A day after my Catan of 19:30 and far from it: not a possible duplicate (K4).
        time: FRIENDS_CATAN_TIME,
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

function gameIds(): () => GameId {
  let counter = 0;
  return () => {
    counter += 1;
    return toGameId(`00000000-0000-4000-8000-0000000006${String(counter).padStart(2, '0')}`);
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
    { now: NOW, newGroupId: groupIds(), newGameId: gameIds() },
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
    expect(analyze(file, EMPTY)).toEqual({ questions: [], settled: [], isComplete: true });
    const { records, summary, hasChanges } = plan(file, EMPTY);
    expect(hasChanges).toBe(true);
    expect(records.persons.map((person) => person.id)).toEqual(file.persons.map((p) => p.id));
    expect(records.groups).toEqual(file.groups.map((group) => ({ ...group, updatedAt: NOW })));
    expect(records.matches).toEqual(file.matches.map((match) => ({ ...match, updatedAt: NOW })));
    expect(summary.matches).toEqual({
      added: 4,
      updated: 0,
      skipped: 0,
      mapped: 0,
      redetermined: 0,
    });
    expect(summary.persons).toEqual({ added: 4, updated: 0, skipped: 0, mapped: 0 });
  });

  it('AK-2: skips records that are already here without asking (K1)', () => {
    const local = sampleUserData();
    expect(analyze(sampleUserData(), local)).toEqual({
      questions: [],
      settled: [],
      isComplete: true,
    });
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

  it('PO 08.12.2026: the colours of a table stay mine and never count as a difference', () => {
    const recoloured = (binding: Group['binding']): UserData =>
      changed(sampleUserData(), ({ groups }) => ({
        groups: groups.map((group) =>
          group.id === DUO
            ? {
                ...group,
                binding,
                members: [
                  { personId: ANNA, groupColor: 'green' },
                  { personId: BEN, groupColor: 'teal' },
                ],
              }
            : group,
        ),
      }));
    const local = sampleUserData();
    // Only other colours: nothing to ask, nothing changes.
    const onlyColours = changed(recoloured({ kind: 'global' }), ({ groups }) => ({
      groups: groups.map((group) =>
        group.id === DUO
          ? {
              ...group,
              members: [
                { personId: ANNA, groupColor: 'green', catanColor: 'white' },
                { personId: BEN, groupColor: 'teal', catanColor: 'orange' },
              ],
            }
          : group,
      ),
    }));
    expect(analyze(onlyColours, local).questions).toEqual([]);
    expect(plan(onlyColours, local).hasChanges).toBe(false);
    // Bound to Uno there: asked for the binding only; taken, my colours stay without Catan.
    const bound = recoloured({ kind: 'game', gameId: UNO });
    expect(only(analyze(bound, local), 'group-changed').differences).toEqual(['binding']);
    const [taken] = plan(bound, local, { [`group:${DUO}`]: { kind: 'take' } }).records.groups;
    expect(taken?.binding).toEqual({ kind: 'game', gameId: UNO });
    expect(taken?.members).toEqual([
      { personId: ANNA, groupColor: 'red' },
      { personId: BEN, groupColor: 'blue' },
    ]);
  });

  it('AK-8: my game in the file may be another game; only its matches new here go there', () => {
    const NEW_UNO = toMatchId('00000000-0000-4000-8000-0000000000e1');
    const local = sampleUserData();
    // Uno there is "Uno Flip" with points; the match of mine got a note, one match is new.
    const file = changed(withMatch(sampleUserData(), DUO_UNO, { notes: 'Revanche' }), (data) => ({
      games: data.games.map((game) =>
        game.id === UNO ? { ...game, name: 'Uno Flip', scoring: 'highest-wins' as const } : game,
      ),
      matches: [
        ...data.matches,
        aMatch({
          id: NEW_UNO,
          groupId: DUO,
          gameId: UNO,
          winnerIds: [BEN],
          scores: { [ANNA]: 3, [BEN]: 9 },
        }),
      ],
    }));
    const question = only(analyze(file, local), 'game-changed');
    expect(question.targets.map((choice) => choice.record.id)).not.toContain(UNO);
    expect(question.isNameTaken).toBe(false);
    // Mine stays "Uno"; the name of mine is taken for the new game.
    expect(
      analyze(file, local, { [`game:${UNO}`]: { kind: 'create', name: 'uno' } }).questions[0]
        ?.answerProblem,
    ).toBe('name-taken');

    const created = { [`game:${UNO}`]: { kind: 'create', name: 'Uno Flip' } } as const;
    const asked = analyze(file, local, created);
    // My match stays at my Uno: only the note differs, not the game.
    expect(only(asked, 'match-changed').differences).toEqual(['notes']);
    const planned = plan(file, local, { ...created, [`match:${DUO_UNO}`]: { kind: 'take' } });
    const [flip] = planned.records.games;
    expect(flip).toMatchObject({ name: 'Uno Flip', scoring: 'highest-wins' });
    expect(flip?.id).not.toBe(UNO);
    expect(planned.records.matches.find((match) => match.id === NEW_UNO)?.gameId).toBe(flip?.id);
    expect(planned.records.matches.find((match) => match.id === DUO_UNO)?.gameId).toBe(UNO);
    expect(planned.summary.games.added).toBe(1);

    // Or one of my other games, as with an unknown game.
    const mapped = plan(file, local, {
      [`game:${UNO}`]: { kind: 'map', to: SKYJO },
      [`match:${DUO_UNO}`]: { kind: 'keep' },
    });
    expect(mapped.records.games).toEqual([]);
    expect(mapped.records.matches.map((match) => [match.id, match.gameId])).toEqual([
      [NEW_UNO, SKYJO],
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
    expect(analyze(file, local)).toEqual({ questions: [], settled: [], isComplete: true });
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
    expect(question.local.map((choice) => choice.record.id)).toEqual([DUO_UNO]);
    expect(question.imported).toMatchObject({ groupId: DUO, gameId: UNO, winnerIds: [ANNA] });

    const both = plan(file, local, {
      ...FRIENDS_MAPPED,
      [`match:${F_UNO_MATCH}`]: { kind: 'both' },
    });
    expect(both.summary.matches).toMatchObject({ added: 2, skipped: 0 });
    const skipped = plan(file, local, {
      ...FRIENDS_MAPPED,
      [`match:${F_UNO_MATCH}`]: { kind: 'skip', with: DUO_UNO },
    });
    expect(skipped.summary.matches).toMatchObject({ added: 1, skipped: 1 });
    expect(skipped.records.matches.map((match) => match.id)).toEqual([F_CATAN_MATCH]);
  });

  it('AK-2: asks across midnight, the day before or after only where it may be the same', () => {
    const local = sampleUserData();
    const onDay = (date: string, time?: string): UserData => {
      const day = parseLocalDate(date);
      const at = time === undefined ? undefined : parseLocalTime(time);
      if (!day.ok || (at !== undefined && !at.ok)) throw new Error(date);
      const file = friendsFile();
      return {
        ...file,
        matches: file.matches.map((match) =>
          match.id === F_UNO_MATCH
            ? { ...match, date: day.value, ...(at === undefined ? {} : { time: at.value }) }
            : match,
        ),
      };
    };
    const asked = (file: UserData): boolean =>
      analyze(file, local, FRIENDS_MAPPED).questions.some((q) => q.kind === 'match-duplicate');
    // Mine is on 7 October without a time: entered by hand after midnight, the evening before.
    expect(asked(onDay('2026-10-06', '23:30'))).toBe(true);
    expect(asked(onDay('2026-10-06'))).toBe(true);
    // The file's match is the later one and has a time: it began after midnight, mine did not.
    expect(asked(onDay('2026-10-08', '00:10'))).toBe(false);
    expect(asked(onDay('2026-10-08'))).toBe(true);
    expect(asked(onDay('2026-10-09'))).toBe(false);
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
});

describe('E-82, K-38 a changed game: each setting mine or theirs, like editing a game', () => {
  const NEW_SKYJO = toMatchId('00000000-0000-4000-8000-0000000000e9');

  // The friends turned Skyjo to "Meiste gewinnen" and renamed it; their Skyjo results follow.
  function turnedSkyjo(): UserData {
    return changed(sampleUserData(), ({ games, matches }) => ({
      games: games.map((g) =>
        g.id === SKYJO ? { ...g, name: 'Skyjo!', scoring: 'highest-wins' as const } : g,
      ),
      matches: [
        ...matches.map((m) => (m.id === SKYJO_PAD ? { ...m, winnerIds: [BEN] } : m)),
        aMatch({
          id: NEW_SKYJO,
          groupId: SKYJO_TABLE,
          gameId: SKYJO,
          winnerIds: [BEN],
          scores: { [BEN]: 30, [CLARA]: 12 },
        }),
      ],
    }));
  }

  it('AK-1: asks for every differing setting with the matches that get other winners', () => {
    const question = only(analyze(turnedSkyjo(), sampleUserData()), 'game-changed');
    expect(question.differences).toEqual(['name', 'scoring']);
    expect(question.settings).toEqual([
      { setting: 'name', keepRedetermines: 0, takeRedetermines: 0 },
      { setting: 'scoring', keepRedetermines: 2, takeRedetermines: 1 },
    ]);
    expect(question.answer).toBeUndefined();
  });

  it('keeping my direction: the matches of the file get the winners of their points here', () => {
    const local = sampleUserData();
    const decisions = {
      [`game:${SKYJO}`]: { kind: 'settings', name: 'take', scoring: 'keep' },
    } as const;
    expect(analyze(turnedSkyjo(), local, decisions).questions).toHaveLength(1);
    const { records, summary } = plan(turnedSkyjo(), local, decisions);
    expect(records.games).toEqual([
      { ...aCustomGame({ id: SKYJO, name: 'Skyjo!', scoring: 'lowest-wins' }), updatedAt: NOW },
    ]);
    // Clara has the fewest points: she won in my Skyjo.
    expect(records.matches).toEqual([
      expect.objectContaining({ id: NEW_SKYJO, winnerIds: [CLARA], updatedAt: NOW }),
    ]);
    expect(summary.matches).toMatchObject({ added: 1, skipped: 4, redetermined: 0 });
  });

  it('taking their direction: my matches get the winners of their points (K-38)', () => {
    const local = sampleUserData();
    const decisions = {
      [`game:${SKYJO}`]: { kind: 'settings', name: 'keep', scoring: 'take' },
    } as const;
    const { records, summary } = plan(turnedSkyjo(), local, decisions);
    expect(records.games).toEqual([
      { ...aCustomGame({ id: SKYJO, name: 'Skyjo', scoring: 'highest-wins' }), updatedAt: NOW },
    ]);
    expect(records.matches).toEqual([
      expect.objectContaining({ id: NEW_SKYJO, winnerIds: [BEN] }),
      expect.objectContaining({ id: SKYJO_PAD, winnerIds: [BEN], updatedAt: NOW }),
    ]);
    expect(summary.matches).toMatchObject({ added: 1, redetermined: 1, skipped: 4 });
  });

  it('F5: the same file with the same answers changes nothing the second time', () => {
    const local = sampleUserData();
    const game = `game:${SKYJO}`;
    for (const scoring of ['keep', 'take'] as const) {
      const first = { [game]: { kind: 'settings', name: 'keep', scoring } } as const;
      const after = merged(local, plan(turnedSkyjo(), local, first).records);
      // A direction taken the first time is no longer asked.
      const again = {
        [game]: { kind: 'settings', name: 'keep', ...(scoring === 'keep' ? { scoring } : {}) },
      } as const;
      expect(analyze(turnedSkyjo(), after, again).isComplete).toBe(true);
      expect(plan(turnedSkyjo(), after, again).hasChanges).toBe(false);
    }
  });

  it('AK-5: "mine" without points is blocked while matches of the file have points; theirs is not', () => {
    const local = sampleUserData();
    const file = changed(sampleUserData(), ({ games, matches }) => ({
      games: games.map((g) => (g.id === UNO ? { ...g, scoring: 'highest-wins' as const } : g)),
      matches: [
        ...matches,
        aMatch({
          id: toMatchId('00000000-0000-4000-8000-0000000000ea'),
          gameId: UNO,
          winnerIds: [BEN],
          scores: { [ANNA]: 2, [BEN]: 9 },
        }),
      ],
    }));
    const question = only(analyze(file, local), 'game-changed');
    expect(question.settings).toEqual([
      {
        setting: 'scoring',
        keepBlockedBy: 'matches-do-not-fit',
        keepRedetermines: 0,
        takeRedetermines: 0,
      },
    ]);
    const answer = (scoring: 'keep' | 'take'): ImportAnalysis =>
      analyze(file, local, { [`game:${UNO}`]: { kind: 'settings', scoring } });
    expect(answer('keep').questions[0]?.answerProblem).toBe('option-blocked');
    expect(answer('take').isComplete).toBe(true);
    // My Uno results without points fit Uno with points.
    expect(
      plan(file, local, { [`game:${UNO}`]: { kind: 'settings', scoring: 'take' } }).records.games,
    ).toEqual([expect.objectContaining({ id: UNO, scoring: 'highest-wins' })]);
  });

  it('AK-5: "theirs" without points is blocked while my matches have points; mine is not', () => {
    const local = sampleUserData();
    // Their Skyjo has no points, and they have no Skyjo results.
    const file = changed(sampleUserData(), ({ games, matches }) => ({
      games: games.map((g) => (g.id === SKYJO ? aCustomGame({ id: SKYJO, name: 'Skyjo' }) : g)),
      matches: matches.filter((m) => m.id !== SKYJO_PAD),
    }));
    const question = only(analyze(file, local), 'game-changed');
    expect(question.settings).toEqual([
      {
        setting: 'scoring',
        takeBlockedBy: 'local-matches-do-not-fit',
        keepRedetermines: 0,
        takeRedetermines: 0,
      },
    ]);
  });

  it('AK-5: taking a name another game has is blocked', () => {
    const local = sampleUserData();
    const file = changed(sampleUserData(), ({ games }) => ({
      games: games.map((g) => (g.id === SKYJO ? { ...g, name: 'uno' } : g)),
    }));
    expect(only(analyze(file, local), 'game-changed').settings).toEqual([
      { setting: 'name', takeBlockedBy: 'name-taken', keepRedetermines: 0, takeRedetermines: 0 },
    ]);
  });

  it('needs a choice for every differing setting and only for those', () => {
    const local = sampleUserData();
    const answer = (decision: ImportDecision): ImportQuestion | undefined =>
      analyze(turnedSkyjo(), local, { [`game:${SKYJO}`]: decision }).questions[0];
    expect(answer({ kind: 'settings', name: 'keep' })?.answerProblem).toBe('choice-missing');
    expect(answer({ kind: 'keep' })?.answerProblem).toBe('option-unknown');
    const nameOnly = changed(sampleUserData(), ({ games }) => ({
      games: games.map((g) => (g.id === UNO ? { ...g, name: 'Uno!' } : g)),
    }));
    expect(
      analyze(nameOnly, local, {
        [`game:${UNO}`]: { kind: 'settings', name: 'take', scoring: 'keep' },
      }).questions[0]?.answerProblem,
    ).toBe('option-unknown');
  });

  it('an unknown game is assigned with the settings chosen for a changed game, asked first', () => {
    const local = sampleUserData();
    const ass = toGameId('00000000-0000-4000-8000-0000000000eb');
    const file = changed(turnedSkyjo(), ({ games, matches }) => ({
      games: [...games, aCustomGame({ id: ass, name: 'Ass', scoring: 'highest-wins' })],
      matches: [
        ...matches,
        aMatch({
          id: toMatchId('00000000-0000-4000-8000-0000000000ec'),
          groupId: SKYJO_TABLE,
          gameId: ass,
          winnerIds: [BEN],
          scores: { [BEN]: 30, [CLARA]: 12 },
        }),
      ],
    }));
    const skyjoTarget = (decisions: Record<string, ImportDecision>): unknown => {
      const question = analyze(file, local, decisions).questions.find(
        (q) => q.key === `game:${ass}`,
      );
      return question?.kind === 'game-unknown'
        ? question.targets.find((target) => target.record.id === SKYJO)?.redetermines
        : undefined;
    };
    expect(analyze(file, local).questions.map((q) => q.key)).toEqual([
      `game:${SKYJO}`,
      `game:${ass}`,
    ]);
    expect(skyjoTarget({})).toBe(1);
    const taken = {
      [`game:${SKYJO}`]: { kind: 'settings', name: 'keep', scoring: 'take' },
    } as const;
    expect(skyjoTarget(taken)).toBe(0);
    const { records } = plan(file, local, {
      ...taken,
      [`game:${ass}`]: { kind: 'map', to: SKYJO },
    });
    expect(records.matches).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          gameId: SKYJO,
          winnerIds: [BEN],
          scores: { [BEN]: 30, [CLARA]: 12 },
        }),
      ]),
    );
  });

  it('keeping every setting changes nothing', () => {
    const local = sampleUserData();
    const decisions = {
      [`game:${SKYJO}`]: { kind: 'settings', name: 'keep', scoring: 'keep' },
    } as const;
    const { records, summary } = plan(turnedSkyjo(), local, decisions);
    expect(records.games).toEqual([]);
    expect(summary.games).toMatchObject({ skipped: 3, updated: 0 });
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
    const { records, summary, mapped } = plan(file, local, decisions);
    expect(records.persons).toEqual([]);
    expect(records.groups).toEqual([]);
    expect(records.games).toEqual([]);
    // US-EI-06 AK-3: the history names them with their names in the file.
    expect(mapped).toEqual({
      persons: [
        { to: ANNA, name: 'Anna' },
        { to: BEN, name: 'Ben' },
      ],
      groups: [{ to: DUO, name: 'Freitagsrunde' }],
      games: [{ to: UNO, name: 'Uno' }],
    });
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
    // F1 of I4-F: created without a question, and shown so.
    expect(analyze(file, { ...EMPTY, persons: local.persons })).toEqual({
      questions: [],
      settled: sortByName(file.games).map((record) => ({ kind: 'game', record })),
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
      question?.kind === 'game-unknown' &&
        question.targets.map((t) => [t.record.id, t.blockedBy, t.redetermines]),
    ).toEqual([
      [QUIZ, undefined, 0],
      // K-38: assigned to Skyjo, the fewest points win: their Ben.
      [SKYJO, undefined, 1],
      [UNO, 'matches-do-not-fit', 0],
    ]);
    const { records } = plan(file, local, {
      ...FRIENDS_MAPPED,
      [`game:${scored}`]: { kind: 'map', to: SKYJO },
      [`match:${F_UNO_MATCH}`]: { kind: 'skip', with: DUO_UNO },
    });
    expect(records.matches).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          gameId: SKYJO,
          winnerIds: [BEN],
          scores: { [ANNA]: 20, [BEN]: 3 },
        }),
      ]),
    );
  });

  it('AK-4: nothing is remembered: the same file asks again', () => {
    const local = sampleUserData();
    const file = friendsFile();
    const decisions = {
      ...FRIENDS_MAPPED,
      [`match:${F_UNO_MATCH}`]: { kind: 'skip', with: DUO_UNO },
    } as const;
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
      plan(file, local, {
        ...FRIENDS_MAPPED,
        [`match:${F_UNO_MATCH}`]: { kind: 'skip', with: DUO_UNO },
      }).records.games,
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
      // B6 of I4-F: taken by Anna of the file.
      { record: ANNA, blockedBy: 'person-taken', takenBy: F_ANNA },
      { record: CLARA },
    ]);
    const decided = analyze(twoTables(), local, {
      ...FRIENDS_MAPPED,
      [`group:${OTHER}`]: {
        kind: 'map',
        to: annaAndClara.id,
        persons: new Map([[F_CLARA, CLARA]]),
      },
      [`match:${F_UNO_MATCH}`]: { kind: 'skip', with: DUO_UNO },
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
          newGameId: gameIds(),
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

describe('E-84 a game without points takes the points of the file only when asked', () => {
  const DICE = toGameId('00000000-0000-4000-8000-0000000000e7');
  const F_DICE = toGameId('00000000-0000-4000-8000-0000000000f7');
  const F_DICE_MATCH = toMatchId('00000000-0000-4000-8000-0000000000f8');
  const DICE_MATCH = toMatchId('00000000-0000-4000-8000-0000000000e8');
  const local = changed(sampleUserData(), ({ games, matches }) => ({
    games: [...games, aCustomGame({ id: DICE, name: 'Würfeln' })],
    matches: [...matches, aMatch({ id: DICE_MATCH, groupId: DUO, gameId: DICE, winnerIds: [BEN] })],
  }));
  const file = changed(friendsFile(), ({ games, matches }) => ({
    games: [...games, aCustomGame({ id: F_DICE, name: 'Würfeln', scoring: 'highest-wins' })],
    matches: [
      ...matches,
      aMatch({
        id: F_DICE_MATCH,
        groupId: F_TABLE,
        gameId: F_DICE,
        winnerIds: [F_ANNA],
        scores: { [F_ANNA]: 20, [F_BEN]: 3 },
      }),
    ],
  }));
  const question = (
    decisions: Record<string, ImportDecision> = {},
  ): Extract<ImportQuestion, { kind: 'game-unknown' }> => {
    const found = analyze(file, local, decisions).questions.find((q) => q.key === `game:${F_DICE}`);
    if (found?.kind !== 'game-unknown') throw new Error('a question for the game');
    return found;
  };

  it('names the game that could take the points, still blocked', () => {
    const target = question().targets.find((t) => t.record.id === DICE);
    expect(target).toMatchObject({ blockedBy: 'matches-do-not-fit', adoptable: 'highest-wins' });
    // Skyjo counts points the other way round: assigning works, nothing to take.
    expect(question().targets.find((t) => t.record.id === SKYJO)?.adoptable).toBeUndefined();
  });

  it('only with adoptScoring, and only where it is offered', () => {
    expect(question({ [`game:${F_DICE}`]: { kind: 'map', to: DICE } }).answerProblem).toBe(
      'option-blocked',
    );
    expect(
      question({ [`game:${F_DICE}`]: { kind: 'map', to: SKYJO, adoptScoring: true } })
        .answerProblem,
    ).toBe('option-unknown');
    expect(
      question({ [`game:${F_DICE}`]: { kind: 'map', to: DICE, adoptScoring: true } }).answer,
    ).toEqual({ kind: 'map', to: DICE, adoptScoring: true });
  });

  it('my game counts points from now on; my matches keep their winners', () => {
    const planned = plan(file, local, {
      ...FRIENDS_MAPPED,
      [`game:${F_DICE}`]: { kind: 'map', to: DICE, adoptScoring: true },
      [`match:${F_UNO_MATCH}`]: { kind: 'skip', with: DUO_UNO },
    });
    const adopted = { ...aCustomGame({ id: DICE, name: 'Würfeln' }), scoring: 'highest-wins' };
    expect(planned.adopted).toEqual([{ ...adopted, updatedAt: NOW }]);
    expect(planned.records.games).toEqual([{ ...adopted, updatedAt: NOW }]);
    expect(planned.records.matches.find((m) => m.id === F_DICE_MATCH)).toMatchObject({
      gameId: DICE,
      winnerIds: [ANNA],
      scores: { [ANNA]: 20, [BEN]: 3 },
    });
    expect(planned.records.matches.some((m) => m.id === DICE_MATCH)).toBe(false);
    expect(planned.hasChanges).toBe(true);
  });
});

describe('E-87 a possible duplicate is one of my matches, each of mine once', () => {
  const DUO_UNO_2 = toMatchId('00000000-0000-4000-8000-0000000000d9');
  const F_UNO_MATCH_2 = toMatchId('00000000-0000-4000-8000-0000000000f9');
  const local = changed(sampleUserData(), ({ matches }) => ({
    matches: [...matches, aMatch({ id: DUO_UNO_2, groupId: DUO, gameId: UNO, winnerIds: [ANNA] })],
  }));
  const file = changed(friendsFile(), ({ matches }) => ({
    matches: [
      ...matches,
      aMatch({ id: F_UNO_MATCH_2, groupId: F_TABLE, gameId: F_UNO, winnerIds: [F_ANNA] }),
    ],
  }));
  const duplicates = (
    decisions: Record<string, ImportDecision>,
  ): Extract<ImportQuestion, { kind: 'match-duplicate' }>[] =>
    analyze(file, local, { ...FRIENDS_MAPPED, ...decisions }).questions.filter(
      (q): q is Extract<ImportQuestion, { kind: 'match-duplicate' }> =>
        q.kind === 'match-duplicate',
    );

  it('a match of mine taken by one answer is blocked for the other, with the match', () => {
    const [first, second] = duplicates({
      [`match:${F_UNO_MATCH}`]: { kind: 'skip', with: DUO_UNO },
    });
    const shape = (choices: readonly Choice<Match>[] | undefined): unknown =>
      choices?.map(({ record, ...rest }) => ({ id: record.id, ...rest }));
    expect(shape(first?.local)).toEqual([{ id: DUO_UNO }, { id: DUO_UNO_2 }]);
    expect(shape(second?.local)).toEqual([
      { id: DUO_UNO, blockedBy: 'match-taken', takenBy: F_UNO_MATCH },
      { id: DUO_UNO_2 },
    ]);
  });

  it('two answers never claim the same match, whatever the order', () => {
    const both = duplicates({
      [`match:${F_UNO_MATCH}`]: { kind: 'skip', with: DUO_UNO },
      [`match:${F_UNO_MATCH_2}`]: { kind: 'skip', with: DUO_UNO },
    });
    expect(both.map((q) => q.answerProblem)).toEqual(['option-blocked', 'option-blocked']);
    const unknown = duplicates({ [`match:${F_UNO_MATCH}`]: { kind: 'skip', with: DUO_CATAN } });
    expect(unknown[0]?.answerProblem).toBe('option-unknown');
  });

  it('each one paired with its own match: both skipped, nothing lost', () => {
    const planned = plan(file, local, {
      ...FRIENDS_MAPPED,
      [`match:${F_UNO_MATCH}`]: { kind: 'skip', with: DUO_UNO },
      [`match:${F_UNO_MATCH_2}`]: { kind: 'skip', with: DUO_UNO_2 },
    });
    expect(planned.summary.matches).toMatchObject({ added: 1, skipped: 2 });
    const added = plan(file, local, {
      ...FRIENDS_MAPPED,
      [`match:${F_UNO_MATCH}`]: { kind: 'skip', with: DUO_UNO },
      [`match:${F_UNO_MATCH_2}`]: { kind: 'both' },
    });
    expect(added.summary.matches).toMatchObject({ added: 2, skipped: 1 });
  });
});

describe('F1 of I4-F: what is created without a question is named', () => {
  it('a table with more persons than any table here', () => {
    const F_EMIL = toPersonId('00000000-0000-4000-8000-0000000000fa');
    const THREE = toGroupId('00000000-0000-4000-8000-0000000000fb');
    const three = aGroup({
      id: THREE,
      name: 'Zu dritt',
      members: [
        { personId: F_ANNA, groupColor: 'green' },
        { personId: F_BEN, groupColor: 'yellow' },
        { personId: F_EMIL, groupColor: 'teal' },
      ],
    });
    const file = changed(friendsFile(), ({ persons, groups }) => ({
      persons: [...persons, aPerson({ id: F_EMIL, name: 'Emil' })],
      groups: [...groups, three],
    }));
    const analysis = analyze(file, sampleUserData(), FRIENDS_MAPPED);
    expect(analysis.settled).toEqual([{ kind: 'group', record: three }]);
  });
});
