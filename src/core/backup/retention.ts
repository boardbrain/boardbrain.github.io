import type { IsoTimestamp, LocalDate } from '@/core/model';
import { millisecondsOf } from './appState';
import type { SnapshotKey } from './snapshot';

/**
 * The newest snapshots that are always kept (FA-DS-05, US-DS-01 AK-2): undo of the last steps,
 * however close together.
 */
export const NEWEST_KEPT = 10;

/**
 * Calendar days, today included, of which the oldest snapshot of each is kept (FA-DS-05).
 */
export const DAYS_KEPT = 14;

/**
 * Weeks from Monday to Sunday, this one included, of which the oldest snapshot of each is kept
 * (FA-DS-05).
 */
export const WEEKS_KEPT = 4;

/**
 * Number of the newest snapshots "Vor Import" that are never removed: the last imports can be
 * undone (FA-EI-04, US-EI-06).
 */
export const PROTECTED_IMPORTS = 3;

/**
 * Most snapshots the retention keeps: the newest, one for each day and two weeks beyond the days
 * (the window of 14 days always covers this week and the one before), and the imports.
 */
export const SNAPSHOT_LIMIT = NEWEST_KEPT + DAYS_KEPT + (WEEKS_KEPT - 2) + PROTECTED_IMPORTS;

/**
 * What the retention needs to know besides the snapshots: the moment of the newest snapshot just
 * taken and the calendar day of a moment at the place of the device.
 */
export type RetentionContext = {
  readonly now: IsoTimestamp;
  readonly dayOf: (at: IsoTimestamp) => LocalDate;
};

const DAY_MS = 86_400_000;

// Days since 1 January 1970; a local date is read as a calendar day, not as a moment.
function dayNumber(date: LocalDate): number {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  return Math.round(Date.UTC(year, month - 1, day) / DAY_MS);
}

// Weeks from Monday; 1 January 1970 was a Thursday, so day 4 is the first Monday.
function weekNumber(day: number): number {
  return Math.floor((day + 3) / 7);
}

type Placed = {
  readonly id: string;
  readonly reason: SnapshotKey['reason'];
  /** The moment, at most `now`. */
  readonly at: number;
  /** The moment as stored, to order snapshots of a clock that was set back. */
  readonly stored: number;
  readonly day: number;
};

// Newest first. A snapshot from the future (the clock of the device was set back afterwards)
// counts as taken now, but behind the one taken now, which must never be the one removed.
function newestFirst(a: Placed, b: Placed): number {
  return b.at - a.at || a.stored - b.stored || b.id.localeCompare(a.id);
}

/**
 * Ids of the snapshots to remove after a new one was stored (FA-DS-05, US-DS-01 AK-2,
 * Architecture 9.3). Kept are the 10 newest, the oldest of each of the last 14 calendar days and
 * of each of the last 4 weeks, and the snapshots of the last 3 imports; at most
 * {@link SNAPSHOT_LIMIT}. A burst of snapshots, e.g. many deletions in one evening, so never
 * pushes out the older days and weeks.
 */
export function snapshotsToRemove(
  snapshots: readonly SnapshotKey[],
  context: RetentionContext,
): string[] {
  const now = millisecondsOf(context.now);
  const today = dayNumber(context.dayOf(context.now));
  const placed = snapshots
    .map((snapshot): Placed => {
      const stored = millisecondsOf(snapshot.createdAt);
      const isFuture = stored > now;
      return {
        id: snapshot.id,
        reason: snapshot.reason,
        at: isFuture ? now : stored,
        stored,
        day: isFuture ? today : dayNumber(context.dayOf(snapshot.createdAt)),
      };
    })
    .toSorted(newestFirst);

  const kept = new Set(placed.slice(0, NEWEST_KEPT).map((snapshot) => snapshot.id));
  placed
    .filter((snapshot) => snapshot.reason === 'before-import')
    .slice(0, PROTECTED_IMPORTS)
    .forEach((snapshot) => kept.add(snapshot.id));
  // Walking from newest to oldest, the last one seen of a day or week is its oldest.
  const oldestOfDay = new Map<number, string>();
  const oldestOfWeek = new Map<number, string>();
  const thisWeek = weekNumber(today);
  for (const snapshot of placed) {
    if (snapshot.day > today - DAYS_KEPT) {
      oldestOfDay.set(snapshot.day, snapshot.id);
    }
    const week = weekNumber(snapshot.day);
    if (week > thisWeek - WEEKS_KEPT) {
      oldestOfWeek.set(week, snapshot.id);
    }
  }
  oldestOfDay.forEach((id) => kept.add(id));
  oldestOfWeek.forEach((id) => kept.add(id));

  return placed
    .toReversed()
    .filter((snapshot) => !kept.has(snapshot.id))
    .map((snapshot) => snapshot.id);
}
