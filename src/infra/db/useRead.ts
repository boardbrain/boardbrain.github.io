import { useLiveQuery } from 'dexie-react-hooks';
import { useLayoutEffect } from 'react';

// How many reads of the views on screen have given nothing yet.
let waiting = 0;

/**
 * Whether a view on screen still waits for its data, so that it is not filled yet. The change of
 * page keeps the old page until then (design I6-D S1, Architecture 13.6).
 */
export function isWaitingForData(): boolean {
  return waiting > 0;
}

/**
 * Reads from the database and again on every change of what was read (Architecture 13.2);
 * `undefined` while loading, and only then. All read hooks go through here.
 */
export function useRead<T>(query: () => Promise<T>, dependencies: unknown[]): T | undefined {
  const result = useLiveQuery(query, dependencies);
  const isWaiting = result === undefined;
  // A layout effect counts in the same step in which React puts the view on the screen: there is
  // no moment in which a view that waits looks finished.
  useLayoutEffect(() => {
    if (!isWaiting) {
      return undefined;
    }
    waiting += 1;
    return () => {
      waiting -= 1;
    };
  }, [isWaiting]);
  return result;
}
