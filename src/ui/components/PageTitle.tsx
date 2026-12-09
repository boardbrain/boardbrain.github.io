import { useRef, type ReactNode } from 'react';
import { cx } from './classNames';
import styles from './PageTitle.module.css';
import { useIsOverOneLine } from './useIsOverOneLine';

type PageTitleProps = {
  readonly title: string;
  /** A line below the title, e.g. the table of a match; cut with "…" in one line. */
  readonly subtitle?: ReactNode;
};

/**
 * Title of a page in its head, with an optional line below. A title that does not fit in one line
 * gets a smaller font and at most two lines, cut with "…", so the head keeps its height with every
 * name (K-42).
 */
export function PageTitle({ title, subtitle }: PageTitleProps): React.JSX.Element {
  const boxRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const isLong = useIsOverOneLine(boxRef, probeRef);
  return (
    <div
      ref={boxRef}
      className={cx(
        styles.titles,
        isLong && styles.long,
        subtitle !== undefined && styles.withSubtitle,
      )}
    >
      <h1 className={styles.title}>{title}</h1>
      {subtitle !== undefined && <div className={styles.subtitle}>{subtitle}</div>}
      {/* The title in one line at full size, only to measure it; the text comes from CSS, so it
          is neither read aloud nor found twice. */}
      <span ref={probeRef} className={styles.probe} data-text={title} aria-hidden="true" />
    </div>
  );
}
