import type { ReactNode } from 'react';
import { CheckIcon } from '@/ui/components/Icons';
import { PressableButton } from '@/ui/components/Pressable';
import { cx } from '@/ui/components/classNames';
import overview from '@/ui/views/management/Overview.module.css';
import styles from './MarkRow.module.css';

const MARK_ICON_SIZE = 16;

/**
 * A table, game or match to mark for a partial export (US-EI-02 AK-1, design I4-B M1): the whole
 * row is a checkbox with the circle at the right. `markId` lets holding and dragging find the row
 * (design I4-B Z1).
 */
export function MarkRow({
  markId,
  label,
  title,
  note,
  picture,
  extra,
  isMarked,
  isDimmed = false,
  onToggle,
}: {
  readonly markId: string;
  /** Name for screen readers, e.g. "Uno, 19:30, Anna gewinnt". */
  readonly label: string;
  readonly title: string;
  readonly note: string | null;
  readonly picture: ReactNode;
  /** Beside the text, e.g. the winners of a match. */
  readonly extra?: ReactNode;
  readonly isMarked: boolean;
  readonly isDimmed?: boolean;
  readonly onToggle: () => void;
}): React.JSX.Element {
  return (
    <PressableButton
      type="button"
      role="checkbox"
      aria-checked={isMarked}
      aria-label={label}
      data-mark-id={markId}
      className={cx(overview.row, styles.row, isDimmed && styles.dimmed)}
      onClick={onToggle}
    >
      {picture}
      <span className={overview.rowText}>
        <strong className={overview.rowTitle}>{title}</strong>
        {note !== null && <span className={overview.rowNote}>{note}</span>}
      </span>
      {extra}
      <span className={styles.mark} aria-hidden="true">
        <CheckIcon size={MARK_ICON_SIZE} />
      </span>
    </PressableButton>
  );
}

/**
 * A symbol in a small box at the start of a row, e.g. the table (design I4-B).
 */
export function IconBox({ children }: { readonly children: ReactNode }): React.JSX.Element {
  return (
    <span className={styles.iconBox} aria-hidden="true">
      {children}
    </span>
  );
}
