import { describe, expect, it } from 'vitest';
import { toGameId, type GroupBinding } from '@/core/model';
import { CATAN_GAME_ID } from './catanModule';
import { admitsCatan, isBindingAllowedWhileCatanHidden, isCatanOnly } from './hiddenCatan';

const UNO = toGameId('00000000-0000-4000-8000-0000000000c1');

const ALL_GAMES: GroupBinding = { kind: 'global' };
const ALL_GAMES_FALSE: GroupBinding = { kind: 'global', excludesCatan: false };
const WITHOUT_CATAN: GroupBinding = { kind: 'global', excludesCatan: true };
const ONLY_CATAN: GroupBinding = { kind: 'game', gameId: CATAN_GAME_ID };
const ONLY_UNO: GroupBinding = { kind: 'game', gameId: UNO };
const BINDINGS = [ALL_GAMES, ALL_GAMES_FALSE, WITHOUT_CATAN, ONLY_CATAN, ONLY_UNO];

describe('Specification 3.4 bindings that admit Catan', () => {
  it('admits Catan for all games and for "Nur Catan"', () => {
    expect(admitsCatan(ALL_GAMES)).toBe(true);
    expect(admitsCatan(ALL_GAMES_FALSE)).toBe(true);
    expect(admitsCatan(ONLY_CATAN)).toBe(true);
  });

  it('does not admit Catan with "Catan ausschließen" or another bound game', () => {
    expect(admitsCatan(WITHOUT_CATAN)).toBe(false);
    expect(admitsCatan(ONLY_UNO)).toBe(false);
  });
});

describe('US-SP-05 AK-5 tables "Nur Catan"', () => {
  it('AK-5: only a table bound to Catan plays only Catan', () => {
    expect(BINDINGS.filter(isCatanOnly)).toEqual([ONLY_CATAN]);
  });
});

describe('US-SP-05 AK-4, AK-7 bindings while "Ich hasse Catan!" is on', () => {
  it('AK-4: a new table must exclude Catan and cannot be "Nur Catan"', () => {
    expect(isBindingAllowedWhileCatanHidden(WITHOUT_CATAN, null)).toBe(true);
    expect(isBindingAllowedWhileCatanHidden(ONLY_UNO, null)).toBe(true);
    expect(isBindingAllowedWhileCatanHidden(ALL_GAMES, null)).toBe(false);
    expect(isBindingAllowedWhileCatanHidden(ALL_GAMES_FALSE, null)).toBe(false);
    expect(isBindingAllowedWhileCatanHidden(ONLY_CATAN, null)).toBe(false);
  });

  it('AK-7: the stored binding of a table may always stay', () => {
    for (const stored of BINDINGS) {
      expect(isBindingAllowedWhileCatanHidden(stored, stored)).toBe(true);
    }
    expect(isBindingAllowedWhileCatanHidden(ALL_GAMES_FALSE, ALL_GAMES)).toBe(true);
  });

  it('US-VW-02 AK-7: a changed binding cannot let Catan in again', () => {
    for (const stored of BINDINGS) {
      expect(isBindingAllowedWhileCatanHidden(ONLY_CATAN, stored)).toBe(stored === ONLY_CATAN);
      expect(isBindingAllowedWhileCatanHidden(WITHOUT_CATAN, stored)).toBe(true);
      expect(isBindingAllowedWhileCatanHidden(ONLY_UNO, stored)).toBe(true);
    }
    for (const stored of [WITHOUT_CATAN, ONLY_CATAN, ONLY_UNO]) {
      expect(isBindingAllowedWhileCatanHidden(ALL_GAMES, stored)).toBe(false);
      expect(isBindingAllowedWhileCatanHidden(ALL_GAMES_FALSE, stored)).toBe(false);
    }
  });
});
