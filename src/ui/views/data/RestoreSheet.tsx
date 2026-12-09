import { useEffect, useEffectEvent, useState } from 'react';
import type { RestorePreview } from '@/app/services/backupService';
import { hasChanges, type SnapshotKey } from '@/core/backup';
import { t } from '@/i18n/t';
import { useAppDependencies } from '@/ui/AppDependencies';
import { BottomSheet } from '@/ui/components/BottomSheet';
import { CheckIcon } from '@/ui/components/Icons';
import { PressableButton } from '@/ui/components/Pressable';
import { cx } from '@/ui/components/classNames';
import { REASON_TEXT, consequenceParts, snapshotMoment } from './snapshotsModel';
import { RestoreLock, type LockKind } from './RestoreLock';
import styles from './SnapshotsPanel.module.css';

const PART_TEXT = {
  lost: 'sicherungspunkte.folgen.verloren',
  back: 'sicherungspunkte.folgen.zurueck',
  reset: 'sicherungspunkte.folgen.zurueckgesetzt',
} as const;
const CHECK_SIZE = 18;

type Loaded =
  | { readonly preview: RestorePreview }
  | { readonly failed: 'snapshot-not-found' | 'snapshot-unreadable' }
  | { readonly error: unknown };

// What restoring would change, read once when the sheet opens (US-DS-02 AK-2).
function usePreview(snapshotId: string): Exclude<Loaded, { readonly error: unknown }> | null {
  const { backups } = useAppDependencies();
  const [loaded, setLoaded] = useState<{ readonly id: string; readonly value: Loaded } | null>(
    null,
  );
  const read = useEffectEvent(() => backups.previewRestore(snapshotId));
  // External system: the database, read once per snapshot.
  useEffect(() => {
    let isCurrent = true;
    read().then(
      (result) => {
        if (isCurrent) {
          setLoaded({
            id: snapshotId,
            value: result.ok ? { preview: result.value } : { failed: result.error },
          });
        }
      },
      (error: unknown) => {
        if (isCurrent) {
          setLoaded({ id: snapshotId, value: { error } });
        }
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [snapshotId]);
  const value = loaded?.id === snapshotId ? loaded.value : null;
  // ADR-025: an unexpected error is thrown while drawing, so the error view of the routes shows it.
  if (value !== null && 'error' in value) {
    throw value.error;
  }
  return value;
}

/** The error text of a snapshot that cannot be restored. */
export function failureText(failure: 'snapshot-not-found' | 'snapshot-unreadable'): string {
  return t(
    failure === 'snapshot-not-found' ? 'sicherungspunkte.nichtDa' : 'sicherungspunkte.unlesbar',
  );
}

/**
 * Own words of the sheet, e.g. for undoing an import (US-EI-06 AK-2).
 */
export type RestoreWording = {
  readonly title: string;
  /** In place of the occasion: the warning. */
  readonly note: string;
  readonly confirm: string;
};

/**
 * Restoring a snapshot (US-DS-02 AK-2 to AK-5, FA-DS-08, design I4-C W1, T1): a sheet with the
 * moment, the occasion and what restoring changes; one red button restores. The same state as now
 * only closes; during a match or a running score pad the lock with "Beenden" instead (AK-4).
 * Undoing an import uses the same sheet with its own words (US-EI-06 AK-2).
 */
export function RestoreSheet({
  snapshot,
  lock,
  now,
  wording,
  onEnd,
  onRestore,
  onClose,
}: {
  readonly snapshot: SnapshotKey;
  readonly lock: LockKind | null;
  readonly now: Date;
  readonly wording?: RestoreWording | undefined;
  readonly onEnd: () => void;
  /** Restores; resolves with the error text if it failed, then the sheet shows it. */
  readonly onRestore: () => Promise<string | null>;
  readonly onClose: () => void;
}): React.JSX.Element {
  const loaded = usePreview(snapshot.id);
  const [isBusy, setIsBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const title =
    wording?.title ??
    t('sicherungspunkte.standVon', { zeitpunkt: snapshotMoment(snapshot.createdAt, now) });
  const preview = loaded !== null && 'preview' in loaded ? loaded.preview : null;
  const parts = preview === null ? null : consequenceParts(preview, now);
  // AK-5: the same state as now has nothing to restore.
  const isSame = preview !== null && !hasChanges(preview.changes);
  const error =
    failure ?? (loaded !== null && 'failed' in loaded ? failureText(loaded.failed) : null);

  function restore(): void {
    if (isBusy) {
      return;
    }
    setIsBusy(true);
    void onRestore().then((text) => {
      setIsBusy(false);
      setFailure(text);
    });
  }

  return (
    <BottomSheet label={title} title={title} onClose={onClose}>
      <p className={cx(styles.sub, wording !== undefined && styles.lossWarning)}>
        {wording?.note ?? t(REASON_TEXT[snapshot.reason])}
      </p>
      {error !== null ? (
        <>
          <p className={styles.failure} role="alert">
            {error}
          </p>
          <div className={styles.buttons}>
            <PressableButton type="button" className={styles.secondary} onClick={onClose}>
              {t('sicherungspunkte.schliessen')}
            </PressableButton>
          </div>
        </>
      ) : parts === null ? (
        <p className={styles.muted}>{t('sicherungspunkte.folgen.laden')}</p>
      ) : (
        <>
          {isSame ? (
            <p className={styles.same}>
              <CheckIcon size={CHECK_SIZE} />
              {t('sicherungspunkte.folgen.gleich')}
            </p>
          ) : (
            <div className={styles.consequences}>
              {parts.map(({ part, summary, items }) => (
                <div key={part} className={cx(styles.part, styles[part])}>
                  <p className={styles.partLabel}>{t(PART_TEXT[part])}</p>
                  <p className={styles.partSummary}>{summary}</p>
                  {items.map((item) => (
                    <p key={item.id} className={styles.item}>
                      {item.text}
                    </p>
                  ))}
                </div>
              ))}
            </div>
          )}
          {lock !== null ? (
            <RestoreLock kind={lock} onEnd={onEnd} />
          ) : isSame ? (
            <div className={styles.buttons}>
              <PressableButton type="button" className={styles.secondary} onClick={onClose}>
                {t('sicherungspunkte.schliessen')}
              </PressableButton>
            </div>
          ) : (
            <>
              <p className={cx(styles.muted, styles.before)}>
                {t('sicherungspunkte.folgen.vorher')}
              </p>
              <div className={styles.buttons}>
                <PressableButton type="button" className={styles.secondary} onClick={onClose}>
                  {t('sicherungspunkte.abbrechen')}
                </PressableButton>
                <PressableButton
                  type="button"
                  className={styles.restore}
                  disabled={isBusy}
                  onClick={restore}
                >
                  {wording?.confirm ?? t('sicherungspunkte.wiederherstellen')}
                </PressableButton>
              </div>
            </>
          )}
        </>
      )}
    </BottomSheet>
  );
}
