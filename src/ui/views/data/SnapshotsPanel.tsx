import { AnimatePresence } from 'motion/react';
import { useRef, useState, useTransition } from 'react';
import type { SnapshotKey, SnapshotReason } from '@/core/backup';
import { t } from '@/i18n/t';
import { useCurrentScorePad, useCurrentSession, useSnapshotKeys } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { FloatingBanner } from '@/ui/components/FloatingBanner';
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
import { EndMatchDialog } from '@/ui/views/match/EndMatchDialog';
import { EndScorePadDialog } from '@/ui/views/scorepad/EndScorePadDialog';
import { IconBox } from './MarkRow';
import { RestoreLock, type LockKind } from './RestoreLock';
import { failureText, RestoreSheet } from './RestoreSheet';
import { SnapshotsInfoSheet } from './SnapshotsInfoSheet';
import { REASON_TEXT, snapshotMoment, snapshotSections } from './snapshotsModel';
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
// Design I4-C U1: the bar after a restore stays 10 s, after "Rückgängig" 3 s.
const RESTORED_MS = 10_000;
const UNDONE_MS = 3000;

const REASON_ICON: Readonly<Record<SnapshotReason, (size: number) => React.JSX.Element>> = {
  'before-delete': (size) => <TrashIcon size={size} />,
  'before-edit': (size) => <PenIcon size={size} />,
  'before-import': (size) => <FileIcon size={size} />,
  'before-restore': (size) => <AgainIcon size={size} />,
  'before-update': (size) => <ReloadIcon size={size} />,
  daily: (size) => <CalendarIcon size={size} />,
  manual: (size) => <ClockIcon size={size} />,
};

type Banner = {
  readonly key: number;
  readonly text: string;
  /** The snapshot "Vor Wiederherstellung" that undoes the restore. */
  readonly undo?: SnapshotKey | undefined;
  readonly durationMs: number;
  readonly isOk: boolean;
  /** Design I4-D W2: a lock if a match or score pad stopped it. */
  readonly isLocked?: boolean;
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
  const { db, backups, session, scorePad } = useAppDependencies();
  const keys = useSnapshotKeys(db);
  const current = useCurrentSession(db);
  const pad = useCurrentScorePad(db);
  const storage = useStorageStatus();
  const now = new Date(useNow(CLOCK_TICK_MS));
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [opened, setOpened] = useState<SnapshotKey | null>(null);
  const [isAskingEnd, setIsAskingEnd] = useState(false);
  const [addedAt, setAddedAt] = useState<number | null>(null);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [failure, setFailure] = useState<{ readonly error: unknown } | null>(null);
  const [, startTransition] = useTransition();
  const isAdding = useRef(false);
  const isUndoing = useRef(false);
  const bannerCount = useRef(0);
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

  function show(next: Omit<Banner, 'key'>): void {
    bannerCount.current += 1;
    setBanner({ ...next, key: bannerCount.current });
  }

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

  async function restore(snapshot: SnapshotKey): Promise<string | null> {
    try {
      const result = await backups.restore(snapshot.id);
      if (!result.ok) {
        // A match started in another window since the sheet opened: the lock shows by itself.
        return result.error === 'session-active' ? null : failureText(result.error);
      }
      setOpened(null);
      show({
        text: t('sicherungspunkte.wiederhergestellt', {
          zeitpunkt: snapshotMoment(snapshot.createdAt, new Date()),
        }),
        undo: result.value,
        durationMs: RESTORED_MS,
        isOk: true,
      });
      return null;
    } catch (error: unknown) {
      setFailure({ error });
      return null;
    }
  }

  function undo(before: SnapshotKey): void {
    if (isUndoing.current) {
      return;
    }
    isUndoing.current = true;
    backups.restore(before.id).then(
      (result) => {
        isUndoing.current = false;
        show(
          result.ok
            ? { text: t('sicherungspunkte.rueckgaengigGemacht'), durationMs: UNDONE_MS, isOk: true }
            : {
                text:
                  result.error === 'session-active'
                    ? t('sicherungspunkte.partieLaeuft')
                    : failureText(result.error),
                durationMs: RESTORED_MS,
                isOk: false,
                isLocked: result.error === 'session-active',
              },
        );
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
          onRestore={() => restore(opened)}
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
      {isAskingEnd && lock === 'score-pad' && (
        <EndScorePadDialog
          roundCount={pad.status === 'active' ? pad.pad.rounds.length : null}
          onCancel={() => {
            setIsAskingEnd(false);
          }}
          onEnd={() => {
            setIsAskingEnd(false);
            startTransition(async () => {
              await scorePad.endWithoutResult();
            });
          }}
        />
      )}
      {isAskingEnd && lock === 'match' && (
        <EndMatchDialog
          onCancel={() => {
            setIsAskingEnd(false);
          }}
          onEnd={() => {
            setIsAskingEnd(false);
            startTransition(async () => {
              await session.endWithoutResult();
            });
          }}
        />
      )}
      {/* One bar at a time: the next one comes once the last has gone. */}
      <AnimatePresence mode="wait">
        {banner !== null && (
          <FloatingBanner
            key={banner.key}
            tone={banner.isOk ? 'ok' : 'warning'}
            symbol={banner.isOk ? 'check' : banner.isLocked === true ? 'lock' : 'alert'}
            text={banner.text}
            action={
              banner.undo === undefined
                ? undefined
                : {
                    label: t('sicherungspunkte.rueckgaengig'),
                    onClick: () => {
                      if (banner.undo !== undefined) {
                        undo(banner.undo);
                      }
                    },
                  }
            }
            durationMs={banner.durationMs}
            onClose={() => {
              setBanner((shown) => (shown?.key === banner.key ? null : shown));
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}
