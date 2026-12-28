import { TEST_APP_VERSION } from '@tests/support/backupFakes';
import {
  ANNA,
  BEN,
  CLARA,
  sampleUserData,
  SKYJO,
  TEST_CATALOG,
  UNO,
} from '@tests/support/exchangeFakes';
import { defaultColors } from '@tests/support/groupColors';
import { fixedClock, InMemoryMasterDataStore, sequentialIds } from '@tests/support/masterDataFakes';
import { InMemorySettingsStore } from '@tests/support/settingsFakes';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { integrityProblems, type UserData } from '@/core/exchange';
import {
  isSameBinding,
  type ColorScheme,
  type Group,
  type GroupBinding,
  type PersonId,
} from '@/core/model';
import type { Result } from '@/core/shared';
import { settingsOf } from '@/core/settings';
import { admitsCatan, CATAN_GAME_ID } from '@/games/catan';
import { createMasterDataService } from './masterDataService';
import { createSettingsService } from './settingsService';

// I6-A (Architecture 14.3, Umsetzungsplan 12): any sequence of switching "Ich hasse Catan!" on and
// off, creating and editing tables on the sample data never lets a table into Catan while Catan is
// hidden, and switching itself never changes a stored table (US-SP-05 AK-4, AK-7).

const NOW = '2026-12-18T20:00:00.000Z';

const BINDINGS: readonly GroupBinding[] = [
  { kind: 'global' },
  { kind: 'global', excludesCatan: true },
  { kind: 'game', gameId: CATAN_GAME_ID },
  { kind: 'game', gameId: UNO },
  { kind: 'game', gameId: SKYJO },
];

type Step =
  | { readonly kind: 'switch'; readonly isOn: boolean }
  | { readonly kind: 'create'; readonly binding: number; readonly members: readonly PersonId[] }
  | { readonly kind: 'edit'; readonly pick: number; readonly binding: number };

const STEP: fc.Arbitrary<Step> = fc.oneof(
  fc.record({ kind: fc.constant('switch' as const), isOn: fc.boolean() }),
  fc.record({
    kind: fc.constant('create' as const),
    binding: fc.nat({ max: BINDINGS.length - 1 }),
    members: fc.subarray([ANNA, BEN, CLARA], { minLength: 2 }),
  }),
  fc.record({
    kind: fc.constant('edit' as const),
    pick: fc.nat({ max: 20 }),
    binding: fc.nat({ max: BINDINGS.length - 1 }),
  }),
);

function bindingAt(index: number): GroupBinding {
  const binding = BINDINGS[index];
  if (binding === undefined) throw new Error(`there is a binding ${String(index)}`);
  return binding;
}

// The colours the table editor gives (Specification 3.3 rules 2 to 4, at most four members).
function schemeOf(binding: GroupBinding): ColorScheme {
  if (binding.kind === 'game') {
    return binding.gameId === CATAN_GAME_ID ? 'catan-only' : 'group-only';
  }
  return binding.excludesCatan === true ? 'group-only' : 'both';
}

// The sample data keep their tables: these steps never delete one.
function tableAt(store: InMemoryMasterDataStore, pick: number): Group {
  const table = store.groups[pick % store.groups.length];
  if (table === undefined) throw new Error('the store has a table');
  return table;
}

function dataOf(store: InMemoryMasterDataStore): UserData {
  return {
    persons: store.persons,
    groups: store.groups,
    games: store.customGames,
    matches: store.matches,
  };
}

describe('I6-A properties of "Ich hasse Catan!" and the tables', () => {
  it('never lets a table into Catan while it is hidden, and switching changes no table', async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(STEP, { maxLength: 25 }), async (steps) => {
        const store = new InMemoryMasterDataStore();
        const data = sampleUserData();
        store.persons = data.persons;
        store.groups = data.groups;
        store.customGames = data.games;
        store.matches = data.matches;
        const settingsStore = new InMemorySettingsStore();
        const settings = createSettingsService({ store: settingsStore, clock: fixedClock(NOW) });
        const masterData = createMasterDataService({
          store,
          ids: sequentialIds(),
          clock: fixedClock(NOW),
          supportedGameNames: ['Catan'],
          appVersion: TEST_APP_VERSION,
        });

        const run = (step: Step, index: number): Promise<Result<unknown, string>> => {
          if (step.kind === 'switch') {
            return settings.change({ hidesCatan: step.isOn });
          }
          const binding = bindingAt(step.binding);
          const name = `Tisch ${String(index)}`;
          if (step.kind === 'create') {
            const colors = defaultColors(step.members.length, schemeOf(binding));
            return masterData.createGroup({ name, binding, personIds: step.members, colors });
          }
          const table = tableAt(store, step.pick);
          const colors = defaultColors(table.members.length, schemeOf(binding));
          return masterData.editGroup({ groupId: table.id, name, binding, colors });
        };

        for (const [index, step] of steps.entries()) {
          const before = JSON.stringify(store.groups);
          const isHidden = store.settings.hidesCatan;
          const binding = step.kind === 'switch' ? null : bindingAt(step.binding);
          const stored = step.kind === 'edit' ? tableAt(store, step.pick).binding : null;
          const result = await run(step, index);
          // The master data read the settings of this moment, as on one database.
          store.settings = settingsOf(settingsStore.settings);
          const isAllowed =
            binding === null ||
            !isHidden ||
            (stored !== null && isSameBinding(stored, binding)) ||
            !admitsCatan(binding);
          const isUnchanged = JSON.stringify(store.groups) === before;

          // AK-1, AK-2: switching always works without a match; AK-7: it changes no stored table.
          expect(
            step.kind !== 'switch' ||
              (result.ok && store.settings.hidesCatan === step.isOn && isUnchanged),
          ).toBe(true);
          // AK-4: a binding that lets Catan in anew is refused while Catan is hidden, and only
          // such a binding is refused for that reason ...
          expect(isAllowed || !result.ok).toBe(true);
          expect(result.ok || result.error !== 'catan-hidden' || !isAllowed).toBe(true);
          // ... and a refused step changes nothing.
          expect(result.ok || isUnchanged).toBe(true);
          expect(integrityProblems(dataOf(store), TEST_CATALOG)).toEqual([]);
        }
      }),
      { numRuns: 300 },
    );
  });
});
