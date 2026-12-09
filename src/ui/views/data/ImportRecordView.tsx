import { AnimatePresence } from 'motion/react';
import { useRef, useState } from 'react';
import { useParams } from 'react-router';
import { isEffectiveImport, type SnapshotKey } from '@/core/backup';
import type { Match, MatchId } from '@/core/model';
import { t } from '@/i18n/t';
import {
  useAllMatches,
  useCurrentScorePad,
  useCurrentSession,
  useCustomGames,
  useGroups,
  useImportHistory,
  usePersons,
} from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { FloatingBanner } from '@/ui/components/FloatingBanner';
import { AgainIcon } from '@/ui/components/Icons';
import { Page } from '@/ui/components/Page';
import { PressableButton } from '@/ui/components/Pressable';
import { useNow } from '@/ui/components/useNow';
import { cx } from '@/ui/components/classNames';
import overview from '@/ui/views/management/Overview.module.css';
import { ResultDays } from '@/ui/views/management/GroupResults';
import { EndLockDialog } from './EndLockDialog';
import { detailSections, importPageTitle, matchChangeNote, takenRows } from './importHistoryModel';
import type { LockKind } from './RestoreLock';
import { failureText, RestoreSheet } from './RestoreSheet';
import data from './DataView.module.css';
import restoreStyles from './SnapshotsPanel.module.css';
import styles from './ImportHistory.module.css';

const TAB = '/daten?reiter=import';
const BUTTON_ICON_SIZE = 18;
const CLOCK_TICK_MS = 15_000;
// Like a restore (design I4-C U1): the bar stays 10 s, after undoing it again 3 s.
const UNDONE_MS = 10_000;
const REDONE_MS = 3000;

type Banner = {
  readonly key: number;
  readonly text: string;
  /** The snapshot "Vor Wiederherstellung" that brings the import back. */
  readonly redo?: SnapshotKey | undefined;
  readonly durationMs: number;
  readonly isOk: boolean;
  readonly isLocked?: boolean;
};

// The matches with these ids that still exist; deleted ones are not shown (Architecture 8.4).
function existing(matches: readonly Match[], ids: readonly MatchId[]): readonly Match[] {
  const wanted = new Set<string>(ids);
  return matches.filter((match) => wanted.has(match.id));
}

/**
 * One of the last imports `#/daten/importe/:snapshotId` (US-EI-06 AK-1 to AK-3, AK-5): the file,
 * day and time, what it took over, and its new and changed matches as in the result list, each
 * opening its result, where it can be edited; deleted matches are not shown. "Rückgängig" warns
 * and restores the snapshot "Vor Import" (AK-2); afterwards a bar offers to undo that. An import
 * that no longer takes effect says so and has no "Rückgängig" (AK-5).
 */
export function ImportRecordView(): React.JSX.Element | null {
  const { snapshotId = '' } = useParams();
  const { db, backups } = useAppDependencies();
  const history = useImportHistory(db);
  const matches = useAllMatches(db);
  const groups = useGroups(db);
  const persons = usePersons(db);
  const customGames = useCustomGames(db);
  const current = useCurrentSession(db);
  const pad = useCurrentScorePad(db);
  const now = new Date(useNow(CLOCK_TICK_MS));
  const [isAsking, setIsAsking] = useState(false);
  const [isAskingEnd, setIsAskingEnd] = useState(false);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [failure, setFailure] = useState<{ readonly error: unknown } | null>(null);
  const isRedoing = useRef(false);
  const bannerCount = useRef(0);
  if (failure !== null) {
    // An unexpected error: the frame route shows the error screen (K-5).
    throw failure.error;
  }
  if (
    history === undefined ||
    matches === undefined ||
    groups === undefined ||
    persons === undefined ||
    customGames === undefined ||
    current === undefined ||
    pad === undefined
  ) {
    return null;
  }
  const record = history.records.find((candidate) => candidate.snapshotId === snapshotId);
  if (record === undefined) {
    return (
      <Page title={t('daten.importieren.titel')} backFallback={TAB}>
        <p className={overview.hint}>{t('daten.importieren.verlauf.nichtGefunden')}</p>
      </Page>
    );
  }
  const isEffective = isEffectiveImport(history, record.snapshotId);
  const lock: LockKind | null =
    current.status !== 'none' ? 'match' : pad.status !== 'none' ? 'score-pad' : null;
  const snapshot: SnapshotKey = {
    id: record.snapshotId,
    createdAt: record.importedAt,
    reason: 'before-import',
  };
  const added = isEffective ? existing(matches, record.newMatchIds) : [];
  const changed = isEffective ? existing(matches, record.changedMatchIds) : [];

  function show(next: Omit<Banner, 'key'>): void {
    bannerCount.current += 1;
    setBanner({ ...next, key: bannerCount.current });
  }

  async function undo(): Promise<string | null> {
    try {
      const result = await backups.restore(snapshot.id);
      if (!result.ok) {
        // A match started in another window since the sheet opened: the lock shows by itself.
        return result.error === 'session-active' ? null : failureText(result.error);
      }
      setIsAsking(false);
      show({
        text: t('daten.importieren.verlauf.gemacht'),
        redo: result.value,
        durationMs: UNDONE_MS,
        isOk: true,
      });
      return null;
    } catch (error: unknown) {
      setFailure({ error });
      return null;
    }
  }

  // AK-5: undoing the undo makes the import take effect again.
  function redo(before: SnapshotKey): void {
    if (isRedoing.current) {
      return;
    }
    isRedoing.current = true;
    backups.restore(before.id).then(
      (result) => {
        isRedoing.current = false;
        show(
          result.ok
            ? { text: t('sicherungspunkte.rueckgaengigGemacht'), durationMs: REDONE_MS, isOk: true }
            : {
                text:
                  result.error === 'session-active'
                    ? t('sicherungspunkte.partieLaeuft')
                    : failureText(result.error),
                durationMs: UNDONE_MS,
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

  const rows = takenRows(record);
  const sections = detailSections(record, customGames);
  return (
    <Page title={importPageTitle(record, now)} backFallback={TAB} hasFooter={isEffective}>
      {!isEffective && (
        <div className={styles.notice}>
          <p className={styles.noticeTitle}>{t('daten.importieren.verlauf.wirktNichtTitel')}</p>
          <p className={styles.noticeText}>{t('daten.importieren.verlauf.wirktNichtText')}</p>
        </div>
      )}
      <section className={styles.section}>
        <h2 className={styles.sectionHead}>{t('daten.importieren.verlauf.uebernommen')}</h2>
        <dl className={data.list}>
          <div className={data.row}>
            <dt className={styles.fileLabel}>{t('daten.importieren.verlauf.datei')}</dt>
            <dd className={styles.fileValue}>{record.fileName}</dd>
          </div>
          {rows.map(({ label, value }) => (
            <div key={label} className={data.row}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      {/* Short lists first, the matches can be hundreds (PO 09.12.2026). */}
      {sections.map((section) => (
        <section key={section.label} className={styles.section}>
          <h2 className={styles.sectionHead}>{section.label}</h2>
          <ul className={cx(data.list, styles.entries)} aria-label={section.label}>
            {section.rows.map((row) => (
              <li key={row.id} className={styles.entry}>
                <span className={styles.entryTitle}>{row.title}</span>
                <span className={styles.entryNote}>{row.note}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {added.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.sectionHead}>{t('daten.importieren.verlauf.neuePartien')}</h2>
          <ResultDays
            matches={added}
            groups={groups}
            persons={persons}
            customGames={customGames}
            hasTable
          />
        </section>
      )}
      {changed.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.sectionHead}>{t('daten.importieren.verlauf.geaendertePartien')}</h2>
          <ResultDays
            matches={changed}
            groups={groups}
            persons={persons}
            customGames={customGames}
            hasTable
            changeOf={(match) => matchChangeNote(record, match.id)}
          />
        </section>
      )}
      {isAsking && (
        <RestoreSheet
          snapshot={snapshot}
          lock={lock}
          now={now}
          wording={{
            title: t('daten.importieren.verlauf.frage'),
            note: t('daten.importieren.verlauf.warnung'),
            confirm: t('daten.importieren.verlauf.rueckgaengig'),
          }}
          onEnd={() => {
            setIsAsking(false);
            setIsAskingEnd(true);
          }}
          onRestore={undo}
          onClose={() => {
            setIsAsking(false);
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
      {/* One bar at a time: the next one comes once the last has gone. */}
      <AnimatePresence mode="wait">
        {banner !== null && (
          <FloatingBanner
            key={banner.key}
            tone={banner.isOk ? 'ok' : 'warning'}
            symbol={banner.isOk ? 'check' : banner.isLocked === true ? 'lock' : 'alert'}
            text={banner.text}
            action={
              banner.redo === undefined
                ? undefined
                : {
                    label: t('sicherungspunkte.rueckgaengig'),
                    onClick: () => {
                      if (banner.redo !== undefined) {
                        redo(banner.redo);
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
      {/* Last: the footer of the page (Page `hasFooter`). */}
      {isEffective && (
        <div className={data.footer}>
          <PressableButton
            type="button"
            className={cx(restoreStyles.secondary, styles.undo)}
            onClick={() => {
              setIsAsking(true);
            }}
          >
            <AgainIcon size={BUTTON_ICON_SIZE} />
            {t('daten.importieren.verlauf.rueckgaengig')}
          </PressableButton>
        </div>
      )}
    </Page>
  );
}
