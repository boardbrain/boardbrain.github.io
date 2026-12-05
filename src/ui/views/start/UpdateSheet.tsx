import { m } from 'motion/react';
import { useRef, useState } from 'react';
import type { UpdateOffer } from '@/app/services/updateService';
import { t, type TextKey } from '@/i18n/t';
import { useCurrentScorePad, useCurrentSession, useSinceFullBackup } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { BottomSheet } from '@/ui/components/BottomSheet';
import { DownloadIcon, ShareIcon, WarningIcon } from '@/ui/components/Icons';
import { PressableButton } from '@/ui/components/Pressable';
import { cx } from '@/ui/components/classNames';
import { useNow } from '@/ui/components/useNow';
import data from '@/ui/views/data/DataView.module.css';
import { RestoreLock, type LockKind } from '@/ui/views/data/RestoreLock';
import { backupRows, updateTitle } from './updateModel';
import styles from './UpdateSheet.module.css';

const ICON_SIZE = 18;
const SPIN_SIZE = 44;
const SPIN_RADIUS = 18;
const SPIN_VIEW_BOX = '0 0 44 44';
// "gerade eben" after a backup turns into the time.
const CLOCK_TICK_MS = 15_000;
const SPIN = { duration: 1, ease: 'linear', repeat: Infinity } as const;

/**
 * The sheet before an update (US-UP-02, design I4-D D1, W1, A1): the versions, the last backup
 * and what changed since, then "Mit Backup aktualisieren", "Ohne Backup aktualisieren" and
 * "Abbrechen". The snapshot "Vor Update" is always taken first. A cancelled backup stops the update
 * (H2 A); a failed snapshot offers "Trotzdem aktualisieren" (R3); a running match or score pad
 * shows the lock with "Beenden" (R9). While the update runs, a loading circle of the same height
 * takes the place of the buttons and nothing closes the sheet, so nothing moves.
 */
export function UpdateSheet({
  offer,
  onEnd,
  onClose,
}: {
  readonly offer: UpdateOffer;
  /** "Beenden" in the lock: asks before ending the match or score pad. */
  readonly onEnd: (lock: LockKind) => void;
  readonly onClose: () => void;
}): React.JSX.Element | null {
  const { db, updates, exports } = useAppDependencies();
  const since = useSinceFullBackup(db);
  const current = useCurrentSession(db);
  const pad = useCurrentScorePad(db);
  const now = new Date(useNow(CLOCK_TICK_MS));
  const [isSnapshotFailed, setIsSnapshotFailed] = useState(false);
  const [message, setMessage] = useState<TextKey | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [failure, setFailure] = useState<{ readonly error: unknown } | null>(null);
  const isWorking = useRef(false);
  if (failure !== null) {
    // An unexpected error: the frame route shows the error screen (K-5).
    throw failure.error;
  }
  if (since === undefined || current === undefined || pad === undefined) {
    return null;
  }
  // R9: as the service checks it, also a match or score pad of an unknown version.
  const lock: LockKind | null =
    current.status !== 'none' ? 'match' : pad.status !== 'none' ? 'score-pad' : null;
  const title = updateTitle(offer, now);

  function update(shouldTakeSnapshot: boolean): void {
    isWorking.current = true;
    setMessage(null);
    setIsBusy(true);
    updates.apply(offer, { shouldTakeSnapshot }).then(
      (result) => {
        if (result.ok) {
          // The app loads anew; the circle turns until then.
          return;
        }
        isWorking.current = false;
        setIsBusy(false);
        if (result.error === 'snapshot-failed') {
          setIsSnapshotFailed(true);
          setMessage('update.punktFehlgeschlagen');
        } else if (result.error === 'switch-refused') {
          setMessage('update.nichtUmgeschaltet');
        }
        // 'session-active': a match started meanwhile; the lock shows by itself.
      },
      (error: unknown) => {
        setFailure({ error });
      },
    );
  }

  function start(shouldBackUp: boolean): void {
    if (isWorking.current) {
      return;
    }
    if (!shouldBackUp) {
      update(true);
      return;
    }
    isWorking.current = true;
    setMessage(null);
    exports.deliverFullBackup('save').then(
      (outcome) => {
        if (outcome === 'cancelled') {
          // H2 A: no backup, no update; the sheet stays.
          isWorking.current = false;
          setMessage('update.backupNicht');
          return;
        }
        update(true);
      },
      (error: unknown) => {
        setFailure({ error });
      },
    );
  }

  const cancel = (
    <PressableButton type="button" className={styles.secondary} onClick={onClose}>
      {t('update.abbrechen')}
    </PressableButton>
  );
  return (
    <BottomSheet label={title} title={title} isClosable={!isBusy} onClose={onClose}>
      <div className={cx(data.backupBox, styles.box)}>
        <dl className={data.list}>
          {backupRows(since, now).map((row) => (
            <div key={row.label} className={data.row}>
              <dt>{row.label}</dt>
              <dd
                className={cx(row.look === 'due' && data.due, row.look === 'quiet' && data.quiet)}
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      {!isSnapshotFailed && <p className={styles.note}>{t('update.vorher')}</p>}
      <div className={cx(styles.actions, isBusy && styles.busy)}>
        {lock !== null ? (
          <>
            <RestoreLock
              kind={lock}
              purpose="update"
              className={styles.lock}
              onEnd={() => {
                onEnd(lock);
              }}
            />
            <div className={styles.stack}>{cancel}</div>
          </>
        ) : (
          <>
            {message !== null && (
              <p className={styles.message} role="alert">
                <WarningIcon size={ICON_SIZE} />
                <span>{t(message)}</span>
              </p>
            )}
            <div className={styles.stack}>
              {isSnapshotFailed ? (
                <PressableButton
                  type="button"
                  className={styles.primary}
                  onClick={() => {
                    if (!isWorking.current) {
                      update(false);
                    }
                  }}
                >
                  {t('update.trotzdem')}
                </PressableButton>
              ) : (
                <>
                  <PressableButton
                    type="button"
                    className={styles.primary}
                    onClick={() => {
                      start(true);
                    }}
                  >
                    {/* ADR-034: on an iPhone or iPad saving goes through the share menu. */}
                    {exports.savesThroughShareMenu() ? (
                      <ShareIcon size={ICON_SIZE} />
                    ) : (
                      <DownloadIcon size={ICON_SIZE} />
                    )}
                    <span>{t('update.mitBackup')}</span>
                  </PressableButton>
                  <PressableButton
                    type="button"
                    className={styles.secondary}
                    onClick={() => {
                      start(false);
                    }}
                  >
                    {t('update.ohneBackup')}
                  </PressableButton>
                </>
              )}
              {cancel}
            </div>
          </>
        )}
        {isBusy && (
          <div className={styles.spin} role="status">
            <m.svg
              width={SPIN_SIZE}
              height={SPIN_SIZE}
              viewBox={SPIN_VIEW_BOX}
              aria-hidden="true"
              animate={{ rotate: 360 }}
              transition={SPIN}
            >
              <circle
                className={styles.track}
                cx={SPIN_SIZE / 2}
                cy={SPIN_SIZE / 2}
                r={SPIN_RADIUS}
              />
              <circle
                className={styles.arc}
                cx={SPIN_SIZE / 2}
                cy={SPIN_SIZE / 2}
                r={SPIN_RADIUS}
              />
            </m.svg>
            <span>{t('update.laeuft')}</span>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
