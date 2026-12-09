import {
  ANNA,
  BEN,
  DUO_UNO,
  sampleUserData,
  SKYJO,
  SKYJO_PAD,
  TEST_CATALOG,
  UNO,
} from '@tests/support/exchangeFakes';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  cleanName,
  toGameId,
  toGroupId,
  toMatchId,
  toPersonId,
  type GameId,
  type GroupId,
  type Match,
  type PersonId,
} from '@/core/model';
import {
  analyzeImport,
  checkImportConflicts,
  planImport,
  type ImportDecision,
  type ImportInput,
  type ImportQuestion,
  type UserData,
} from './index';

// US-EI-03 AK-3, AK-5, US-EI-05 AK-7 (Architecture 14.3): the friends' copy of the sample data,
// each record with its own id or a new one, some names and notes changed, against the sample data
// with some matches missing; every question answered at random with an allowed option.

const NOW = '2026-12-06T18:00:00.000Z';

type Variant = {
  readonly freshPersons: readonly boolean[];
  readonly freshGroups: readonly boolean[];
  readonly freshGames: readonly boolean[];
  readonly freshMatches: readonly boolean[];
  readonly renamed: readonly boolean[];
  readonly newNotes: readonly boolean[];
  readonly missingHere: readonly boolean[];
  readonly flipArchived: boolean;
  /** Their Uno counts points, and their first Uno match has some (K2 or blocked assignment). */
  readonly scoredUno: boolean;
  /** Their Skyjo was turned to "Meiste gewinnen", its winners follow (K-38, E-81). */
  readonly turnedSkyjo: boolean;
  readonly choices: readonly number[];
};

const flags = (length: number): fc.Arbitrary<boolean[]> =>
  fc.array(fc.boolean(), { minLength: length, maxLength: length });

const VARIANT: fc.Arbitrary<Variant> = fc.record({
  freshPersons: flags(4),
  freshGroups: flags(3),
  freshGames: flags(3),
  freshMatches: flags(4),
  renamed: flags(4),
  newNotes: flags(4),
  missingHere: flags(4),
  flipArchived: fc.boolean(),
  scoredUno: fc.boolean(),
  turnedSkyjo: fc.boolean(),
  choices: fc.array(fc.nat({ max: 1000 }), { minLength: 1, maxLength: 40 }),
});

function fresh(kind: string, index: number): string {
  return `00000000-0000-4000-8000-0000000007${kind}${String(index)}`;
}

function friendsCopy(variant: Variant): UserData {
  const data = sampleUserData();
  const personIds = new Map<string, PersonId>(
    data.persons.map((p, i) => [
      p.id,
      variant.freshPersons[i] === true ? toPersonId(fresh('a', i)) : p.id,
    ]),
  );
  const gameIds = new Map<string, GameId>(
    data.games.map((g, i) => [
      g.id,
      variant.freshGames[i] === true ? toGameId(fresh('b', i)) : g.id,
    ]),
  );
  // A table keeps its id only with all its persons (ADR-036), as BoardBrain writes files.
  const groupIds = new Map<string, GroupId>(
    data.groups.map((g, i) => [
      g.id,
      variant.freshGroups[i] === true ||
      g.members.some((m) => personIds.get(m.personId) !== m.personId)
        ? toGroupId(fresh('c', i))
        : g.id,
    ]),
  );
  const person = (id: PersonId): PersonId => personIds.get(id) ?? id;
  const game = (id: GameId): GameId => gameIds.get(id) ?? id;
  const keys = <T>(record: Readonly<Record<PersonId, T>>): Record<PersonId, T> => {
    const mapped: Record<PersonId, T> = {};
    for (const [id, value] of personIds) {
      const entry = record[toPersonId(id)];
      if (entry !== undefined) {
        mapped[value] = entry;
      }
    }
    return mapped;
  };
  return {
    persons: data.persons.map((p, i) => ({
      ...p,
      id: person(p.id),
      name: variant.renamed[i] === true ? `${p.name} F` : p.name,
      archived: variant.flipArchived ? !p.archived : p.archived,
    })),
    games: data.games.map((g) => ({
      ...g,
      id: game(g.id),
      ...(variant.scoredUno && g.id === UNO ? { scoring: 'highest-wins' as const } : {}),
      ...(variant.turnedSkyjo && g.id === SKYJO ? { scoring: 'highest-wins' as const } : {}),
    })),
    groups: data.groups.map((g) => ({
      ...g,
      id: groupIds.get(g.id) ?? g.id,
      binding:
        g.binding.kind === 'game' ? { kind: 'game', gameId: game(g.binding.gameId) } : g.binding,
      members: g.members.map((m) => ({ ...m, personId: person(m.personId) })),
    })),
    matches: data.matches.map((m, i): Match => ({
      ...m,
      id: variant.freshMatches[i] === true ? toMatchId(fresh('d', i)) : m.id,
      groupId: groupIds.get(m.groupId) ?? m.groupId,
      gameId: game(m.gameId),
      winnerIds: m.winnerIds.map(person),
      ...(variant.newNotes[i] === true ? { notes: 'Nachgetragen' } : {}),
      ...(m.scores === undefined ? {} : { scores: keys(m.scores) }),
      ...(m.places === undefined ? {} : { places: keys(m.places) }),
      ...(m.rounds === undefined ? {} : { rounds: m.rounds.map(keys) }),
      ...(m.catanColors === undefined ? {} : { catanColors: keys(m.catanColors) }),
      ...(variant.scoredUno && m.id === DUO_UNO ? { scores: keys({ [ANNA]: 5, [BEN]: 2 }) } : {}),
      // Ben has the most points in Skyjo.
      ...(variant.turnedSkyjo && m.id === SKYJO_PAD ? { winnerIds: [person(BEN)] } : {}),
    })),
  };
}

function localOf(variant: Variant): UserData {
  const data = sampleUserData();
  return { ...data, matches: data.matches.filter((_, i) => variant.missingHere[i] !== true) };
}

function free<T>(choices: readonly { readonly record: T; readonly blockedBy?: unknown }[]): T[] {
  return choices.filter((choice) => choice.blockedBy === undefined).map((c) => c.record);
}

// One of the targets, or a new record with a free name.
function mapOrCreate(
  key: string,
  name: string,
  targets: readonly { readonly id: string }[],
  pick: number,
): ImportDecision {
  const target = targets[pick % (targets.length + 1)];
  return target === undefined
    ? { kind: 'create', name: `${name} ${key.slice(-4)}` }
    : { kind: 'map', to: target.id };
}

// E-82: for every setting an allowed option, picked with the bits of `pick`; one always is.
function settingsAnswer(
  question: Extract<ImportQuestion, { kind: 'game-changed' }>,
  pick: number,
): ImportDecision {
  const choices = new Map<string, 'keep' | 'take'>();
  question.settings.forEach((setting, index) => {
    const allowed = [
      ...(setting.keepBlockedBy === undefined ? (['keep'] as const) : []),
      ...(setting.takeBlockedBy === undefined ? (['take'] as const) : []),
    ];
    const choice = allowed[Math.floor(pick / 2 ** index) % allowed.length];
    if (choice === undefined) throw new Error('every setting has an allowed option');
    choices.set(setting.setting, choice);
  });
  const name = choices.get('name');
  const scoring = choices.get('scoring');
  return {
    kind: 'settings',
    ...(name === undefined ? {} : { name }),
    ...(scoring === undefined ? {} : { scoring }),
  };
}

// An allowed answer to the question, picked with `pick`.
function answer(question: ImportQuestion, pick: number): ImportDecision {
  switch (question.kind) {
    case 'game-changed':
      // US-EI-04 AK-8: now and then the game of the file is another game.
      return pick % 3 === 2
        ? mapOrCreate(question.key, question.imported.name, free(question.targets), pick >> 2)
        : settingsAnswer(question, pick);
    case 'group-changed':
    case 'person-changed':
    case 'match-changed':
      return question.takeBlockedBy === undefined && pick % 2 === 1
        ? { kind: 'take' }
        : { kind: 'keep' };
    case 'match-duplicate': {
      // E-87: only a match of mine that no other answer took.
      const mine = question.local.find((choice) => choice.blockedBy === undefined);
      return pick % 2 === 1 || mine === undefined
        ? { kind: 'both' }
        : { kind: 'skip', with: mine.record.id };
    }
    case 'game-unknown':
      return mapOrCreate(question.key, question.imported.name, free(question.targets), pick);
    case 'person-unknown':
      return mapOrCreate(question.key, question.imported.name, free(question.targets), pick);
    case 'group-unknown': {
      const targets = question.targets.filter((target) => target.blockedBy === undefined);
      const target = targets[pick % (targets.length + 1)];
      if (target === undefined) {
        return { kind: 'create', name: `${question.imported.name} ${question.key.slice(-4)}` };
      }
      const used = new Set<string>();
      const persons = new Map<string, string>();
      for (const member of target.members) {
        if (member.fixedTo !== undefined) {
          continue;
        }
        const to = free(member.choices).find((id) => !used.has(id));
        if (to === undefined) throw new Error('an allowed table has a free member for everyone');
        used.add(to);
        persons.set(member.person.id, to);
      }
      return { kind: 'map', to: target.record.id, persons };
    }
  }
}

function answerAll(
  input: ImportInput,
  choices: readonly number[],
  given: ReadonlyMap<string, ImportDecision> = new Map(),
): Map<string, ImportDecision> {
  const decisions = new Map(given);
  for (let round = 0; round < 100; round += 1) {
    const analysis = analyzeImport(input, decisions);
    for (const question of analysis.questions) {
      // An answer the analysis offered as allowed is always taken.
      expect(question.answerProblem).toBeUndefined();
    }
    if (analysis.isComplete) {
      return decisions;
    }
    const open = analysis.questions.find((question) => question.answer === undefined);
    if (open === undefined) throw new Error('an incomplete analysis has an open question');
    decisions.set(open.key, answer(open, choices[decisions.size % choices.length] ?? 0));
  }
  throw new Error('the questions end');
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

function groupIdsFrom(start: number): () => GroupId {
  let counter = start;
  return () => {
    counter += 1;
    return toGroupId(`00000000-0000-4000-8000-0000000008${String(counter).padStart(2, '0')}`);
  };
}

function gameIdsFrom(start: number): () => GameId {
  let counter = start;
  return () => {
    counter += 1;
    return toGameId(`00000000-0000-4000-8000-0000000007${String(counter).padStart(2, '0')}`);
  };
}

describe('US-EI-03, US-EI-05: properties of the import', () => {
  it('AK-3: an import never deletes, keeps every rule, and counts every record', () => {
    fc.assert(
      fc.property(VARIANT, (variant) => {
        const file = friendsCopy(variant);
        const local = localOf(variant);
        expect(checkImportConflicts(file, local).ok).toBe(true);
        const input = { file, local, catalog: TEST_CATALOG };
        const decisions = answerAll(input, variant.choices);
        const planned = planImport(input, decisions, {
          now: NOW,
          newGroupId: groupIdsFrom(0),
          newGameId: gameIdsFrom(0),
        });
        if (!planned.ok) throw new Error(planned.error);
        const { records, summary } = planned.value;
        const after = merged(local, records);
        for (const kind of ['persons', 'groups', 'games', 'matches'] as const) {
          const ids = new Set(after[kind].map((record) => record.id));
          expect(local[kind].every((record) => ids.has(record.id))).toBe(true);
          const counts = summary[kind];
          expect(counts.added + counts.updated + counts.skipped + counts.mapped).toBe(
            file[kind].length,
          );
          // Only "Importierte übernehmen" changes a record here; a game takes a setting of the
          // file (E-82), and my matches of a game that takes their direction get the winners of
          // their points (K-38).
          const prefix = { persons: 'person', groups: 'group', games: 'game', matches: 'match' }[
            kind
          ];
          const takesDirection = (gameId: string): boolean => {
            const decision = decisions.get(`game:${gameId}`);
            return decision?.kind === 'settings' && decision.scoring === 'take';
          };
          for (const record of records[kind]) {
            const own = local[kind].find((candidate) => candidate.id === record.id);
            if (own === undefined) continue;
            const decision = decisions.get(`${prefix}:${record.id}`);
            const isTaken =
              decision?.kind === 'take' ||
              (decision?.kind === 'settings' &&
                (decision.name === 'take' || decision.scoring === 'take')) ||
              ('gameId' in own && takesDirection(own.gameId));
            expect(isTaken).toBe(true);
          }
        }
        expect(summary.matches.redetermined).toBe(
          records.matches.filter(
            (match) =>
              local.matches.some((own) => own.id === match.id) &&
              decisions.get(`match:${match.id}`)?.kind !== 'take',
          ).length,
        );
      }),
      { numRuns: 300 },
    );
  });

  it('AK-7: the same file with the same assignment again adds nothing', () => {
    fc.assert(
      fc.property(VARIANT, (variant) => {
        const file = friendsCopy(variant);
        const local = localOf(variant);
        const input = { file, local, catalog: TEST_CATALOG };
        const first = answerAll(input, variant.choices);
        const planned = planImport(input, first, {
          now: NOW,
          newGroupId: groupIdsFrom(0),
          newGameId: gameIdsFrom(0),
        });
        if (!planned.ok) throw new Error(planned.error);
        const after = merged(local, planned.value.records);

        // The same assignment: every person, table and game where it went the first time.
        const personTo = new Map<string, string>();
        for (const [key, decision] of first) {
          if (decision.kind !== 'map') continue;
          if (key.startsWith('person:')) personTo.set(key.slice(7), decision.to);
          for (const [from, to] of decision.persons ?? []) personTo.set(from, to);
        }
        const createdTables = new Map<string, string>();
        for (const group of file.groups) {
          const decision = first.get(`group:${group.id}`);
          const name = decision?.kind === 'create' ? decision.name : group.name;
          const written = planned.value.records.groups.find(
            (candidate) => candidate.name === name && candidate.id !== group.id,
          );
          if (written !== undefined) createdTables.set(group.id, written.id);
        }
        const again = new Map<string, ImportDecision>();
        for (const [key, decision] of first) {
          if (decision.kind === 'map' || decision.kind === 'skip') again.set(key, decision);
          if (decision.kind === 'keep') again.set(key, decision);
        }
        // US-EI-04 AK-8: a game of mine that was another game goes to the game created for it.
        for (const game of file.games) {
          const decision = first.get(`game:${game.id}`);
          if (decision?.kind !== 'create') continue;
          const written = planned.value.records.games.find(
            (candidate) => candidate.name === cleanName(decision.name) && candidate.id !== game.id,
          );
          if (written !== undefined) again.set(`game:${game.id}`, { kind: 'map', to: written.id });
        }
        for (const [groupId, tableId] of createdTables) {
          const group = file.groups.find((candidate) => candidate.id === groupId);
          again.set(`group:${groupId}`, {
            kind: 'map',
            to: tableId,
            persons: new Map(
              (group?.members ?? []).map((m) => [
                m.personId,
                personTo.get(m.personId) ?? m.personId,
              ]),
            ),
          });
        }
        const second = { file, local: after, catalog: TEST_CATALOG };
        const decisions = new Map(again);
        // Records changed by the first import ask again whether to keep them: keep them. A game
        // asks again only for the settings it kept.
        for (let round = 0; round < 50; round += 1) {
          const analysis = analyzeImport(second, decisions);
          const open = analysis.questions.find((question) => question.answer === undefined);
          if (open === undefined) break;
          expect(open.kind).toMatch(/-changed$/);
          decisions.set(
            open.key,
            open.kind === 'game-changed'
              ? {
                  kind: 'settings',
                  ...Object.fromEntries(open.settings.map((setting) => [setting.setting, 'keep'])),
                }
              : { kind: 'keep' },
          );
        }
        const replanned = planImport(second, decisions, {
          now: NOW,
          newGroupId: groupIdsFrom(50),
          newGameId: gameIdsFrom(50),
        });
        if (!replanned.ok) throw new Error(replanned.error);
        expect(replanned.value.hasChanges).toBe(false);
      }),
      { numRuns: 300 },
    );
  });
});
