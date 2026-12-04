import { animate, m, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { useEffect, useEffectEvent, useRef, type ReactNode } from 'react';
import { cx } from './classNames';
import { PressableButton } from './Pressable';
import styles from './FloatingBanner.module.css';

// Design I4-C X1: swiped this far sideways or up, the bar goes; a shorter move springs back.
const SIDEWAYS_PX = 60;
const UP_PX = 30;
// A move shorter than this is a tap.
const TAP_PX = 6;
const AWAY = { duration: 0.18, ease: [0.4, 0, 1, 1] } as const;
const BACK = { type: 'spring', bounce: 0.2, duration: 0.3 } as const;

type Start = { readonly x: number; readonly y: number; readonly pointerId: number };

/**
 * A transient message that floats at the top over the page and moves nothing (design I4-C U1,
 * X1, Architecture 13.6): it goes on its own after `durationMs`, a line below shows the time
 * left. Swiping it up or sideways or a tap on its text closes it at once; the button in it does
 * its own thing. Render it in `AnimatePresence` with a key per message, so a new message starts
 * its time anew.
 */
export function FloatingBanner({
  tone = 'ok',
  icon,
  text,
  action,
  durationMs,
  onClose,
}: {
  /** The colour of the symbol: done, or something did not work. */
  readonly tone?: 'ok' | 'warning';
  readonly icon?: ReactNode;
  readonly text: string;
  readonly action?: { readonly label: string; readonly onClick: () => void } | undefined;
  readonly durationMs: number;
  readonly onClose: () => void;
}): React.JSX.Element {
  const isReduced = useReducedMotion() === true;
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const opacity = useTransform(() =>
    Math.max(0.2, 1 - (Math.abs(x.get()) + Math.abs(y.get())) / 200),
  );
  const start = useRef<Start | null>(null);
  const isClosing = useRef(false);
  const onTimeUp = useEffectEvent(() => {
    close(0, 0);
  });

  // External system: the clock. The message goes once it could be read.
  useEffect(() => {
    const timer = setTimeout(onTimeUp, durationMs);
    return () => {
      clearTimeout(timer);
    };
  }, [durationMs]);

  function close(sideways: number, up: number): void {
    if (isClosing.current) {
      return;
    }
    isClosing.current = true;
    if (isReduced || (sideways === 0 && up === 0)) {
      onClose();
      return;
    }
    void Promise.all([animate(x, sideways * 400, AWAY), animate(y, up * 120, AWAY)]).then(onClose);
  }

  return (
    <m.div
      className={styles.place}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2 }}
    >
      <m.div
        role="status"
        className={cx(styles.bar, tone === 'warning' && styles.warning)}
        style={{ x, y, opacity }}
        onPointerDown={(event) => {
          if (event.target instanceof Element && event.target.closest('button') !== null) {
            return;
          }
          start.current = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const from = start.current;
          if (from?.pointerId !== event.pointerId) {
            return;
          }
          x.set(event.clientX - from.x);
          y.set(Math.min(0, event.clientY - from.y));
        }}
        onPointerUp={(event) => {
          const from = start.current;
          if (from?.pointerId !== event.pointerId) {
            return;
          }
          start.current = null;
          const dx = event.clientX - from.x;
          const dy = event.clientY - from.y;
          if (Math.abs(dx) > SIDEWAYS_PX) {
            close(Math.sign(dx), 0);
          } else if (dy < -UP_PX) {
            close(0, -1);
          } else if (Math.abs(dx) < TAP_PX && Math.abs(dy) < TAP_PX) {
            close(0, -1);
          } else {
            void animate(x, 0, BACK);
            void animate(y, 0, BACK);
          }
        }}
        onPointerCancel={() => {
          start.current = null;
          void animate(x, 0, BACK);
          void animate(y, 0, BACK);
        }}
      >
        {icon}
        <span className={styles.text}>{text}</span>
        {action !== undefined && (
          <PressableButton type="button" className={styles.action} onClick={action.onClick}>
            {action.label}
          </PressableButton>
        )}
        {!isReduced && (
          <m.span
            className={styles.timeline}
            aria-hidden="true"
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: durationMs / 1000, ease: 'linear' }}
          />
        )}
      </m.div>
    </m.div>
  );
}
