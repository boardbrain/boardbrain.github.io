import { isSameBinding, type GroupBinding } from '@/core/model';
import { CATAN_GAME_ID } from './catanModule';

/**
 * Whether a binding lets a group play Catan: a global group that does not exclude it, or a group
 * bound to Catan ("Nur Catan"; Specification 3.4, E-27).
 */
export function admitsCatan(binding: GroupBinding): boolean {
  return binding.kind === 'global'
    ? binding.excludesCatan !== true
    : binding.gameId === CATAN_GAME_ID;
}

/**
 * Whether a table plays only Catan ("Nur Catan"): with "Ich hasse Catan!" it is greyed, its
 * results stay reachable, but nothing new begins there (US-SP-05 AK-5).
 */
export function isCatanOnly(binding: GroupBinding): boolean {
  return binding.kind === 'game' && binding.gameId === CATAN_GAME_ID;
}

/**
 * Whether a table may be stored with `binding` while "Ich hasse Catan!" is on (US-SP-05 AK-4,
 * US-VW-02 AK-7, FA-SP-06): a new or changed binding must not admit Catan, so a new table
 * excludes Catan and "Nur Catan" cannot be chosen. The stored binding of a table may always stay,
 * because the setting never changes stored tables (AK-7); `stored` is `null` for a new table.
 */
export function isBindingAllowedWhileCatanHidden(
  binding: GroupBinding,
  stored: GroupBinding | null,
): boolean {
  if (stored !== null && isSameBinding(binding, stored)) {
    return true;
  }
  return !admitsCatan(binding);
}
