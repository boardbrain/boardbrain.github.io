import { useRef, type ReactNode } from 'react';
import { cx } from './classNames';
import styles from './PageHead.module.css';
import { PageTitle } from './PageTitle';
import { useReturningHead } from './useReturningHead';

type PageHeadProps = {
  readonly title: string;
  /** A line below the title, e.g. the day of a result. */
  readonly subtitle?: ReactNode;
  /** The back button. */
  readonly back?: ReactNode;
  /** A picture between the back button and the title, e.g. the symbol of a game. */
  readonly picture?: ReactNode;
  /** Controls to the right of the title, e.g. a search button. */
  readonly actions?: ReactNode;
  /**
   * The page never scrolls, such as the board of a match or a running score pad: the head only
   * stands there, below everything that moves over the page.
   */
  readonly isStill?: boolean;
};

/**
 * The head of a page, the same everywhere: back button, title and controls (design I2-G). It must
 * be a direct child of the `main` that holds the whole page, laid out as a column.
 *
 * On scrolling down it leaves the view like the rest of the page, so the screen belongs to the
 * content; on scrolling up it comes back from wherever one is, together with the filter
 * (`StickyBar`) and, on a wide screen, with the tabs in one row (`Tabs`), on a translucent surface
 * (design I6-D2 A3, F2, B2, L1, P1). A head with nothing but a title has nothing to offer and does
 * not come back.
 */
export function PageHead({
  title,
  subtitle,
  back,
  picture,
  actions,
  isStill = false,
}: PageHeadProps): React.JSX.Element {
  const headRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLSpanElement>(null);
  const hasControls = isShown(back) || isShown(actions);
  useReturningHead(headRef, surfaceRef, { hasControls, isStill });
  return (
    <div ref={headRef} className={cx(styles.head, !isStill && styles.returning)}>
      {!isStill && <span ref={surfaceRef} className={styles.surface} aria-hidden="true" />}
      <div className={styles.lead}>
        {back}
        {picture}
        <PageTitle title={title} subtitle={subtitle} />
      </div>
      {actions}
    </div>
  );
}

function isShown(node: ReactNode): boolean {
  return node !== undefined && node !== null && node !== false;
}
