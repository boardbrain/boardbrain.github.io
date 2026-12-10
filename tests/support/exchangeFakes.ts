import type { GameCatalog, UserData } from '@/core/exchange';
import {
  CATAN_COLOR_KEYS,
  parseLocalDate,
  parseLocalTime,
  toGameId,
  toGroupId,
  toMatchId,
  toPersonId,
  type LocalDate,
  type LocalTime,
} from '@/core/model';
import { assert } from '@/core/shared';
import { aCustomGame, aGroup, aPerson, TEST_NOW } from './masterDataFakes';
import { aMatch } from './resultFakes';

function date(value: string): LocalDate {
  const parsed = parseLocalDate(value);
  assert(parsed.ok, `${value} is a calendar day`);
  return parsed.value;
}

function time(value: string): LocalTime {
  const parsed = parseLocalTime(value);
  assert(parsed.ok, `${value} is a time of day`);
  return parsed.value;
}

/** Id of a supported game in tests of `core`, which does not know Catan (ADR-028). */
export const BUILT_IN_GAME_ID = toGameId('c47a0000-0000-4000-8000-000000000001');

/** The supported games of the tests. */
export const BUILT_IN_GAME_IDS = new Set([BUILT_IN_GAME_ID]);

/**
 * The games of the import in tests of `core`: a supported game like Catan and custom games with
 * the rules of `gameCapabilities` (ADR-028).
 */
export const TEST_CATALOG: GameCatalog = {
  builtIn: new Map([
    [
      BUILT_IN_GAME_ID,
      {
        name: 'Catan',
        playerCount: { min: 2, max: 4 },
        rules: {
          editions: ['base', 'cities-and-knights'],
          modes: ['standard'],
          hasSingleWinner: true,
          scoring: 'highest-wins',
          allowsNegativeScores: false,
          supportsRanking: true,
          playerColors: CATAN_COLOR_KEYS,
          tracksDuration: true,
        },
      },
    ],
  ]),
  customGameRules: (game) => ({
    editions: [],
    modes: [],
    hasSingleWinner: false,
    scoring: game.scoring ?? null,
    allowsNegativeScores: true,
    supportsRanking: true,
    playerColors: null,
    tracksDuration: false,
  }),
};

export const ANNA = toPersonId('00000000-0000-4000-8000-0000000000a1');
export const BEN = toPersonId('00000000-0000-4000-8000-0000000000a2');
export const CLARA = toPersonId('00000000-0000-4000-8000-0000000000a3');
export const DAVID = toPersonId('00000000-0000-4000-8000-0000000000a4');
export const UNO = toGameId('00000000-0000-4000-8000-0000000000b1');
export const SKYJO = toGameId('00000000-0000-4000-8000-0000000000b2');
export const QUIZ = toGameId('00000000-0000-4000-8000-0000000000b3');
/** Anna and Ben, global. */
export const DUO = toGroupId('00000000-0000-4000-8000-0000000000c1');
/** Ben and Clara, bound to Skyjo. */
export const SKYJO_TABLE = toGroupId('00000000-0000-4000-8000-0000000000c2');
/** Clara and David, archived, without Catan. */
export const OLD_TABLE = toGroupId('00000000-0000-4000-8000-0000000000c3');
export const DUO_UNO = toMatchId('00000000-0000-4000-8000-0000000000d1');
export const DUO_CATAN = toMatchId('00000000-0000-4000-8000-0000000000d2');
export const SKYJO_PAD = toMatchId('00000000-0000-4000-8000-0000000000d3');
export const OLD_UNO = toMatchId('00000000-0000-4000-8000-0000000000d4');

/**
 * User data with every kind of record and every optional field: an archived person and table, a
 * table bound to a game, a table without Catan, an unplayed game, a match of the supported game
 * with victory points, colours and duration, a score pad with rounds and target, a ranking.
 */
export function sampleUserData(): UserData {
  return {
    persons: [
      aPerson({ id: ANNA, name: 'Anna' }),
      aPerson({ id: BEN, name: 'Ben' }),
      aPerson({ id: CLARA, name: 'Clara' }),
      aPerson({ id: DAVID, name: 'David', archived: true }),
    ],
    games: [
      aCustomGame({ id: UNO, name: 'Uno' }),
      aCustomGame({ id: SKYJO, name: 'Skyjo', scoring: 'lowest-wins' }),
      aCustomGame({ id: QUIZ, name: 'Quiz', scoring: 'highest-wins', archived: true }),
    ],
    groups: [
      aGroup({ id: DUO, name: 'Anna & Ben' }),
      aGroup({
        id: SKYJO_TABLE,
        name: 'Skyjo-Runde',
        binding: { kind: 'game', gameId: SKYJO },
        members: [
          { personId: BEN, groupColor: 'green' },
          { personId: CLARA, groupColor: 'teal' },
        ],
      }),
      aGroup({
        id: OLD_TABLE,
        name: 'Alte Runde',
        archived: true,
        binding: { kind: 'global', excludesCatan: true },
        members: [
          { personId: CLARA, groupColor: 'yellow' },
          { personId: DAVID, groupColor: 'gray' },
        ],
      }),
    ],
    matches: [
      aMatch({ id: DUO_UNO, groupId: DUO, gameId: UNO, winnerIds: [ANNA], notes: 'Knapp' }),
      aMatch({
        id: DUO_CATAN,
        groupId: DUO,
        gameId: BUILT_IN_GAME_ID,
        date: date('2026-10-06'),
        time: time('19:30'),
        edition: 'base',
        mode: 'standard',
        winnerIds: [BEN],
        scores: { [ANNA]: 8, [BEN]: 10 },
        catanColors: { [ANNA]: 'red', [BEN]: 'blue' },
        durationMinutes: 95,
      }),
      aMatch({
        id: SKYJO_PAD,
        groupId: SKYJO_TABLE,
        gameId: SKYJO,
        date: date('2026-10-05'),
        winnerIds: [CLARA],
        scores: { [BEN]: 42, [CLARA]: -3 },
        rounds: [
          { [BEN]: 20, [CLARA]: 5 },
          { [BEN]: 22, [CLARA]: -8 },
        ],
        target: { kind: 'rounds', value: 2 },
      }),
      aMatch({
        id: OLD_UNO,
        groupId: OLD_TABLE,
        gameId: UNO,
        date: date('2026-09-01'),
        winnerIds: [DAVID],
        places: { [CLARA]: 2, [DAVID]: 1 },
        recordedAt: '2026-09-01T20:00:00.000Z',
        updatedAt: TEST_NOW,
      }),
    ],
  };
}
