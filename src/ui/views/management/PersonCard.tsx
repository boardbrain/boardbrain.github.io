import type { Person, PersonTable } from '@/core/model';
import { t } from '@/i18n/t';
import styles from './PersonCard.module.css';
import { cardParts } from '@/ui/components/CardGrid';
import { cx } from '@/ui/components/classNames';
import { PressableLink } from '@/ui/components/Pressable';
import { Initial } from '@/ui/components/Initial';

// At most this many colour dots; with more tables one less plus "+n", so they fit in one line.
const MAX_DOTS = 5;

type PersonCardProps = {
  readonly person: Person;
  readonly tables: readonly PersonTable[];
};

/**
 * A person as a small playing card in the person list (design I1-E, L1; layout K3 of
 * docs/design/i1e-person-cards-final-preview.html): the number of tables
 * in the corners, the initial, the name, the person's colour at each table and the names of the
 * tables (US-VW-05 AK-1). The whole card opens the person (AK-2).
 */
export function PersonCard({ person, tables }: PersonCardProps): React.JSX.Element {
  const tableNames =
    tables.length === 0
      ? t('personen.keinTisch')
      : tables.map(({ group }) => group.name).join(', ');
  const dots = tables.length > MAX_DOTS ? tables.slice(0, MAX_DOTS - 1) : tables;
  const hidden = tables.length - dots.length;
  return (
    <PressableLink
      look="card"
      to={`/verwaltung/personen/${person.id}`}
      className={cx(cardParts.card, styles.card, tables.length === 0 && styles.alone)}
      aria-label={t('personen.karte', { name: person.name, tische: tableNames })}
    >
      <span className={cardParts.corner} aria-hidden="true">
        {tables.length}
      </span>
      <span className={styles.initial} aria-hidden="true">
        <Initial name={person.name} />
      </span>
      <span className={styles.name}>{person.name}</span>
      {/* Also without tables, so every card has the same rows (layout K3). */}
      <span className={styles.dots} aria-hidden="true">
        {dots.map(({ group, member }) => (
          <span
            key={group.id}
            className={styles.dot}
            style={{ background: `var(--color-group-${member.groupColor})` }}
          />
        ))}
        {hidden > 0 && (
          <span className={styles.more}>{t('personen.weitere', { anzahl: hidden })}</span>
        )}
      </span>
      <span className={styles.tables}>{tableNames}</span>
      <span className={cardParts.cornerBottom} aria-hidden="true">
        {tables.length}
      </span>
    </PressableLink>
  );
}
