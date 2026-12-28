import type { ReactNode } from 'react';
import { BackButton } from './BackButton';
import { cx } from './classNames';
import { HeadPartsProvider } from './HeadPartsProvider';
import styles from './Page.module.css';
import { PageHead } from './PageHead';

type PageProps = {
  readonly title: string;
  /** A line below the title, e.g. the day of a result. */
  readonly subtitle?: string;
  /** A picture between the back button and the title, e.g. the symbol of a game. */
  readonly picture?: ReactNode;
  readonly intro?: string;
  /** Controls to the right of the heading, e.g. a search button. */
  readonly actions?: ReactNode;
  /**
   * The last child is a footer with buttons that stands at the bottom, above the card hand, also
   * below a short list (design I4-B).
   */
  readonly hasFooter?: boolean;
  /** Shows a back button; the address is used when there is no previous page (design D-3). */
  readonly backFallback?: string;
  readonly children?: ReactNode;
};

/**
 * Main area of a view with heading and optional introduction. Every view but the start has the
 * same width, padding and head height (design I2-G), so the back button keeps its place; a long
 * title keeps that height, too (`PageTitle`, K-42).
 */
export function Page({
  title,
  subtitle,
  picture,
  intro,
  actions,
  hasFooter,
  backFallback,
  children,
}: PageProps): React.JSX.Element {
  return (
    <main className={cx(styles.page, hasFooter === true && styles.withFooter)}>
      <HeadPartsProvider>
        <PageHead
          title={title}
          subtitle={subtitle}
          back={backFallback !== undefined && <BackButton fallback={backFallback} />}
          picture={picture}
          actions={actions}
        />
        {intro !== undefined && <p className={styles.intro}>{intro}</p>}
        {children}
      </HeadPartsProvider>
    </main>
  );
}
