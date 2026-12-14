import type { CustomGame, IsoTimestamp, Person } from './entities';
import type { Group } from './group';

/**
 * Archives a person, table or custom game, or revives it (FA-VW-05, US-VW-01 AK-4, US-VW-03
 * AK-1, AK-2, US-VW-04 AK-4): only `archived` and the moment of the change differ. An archived
 * record keeps its data and stays in existing results and statistics; it is only offered for
 * nothing new. Whether it may be archived is checked by the caller, which knows the running match.
 */
export function withArchived<T extends Person | Group | CustomGame>(
  record: T,
  isArchived: boolean,
  now: IsoTimestamp,
): T {
  return { ...record, archived: isArchived, updatedAt: now };
}
