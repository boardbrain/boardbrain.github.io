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
// A move shorter than this is a tap.
const TAP_PX = 6;
const AWAY = { duration: 0.18, ease: [0.4, 0, 1, 1] } as const;
const BACK = { type: 'spring', bounce: 0.2, duration: 0.3 } as const;
// K-37: the next hint comes up from the edge behind, as from a stack of cards.
const COME = { duration: 0.24, ease: [0, 0, 0.2, 1] } as const;
const AWAY_PX = 400;
const TAP_AWAY_PX = 80;

/** A lasting hint on the start: its key and the banner itself. */
export type Hint = {
  readonly key: HintKey;
  readonly node: React.ReactNode;
};

/**
 * The lasting hints on the start as one stack over the logo (K-37, design S5, K1, R3, W1): the logo
 * stays where it is and the front hint lies over it, so nothing on the start ever moves. Behind
 * it the edges of the others and on it "1/2"; a tap there or swiping the hint sideways anywhere
 * shows the next: the front one goes aside, the next comes up from the edge.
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
  const [leaveBy, setLeaveBy] = useState<LeaveBy>('tap');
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
  const next = (by: LeaveBy): void => {
    setLeaveBy(by);
    setFront(index + 1);
  };
  return (
    <div className={styles.stack}>
      {count > 1 && <span className={styles.edge} aria-hidden="true" />}
      {/* The hint that goes leaves the layout at once, the next comes up from the edge. */}
      <AnimatePresence initial={false} mode="popLayout" custom={leaveBy}>
        {frontHint !== undefined && (
          <FrontHint
            key={frontHint.key}
            counter={
              count > 1
                ? {
                    label: t('start.naechsterHinweis', { nummer: index + 1, anzahl: count }),
                    text: t('start.hinweisZaehler', { nummer: index + 1, anzahl: count }),
                  }
                : null
            }
            onNext={next}
          >
            {frontHint.node}
          </FrontHint>
        )}
      </AnimatePresence>
    </div>
  );
}

// How the front hint went: swiped away, it is already out of sight; tapped, it slides aside.
type LeaveBy = 'swipe' | 'tap';

const VARIANTS = {
  behind: { opacity: 0, scale: 0.965, y: 3 },
  front: { opacity: 1, scale: 1, y: 0, transition: COME },
  gone: (by: LeaveBy) =>
    by === 'swipe'
      ? { opacity: 0, transition: { duration: 0 } }
      : { x: -TAP_AWAY_PX, opacity: 0, transition: AWAY },
} as const;

type Start = {
  readonly x: number;
  readonly pointerId: number;
  /** Started on a button: its own click does the tap. */
  readonly isOnButton: boolean;
};

function isInButton(target: EventTarget): boolean {
  return target instanceof Element && target.closest('button, a') !== null;
}

// W1: the front hint; swiped sideways anywhere, also on its buttons and on "1/2", it goes and the
// next comes. A tap on a button stays its click, a swipe never clicks.
function FrontHint({
  counter,
  onNext,
  children,
  ref,
}: {
  readonly counter: { readonly label: string; readonly text: string } | null;
  readonly onNext: (by: LeaveBy) => void;
  readonly children: React.ReactNode;
  readonly ref?: React.Ref<HTMLDivElement>;
}): React.JSX.Element {
  const isReduced = useReducedMotion() === true;
  const x = useMotionValue(0);
  const start = useRef<Start | null>(null);
  const wasSwiped = useRef(false);
  const isLeaving = useRef(false);
  const isAlone = counter === null;
  return (
    <m.div
      ref={ref}
      className={styles.front}
      style={{ x }}
      variants={VARIANTS}
      initial="behind"
      animate="front"
      exit="gone"
      onPointerDown={(event) => {
        wasSwiped.current = false;
        if (isLeaving.current) {
          return;
        }
        const isOnButton = isInButton(event.target);
        start.current = { x: event.clientX, pointerId: event.pointerId, isOnButton };
        // On a button the click must still reach it; a touch keeps its pointer there anyway.
        if (!isOnButton) {
          event.currentTarget.setPointerCapture(event.pointerId);
        }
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
        wasSwiped.current = Math.abs(moved) >= TAP_PX;
        if (isAlone || Math.abs(moved) < SIDEWAYS_PX) {
          void animate(x, 0, BACK);
          return;
        }
        isLeaving.current = true;
        if (isReduced) {
          onNext('swipe');
          return;
        }
        void animate(x, Math.sign(moved) * AWAY_PX, AWAY).then(() => {
          onNext('swipe');
        });
      }}
      onPointerCancel={() => {
        start.current = null;
        void animate(x, 0, BACK);
      }}
      onClickCapture={(event) => {
        // A swipe that ended on a button is no click.
        if (wasSwiped.current) {
          wasSwiped.current = false;
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      {children}
      {counter !== null && (
        <PressableButton
          type="button"
          className={styles.count}
          aria-label={counter.label}
          onClick={() => {
            onNext('tap');
          }}
        >
          {counter.text}
        </PressableButton>
      )}
    </m.div>
  );
}
