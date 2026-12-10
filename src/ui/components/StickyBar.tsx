import { animate, useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { cx } from './classNames';
import styles from './StickyBar.module.css';

// The backdrop comes and goes softly (K-39, PO 09.12.2026).
const FADE = { duration: 0.2, ease: 'easeOut' } as const;

/**
 * A bar that stays at the top of the view while the content scrolls below it, e.g. the filter of
 * the statistics and the results (K-39). At rest it lies on the page without a background of its
 * own; only once content scrolls beneath it, a translucent backdrop fades in that blurs the
 * content and lets the light of the page through. The scrolling is an external system
 * (IntersectionObserver); without it (the tests) the bar stays without a backdrop.
 */
export function StickyBar({
  className,
  children,
}: {
  /** Spacing and layout of the bar. */
  readonly className?: string | undefined;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const barRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLSpanElement>(null);
  const isReduced = useReducedMotion() === true;

  // IntersectionObserver (external system): stuck once the bar touches the top of its scroller.
  useEffect(() => {
    const bar = barRef.current;
    const backdrop = backdropRef.current;
    const scroller = bar === null ? null : scrollerOf(bar);
    if (bar === null || backdrop === null || !('IntersectionObserver' in window)) {
      return undefined;
    }
    let isShown = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry === undefined) {
          return;
        }
        // The root is 1 px lower at the top: a bar stuck at the top no longer lies fully in it.
        const top = entry.rootBounds?.top ?? 0;
        const isStuck = entry.intersectionRatio < 1 && entry.boundingClientRect.top <= top;
        if (isStuck !== isShown) {
          isShown = isStuck;
          void animate(backdrop, { opacity: isStuck ? 1 : 0 }, isReduced ? { duration: 0 } : FADE);
        }
      },
      { root: scroller, rootMargin: '-1px 0px 0px 0px', threshold: [1] },
    );
    observer.observe(bar);
    return () => {
      observer.disconnect();
    };
  }, [isReduced]);

  return (
    <div ref={barRef} className={cx(styles.bar, className)}>
      <span ref={backdropRef} className={styles.backdrop} aria-hidden="true" />
      {children}
    </div>
  );
}

// The nearest ancestor that scrolls; without one the window.
function scrollerOf(element: HTMLElement): HTMLElement | null {
  for (let parent = element.parentElement; parent !== null; parent = parent.parentElement) {
    const { overflowY } = getComputedStyle(parent);
    if (overflowY === 'auto' || overflowY === 'scroll') {
      return parent;
    }
  }
  return null;
}
