import { t } from '@/i18n/t';
import { LockIcon } from '@/ui/components/Icons';
import { PressableButton } from '@/ui/components/Pressable';
import { cx } from '@/ui/components/classNames';
import styles from './SnapshotsPanel.module.css';

/** What locks restoring (US-DS-02 AK-4, FA-AB-09, FA-NB-02). */
export type LockKind = 'match' | 'score-pad';

const LOCK_ICON_SIZE = 18;

/**
 * The note that restoring waits for the end of a match or score pad, with "Beenden" (US-DS-02
 * AK-4), like the lock of the game of a table (design I2-D S1, K-22).
 */
export function RestoreLock({
  kind,
  className,
  onEnd,
}: {
  readonly kind: LockKind;
  readonly className?: string | undefined;
  readonly onEnd: () => void;
}): React.JSX.Element {
  return (
    <p className={cx(styles.lockNote, className)}>
      <LockIcon size={LOCK_ICON_SIZE} />
      <span className={styles.lockText}>
        {t(
          kind === 'match' ? 'sicherungspunkte.partieLaeuft' : 'sicherungspunkte.notizblockLaeuft',
        )}
      </span>
      <PressableButton type="button" className={styles.lockPill} onClick={onEnd}>
        {t('sicherungspunkte.beenden')}
      </PressableButton>
    </p>
  );
}
