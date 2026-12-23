import { m, useReducedMotion } from 'motion/react';
import { useEffect, useEffectEvent } from 'react';
import { cx } from './classNames';
import { SymbolIcon, type SymbolKind } from './Icons';
import { PressableButton } from './Pressable';
import { useSwipeAway } from './useSwipeAway';
import styles from './FloatingBanner.module.css';

/**
 * A transient message that floats at the top over the page and moves nothing (design I4-C U1,
 * X1, Architecture 13.6): it goes on its own after `durationMs`, a line below shows the time
 * left. Swiping it up or sideways or a tap on its text closes it at once; the button in it does
 * its own thing. Render it in `AnimatePresence` with a key per message, so a new message starts
 * its time anew. `holdMs` lets the time start later, with the line still full. Its symbol sits on a circle, orange or yellow for a warning, like the trophy of
 * the card after storing a result (design I4-D K1, one look for all floating messages). On the
 * start it lies exactly over the place of logo and hints, as wide as it (K-37 T2).
 */
export function FloatingBanner({
  tone = 'ok',
  symbol,
  title,
  text,
  action,
  durationMs,
  holdMs = 0,
  isOverStart = false,
  onClose,
}: {
  /** The colour of the circle: done, or something did not work. */
  readonly tone?: 'ok' | 'warning' | undefined;
  readonly symbol: SymbolKind;
  /** A line above the text, e.g. "Joker gezogen!" (design I6-C). */
  readonly title?: string | undefined;
  readonly text: string;
  readonly action?: { readonly label: string; readonly onClick: () => void } | undefined;
  readonly durationMs: number;
  /** How long the message waits before its time starts. */
  readonly holdMs?: number | undefined;
  /** Whether the start is shown, so the message covers its hints and never "Notizblock". */
  readonly isOverStart?: boolean;
  readonly onClose: () => void;
}): React.JSX.Element {
  const isReduced = useReducedMotion() === true;
  const swipe = useSwipeAway({ onAway: onClose });
  const onTimeUp = useEffectEvent(() => {
    swipe.close();
  });

  // External system: the clock. The message goes once it could be read.
  useEffect(() => {
    const timer = setTimeout(onTimeUp, holdMs + durationMs);
    return () => {
      clearTimeout(timer);
    };
  }, [durationMs, holdMs]);

  return (
    <m.div
      className={cx(styles.place, isOverStart && styles.overStart)}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2 }}
    >
      <m.div
        role="status"
        className={cx(styles.bar, tone === 'warning' && styles.warning)}
        style={swipe.style}
        {...swipe.handlers}
      >
        <span className={styles.symbol}>
          <SymbolIcon kind={symbol} />
        </span>
        {title === undefined ? (
          <span className={styles.text}>{text}</span>
        ) : (
          <span className={styles.text}>
            <strong className={styles.title}>{title}</strong>
            <small className={styles.note}>{text}</small>
          </span>
        )}
        {action !== undefined && (
          <PressableButton type="button" className={styles.action} onClick={action.onClick}>
            {action.label}
          </PressableButton>
        )}
        {/* As a whole `transform` the browser moves the line itself, even while the page is busy. */}
        {!isReduced && (
          <m.span
            className={styles.timeline}
            aria-hidden="true"
            initial={{ transform: 'scaleX(1)' }}
            animate={{ transform: 'scaleX(0)' }}
            transition={{ delay: holdMs / 1000, duration: durationMs / 1000, ease: 'linear' }}
          />
        )}
      </m.div>
    </m.div>
  );
}
