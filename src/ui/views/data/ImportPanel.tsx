import { useRef, useState, useTransition } from 'react';
import type { ImportOpenError, PreparedImport } from '@/app/services/importService';
import { NO_DECISIONS, SELECT_ALL } from '@/core/exchange';
import { t, type TextKey } from '@/i18n/t';
import { useCurrentScorePad, useCurrentSession } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { FileIcon, InfoIcon } from '@/ui/components/Icons';
import { PressableButton } from '@/ui/components/Pressable';
import { EndMatchDialog } from '@/ui/views/match/EndMatchDialog';
import { MatchDialog } from '@/ui/views/match/MatchDialog';
import { EndScorePadDialog } from '@/ui/views/scorepad/EndScorePadDialog';
import { ExportInfoSheet } from './ExportInfoSheet';
import { newSession, type ImportScreen, type ImportSession } from './importSession';
import { RestoreLock, type LockKind } from './RestoreLock';
import styles from './DataView.module.css';
import flow from './ImportFlow.module.css';

const BUTTON_ICON_SIZE = 20;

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
 * (B9); otherwise the import opens on its own pages.
 */
export function ImportPanel({
  onOpened,
}: {
  readonly onOpened: (session: ImportSession, screen: ImportScreen) => void;
}): React.JSX.Element | null {
  const { db, imports, session, scorePad } = useAppDependencies();
  const current = useCurrentSession(db);
  const pad = useCurrentScorePad(db);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [isAskingEnd, setIsAskingEnd] = useState(false);
  const [failure, setFailure] = useState<Exclude<ImportOpenError, 'session-active'> | null>(null);
  const [error, setError] = useState<{ readonly error: unknown } | null>(null);
  const [isReading, startReading] = useTransition();
  const [, startTransition] = useTransition();
  if (error !== null) {
    // An unexpected error: the frame route shows the error screen (K-5).
    throw error.error;
  }
  if (current === undefined || pad === undefined) {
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
    </>
  );
}
