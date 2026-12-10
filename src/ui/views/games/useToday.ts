import { useSyncExternalStore } from 'react';
import type { LocalDate } from '@/core/model';
import { localToday } from './dates';

// How often the day is checked; also right away when the app comes back into view.
const CHECK_MS = 60_000;

// One timer for all views that show "heute" or count from today.
const listeners = new Set<() => void>();
let timer: number | undefined;

function notify(): void {
  listeners.forEach((listener) => {
    listener();
  });
}

function onVisibility(): void {
  if (document.visibilityState === 'visible') {
    notify();
  }
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  if (listeners.size === 1) {
    timer = window.setInterval(notify, CHECK_MS);
    document.addEventListener('visibilitychange', onVisibility);
  }
  return () => {
    listeners.delete(onChange);
    if (listeners.size === 0) {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    }
  };
}

function today(): LocalDate {
  return localToday();
}

/**
 * Today at the place of the device, renewed after midnight while a view stays open or the app
 * returns from the background the next day. A view renders again only when the day changes;
 * `localToday()` in render alone would be kept by the React Compiler.
 */
export function useToday(): LocalDate {
  return useSyncExternalStore(subscribe, today);
}
