import { useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';
import type { Look } from '@/infra/platform/look';
import { useSettings } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { createLookFlow, type LookFlow } from './lookFlow';

/**
 * Shows the design and the accent colour of the settings in the whole app (US-GB-01 AK-1, AK-2),
 * also after a change in another window or by an import. A change flows over calmly; only when
 * "Glas" is found it spreads as a circle from the finger (AK-5). Draws nothing itself.
 */
export function LookHost(): null {
  const { db, look: painter } = useAppDependencies();
  const settings = useSettings(db);
  const isReduced = useReducedMotion() === true;
  const flowRef = useRef<LookFlow>(null);
  // What to show in the end: a change that waits for the one before it never brings back an old look.
  const wantedRef = useRef<Look>(null);
  const theme = settings?.theme;
  const accent = settings?.accent;
  const hasGlass = settings?.hasGlass;
  const hadGlassRef = useRef<boolean | undefined>(undefined);

  // Document (external system): taps during a transition.
  useEffect(() => {
    const flow = createLookFlow();
    flowRef.current = flow;
    return () => {
      flow.stop();
      flowRef.current = null;
    };
  }, []);

  // Document and Motion (external systems): the look belongs to the root element.
  useEffect(() => {
    if (theme === undefined || accent === undefined || hasGlass === undefined) {
      return;
    }
    const isFound = theme === 'glass' && hasGlass && hadGlassRef.current === false;
    hadGlassRef.current = hasGlass;
    const look = { theme, accent };
    wantedRef.current = look;
    const flow = flowRef.current;
    const isFirst = !document.documentElement.hasAttribute('data-theme');
    if (isFirst || isReduced || flow === null || painter.isShown(look)) {
      painter.show(look);
      return;
    }
    const show = (): void => {
      painter.show(wantedRef.current ?? look);
    };
    (isFound ? flow.spread(show) : flow.fade(show)).catch(() => {
      // Shown even so, e.g. if the page was hidden meanwhile.
      console.warn('The change of the design was not animated');
    });
  }, [theme, accent, hasGlass, isReduced, painter]);

  return null;
}
