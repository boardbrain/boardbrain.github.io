import type { Page } from '@playwright/test';
import type { StoredSession } from '@/app/ports';
import { buildFullBackup } from '@/core/exchange';
import {
  CURRENT_SESSION_ID,
  SESSION_SCHEMA_VERSION,
  startClock,
  startGeneration,
  type SessionClock,
} from '@/core/generation';
import {
  CATAN_COLOR_KEYS,
  GROUP_COLOR_KEYS,
  GROUP_MAX_PLAYERS_WITH_COLORS,
  matchColorsOf,
  parseLocalDate,
  toGameId,
  toGroupId,
  toMatchId,
  toPersonId,
  type CatanColorKey,
  type CustomGame,
  type Group,
  type LocalDate,
  type Match,
  type Person,
  type PersonId,
  type ScoringDirection,
} from '@/core/model';
import { checkResult } from '@/core/results';
import type { ScorePad } from '@/core/scorepad';
import {
  CATAN_DEFAULT_OPTIONS,
  CATAN_GAME_ID,
  CATAN_INITIAL_GAME_STATE,
  openCatanResources,
  type CatanGeneration,
  type CatanOptions,
  type CatanSetup,
} from '@/games/catan';
import { gameCapabilities } from '@/games/registry';
import { runCatanGeneration } from '@tests/support/catanGeneration';
import { SeededRandomSource } from '@tests/support/seededRandomSource';
import { DEFAULT_SETTINGS, type AppSettings } from '@/core/settings';

const NOW = '2026-11-01T10:00:00.000Z';

/**
 * A table of the seeded data: its name and the names of its members, in seat order.
 */
export type SeedTable = {
  readonly name: string;
  readonly members: readonly string[];
  /** A table "Nur Catan"; by default a table for every game. */
  readonly onlyCatan?: boolean;
};

// `space` gives the records of an import file other ids than the seeded ones with the same names.
function uuid(number: number, space = 0): string {
  return `00000000-0000-4000-8000-${String(space * 10_000 + number).padStart(12, '0')}`;
}

type SeedRecords = {
  readonly persons: readonly Person[];
  readonly groups: readonly Group[];
  readonly games?: readonly CustomGame[];
  readonly matches?: readonly Match[];
  readonly session?: StoredSession;
  readonly scorePad?: ScorePad;
};

// Persons and global tables; members get the group and Catan colours in the order the app gives
// them.
function recordsOf(
  tables: readonly SeedTable[],
  space = 0,
): { persons: Person[]; groups: Group[] } {
  const names = [...new Set(tables.flatMap((table) => table.members))];
  const persons: Person[] = names.map((name, index) => ({
    id: toPersonId(uuid(index + 1, space)),
    name,
    archived: false,
    createdAt: NOW,
    updatedAt: NOW,
  }));
  const idOf = new Map(persons.map((person) => [person.name, person.id]));
  const groups: Group[] = tables.map((table, tableIndex) => ({
    id: toGroupId(uuid(101 + tableIndex, space)),
    name: table.name,
    archived: false,
    binding:
      table.onlyCatan === true ? { kind: 'game', gameId: CATAN_GAME_ID } : { kind: 'global' },
    members: table.members.map((name, seat) => {
      const personId = idOf.get(name);
      const groupColor = GROUP_COLOR_KEYS[seat];
      // As in the app: a table too large for Catan has group colours only (FA-PG-10).
      const catanColor =
        table.members.length > GROUP_MAX_PLAYERS_WITH_COLORS ? undefined : CATAN_COLOR_KEYS[seat];
      if (personId === undefined || groupColor === undefined) {
        throw new Error(`no person or colour for ${name}`);
      }
      return catanColor === undefined
        ? { personId, groupColor }
        : { personId, groupColor, catanColor };
    }),
    createdAt: NOW,
    updatedAt: NOW,
  }));
  return { persons, groups };
}

// Writes the records straight into the database of the app; afterwards the page shows the start
// view.
async function writeRecords(page: Page, data: SeedRecords): Promise<void> {
  // The app creates the database with its schema on the first start.
  await page.goto('/#/');
  // In a browser tab on iPhone and iPad the app shows only the guide to install (US-IS-01).
  await page
    .getByRole('navigation', { name: 'Karten' })
    .or(page.getByRole('heading', { name: 'BoardBrain installieren' }))
    .waitFor();
  await page.evaluate(async ({ persons, groups, games = [], matches = [], session, scorePad }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('boardbrain');
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = () => {
        reject(new Error(String(request.error)));
      };
    });
    const transaction = db.transaction(
      ['persons', 'groups', 'games', 'matches', 'session', 'scorePad'],
      'readwrite',
    );
    for (const person of persons) {
      transaction.objectStore('persons').put(person);
    }
    for (const group of groups) {
      transaction.objectStore('groups').put(group);
    }
    for (const game of games) {
      transaction.objectStore('games').put(game);
    }
    for (const match of matches) {
      transaction.objectStore('matches').put(match);
    }
    if (session !== undefined) {
      transaction.objectStore('session').put(session);
    }
    if (scorePad !== undefined) {
      transaction.objectStore('scorePad').put(scorePad);
    }
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => {
        resolve();
      };
      transaction.onerror = () => {
        reject(new Error(String(transaction.error)));
      };
    });
    db.close();
  }, data);
  // US-DS-04: seeded data count as known, the hint on data loss has its own tests. Read hooks
  // that started before the write show the data after the reload.
  await markDataLossNoticeSeen(page);
  await page
    .getByRole('navigation', { name: 'Karten' })
    .or(page.getByRole('heading', { name: 'BoardBrain installieren' }))
    .waitFor();
}

/**
 * Writes persons and global tables straight into the database of the app, as the starting
 * point of a test (Development Guidelines 8.3); creating them in the user interface is tested
 * by persons.spec.ts and groups.spec.ts. Members get the group and Catan colours in the order
 * the app gives them. The records are typed as in `core/model`, so a change of the data model
 * shows up here when type checking. Afterwards the page shows the start view.
 */
export async function seedDatabase(page: Page, tables: readonly SeedTable[]): Promise<void> {
  await writeRecords(page, recordsOf(tables));
}

/**
 * A Catan match of one table as the starting point of a test.
 */
export type SeedMatch = {
  readonly table: SeedTable;
  /** Options that differ from the defaults of the preparation. */
  readonly options?: Partial<CatanOptions>;
  /** Number of steps drawn and confirmed; without it every step, so the match is running. */
  readonly steps?: number;
  /** The timer of the running match; without it started at the beginning of the seed. */
  readonly clock?: SessionClock;
};

// The starting resources drawn are turned over, as "Alle umdrehen" does in the flow.
function withResourcesOpened(generation: CatanGeneration): CatanGeneration {
  let opened = generation;
  for (const { step } of generation.steps) {
    if (step.kind === 'starting-resources') {
      opened = openCatanResources(
        opened,
        step.personId,
        step.result.map((_, card) => card),
      );
    }
  }
  return opened;
}

/**
 * Writes a table and a Catan match drawn so far straight into the database (Development
 * Guidelines 8.3, K-6), so a test of what comes after the draws does not first tap through the
 * whole match; drawing in the user interface is tested by the tests of US-AB-02 and US-AB-05.
 * The match is drawn with the game logic of the app and a fixed seed, so it is always valid and
 * a change of the data model shows up here when type checking. Every step drawn is confirmed,
 * and its animation counts as played (FA-AB-07), so nothing moves when the page opens.
 * Afterwards the page shows the match: the overview once it is running, leading back into the
 * flow, as after its last step.
 */
export async function seedMatch(page: Page, match: SeedMatch): Promise<void> {
  const { persons, groups } = recordsOf([match.table]);
  const [group] = groups;
  if (group === undefined) {
    throw new Error('no table for the match');
  }
  const setup: CatanSetup = {
    participants: group.members.map((member) => member.personId),
    options: { ...CATAN_DEFAULT_OPTIONS, ...match.options },
    colors: matchColorsOf(group),
  };
  const generation = runCatanGeneration(
    setup,
    new SeededRandomSource(7),
    startGeneration(CATAN_INITIAL_GAME_STATE),
    match.steps,
  );
  const session: StoredSession = {
    id: CURRENT_SESSION_ID,
    schemaVersion: SESSION_SCHEMA_VERSION,
    gameId: CATAN_GAME_ID,
    groupId: group.id,
    setup,
    generation: withResourcesOpened({
      ...generation,
      steps: generation.steps.map((record) => ({ ...record, isStaged: true })),
    }),
    startedAt: NOW,
    // US-AB-07: a running match has its timer, started when the generation was completed.
    ...(generation.state === 'running' ? { clock: match.clock ?? startClock(NOW) } : {}),
  };
  await writeRecords(page, { persons, groups, session });
  await page.goto('/#/partie');
  const overview = page.getByRole('heading', { name: 'Laufende Partie' });
  await overview.or(page.locator('main[data-page]')).first().waitFor();
}

/**
 * A result of the seeded data. Persons are given by name, points and places in seat order.
 */
export type SeedResult = {
  /** `YYYY-MM-DD` */
  readonly date: string;
  /** `HH:mm` */
  readonly time?: string;
  /** Name of a custom game; without it the result is a Catan match in the base game. */
  readonly game?: string;
  readonly winners: readonly string[];
  /** Victory points in Catan or points of a custom game that counts them (FA-ER-06). */
  readonly scores?: readonly number[];
  /** Ranking entered by hand in a custom game (FA-ER-12). */
  readonly places?: readonly number[];
  readonly durationMinutes?: number;
  readonly notes?: string;
};

// The local day of the machine that runs the tests, like the browser it drives (US-ER-01 AK-8).
function today(): LocalDate {
  const now = new Date();
  const pad = (value: number): string => String(value).padStart(2, '0');
  const day = parseLocalDate(
    `${String(now.getFullYear())}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
  );
  if (!day.ok) throw new Error('no local date');
  return day.value;
}

// A result checked with the rules of the app (Specification 3.6), so seeded data is always valid.
function matchOf(
  result: SeedResult,
  index: number,
  group: Group,
  persons: readonly Person[],
  games: readonly CustomGame[],
  space = 0,
): Match {
  const participants = group.members.map((member) => member.personId);
  const idOf = (name: string): PersonId => {
    const person = persons.find((candidate) => candidate.name === name);
    if (person === undefined) throw new Error(`no person ${name}`);
    return person.id;
  };
  const gameId =
    result.game === undefined ? CATAN_GAME_ID : games.find((game) => game.name === result.game)?.id;
  if (gameId === undefined) throw new Error(`no game ${String(result.game)}`);
  const isCatan = gameId === CATAN_GAME_ID;
  const scores: Record<PersonId, number> = {};
  const places: Record<PersonId, number> = {};
  const catanColors: Record<PersonId, CatanColorKey> = {};
  participants.forEach((personId, seat) => {
    const score = result.scores?.[seat];
    if (score !== undefined) scores[personId] = score;
    const place = result.places?.[seat];
    if (place !== undefined) places[personId] = place;
  });
  for (const { personId, catanColor } of isCatan ? matchColorsOf(group) : []) {
    catanColors[personId] = catanColor;
  }
  const checked = checkResult(
    {
      date: result.date,
      ...(result.time === undefined ? {} : { time: result.time }),
      ...(isCatan ? { edition: 'base', catanColors } : {}),
      winnerIds: result.winners.map(idOf),
      ...(result.scores === undefined ? {} : { scores }),
      ...(result.places === undefined ? {} : { places }),
      ...(result.durationMinutes === undefined ? {} : { durationMinutes: result.durationMinutes }),
      ...(result.notes === undefined ? {} : { notes: result.notes }),
    },
    participants,
    gameCapabilities(
      gameId,
      games.find((game) => game.id === gameId),
    ),
    today(),
  );
  if (!checked.ok) throw new Error(`invalid seed result: ${checked.error}`);
  // Recorded one minute apart in the given order (Specification 3.7).
  const recordedAt = new Date(Date.parse(NOW) + index * 60_000).toISOString();
  return {
    id: toMatchId(uuid(1001 + index, space)),
    groupId: group.id,
    gameId,
    ...checked.value,
    recordedAt,
    updatedAt: recordedAt,
  };
}

/**
 * Writes a table, its custom games and results straight into the database (Development
 * Guidelines 8.3), so a test of lists and statistics does not first enter every result in the
 * user interface; entering is tested by the tests of US-ER-01. The results are checked with the
 * rules of the app, Catan matches get the edition "Basisspiel" and the colours of the table.
 * Afterwards the page shows the start view.
 */
export async function seedResults(
  page: Page,
  table: SeedTable,
  results: readonly SeedResult[],
  /** Custom games that count points, by name (FA-SP-07); the others count none. */
  scoring: Readonly<Record<string, ScoringDirection>> = {},
): Promise<void> {
  await writeRecords(page, resultRecords(table, results, scoring, 0));
}

function resultRecords(
  table: SeedTable,
  results: readonly SeedResult[],
  scoring: Readonly<Record<string, ScoringDirection>>,
  space: number,
): Required<Pick<SeedRecords, 'persons' | 'groups' | 'games' | 'matches'>> {
  const { persons, groups } = recordsOf([table], space);
  const [group] = groups;
  if (group === undefined) {
    throw new Error('no table for the results');
  }
  const names = [...new Set(results.flatMap((result) => result.game ?? []))];
  const games: CustomGame[] = names.map((name, index) => ({
    id: toGameId(uuid(201 + index, space)),
    name,
    archived: false,
    ...(scoring[name] === undefined ? {} : { scoring: scoring[name] }),
    createdAt: NOW,
    updatedAt: NOW,
  }));
  const matches = results.map((result, index) =>
    matchOf(result, index, group, persons, games, space),
  );
  return { persons, groups, games, matches };
}

/**
 * A full backup of a table with its custom games and results, as a file to choose on the import
 * tab (US-EI-03). Its records get other ids than the seeded ones, so persons, tables and games
 * with the same name are asked about as on a second device.
 */
export function importFileOf(
  table: SeedTable,
  results: readonly SeedResult[],
  scoring: Readonly<Record<string, ScoringDirection>> = {},
  /** The settings of the other device (FA-EI-10); by default the defaults. */
  settings: AppSettings = DEFAULT_SETTINGS,
): { name: string; mimeType: string; buffer: Buffer } {
  return fileOf(resultRecords(table, results, scoring, 1), settings);
}

type FileRecords = ReturnType<typeof resultRecords>;

/**
 * A full backup of your own other device (K2): the records keep the ids of the seeded ones and
 * `change` alters them, e.g. what a table plays.
 */
export function ownFileOf(
  table: SeedTable,
  results: readonly SeedResult[],
  scoring: Readonly<Record<string, ScoringDirection>>,
  change: (records: FileRecords) => FileRecords,
  /** The settings of the other device (FA-EI-10); by default the defaults. */
  settings: AppSettings = DEFAULT_SETTINGS,
): { name: string; mimeType: string; buffer: Buffer } {
  return fileOf(change(resultRecords(table, results, scoring, 0)), settings);
}

function fileOf(
  records: FileRecords,
  settings: AppSettings = DEFAULT_SETTINGS,
): { name: string; mimeType: string; buffer: Buffer } {
  const file = buildFullBackup(
    records,
    { appVersion: '0.3.1', exportedAt: '2026-11-20T20:00:00.000Z' },
    {},
    settings,
  );
  return {
    name: 'boardbrain_2026-11-20_2000_backup.json.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(JSON.stringify(file)),
  };
}

/**
 * Writes a table and custom games without results straight into the database, for the score pad
 * (US-NB-01): `scoring` gives the games that count points; with `rounds` a score pad of the first
 * game runs with these points per round, in seat order. Afterwards the page shows the start view.
 */
export async function seedScorePadGames(
  page: Page,
  table: SeedTable,
  games: Readonly<Record<string, ScoringDirection | null>>,
  rounds?: readonly (readonly number[])[],
): Promise<void> {
  const { persons, groups } = recordsOf([table]);
  const [group] = groups;
  if (group === undefined) {
    throw new Error('no table');
  }
  const records: CustomGame[] = Object.entries(games).map(([name, scoring], index) => ({
    id: toGameId(uuid(201 + index)),
    name,
    archived: false,
    ...(scoring === null ? {} : { scoring }),
    createdAt: NOW,
    updatedAt: NOW,
  }));
  const [first] = records;
  const participants = group.members.map((member) => member.personId);
  const scorePad: ScorePad | undefined =
    rounds === undefined || first === undefined
      ? undefined
      : {
          id: 'current',
          schemaVersion: 1,
          gameId: first.id,
          groupId: group.id,
          participants,
          startedAt: NOW,
          settings: { target: null, calculation: 'app' },
          rounds: rounds.map((points) =>
            Object.fromEntries(participants.map((personId, seat) => [personId, points[seat] ?? 0])),
          ),
          isTargetNoticed: false,
        };
  await writeRecords(page, {
    persons,
    groups,
    games: records,
    ...(scorePad === undefined ? {} : { scorePad }),
  });
}

/**
 * Boundary data (K-22, Development Guidelines 8.3): the largest table with 12 members and very
 * long names, a long table name, a Catan table with the four longest names, a custom game with
 * points and one with a long name, results of every kind and a running score pad. Every page is
 * checked with it on narrow screens (boundaries.spec.ts).
 */
export const BOUNDARY_TABLE: SeedTable = {
  name: 'Die ganz große Freitagsrunde am Küchentisch von Oma Hildegard',
  members: [
    'Maximilian-Alexander von Hohenstein',
    'Donaudampfschifffahrtskapitänin',
    'Anna-Katharina Müller-Lüdenscheidt',
    'Bartholomäus',
    'Christophorus Konstantin',
    'Friederike Sophie',
    'Wilhelmine',
    'Ben',
    'Jo',
    'Leopoldine Augustine',
    'Valentin Emanuel',
    'Clara',
  ],
};

/** The Catan table of the boundary data: the four longest names. */
export const BOUNDARY_CATAN_TABLE: SeedTable = {
  name: 'Catan-Runde der Donaudampfschifffahrtsgesellschaft',
  members: BOUNDARY_TABLE.members.slice(0, 4),
};

/**
 * K-41: a table of the boundary data that plays only the long game, so its card shows the longest
 * "Nur ‹Spiel› · 3".
 */
export const BOUNDARY_BOUND_TABLE: SeedTable = {
  name: 'Andor-Abend der Donaudampfschifffahrtskapitänin und ihrer allerbesten Freundinnen',
  members: BOUNDARY_TABLE.members.slice(0, 3),
};

/** The custom game with points of the boundary data, with the running score pad. */
export const BOUNDARY_GAME = 'Wizard';

/** The custom game without points and with a long name. */
export const BOUNDARY_LONG_GAME = 'Die Legenden von Andor: Die ewige Kälte der Nordlande';

/**
 * Writes the boundary data straight into the database; afterwards the page shows the start view.
 * The ids follow the other seeds: the large table is the first group, Wizard the first game.
 */
export async function seedBoundary(page: Page): Promise<void> {
  const tables = recordsOf([BOUNDARY_TABLE, BOUNDARY_CATAN_TABLE, BOUNDARY_BOUND_TABLE]);
  const { persons } = tables;
  const [large, catan, bound] = tables.groups;
  if (large === undefined || catan === undefined || bound === undefined) {
    throw new Error('no boundary tables');
  }
  const games: CustomGame[] = [BOUNDARY_GAME, BOUNDARY_LONG_GAME].map((name, index) => ({
    id: toGameId(uuid(201 + index)),
    name,
    archived: false,
    ...(name === BOUNDARY_GAME ? { scoring: 'highest-wins' as const } : {}),
    createdAt: NOW,
    updatedAt: NOW,
  }));
  const longGame = games[1];
  if (longGame === undefined) throw new Error('no long boundary game');
  const groups: Group[] = [
    large,
    catan,
    // As in the app: a table of a custom game has group colours only (FA-PG-10).
    {
      ...bound,
      binding: { kind: 'game', gameId: longGame.id },
      members: bound.members.map(({ personId, groupColor }) => ({ personId, groupColor })),
    },
  ];
  const twelve = (offset: number): number[] =>
    BOUNDARY_TABLE.members.map((_, seat) => 100 + ((seat * 37 + offset) % 89));
  const largeResults: SeedResult[] = [
    {
      date: '2026-10-30',
      time: '21:45',
      game: BOUNDARY_GAME,
      winners: [],
      scores: twelve(3),
      notes:
        'Sehr lange Notiz ohne Absatz, die über mehrere Zeilen läuft und trotzdem lesbar bleibt',
    },
    {
      date: '2026-10-31',
      game: BOUNDARY_LONG_GAME,
      winners: [],
      places: BOUNDARY_TABLE.members.map((_, seat) => seat + 1),
    },
    { date: '2026-11-01', game: BOUNDARY_LONG_GAME, winners: [] },
  ];
  const catanResults: SeedResult[] = [
    { date: '2026-10-29', winners: [], scores: [10, 8, 7, 5], durationMinutes: 754 },
  ];
  // The winners follow from points or places; a result without either has the first seat win.
  const withWinners = (result: SeedResult, table: SeedTable): SeedResult => {
    const ranks = result.scores ?? result.places?.map((place) => -place);
    if (ranks === undefined) return { ...result, winners: table.members.slice(0, 1) };
    const best = Math.max(...ranks);
    return { ...result, winners: table.members.filter((_, seat) => ranks[seat] === best) };
  };
  const matches = [
    ...largeResults.map((result, index) =>
      matchOf(withWinners(result, BOUNDARY_TABLE), index, large, persons, games),
    ),
    ...catanResults.map((result, index) =>
      matchOf(
        withWinners(result, BOUNDARY_CATAN_TABLE),
        largeResults.length + index,
        catan,
        persons,
        games,
      ),
    ),
    // K-36: a second Wizard match far below zero, so the average points show the widest values,
    // e.g. "-158,50".
    matchOf(
      withWinners(
        {
          date: '2026-10-30',
          time: '23:10',
          game: BOUNDARY_GAME,
          winners: [],
          scores: BOUNDARY_TABLE.members.map((_, seat) => -(420 + ((seat * 53) % 97))),
        },
        BOUNDARY_TABLE,
      ),
      largeResults.length + catanResults.length,
      large,
      persons,
      games,
    ),
  ];
  const [wizard] = games;
  if (wizard === undefined) throw new Error('no boundary game');
  const participants = large.members.map((member) => member.personId);
  const scorePad: ScorePad = {
    id: 'current',
    schemaVersion: 1,
    gameId: wizard.id,
    groupId: large.id,
    participants,
    startedAt: NOW,
    settings: { target: null, calculation: 'app' },
    rounds: [twelve(1), twelve(5), twelve(9)].map((points) =>
      Object.fromEntries(participants.map((personId, seat) => [personId, points[seat] ?? 0])),
    ),
    isTargetNoticed: false,
  };
  await writeRecords(page, { persons, groups, games, matches, scorePad });
}

/**
 * Sets fields of the state data straight in the database of the app and reloads the page
 * (Architecture 7.4), e.g. an old backup for the reminder (US-EI-07); `undefined` removes a field.
 */
export async function patchAppState(
  page: Page,
  fields: Record<string, string | undefined>,
): Promise<void> {
  await page.evaluate(
    (changes) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('boardbrain');
        request.onerror = () => {
          reject(new Error(String(request.error)));
        };
        request.onsuccess = () => {
          const db = request.result;
          const transaction = db.transaction('meta', 'readwrite');
          const meta = transaction.objectStore('meta');
          const read = meta.get('state');
          read.onsuccess = () => {
            const entry: unknown = read.result;
            const value =
              typeof entry === 'object' && entry !== null && 'value' in entry ? entry.value : {};
            meta.put({
              key: 'state',
              value: { ...(typeof value === 'object' ? value : {}), ...changes },
            });
          };
          transaction.oncomplete = () => {
            db.close();
            resolve();
          };
          transaction.onerror = () => {
            reject(new Error(String(transaction.error)));
          };
        };
      }),
    fields,
  );
  await page.reload();
}

/**
 * Notes the hint on data loss as seen, straight in the database of the app, and reloads the page
 * (US-DS-04). For tests that create data in the user interface and then come to the start; the
 * hint itself is tested by dataLossNotice.spec.ts. With `isSeen` false it shows again (without a
 * moment the hint counts as not seen, US-DS-04 AK-1).
 */
export async function markDataLossNoticeSeen(page: Page, isSeen = true): Promise<void> {
  await patchAppState(page, { dataLossNoticeSeenAt: isSeen ? NOW : undefined });
}
