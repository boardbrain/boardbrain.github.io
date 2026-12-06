import { AnimatePresence, animate, m, useMotionValue, useReducedMotion } from 'motion/react';
import { useRef, useState } from 'react';
import { t } from '@/i18n/t';
import { PressableButton } from '@/ui/components/Pressable';
import { freshHint, orderHints, type HintKey } from './hintOrder';
import styles from './HintStack.module.css';

// K-37 W1: swiped this far sideways, the next hint comes; a shorter move springs back. A single
// hint gives way only a little.
const SIDEWAYS_PX = 60;
const SINGLE_GIVE = 0.25;
const AWAY = { duration: 0.18, ease: [0.4, 0, 1, 1] } as const;
const BACK = { type: 'spring', bounce: 0.2, duration: 0.3 } as const;
const AWAY_PX = 400;

/** A lasting hint on the start: its key and the banner itself. */
export type Hint = {
  readonly key: HintKey;
  readonly node: React.ReactNode;
};

/**
 * The lasting hints on the start as one stack over the logo (K-37, design S5, K1, R3, W1): the logo
 * stays where it is and the front hint lies over it, so nothing on the start ever moves. Behind
 * it the edges of the others and "1/2"; a tap there or swiping the hint sideways shows the next.
 * A hint that came while the start is open lies in front once (`hintOrder.ts`). Shows nothing
 * while the hints are still loading (`isLoading`).
 */
export function HintStack({
  hints,
  isLoading,
}: {
  readonly hints: readonly Hint[];
  readonly isLoading: boolean;
}): React.JSX.Element | null {
  const present = hints.map((hint) => hint.key);
  const [seen, setSeen] = useState<readonly HintKey[] | null>(null);
  const [fresh, setFresh] = useState<HintKey | null>(null);
  const [front, setFront] = useState(0);
  // R3: the hints there when the start has loaded are the order of R2; one that comes later is
  // fresh. Adjusted while rendering, as React recommends for state that follows props.
  if (!isLoading && seen === null) {
    setSeen(present);
  } else if (!isLoading && seen !== null && seen.join() !== present.join()) {
    setFresh(freshHint(seen, present, fresh));
    setSeen(present);
    setFront(0);
  }
  if (isLoading) {
    return null;
  }
  const order = orderHints(present, fresh);
  const count = order.length;
  const index = count === 0 ? 0 : front % count;
  const frontKey = order[index];
  const frontHint = hints.find((hint) => hint.key === frontKey);
  const next = (): void => {
    setFront(index + 1);
  };
  return (
    <div className={styles.stack}>
      {count > 1 && <span className={styles.edge} aria-hidden="true" />}
      <AnimatePresence initial={false}>
        {frontHint !== undefined && (
          <FrontHint key={frontHint.key} isAlone={count === 1} onSwipe={next}>
            {frontHint.node}
          </FrontHint>
        )}
      </AnimatePresence>
      {count > 1 && (
        <PressableButton
          type="button"
          className={styles.count}
          aria-label={t('start.naechsterHinweis', { nummer: index + 1, anzahl: count })}
          onClick={next}
        >
          {t('start.hinweisZaehler', { nummer: index + 1, anzahl: count })}
        </PressableButton>
      )}
    </div>
  );
}

type Start = { readonly x: number; readonly pointerId: number };

function isInButton(target: EventTarget): boolean {
  return target instanceof Element && target.closest('button, a') !== null;
}

// W1: the front hint, swiped sideways it goes and the next comes; its buttons keep their own taps.
function FrontHint({
  isAlone,
  onSwipe,
  children,
}: {
  readonly isAlone: boolean;
  readonly onSwipe: () => void;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const isReduced = useReducedMotion() === true;
  const x = useMotionValue(0);
  const start = useRef<Start | null>(null);
  const isLeaving = useRef(false);
  return (
    <m.div
      className={styles.front}
      style={{ x }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0 } }}
      onPointerDown={(event) => {
        if (isLeaving.current || isInButton(event.target)) {
          return;
        }
        start.current = { x: event.clientX, pointerId: event.pointerId };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const from = start.current;
        if (from?.pointerId !== event.pointerId) {
          return;
        }
        const moved = event.clientX - from.x;
        x.set(isAlone ? moved * SINGLE_GIVE : moved);
      }}
      onPointerUp={(event) => {
        const from = start.current;
        start.current = null;
        if (from?.pointerId !== event.pointerId) {
          return;
        }
        const moved = event.clientX - from.x;
        if (isAlone || Math.abs(moved) < SIDEWAYS_PX) {
          void animate(x, 0, BACK);
          return;
        }
        isLeaving.current = true;
        if (isReduced) {
          onSwipe();
          return;
        }
        void animate(x, Math.sign(moved) * AWAY_PX, AWAY).then(onSwipe);
      }}
      onPointerCancel={() => {
        start.current = null;
        void animate(x, 0, BACK);
      }}
    >
      {children}
    </m.div>
  );
}
