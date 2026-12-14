import { t } from '@/i18n/t';
import type { CurrentScorePad, CurrentSession } from '@/infra/db/readHooks';
import { LockIcon } from '@/ui/components/Icons';
import { PressableButton } from '@/ui/components/Pressable';
import { cx } from '@/ui/components/classNames';
import styles from './SnapshotsPanel.module.css';

/** What locks restoring (US-DS-02 AK-4, FA-AB-09, FA-NB-02). */
export type LockKind = 'match' | 'score-pad';

const LOCK_ICON_SIZE = 18;

const TEXT = {
  restore: {
    match: 'sicherungspunkte.partieLaeuft',
    'score-pad': 'sicherungspunkte.notizblockLaeuft',
  },
  update: { match: 'update.partieLaeuft', 'score-pad': 'update.notizblockLaeuft' },
  import: {
    match: 'daten.importieren.partieLaeuft',
    'score-pad': 'daten.importieren.notizblockLaeuft',
  },
  // Design I5-B: archiving or deleting a table waits for its match or score pad, a game for its
  // score pad (a game never plays a match without a table, so the table's words serve).
  table: { match: 'archiv.tisch.partieLaeuft', 'score-pad': 'archiv.tisch.notizblockLaeuft' },
  game: { match: 'archiv.tisch.partieLaeuft', 'score-pad': 'archiv.spiel.notizblockLaeuft' },
} as const;

/**
 * What locks restoring (US-DS-02 AK-4): a match in generation or running or a running score pad,
 * also one of an unknown version, as the service checks it (Architecture 10.4).
 */
export function restoreLockOf(current: CurrentSession, pad: CurrentScorePad): LockKind | null {
  return current.status !== 'none' ? 'match' : pad.status !== 'none' ? 'score-pad' : null;
}

/**
 * The note that restoring waits for the end of a match or score pad, with "Beenden" (US-DS-02
 * AK-4), like the lock of the game of a table (design I2-D S1, K-22). The same note holds an update
 * back (US-UP-01 AK-2, R9, design I4-D), and archiving or deleting a table or game (design I5-B).
 */
export function RestoreLock({
  kind,
  purpose = 'restore',
  className,
  onEnd,
}: {
  readonly kind: LockKind;
  readonly purpose?: keyof typeof TEXT;
  readonly className?: string | undefined;
  readonly onEnd: () => void;
}): React.JSX.Element {
  return (
    <p className={cx(styles.lockNote, className)}>
      <LockIcon size={LOCK_ICON_SIZE} />
      <span className={styles.lockText}>{t(TEXT[purpose][kind])}</span>
      <PressableButton type="button" className={styles.lockPill} onClick={onEnd}>
        {t('sicherungspunkte.beenden')}
      </PressableButton>
    </p>
  );
}
