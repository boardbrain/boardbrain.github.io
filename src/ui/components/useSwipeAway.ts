import {
  animate,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { useRef } from 'react';

// Design I4-C X1: swiped this far sideways or up, the message goes; a shorter move springs back.
const SIDEWAYS_PX = 60;
const UP_PX = 30;
// A move shorter than this is a tap.
const TAP_PX = 6;
const AWAY = { duration: 0.18, ease: [0.4, 0, 1, 1] } as const;
const BACK = { type: 'spring', bounce: 0.2, duration: 0.3 } as const;

type Start = {
  readonly x: number;
  readonly y: number;
  readonly pointerId: number;
  /** Started on a button: its own click does the tap. */
  readonly isOnButton: boolean;
};

/**
 * What a transient message needs to be swiped away (design I4-C X1, Architecture 13.6).
 */
export type SwipeAway = {
  readonly style: {
    readonly x: MotionValue<number>;
    readonly y: MotionValue<number>;
    readonly opacity: MotionValue<number>;
  };
  readonly handlers: {
    readonly onPointerDown: (event: React.PointerEvent<HTMLElement>) => void;
    readonly onPointerMove: (event: React.PointerEvent<HTMLElement>) => void;
    readonly onPointerUp: (event: React.PointerEvent<HTMLElement>) => void;
    readonly onPointerCancel: () => void;
    readonly onClickCapture: (event: React.MouseEvent<HTMLElement>) => void;
  };
  /** Closes at once, e.g. when its time is up; once only. */
  readonly close: () => void;
};

function isInButton(target: EventTarget): boolean {
  return target instanceof Element && target.closest('button') !== null;
}

/**
 * Swiping a transient message away (design I4-C X1): up or sideways it goes, a shorter move
 * springs back; a tap on the message closes it too. With `isButtonSwipeable`
 * a message that is itself a button (the card "Ergebnis gespeichert" on the start) can be swiped
 * too; a tap there stays the click of the button, and a swipe never clicks. Otherwise buttons in
 * the message do their own thing.
 */
export function useSwipeAway({
  onAway,
  isButtonSwipeable = false,
}: {
  readonly onAway: () => void;
  readonly isButtonSwipeable?: boolean;
}): SwipeAway {
  const isReduced = useReducedMotion() === true;
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const opacity = useTransform(() =>
    Math.max(0.2, 1 - (Math.abs(x.get()) + Math.abs(y.get())) / 200),
  );
  const start = useRef<Start | null>(null);
  const wasSwiped = useRef(false);
  const isClosing = useRef(false);

  function away(sideways: number, up: number): void {
    if (isClosing.current) {
      return;
    }
    isClosing.current = true;
    if (isReduced || (sideways === 0 && up === 0)) {
      onAway();
      return;
    }
    void Promise.all([animate(x, sideways * 400, AWAY), animate(y, up * 120, AWAY)]).then(onAway);
  }

  function springBack(): void {
    void animate(x, 0, BACK);
    void animate(y, 0, BACK);
  }

  return {
    style: { x, y, opacity },
    handlers: {
      onPointerDown(event) {
        wasSwiped.current = false;
        const isOnButton = isInButton(event.target);
        if (isOnButton && !isButtonSwipeable) {
          return;
        }
        start.current = {
          x: event.clientX,
          y: event.clientY,
          pointerId: event.pointerId,
          isOnButton,
        };
        // On a button the click must still reach it; a touch keeps its pointer there anyway.
        if (!isOnButton) {
          event.currentTarget.setPointerCapture(event.pointerId);
        }
      },
      onPointerMove(event) {
        const from = start.current;
        if (from?.pointerId !== event.pointerId) {
          return;
        }
        x.set(event.clientX - from.x);
        y.set(Math.min(0, event.clientY - from.y));
      },
      onPointerUp(event) {
        const from = start.current;
        if (from?.pointerId !== event.pointerId) {
          return;
        }
        start.current = null;
        const dx = event.clientX - from.x;
        const dy = event.clientY - from.y;
        const isTap = Math.abs(dx) < TAP_PX && Math.abs(dy) < TAP_PX;
        wasSwiped.current = !isTap;
        if (Math.abs(dx) > SIDEWAYS_PX) {
          away(Math.sign(dx), 0);
        } else if (dy < -UP_PX) {
          away(0, -1);
        } else if (isTap) {
          if (!from.isOnButton) {
            away(0, -1);
          }
        } else {
          springBack();
        }
      },
      onPointerCancel() {
        start.current = null;
        springBack();
      },
      onClickCapture(event) {
        // A swipe that ended on the button is no click.
        if (wasSwiped.current) {
          wasSwiped.current = false;
          event.preventDefault();
          event.stopPropagation();
        }
      },
    },
    close() {
      away(0, 0);
    },
  };
}
