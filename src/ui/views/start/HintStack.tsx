import { AnimatePresence, animate, m, useMotionValue, useReducedMotion } from 'motion/react';
import { useImperativeHandle, useRef, useState } from 'react';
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
// The hint behind: a little narrower and lower, like the next card of a stack.
const BACK_SCALE = 0.965;
const BACK_Y = 3;
const BEHIND = { duration: 0.2, delay: 0.15 } as const;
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
 * it the next hint, a little smaller, and on the edges "1/2", which stay; a tap there or swiping
 * sideways anywhere on the stack shows the next: the front one goes aside, the next comes forward.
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
  // How high the hint was that went; the next one grows or shrinks from there.
  const [fromHeight, setFromHeight] = useState<number | null>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const handles = useRef<Partial<Record<HintKey, FrontHandle | null>>>({});
  const start = useRef<Start | null>(null);
  const wasSwiped = useRef(false);
  // R3: the hints there when the start has loaded are the order of R2; one that comes later is
  // fresh. Adjusted while rendering, as React recommends for state that follows props.
  if (!isLoading && seen === null) {
    setSeen(present);
  } else if (!isLoading && seen !== null && seen.join() !== present.join()) {
    setFresh(freshHint(seen, present, fresh));
    setSeen(present);
    setFront(0);
    setFromHeight(null);
  }
  if (isLoading) {
    return null;
  }
  const order = orderHints(present, fresh);
  const count = order.length;
  const index = count === 0 ? 0 : front % count;
  const frontKey = order[index];
  const frontHint = hints.find((hint) => hint.key === frontKey);
  const backKey = count > 1 ? order[(index + 1) % count] : undefined;
  const backHint = hints.find((hint) => hint.key === backKey);
  const next = (by: LeaveBy): void => {
    setLeaveBy(by);
    setFromHeight(stackRef.current?.offsetHeight ?? null);
    setFront(index + 1);
  };
  const handleOfFront = (): FrontHandle | null =>
    frontKey === undefined ? null : (handles.current[frontKey] ?? null);
  return (
    // W1: the whole stack takes the swipe, also on the buttons and on "1/2"; only the front hint
    // moves, the hint behind and "1/2" stay.
    <div
      ref={stackRef}
      className={styles.stack}
      onPointerDown={(event) => {
        wasSwiped.current = false;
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
        handleOfFront()?.drag(event.clientX - from.x);
      }}
      onPointerUp={(event) => {
        const from = start.current;
        start.current = null;
        if (from?.pointerId !== event.pointerId) {
          return;
        }
        const moved = event.clientX - from.x;
        wasSwiped.current = Math.abs(moved) >= TAP_PX;
        handleOfFront()?.release(moved);
      }}
      onPointerCancel={() => {
        start.current = null;
        handleOfFront()?.release(0);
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
      {/* The next hint lies behind, a little smaller and not to be used, so a swipe shows what
          comes; once it moved to the front, the one after it fades in behind. */}
      <AnimatePresence initial={false}>
        {backHint !== undefined && (
          <m.div
            key={backHint.key}
            className={styles.back}
            aria-hidden="true"
            inert
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: BEHIND }}
            exit={{ opacity: 0, transition: { duration: 0 } }}
          >
            {backHint.node}
          </m.div>
        )}
      </AnimatePresence>
      {/* The hint that goes leaves the layout at once, the next comes forward from behind. */}
      <AnimatePresence initial={false} mode="popLayout" custom={leaveBy}>
        {frontHint !== undefined && (
          <FrontHint
            key={frontHint.key}
            handle={(handle) => {
              handles.current[frontHint.key] = handle;
            }}
            isAlone={count === 1}
            fromHeight={fromHeight}
            onSwiped={() => {
              next('swipe');
            }}
          >
            {frontHint.node}
          </FrontHint>
        )}
      </AnimatePresence>
      {count > 1 && (
        <PressableButton
          type="button"
          className={styles.count}
          aria-label={t('start.naechsterHinweis', { nummer: index + 1, anzahl: count })}
          onClick={() => {
            next('tap');
          }}
        >
          {t('start.hinweisZaehler', { nummer: index + 1, anzahl: count })}
        </PressableButton>
      )}
    </div>
  );
}

// How the front hint went: swiped away, it is already out of sight; tapped, it slides aside.
type LeaveBy = 'swipe' | 'tap';

const VARIANTS = {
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

/** What the stack tells the front hint while a finger moves it. */
type FrontHandle = {
  readonly drag: (moved: number) => void;
  readonly release: (moved: number) => void;
};

// W1: the front hint follows the finger; far enough sideways it goes and the next comes, a
// shorter move springs back. A single hint gives way only a little. Coming forward, it starts as
// high as the one that went (`fromHeight`), so one line and two lines change smoothly.
function FrontHint({
  handle,
  isAlone,
  fromHeight,
  onSwiped,
  children,
  ref,
}: {
  readonly handle: React.Ref<FrontHandle>;
  readonly isAlone: boolean;
  readonly fromHeight: number | null;
  readonly onSwiped: () => void;
  readonly children: React.ReactNode;
  readonly ref?: React.Ref<HTMLDivElement>;
}): React.JSX.Element {
  const isReduced = useReducedMotion() === true;
  const x = useMotionValue(0);
  const isLeaving = useRef(false);
  useImperativeHandle(handle, () => ({
    drag(moved) {
      if (!isLeaving.current) {
        x.set(isAlone ? moved * SINGLE_GIVE : moved);
      }
    },
    release(moved) {
      if (isLeaving.current) {
        return;
      }
      if (isAlone || Math.abs(moved) < SIDEWAYS_PX) {
        void animate(x, 0, BACK);
        return;
      }
      isLeaving.current = true;
      if (isReduced) {
        onSwiped();
        return;
      }
      void animate(x, Math.sign(moved) * AWAY_PX, AWAY).then(onSwiped);
    },
  }));
  return (
    <m.div
      ref={ref}
      className={styles.front}
      style={{ x }}
      variants={VARIANTS}
      // Seen behind already, so it only grows to the front; fading in, the logo would shine through.
      initial={{
        opacity: 1,
        scaleX: BACK_SCALE,
        y: BACK_Y,
        height: isReduced || fromHeight === null ? 'auto' : fromHeight,
      }}
      animate={{ opacity: 1, scaleX: 1, y: 0, height: 'auto', transition: COME }}
      exit="gone"
    >
      {children}
    </m.div>
  );
}
