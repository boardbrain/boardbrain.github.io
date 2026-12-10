import { useEffect, useState } from 'react';

/**
 * The current time in ms, renewed every `tickMs` while the view is shown (external system: the
 * time goes on). Texts like "gerade eben" or a running timer render from it; `new Date()` in
 * render alone would be kept by the React Compiler and never change.
 */
export function useNow(tickMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, tickMs);
    return () => {
      clearInterval(timer);
    };
  }, [tickMs]);
  return now;
}
