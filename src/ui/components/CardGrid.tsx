import type { ReactNode, Ref } from 'react';
import { cx } from './classNames';
import styles from './CardGrid.module.css';

/**
 * The grid of a list of cards (K-41): every card has the format 5 : 7.4. `large` for games and
 * tables (2 columns on phones, 4 on tablets upright, 6 on wide screens), `small` for persons (3,
 * 5, 7). The cards go in as `CardItem`s.
 */
export function CardGrid({
  size,
  label,
  listRef,
  hint,
  hintClassName,
  children,
}: {
  readonly size: 'large' | 'small';
  readonly label?: string | undefined;
  /** The list of cards, e.g. to let them glide when sorted anew. */
  readonly listRef?: Ref<HTMLUListElement> | undefined;
  /** A short line below the cards. */
  readonly hint?: ReactNode;
  readonly hintClassName?: string | undefined;
  readonly children: ReactNode;
}): React.JSX.Element {
  return (
    <div className={styles.frame}>
      <ul ref={listRef} className={cx(styles.grid, styles[size])} aria-label={label}>
        {children}
      </ul>
      {hint !== undefined && <p className={hintClassName}>{hint}</p>}
    </div>
  );
}

/**
 * One place in a `CardGrid`; the card inside measures its parts in `cqi` of this place.
 */
export function CardItem({ children }: { readonly children: ReactNode }): React.JSX.Element {
  return <li className={styles.item}>{children}</li>;
}

/**
 * The shared parts of a card (K-41): frame, "new" card, corners, a name of at most two lines in a
 * fixed room, a line cut with "…".
 */
export const cardParts = {
  card: styles.card,
  newCard: styles.newCard,
  newLabel: styles.newLabel,
  corner: styles.corner,
  cornerBottom: styles.cornerBottom,
  nameSlot: styles.nameSlot,
  name: styles.name,
  line: styles.line,
} as const;
