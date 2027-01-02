import { t } from '@/i18n/t';
import styles from './PlayingCard.module.css';
import { PressableLink } from './Pressable';

const ICON_SIZE = 34;

type PlayingCardProps = {
  readonly to: string;
  readonly title: string;
  readonly count: number;
  /** Symbol of the area; decorative. */
  readonly icon: (props: { readonly size?: number | undefined }) => React.JSX.Element;
  /** Small line below the title, e.g. the first names. */
  readonly note?: string | undefined;
  /** Position in a fan or grid, set by the parent. */
  readonly className?: string | undefined;
};

/**
 * An area of the app as a playing card (design D-3): the count in two corners like a card
 * index, the symbol and the name in the middle. The whole card is a link.
 */
export function PlayingCard({
  to,
  title,
  count,
  icon,
  note,
  className,
}: PlayingCardProps): React.JSX.Element {
  return (
    <PressableLink
      to={to}
      look="card"
      className={[styles.card, className].filter((name) => typeof name === 'string').join(' ')}
      aria-label={t('karten.karte', { name: title, anzahl: count })}
    >
      <span className={styles.corner} aria-hidden="true">
        {count}
      </span>
      <span className={styles.icon}>{icon({ size: ICON_SIZE })}</span>
      <span className={styles.title}>{title}</span>
      {note !== undefined && note !== '' && <span className={styles.note}>{note}</span>}
      <span className={styles.cornerBottom} aria-hidden="true">
        {count}
      </span>
    </PressableLink>
  );
}

/**
 * The place of a playing card while its data still load: as large as the card, but invisible, so
 * nothing moves once the card comes (start view on opening the app). It holds an empty symbol and
 * title, because in a low window these lines make the card higher than its format 5:7.
 */
export function PlayingCardSpace({
  className,
}: {
  /** Position in a fan or grid, set by the parent. */
  readonly className?: string | undefined;
}): React.JSX.Element {
  return (
    <span
      className={[styles.card, styles.space, className]
        .filter((name) => typeof name === 'string')
        .join(' ')}
      aria-hidden="true"
    >
      <span className={styles.icon}>
        <svg width={ICON_SIZE} height={ICON_SIZE} />
      </span>
      <span className={styles.title}>&nbsp;</span>
    </span>
  );
}
