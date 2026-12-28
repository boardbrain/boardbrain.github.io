import { AnimatePresence, m, useIsPresent, useMotionValue, useReducedMotion } from 'motion/react';
import { useRef, type ReactNode } from 'react';
import { cx } from './classNames';
import { glideIntoView } from './glideScroll';
import styles from './Unfold.module.css';

// Clipped only while moving, so a focus ring or a golden nudge inside is not cut off once open.
// `transitionEnd` did not take the clipping back reliably (PO 25.11.2026: the nudge of "Neue
// Person" was cut off); the panel lifts it itself when it has opened.
// `clip` and not `hidden`: a hidden panel can still be scrolled inside, by the browser when a field
// in it takes the focus. It jumped back once open, and a tap in between was lost (#132).
const VARIANTS = {
  closed: { height: 0, opacity: 0, overflow: 'clip' },
  open: { height: 'auto', opacity: 1 },
};
const TRANSITION = { duration: 0.2, ease: 'easeOut' } as const;
const QUICK = { duration: 0.15, ease: 'easeOut' } as const;

type UnfoldProps = {
  readonly isOpen: boolean;
  /** Rows inside are divided like the rows of a group (the options of a match). */
  readonly isDivided?: boolean;
  /** For a short message: a little quicker. */
  readonly isQuick?: boolean;
  /** The page stays where it is instead of gliding to what has opened. */
  readonly isStill?: boolean;
  readonly className?: string | undefined;
  readonly children: ReactNode;
};

/**
 * Content that a control reveals, such as settings, a form, a search or a message (design I2-C
 * page 3, feedback of the product owner): it opens smoothly instead of pushing the page down at
 * once, and the page then glides just far enough to show it whole, above the card hand. When it
 * closes at the end of a page, the page moves up with it (K-57). On the first render it is shown
 * without opening.
 */
export function Unfold({
  isOpen,
  isDivided = false,
  isQuick = false,
  isStill = false,
  className,
  children,
}: UnfoldProps): React.JSX.Element {
  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <Panel
          key="unfold"
          className={cx(styles.unfold, isDivided && styles.divided, className)}
          isQuick={isQuick}
          isStill={isStill}
        >
          {children}
        </Panel>
      )}
    </AnimatePresence>
  );
}

function Panel({
  className,
  isQuick,
  isStill,
  children,
}: {
  readonly className: string;
  readonly isQuick: boolean;
  readonly isStill: boolean;
  readonly children: ReactNode;
}): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  const height = useMotionValue<number | string>('auto');
  // A finger that came down while it opened: the page must not glide away under it (K-58).
  const isPressed = useRef(false);
  const isReduced = useReducedMotion() === true;
  // While closing it is gone for screen readers, taps and tests.
  const isPresent = useIsPresent();
  return (
    <m.div
      ref={ref}
      className={className}
      style={{ height }}
      variants={VARIANTS}
      initial="closed"
      animate="open"
      exit="closed"
      transition={isQuick ? QUICK : TRANSITION}
      aria-hidden={isPresent ? undefined : true}
      inert={!isPresent}
      onPointerDown={() => {
        isPressed.current = true;
      }}
      onPointerUp={() => {
        isPressed.current = false;
      }}
      onPointerCancel={() => {
        isPressed.current = false;
      }}
      onAnimationStart={(definition) => {
        if (definition === 'closed' && ref.current !== null) {
          ref.current.style.overflow = 'clip';
          // From `auto`, Motion would measure the panel at the height 0 first. The page gets short
          // for that moment, and the browser moves it up for good: it jumped (K-57).
          if (height.get() === 'auto') height.set(ref.current.getBoundingClientRect().height);
        }
      }}
      onAnimationComplete={(definition) => {
        if (definition === 'open' && ref.current !== null) {
          ref.current.style.overflow = 'visible';
          if (!isStill && !isPressed.current) glideIntoView(ref.current, 'nearest', isReduced);
        }
      }}
    >
      {children}
    </m.div>
  );
}
