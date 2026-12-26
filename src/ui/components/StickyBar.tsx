import { useRef } from 'react';
import { cx } from './classNames';
import { useContentBelow, useHeadPart } from './headParts';
import styles from './StickyBar.module.css';

/**
 * A bar above a list that comes and goes with the head of its page, e.g. the filter of the
 * statistics and the results (design I6-D2 F2; from K-39 until then it stayed at the top all the
 * time). It lies on the surface of the head, see `PageHead`.
 */
export function StickyBar({
  className,
  listOf = null,
  children,
}: {
  /** Spacing and layout of the bar. */
  readonly className?: string | undefined;
  /**
   * The choice that the list below shows: with another one, a new list begins right below the bar.
   * Without it the page stays where it is, e.g. at the same section of the statistics.
   */
  readonly listOf?: string | null;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  useHeadPart('bar', ref);
  useContentBelow('bar', listOf);
  return (
    <div ref={ref} className={cx(styles.bar, className)}>
      {children}
    </div>
  );
}
