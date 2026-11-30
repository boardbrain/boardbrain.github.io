import { animate, inView, useReducedMotion } from 'motion/react';
import { useEffect, useEffectEvent, useLayoutEffect, useRef, type RefObject } from 'react';
import { GlideMarker } from '@/ui/components/GlideMarker';
import { PressableButton } from '@/ui/components/Pressable';
import { cx } from '@/ui/components/classNames';
import styles from './StatsMotion.module.css';

// Design I3-D: numbers count, bars grow, rows glide; soft and without overshoot.
const COUNT = { duration: 0.8, ease: [0.22, 1, 0.36, 1] } as const;
const GROW = { duration: 0.75, ease: [0.22, 1, 0.36, 1] } as const;
const GLIDE = { duration: 0.55, ease: [0.22, 1, 0.36, 1] } as const;
const REVEAL = { duration: 0.75, ease: [0.22, 1, 0.36, 1] } as const;
const ROW = { duration: 0.45, ease: [0.22, 1, 0.36, 1] } as const;
// Share of an element on screen before its movement starts (PO 30.11.2026, I3-E).
const VISIBLE = 0.5;
// Rows entering together follow one another, all within ROW_STAGGER_MAX; a bar or number in a
// row starts a little after it.
const ROW_STAGGER = 0.06;
const ROW_STAGGER_MAX = 0.4;
const ROW_FOLLOW = 0.12;
// A row counts as entered once it is a little above the lower edge of the screen.
const ROW_MARGIN = '0px 0px -6% 0px';
const ROW_RISE = 10;
// Marks a row that appears by itself when it scrolls into view (useRowReveal).
const REVEAL_ROW = 'data-reveal';
const REVEALED = 'revealed';
const REVEAL_EVENT = 'statsreveal';

/**
 * Rows of the statistics appear one by one as they scroll into view (PO 30.11.2026, I3-E):
 * they rise a little and fade in; rows entering together follow one another. Every element
 * inside `root` with the attribute `data-reveal` is such a row; bars and numbers inside start
 * after their row (`whenVisible`). A new `key` (another filter) picks up new rows. The screen is
 * an external system (IntersectionObserver); without it (the tests) and with reduced motion the
 * rows simply stand.
 */
export function useRowReveal(root: RefObject<HTMLElement | null>, key: string): void {
  const isReduced = useReducedMotion() === true;
  // Hiding the new rows before they are painted (external system: the DOM and the screen).
  useLayoutEffect(() => {
    const container = root.current;
    if (container === null) {
      return;
    }
    const rows = Array.from(container.querySelectorAll(`[${REVEAL_ROW}]`)).filter(
      (row): row is HTMLElement => row instanceof HTMLElement && row.dataset.reveal !== REVEALED,
    );
    if (isReduced || !('IntersectionObserver' in window)) {
      for (const row of rows) {
        row.dataset.reveal = REVEALED;
      }
      return;
    }
    for (const row of rows) {
      row.style.opacity = '0';
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entering = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => entry.target)
          .filter((row) => row instanceof HTMLElement)
          .toSorted(
            (a, b) =>
              a.getBoundingClientRect().top - b.getBoundingClientRect().top ||
              a.getBoundingClientRect().left - b.getBoundingClientRect().left,
          );
        const step = Math.min(ROW_STAGGER, ROW_STAGGER_MAX / Math.max(1, entering.length - 1));
        entering.forEach((row, index) => {
          observer.unobserve(row);
          const delay = index * step;
          row.dataset.reveal = REVEALED;
          void animate(row, { opacity: [0, 1], y: [ROW_RISE, 0] }, { ...ROW, delay });
          row.dispatchEvent(new CustomEvent(REVEAL_EVENT, { detail: delay }));
        });
      },
      { rootMargin: ROW_MARGIN },
    );
    for (const row of rows) {
      observer.observe(row);
    }
    return () => {
      observer.disconnect();
    };
  }, [root, key, isReduced]);
}

/**
 * Starts a movement only once the element is at least half on screen, so nothing moves unseen
 * further down the page (PO 30.11.2026, I3-E). `prepare` puts the element into its start state
 * meanwhile. Motion's `inView` watches the screen (an external system). It watches the parent:
 * a bar scaled to 0 or clipped away has no area and would never count as on screen. Without an
 * IntersectionObserver (the tests) the movement starts at once. Returns the cleanup.
 */
export function whenVisible(
  element: Element,
  prepare: () => void,
  run: () => () => void,
): () => void {
  if (!('IntersectionObserver' in window)) {
    return run();
  }
  prepare();
  let stopRun: (() => void) | null = null;
  // Inside a row that has not appeared yet: start a little after the row (useRowReveal).
  const row = element.closest(`[${REVEAL_ROW}]`);
  if (row instanceof HTMLElement && row.dataset.reveal !== REVEALED) {
    let timer = 0;
    const follow = (event: Event): void => {
      const delay =
        event instanceof CustomEvent && typeof event.detail === 'number' ? event.detail : 0;
      timer = window.setTimeout(
        () => {
          stopRun ??= run();
        },
        (delay + ROW_FOLLOW) * 1000,
      );
    };
    row.addEventListener(REVEAL_EVENT, follow, { once: true });
    return () => {
      row.removeEventListener(REVEAL_EVENT, follow);
      window.clearTimeout(timer);
      stopRun?.();
    };
  }
  const stopWatching = inView(
    element.parentElement ?? element,
    () => {
      stopRun ??= run();
    },
    { amount: VISIBLE },
  );
  return () => {
    stopWatching();
    stopRun?.();
  };
}

/**
 * A number that counts from its previous value to the new one, from 0 the first time
 * (design I3-D). Motion writes the text directly, React renders only the final value.
 */
export function CountUp({
  value,
  format,
  className,
}: {
  readonly value: number;
  readonly format: (value: number) => string;
  readonly className?: string | undefined;
}): React.JSX.Element {
  const ref = useRef<HTMLSpanElement>(null);
  const previous = useRef(0);
  const isReduced = useReducedMotion() === true;
  const show = useEffectEvent((current: number): string => format(current));
  // Motion (external system) counts in the element.
  useEffect(() => {
    const element = ref.current;
    const from = previous.current;
    previous.current = value;
    if (element === null || isReduced || from === value) {
      return;
    }
    const stop = whenVisible(
      element,
      () => {
        element.textContent = show(from);
      },
      () => {
        const controls = animate(from, value, {
          ...COUNT,
          onUpdate: (current) => {
            element.textContent = show(current);
          },
        });
        return () => {
          controls.stop();
        };
      },
    );
    return () => {
      stop();
      element.textContent = show(value);
    };
  }, [value, isReduced]);
  return (
    <span ref={ref} className={cx(styles.number, className)}>
      {format(value)}
    </span>
  );
}

/**
 * The filling of a bar: it grows from its previous length to the new one, from nothing the first
 * time (design I3-D). `share` from 0 to 1.
 */
export function GrowBar({
  share,
  isVertical = false,
  className,
}: {
  readonly share: number;
  readonly isVertical?: boolean;
  readonly className?: string | undefined;
}): React.JSX.Element {
  const ref = useRef<HTMLSpanElement>(null);
  const previous = useRef(0);
  const isReduced = useReducedMotion() === true;
  const scale = Math.max(0, Math.min(1, share));
  const axis = isVertical ? 'scaleY' : 'scaleX';
  // Motion (external system) moves the bar.
  useEffect(() => {
    const element = ref.current;
    const from = previous.current;
    previous.current = scale;
    if (element === null || isReduced || from === scale) {
      return;
    }
    return whenVisible(
      element,
      () => {
        element.style.transform = `${axis}(${String(from)})`;
      },
      () => {
        const controls = animate(element, { [axis]: [from, scale] }, GROW);
        return () => {
          controls.stop();
        };
      },
    );
  }, [scale, axis, isReduced]);
  return (
    <span
      ref={ref}
      className={cx(isVertical ? styles.fillVertical : styles.fill, className)}
      style={{ transform: `${axis}(${String(scale)})` }}
    />
  );
}

/**
 * A bar that uncovers itself from the left the first time it comes into view, e.g. the place bar
 * with its numbers (PO 30.11.2026, I3-E); later changes show at once.
 */
export function RevealBar({
  className,
  label,
  children,
}: {
  readonly className?: string | undefined;
  readonly label: string;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const ref = useRef<HTMLSpanElement>(null);
  const isReduced = useReducedMotion() === true;
  // Motion (external system) uncovers the bar once it is on screen.
  useEffect(() => {
    const element = ref.current;
    if (element === null || isReduced) {
      return;
    }
    return whenVisible(
      element,
      () => {
        element.style.clipPath = 'inset(0 100% 0 0)';
      },
      () => {
        const controls = animate(
          element,
          { clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'] },
          REVEAL,
        );
        return () => {
          controls.stop();
          element.style.clipPath = '';
        };
      },
    );
  }, [isReduced]);
  return (
    <span ref={ref} className={className} role="img" aria-label={label}>
      {children}
    </span>
  );
}

/**
 * Rows marked with `data-flip` glide from their old to their new place when the order changes,
 * e.g. after another criterion (design I3-D). Positions relative to the container, so scrolling
 * in between does not count as a move.
 */
export function useGlide(container: RefObject<HTMLElement | null>, key: string): void {
  const positions = useRef(new Map<string, { x: number; y: number }>());
  const isReduced = useReducedMotion() === true;
  // Measuring the layout before it is painted (external system: the DOM and Motion).
  useLayoutEffect(() => {
    const root = container.current;
    if (root === null) {
      return;
    }
    const next = new Map<string, { x: number; y: number }>();
    for (const element of root.querySelectorAll<HTMLElement>('[data-flip]')) {
      const id = element.dataset.flip ?? '';
      const box = element.getBoundingClientRect();
      const base = root.getBoundingClientRect();
      const now = { x: box.left - base.left, y: box.top - base.top };
      next.set(id, now);
      const before = positions.current.get(id);
      if (!isReduced && before !== undefined && (before.x !== now.x || before.y !== now.y)) {
        void animate(element, { x: [before.x - now.x, 0], y: [before.y - now.y, 0] }, GLIDE);
      }
    }
    positions.current = next;
  }, [container, key, isReduced]);
}

/**
 * A choice of a few values with a marker that glides to the chosen one (design I3-D, the look of
 * the segments of the app). Too many values scroll sideways; the chosen one comes into view.
 */
export function SlidingSegments<K extends string>({
  label,
  options,
  selected,
  onSelect,
  isSmall = false,
  className,
}: {
  readonly label: string;
  readonly options: readonly { readonly key: K; readonly label: string; readonly note?: string }[];
  readonly selected: K;
  readonly onSelect: (key: K) => void;
  readonly isSmall?: boolean;
  readonly className?: string | undefined;
}): React.JSX.Element {
  const rootRef = useRef<HTMLDivElement>(null);
  const hasScrolled = useRef(false);
  const isReduced = useReducedMotion() === true;
  // Too many values: the chosen one comes into view (external system: the DOM).
  useLayoutEffect(() => {
    const root = rootRef.current;
    const chosen = root?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (root === null || chosen === null || chosen === undefined) {
      return;
    }
    const isFirst = !hasScrolled.current;
    hasScrolled.current = true;
    if (root.scrollWidth > root.clientWidth) {
      root.scrollTo({
        left: Math.max(0, chosen.offsetLeft - root.clientWidth / 2 + chosen.offsetWidth / 2),
        behavior: isReduced || isFirst ? 'auto' : 'smooth',
      });
    }
  }, [selected, options.length, isReduced]);
  return (
    <div
      ref={rootRef}
      role="radiogroup"
      aria-label={label}
      className={cx(styles.segments, isSmall && styles.small, className)}
    >
      <GlideMarker at={`${selected}:${String(options.length)}`} className={styles.thumb} />
      {options.map((option) => (
        <PressableButton
          key={option.key}
          type="button"
          role="radio"
          aria-checked={option.key === selected}
          className={styles.segment}
          onClick={() => {
            onSelect(option.key);
          }}
        >
          {option.label}
          {option.note !== undefined && <small className={styles.note}>{option.note}</small>}
        </PressableButton>
      ))}
    </div>
  );
}
