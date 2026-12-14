import { useRef, useState } from 'react';
import type { SnapshotKey, SnapshotReason } from '@/core/backup';
import { t } from '@/i18n/t';
import { useCurrentScorePad, useCurrentSession, useSnapshotKeys } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import {
  AgainIcon,
  CalendarIcon,
  CheckIcon,
  ChevronIcon,
  ClockIcon,
  FileIcon,
  InfoIcon,
  PenIcon,
  PlusIcon,
  ReloadIcon,
  TrashIcon,
  WarningIcon,
} from '@/ui/components/Icons';
import { OptionalButton } from '@/ui/components/OptionalButton';
import { PressableButton } from '@/ui/components/Pressable';
import { useNow } from '@/ui/components/useNow';
import overview from '@/ui/views/management/Overview.module.css';
import results from '@/ui/views/management/GroupResults.module.css';
import { EndLockDialog } from './EndLockDialog';
import { IconBox } from './MarkRow';
import { RestoreLock, type LockKind } from './RestoreLock';
import { RestoreSheet } from './RestoreSheet';
import { SnapshotsInfoSheet } from './SnapshotsInfoSheet';
import { REASON_TEXT, snapshotSections } from './snapshotsModel';
import { useRestoreSnapshot } from './useRestoreSnapshot';
import { useStorageStatus } from './useStorageStatus';
import data from './DataView.module.css';
import styles from './SnapshotsPanel.module.css';

const ROW_ICON_SIZE = 22;
const CHEVRON_SIZE = 18;
const BUTTON_ICON_SIZE = 18;
const WARNING_ICON_SIZE = 18;
// How often "gerade eben" and the sections are written anew.
const CLOCK_TICK_MS = 15_000;
// Design I4-C: "Angelegt" for a moment after a manual snapshot.
const ADDED_MS = 1500;

const REASON_ICON: Readonly<Record<SnapshotReason, (size: number) => React.JSX.Element>> = {
  'before-delete': (size) => <TrashIcon size={size} />,
  'before-edit': (size) => <PenIcon size={size} />,
  'before-import': (size) => <FileIcon size={size} />,
  'before-restore': (size) => <AgainIcon size={size} />,
  'before-update': (size) => <ReloadIcon size={size} />,
  daily: (size) => <CalendarIcon size={size} />,
  manual: (size) => <ClockIcon size={size} />,
};

/**
 * The tab "Sicherung" (US-DS-02, US-DS-03, US-IS-03, design I4-C): a warning if the storage is not
 * protected (V1), the heading with ⓘ, "Sicherungspunkt anlegen" (K3, J4), the lock during a match
 * (AK-4) and the snapshots in the sections "Heute", "Letzte 2 Wochen" and "Älter" (L2). A tap opens
 * the consequences (W1, T1); after restoring a bar floats at the top with "Rückgängig" (U1, X1).
 */
export function SnapshotsPanel({
  onBackup,
}: {
  /** "Zum Backup": to the tab "Export". */
  readonly onBackup: () => void;
}): React.JSX.Element | null {
  const { db, backups } = useAppDependencies();
  const keys = useSnapshotKeys(db);
  const current = useCurrentSession(db);
  const pad = useCurrentScorePad(db);
  const storage = useStorageStatus();
  const now = new Date(useNow(CLOCK_TICK_MS));
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [opened, setOpened] = useState<SnapshotKey | null>(null);
  const [isAskingEnd, setIsAskingEnd] = useState(false);
  const [addedAt, setAddedAt] = useState<number | null>(null);
  const [failure, setFailure] = useState<{ readonly error: unknown } | null>(null);
  const isAdding = useRef(false);
  const restore = useRestoreSnapshot();
  if (failure !== null) {
    // An unexpected error: the frame route shows the error screen (K-5).
    throw failure.error;
  }
  if (keys === undefined || current === undefined || pad === undefined) {
    return null;
  }
  // AK-4: locked while a match is in generation or running or a score pad runs, also one of an
  // unknown version, as the service checks it (Architecture 10.4).
  const lock: LockKind | null =
    current.status !== 'none' ? 'match' : pad.status !== 'none' ? 'score-pad' : null;

  function add(): void {
    if (isAdding.current) {
      return;
    }
    isAdding.current = true;
    backups.createManual().then(
      () => {
        isAdding.current = false;
        const at = Date.now();
        setAddedAt(at);
        setTimeout(() => {
          setAddedAt((shown) => (shown === at ? null : shown));
        }, ADDED_MS);
      },
      (error: unknown) => {
        setFailure({ error });
      },
    );
  }

  const sections = snapshotSections(keys, now);
  return (
    <>
      {storage?.isPersisted === false && (
        <div role="alert" className={styles.warning}>
          <p className={styles.warningTitle}>
            <WarningIcon size={WARNING_ICON_SIZE} />
            <strong>{t('sicherungspunkte.speicher.warnTitel')}</strong>
          </p>
          <p className={styles.muted}>{t('sicherungspunkte.speicher.warnText')}</p>
          <ul className={styles.tips}>
            <li>{t('sicherungspunkte.speicher.installieren')}</li>
            <li>{t('sicherungspunkte.speicher.privat')}</li>
            <li>{t('sicherungspunkte.speicher.ausnahme')}</li>
          </ul>
          <PressableButton type="button" className={data.pill} onClick={onBackup}>
            {t('sicherungspunkte.speicher.zumBackup')}
          </PressableButton>
        </div>
      )}
      <div className={data.head}>
        <h2 className={data.heading}>{t('sicherungspunkte.ueberschrift')}</h2>
        <PressableButton
          type="button"
          className={data.info}
          aria-label={t('sicherungspunkte.info.titel')}
          onClick={() => {
            setIsInfoOpen(true);
          }}
        >
          <InfoIcon size={17} />
        </PressableButton>
      </div>
      {lock !== null && (
        <RestoreLock
          kind={lock}
          className={styles.tabLock}
          onEnd={() => {
            setIsAskingEnd(true);
          }}
        />
      )}
      <OptionalButton type="button" className={styles.add} onClick={add}>
        {addedAt === null ? (
          <PlusIcon size={BUTTON_ICON_SIZE} />
        ) : (
          <CheckIcon size={BUTTON_ICON_SIZE} />
        )}
        {t(addedAt === null ? 'sicherungspunkte.anlegen' : 'sicherungspunkte.angelegt')}
      </OptionalButton>
      {sections.length === 0 ? (
        <p className={data.status}>{t('sicherungspunkte.keine')}</p>
      ) : (
        <div className={results.days}>
          {sections.map(({ section, rows }) => (
            <section key={section} className={results.day}>
              <h3 className={results.dayHead}>{t(`sicherungspunkte.abschnitt.${section}`)}</h3>
              <ul className={overview.rows}>
                {rows.map(({ key, when }) => (
                  <li key={key.id}>
                    <PressableButton
                      type="button"
                      className={styles.row}
                      onClick={() => {
                        setOpened(key);
                      }}
                    >
                      <IconBox>{REASON_ICON[key.reason](ROW_ICON_SIZE)}</IconBox>
                      <span className={overview.rowText}>
                        <strong className={overview.rowTitle}>{t(REASON_TEXT[key.reason])}</strong>
                        <span className={overview.rowNote}>{when}</span>
                      </span>
                      <span className={overview.chevron}>
                        <ChevronIcon size={CHEVRON_SIZE} />
                      </span>
                    </PressableButton>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      {opened !== null && (
        <RestoreSheet
          key={opened.id}
          snapshot={opened}
          lock={lock}
          now={now}
          onEnd={() => {
            setOpened(null);
            setIsAskingEnd(true);
          }}
          onRestore={() =>
            restore(opened, () => {
              setOpened(null);
            })
          }
          onClose={() => {
            setOpened(null);
          }}
        />
      )}
      {isInfoOpen && (
        <SnapshotsInfoSheet
          storage={storage}
          onClose={() => {
            setIsInfoOpen(false);
          }}
        />
      )}
      {isAskingEnd && lock !== null && (
        <EndLockDialog
          lock={lock}
          pad={pad}
          onClose={() => {
            setIsAskingEnd(false);
          }}
        />
      )}
    </>
  );
}
