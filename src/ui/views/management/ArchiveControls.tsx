import { useState, type ReactNode } from 'react';
import { t } from '@/i18n/t';
import {
  ArchiveIcon,
  ChevronDownIcon,
  ChevronIcon,
  PenIcon,
  UndoIcon,
} from '@/ui/components/Icons';
import { PillButton } from '@/ui/components/PillButton';
import { PressableButton, PressableLink } from '@/ui/components/Pressable';
import { cx } from '@/ui/components/classNames';
import type { TableLink } from './archiveModel';
import styles from './ArchiveControls.module.css';

const ACTION_ICON_SIZE = 17;
const STRIPE_ICON_SIZE = 18;
const PILL_ICON_SIZE = 15;
const FOLD_ICON_SIZE = 16;
const LINK_ICON_SIZE = 14;
const NOTE_ICON_SIZE = 15;

type ManageActionsProps = {
  /** "Bearbeiten" or "Umbenennen": a link to the editor or a button. */
  readonly edit: { readonly label: string } & (
    | { readonly to: string; readonly onClick?: never }
    | { readonly onClick: () => void; readonly to?: never }
  );
  /** `null` on an archived page, where "Wiederbeleben" lives in the stripe, and for a result. */
  readonly onArchive: (() => void) | null;
  readonly deleteLabel: string;
  readonly onDelete: () => void;
};

/**
 * "Bearbeiten · Archivieren" as text with a symbol and "… löschen" in red below on the pages of a
 * person, table and game (design I5-B Q1, US-VW-01, US-VW-03, US-VW-04), and as "Bearbeiten" and
 * "Ergebnis löschen" on the page of a result (US-ER-05).
 */
export function ManageActions({
  edit,
  onArchive,
  deleteLabel,
  onDelete,
}: ManageActionsProps): React.JSX.Element {
  const editContent = (
    <>
      <PenIcon size={ACTION_ICON_SIZE} />
      {edit.label}
    </>
  );
  return (
    <div className={styles.actions}>
      <div className={styles.row}>
        {edit.to === undefined ? (
          <PressableButton type="button" className={styles.action} onClick={edit.onClick}>
            {editContent}
          </PressableButton>
        ) : (
          <PressableLink to={edit.to} className={styles.action}>
            {editContent}
          </PressableLink>
        )}
        {onArchive !== null && (
          <PressableButton type="button" className={styles.action} onClick={onArchive}>
            <ArchiveIcon size={ACTION_ICON_SIZE} />
            {t('archiv.archivieren')}
          </PressableButton>
        )}
      </div>
      <PressableButton type="button" className={styles.delete} onClick={onDelete}>
        {deleteLabel}
      </PressableButton>
    </div>
  );
}

/**
 * The stripe of an archived page with "Wiederbeleben" (design I5-B S1): below the tabs, so they
 * stay at the same height in the whole app; on pages without tabs below the head.
 */
export function ArchivedStripe({
  className,
  onRevive,
}: {
  readonly className?: string | undefined;
  readonly onRevive: () => void;
}): React.JSX.Element {
  return (
    <div className={cx(styles.stripe, className)}>
      <ArchiveIcon size={STRIPE_ICON_SIZE} />
      <span className={styles.stripeText}>{t('archiv.archiviert')}</span>
      <PillButton icon={<UndoIcon size={PILL_ICON_SIZE} />} onClick={onRevive}>
        {t('archiv.wiederbeleben')}
      </PillButton>
    </div>
  );
}

/**
 * The archived ones at the end of a list, folded as "Archiviert · n" (design I5-B C, K6); the same
 * in every list of the app. Open while a search is running, so its hits show.
 */
export function ArchiveFold({
  count,
  isOpenAnyway = false,
  children,
}: {
  readonly count: number;
  readonly isOpenAnyway?: boolean;
  readonly children: ReactNode;
}): React.JSX.Element | null {
  const [isExpanded, setIsExpanded] = useState(false);
  if (count === 0) {
    return null;
  }
  const isOpen = isExpanded || isOpenAnyway;
  return (
    <div className={styles.foldArea}>
      <PressableButton
        type="button"
        className={cx(styles.fold, isOpen && styles.open)}
        aria-expanded={isOpen}
        onClick={() => {
          setIsExpanded(!isOpen);
        }}
      >
        <ArchiveIcon size={FOLD_ICON_SIZE} />
        {t('archiv.abschnitt', { anzahl: count })}
        <span className={styles.chevron}>
          <ChevronDownIcon size={FOLD_ICON_SIZE} />
        </span>
      </PressableButton>
      {isOpen && <div className={styles.archived}>{children}</div>}
    </div>
  );
}

/** The tables that hold back deleting, as links to their pages (design I5-B). */
export function TableLinks({
  links,
  onFollow,
}: {
  readonly links: readonly TableLink[];
  /** Closes the question before the page changes. */
  readonly onFollow: () => void;
}): React.JSX.Element {
  return (
    <ul className={styles.links}>
      {links.map((link) => (
        <li key={link.href}>
          <PressableLink
            to={link.href}
            className={cx(styles.link, link.isArchived && styles.archived)}
            onClick={onFollow}
          >
            {link.isArchived ? t('archiv.eintrag', { name: link.name }) : link.name}
            <ChevronIcon size={LINK_ICON_SIZE} />
          </PressableLink>
        </li>
      ))}
    </ul>
  );
}

/**
 * "„X“ ist archiviert · Ansehen" as the text of an error (design I5-B N1): a name taken by an
 * archived person, table or game, with the way to its page.
 */
export function ArchivedNameText({
  name,
  href,
}: {
  readonly name: string;
  readonly href: string;
}): React.JSX.Element {
  return (
    <>
      {t('archiv.nameArchiviert', { name })}
      {' · '}
      <PressableLink to={href} className={styles.noteLink}>
        {t('archiv.ansehen')}
      </PressableLink>
    </>
  );
}

/**
 * "„X“ ist archiviert · Ansehen" (design I5-B): a name taken by an archived one, or the archived
 * game of a table, with the way to its page.
 */
export function ArchivedNote({
  name,
  href,
  hasIcon = false,
}: {
  readonly name: string;
  readonly href: string;
  readonly hasIcon?: boolean;
}): React.JSX.Element {
  return (
    <p className={styles.note}>
      {hasIcon && <ArchiveIcon size={NOTE_ICON_SIZE} />}
      <span>{t('archiv.nameArchiviert', { name })}</span>
      <PressableLink to={href} className={styles.noteLink}>
        {t('archiv.ansehen')}
      </PressableLink>
    </p>
  );
}
