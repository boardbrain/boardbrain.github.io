import { useRef, useState, useTransition } from 'react';
import type { ImportOpenError, PreparedImport } from '@/app/services/importService';
import { isEffectiveImport } from '@/core/backup';
import { NO_DECISIONS, SELECT_ALL } from '@/core/exchange';
import { t, type TextKey } from '@/i18n/t';
import { useCurrentScorePad, useCurrentSession, useImportHistory } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { ChevronIcon, FileIcon, InfoIcon } from '@/ui/components/Icons';
import { PressableButton, PressableLink } from '@/ui/components/Pressable';
import { useNow } from '@/ui/components/useNow';
import { cx } from '@/ui/components/classNames';
import overview from '@/ui/views/management/Overview.module.css';
import { MatchDialog } from '@/ui/views/match/MatchDialog';
import { EndLockDialog } from './EndLockDialog';
import { ExportInfoSheet } from './ExportInfoSheet';
import { importNote, importRowTitle } from './importHistoryModel';
import { IconBox } from './MarkRow';
import { newSession, type ImportScreen, type ImportSession } from './importSession';
import { RestoreLock, type LockKind } from './RestoreLock';
import styles from './DataView.module.css';
import flow from './ImportFlow.module.css';
import history from './ImportHistory.module.css';

const BUTTON_ICON_SIZE = 20;
const ROW_ICON_SIZE = 22;
const CHEVRON_SIZE = 18;
// How often "heute" and "gestern" are written anew.
const CLOCK_TICK_MS = 15_000;

// What a file that cannot be imported says (US-EI-03 AK-4, AK-10, ADR-036).
const OPEN_ERROR: Readonly<
  Record<Exclude<ImportOpenError, 'session-active'>, readonly [TextKey, TextKey]>
> = {
  'file-too-large': ['daten.importieren.fehler.zuGross', 'daten.importieren.fehler.zuGrossText'],
  'not-an-export': ['daten.importieren.fehler.fremd', 'daten.importieren.fehler.fremdText'],
  'format-newer': ['daten.importieren.fehler.neuer', 'daten.importieren.fehler.neuerText'],
  'file-invalid': ['daten.importieren.fehler.kaputt', 'daten.importieren.fehler.kaputtText'],
  'file-conflicts': [
    'daten.importieren.fehler.widerspruch',
    'daten.importieren.fehler.widerspruchText',
  ],
};

/**
 * The tab "Import" (US-EI-03, design I4-F I1): "Datei wählen" for a backup or a partial export,
 * locked while a match or score pad runs (AK-7). A file that brings nothing new says so at once
 * (B9); otherwise the import opens on its own pages. Below, the last imports (US-EI-06 AK-1); a
 * row opens what the import took over, with "Rückgängig".
 */
export function ImportPanel({
  onOpened,
}: {
  readonly onOpened: (session: ImportSession, screen: ImportScreen) => void;
}): React.JSX.Element | null {
  const { db, imports } = useAppDependencies();
  const current = useCurrentSession(db);
  const pad = useCurrentScorePad(db);
  const imported = useImportHistory(db);
  const now = new Date(useNow(CLOCK_TICK_MS));
  const inputRef = useRef<HTMLInputElement>(null);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [isAskingEnd, setIsAskingEnd] = useState(false);
  const [failure, setFailure] = useState<Exclude<ImportOpenError, 'session-active'> | null>(null);
  const [error, setError] = useState<{ readonly error: unknown } | null>(null);
  const [isReading, startReading] = useTransition();
  if (error !== null) {
    // An unexpected error: the frame route shows the error screen (K-5).
    throw error.error;
  }
  // Drawn once everything is read, so the list does not appear after the button (K-40).
  if (current === undefined || pad === undefined || imported === undefined) {
    return null;
  }
  const lock: LockKind | null =
    current.status !== 'none' ? 'match' : pad.status !== 'none' ? 'score-pad' : null;

  // B9: a file without anything new is told before choosing or asking.
  function opened(prepared: PreparedImport): void {
    const analysis = imports.analyze(prepared, SELECT_ALL, NO_DECISIONS);
    const preview =
      analysis.questions.length === 0 ? imports.preview(prepared, SELECT_ALL, NO_DECISIONS) : null;
    const isNothing = preview?.ok === true && !preview.value.hasChanges;
    const first: ImportScreen = isNothing ? 'nichts' : 'datei';
    onOpened(newSession(prepared, first), first);
  }

  function read(file: File): void {
    startReading(async () => {
      try {
        const result = await imports.open(file);
        if (result.ok) {
          opened(result.value);
        } else if (result.error !== 'session-active') {
          setFailure(result.error);
        }
      } catch (caught: unknown) {
        setError({ error: caught });
      }
    });
  }

  const failureText = failure === null ? null : OPEN_ERROR[failure];
  return (
    <>
      {lock !== null && (
        <RestoreLock
          kind={lock}
          purpose="import"
          className={flow.tabLock}
          onEnd={() => {
            setIsAskingEnd(true);
          }}
        />
      )}
      <div className={styles.head}>
        <h2 className={styles.heading}>{t('daten.importieren.dateiImportieren')}</h2>
        <PressableButton
          type="button"
          className={styles.info}
          aria-label={t('daten.importieren.info.titel')}
          onClick={() => {
            setIsInfoOpen(true);
          }}
        >
          <InfoIcon size={17} />
        </PressableButton>
      </div>
      <PressableButton
        type="button"
        className={styles.choose}
        disabled={lock !== null || isReading}
        onClick={() => {
          inputRef.current?.click();
        }}
      >
        <FileIcon size={BUTTON_ICON_SIZE} />
        {t(isReading ? 'daten.importieren.wird' : 'daten.dateiWaehlen')}
      </PressableButton>
      <p className={styles.status}>{t('daten.importieren.nimmt')}</p>
      {imported.records.length > 0 && (
        <>
          <div className={styles.head}>
            <h2 className={styles.heading}>{t('daten.importieren.verlauf.ueberschrift')}</h2>
          </div>
          <ul className={overview.rows}>
            {imported.records.map((record) => {
              const note = importNote(record, isEffectiveImport(imported, record.snapshotId));
              return (
                <li key={record.snapshotId}>
                  <PressableLink
                    to={`/daten/importe/${record.snapshotId}`}
                    className={overview.row}
                  >
                    <IconBox>
                      <FileIcon size={ROW_ICON_SIZE} />
                    </IconBox>
                    <span className={overview.rowText}>
                      <strong className={overview.rowTitle}>{importRowTitle(record, now)}</strong>
                      {note !== null && <span className={overview.rowNote}>{note}</span>}
                      <span className={cx(overview.rowNote, history.fileName)}>
                        {record.fileName}
                      </span>
                    </span>
                    <span className={overview.chevron}>
                      <ChevronIcon size={CHEVRON_SIZE} />
                    </span>
                  </PressableLink>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <input
        ref={inputRef}
        className={flow.fileInput}
        type="file"
        accept=".json,.txt,application/json,text/plain"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          // The same file can be chosen again after a mistake.
          event.target.value = '';
          if (file !== undefined) {
            read(file);
          }
        }}
      />
      {isInfoOpen && (
        <ExportInfoSheet
          topic="import"
          onClose={() => {
            setIsInfoOpen(false);
          }}
        />
      )}
      {failureText !== null && (
        <MatchDialog
          title={t(failureText[0])}
          lines={[t(failureText[1])]}
          cancelLabel={t('daten.importieren.fehler.ok')}
          onCancel={() => {
            setFailure(null);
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
