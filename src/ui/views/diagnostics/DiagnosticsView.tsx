import { useEffect, useId, useState, useTransition, type ReactNode } from 'react';
import { DICE_TEST_ROLLS, runDiceTest, type DiceTestResult } from '@/core/random';
import { glassPutBack, type AppSettings } from '@/core/settings';
import { formatNumber } from '@/i18n/format';
import { t } from '@/i18n/t';
import { useDataSummary, useErrorLog, useSettings } from '@/infra/db/readHooks';
import type { Diagnostics } from '@/infra/platform/diagnostics';
import { useAppDependencies } from '@/ui/AppDependencies';
import { cx } from '@/ui/components/classNames';
import {
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  DiceIcon,
  ShareIcon,
  WarningIcon,
} from '@/ui/components/Icons';
import { SHORT_MESSAGE_MS, useMessages } from '@/ui/components/MessageHost';
import { Page } from '@/ui/components/Page';
import { PillButton } from '@/ui/components/PillButton';
import { PressableButton } from '@/ui/components/Pressable';
import { Unfold } from '@/ui/components/Unfold';
import {
  diagnosticsGroups,
  diagnosticsHints,
  diagnosticsReport,
  diceTestBrief,
  diceTestText,
  errorPlaceText,
  hintsTitle,
  type BuildInfo,
  type DiagnosticsBlock,
  type DiagnosticsInput,
  type DiagnosticsRow,
  type Tone,
} from './diagnosticsModel';
import styles from './DiagnosticsView.module.css';

const ICON_SIZE = 18;
const CHEVRON_SIZE = 18;
const PILL_ICON_SIZE = 16;
const COPIED_MS = 2000;

type DiagnosticsViewProps = {
  /** Reads the values of the device; called each time the page opens. */
  readonly readDiagnostics: () => Promise<Diagnostics>;
  readonly build: BuildInfo;
  /** Time the report names; tests pass their own. */
  readonly now?: () => string;
};

const TONE_CLASS: Readonly<Record<Tone, string | undefined>> = {
  ok: styles.ok,
  error: styles.error,
  info: styles.info,
  plain: undefined,
};

function Rows({
  block,
  belowDesign,
}: {
  readonly block: DiagnosticsBlock;
  readonly belowDesign: ReactNode;
}): React.JSX.Element {
  const rows = block.rows.filter((line) => line.isReportOnly !== true);
  const cut = rows.findIndex((line) => line.id === 'design') + 1;
  return (
    <div className={styles.block}>
      {block.title !== undefined && <h3 className={styles.blockTitle}>{block.title}</h3>}
      <div className={styles.lines}>
        {cut > 0 && (
          <>
            <Lines rows={rows.slice(0, cut)} />
            {belowDesign}
          </>
        )}
        <Lines rows={rows.slice(cut)} />
      </div>
    </div>
  );
}

function Lines({ rows }: { readonly rows: readonly DiagnosticsRow[] }): React.JSX.Element {
  return (
    <dl className={styles.list}>
      {rows.map((line) => (
        <div key={line.label} className={line.isLong === true ? styles.longRow : styles.row}>
          <dt>{line.label}</dt>
          <dd className={TONE_CLASS[line.tone]}>{line.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Puts the joker back (US-GB-01 AK-6): "Glas" hides again and can be found anew. The line gives
 * nothing away, it stands there only once the design was found.
 */
function GlassRow({ settings }: { readonly settings: AppSettings | undefined }): React.JSX.Element {
  const { settings: service } = useAppDependencies();
  const messages = useMessages();
  const [, startTransition] = useTransition();

  function handlePutBack(theme: AppSettings['theme']): void {
    startTransition(async () => {
      await service.change(glassPutBack({ theme }));
      messages.show({
        symbol: 'crystal',
        text: t('diagnose.jokerZurueckgelegt'),
        durationMs: SHORT_MESSAGE_MS,
      });
    });
  }

  return (
    <Unfold isOpen={settings?.hasGlass === true}>
      {settings !== undefined && (
        <div className={styles.actionRow}>
          <span>{t('diagnose.glas')}</span>
          <PillButton
            onClick={() => {
              handlePutBack(settings.theme);
            }}
          >
            {t('diagnose.jokerZuruecklegen')}
          </PillButton>
        </div>
      )}
    </Unfold>
  );
}

type GroupProps = {
  readonly title: string;
  readonly brief: string;
  readonly briefTone: Tone;
  readonly isOpenAtStart: boolean;
  readonly children: ReactNode;
};

/**
 * A group that folds (K-46): the head names the title and a short value and opens the lines.
 * The region keeps the title as its name, so it can be found while closed.
 */
function Group({
  title,
  brief,
  briefTone,
  isOpenAtStart,
  children,
}: GroupProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(isOpenAtStart);
  const titleId = useId();
  const panelId = useId();
  return (
    <section className={styles.group} aria-labelledby={titleId}>
      <h2 className={styles.groupHeading}>
        <PressableButton
          type="button"
          className={cx(styles.groupHead, isOpen && styles.open)}
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => {
            setIsOpen(!isOpen);
          }}
        >
          <span id={titleId} className={styles.groupTitle}>
            {title}
          </span>
          <span className={cx(styles.brief, TONE_CLASS[briefTone])}>{brief}</span>
          <span className={styles.chevron}>
            <ChevronDownIcon size={CHEVRON_SIZE} />
          </span>
        </PressableButton>
      </h2>
      <div id={panelId}>
        <Unfold isOpen={isOpen}>
          <div className={styles.groupBody}>{children}</div>
        </Unfold>
      </div>
    </section>
  );
}

function DiceBars({ result }: { readonly result: DiceTestResult }): React.JSX.Element {
  const highest = Math.max(...result.counts);
  return (
    <ul className={styles.bars} aria-label={t('diagnose.wuerfeltestHaeufigkeiten')}>
      {result.counts.map((count, side) => {
        const label = t('diagnose.augenzahl', { augen: side + 1, anzahl: formatNumber(count) });
        return (
          <li key={label} className={styles.bar} aria-label={label}>
            <span className={styles.barSide} aria-hidden="true">
              {side + 1}
            </span>
            <span className={styles.barTrack} aria-hidden="true">
              <span
                className={styles.barFill}
                style={{ inlineSize: `${String((count / highest) * 100)}%` }}
              />
            </span>
            <span className={styles.barCount} aria-hidden="true">
              {formatNumber(count)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Diagnostics view `#/diagnose` (Architecture 13.1, K-9, K-46): what a tester needs to report a
 * problem and what the Product Owner checks during acceptance. A summary names what deserves
 * attention and the recorded errors follow; below them the values fold in groups with a short
 * value in their head, the dice test last. The report can be shared or copied as text. It shows
 * counts but no names, and nothing leaves the device unless someone shares it (NFA-DH-02).
 */
export function DiagnosticsView({
  readDiagnostics,
  build,
  now = () => new Date().toISOString(),
}: DiagnosticsViewProps): React.JSX.Element {
  const { db, rng, errorLog, updates } = useAppDependencies();
  const [read, setRead] = useState<Pick<DiagnosticsInput, 'diagnostics' | 'builds'> | undefined>();
  const [failure, setFailure] = useState<{ readonly error: unknown } | undefined>();
  const [diceTest, setDiceTest] = useState<DiceTestResult | undefined>();
  const [isCopied, setIsCopied] = useState(false);
  const data = useDataSummary(db);
  const settings = useSettings(db);
  const errors = useErrorLog(db) ?? [];

  // External systems: the browser interfaces of the device and the service worker, read anew each
  // time the page opens.
  useEffect(() => {
    let isCurrent = true;
    Promise.all([readDiagnostics(), updates.builds()]).then(
      ([diagnostics, builds]) => {
        if (isCurrent) {
          setRead({ diagnostics, builds });
        }
      },
      (error: unknown) => {
        if (isCurrent) {
          setFailure({ error });
        }
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [readDiagnostics, updates]);

  if (failure !== undefined) {
    // The frame route shows the error screen (K-5).
    throw failure.error;
  }
  if (read === undefined) {
    return <Page title={t('diagnose.titel')} backFallback="/einstellungen" />;
  }

  const input: DiagnosticsInput = { ...read, build, data, errors, settings };
  const hints = diagnosticsHints(input);
  const groups = diagnosticsGroups(input);
  const dice = diceTestBrief(diceTest);
  const canShare = 'share' in navigator;

  function report(): string {
    return diagnosticsReport({ ...input, diceTest, createdAt: now() });
  }

  function handleShare(): void {
    navigator
      .share({ title: t('diagnose.berichtTitel'), text: report() })
      .catch((error: unknown) => {
        // Closing the share sheet is no error.
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        console.error('Sharing the diagnostics failed', error);
      });
  }

  function handleCopy(): void {
    // Inside the promise, so a browser without clipboard access lands in the same branch.
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(report()))
      .then(
        () => {
          setIsCopied(true);
          setTimeout(() => {
            setIsCopied(false);
          }, COPIED_MS);
        },
        (copyError: unknown) => {
          console.error('Copying the diagnostics failed', copyError);
        },
      );
  }

  function handleClearErrors(): void {
    errorLog.clear().catch((error: unknown) => {
      console.error('Clearing the error list failed', error);
    });
  }

  return (
    <Page
      title={t('diagnose.titel')}
      intro={t('diagnose.einleitung')}
      backFallback="/einstellungen"
    >
      <section className={styles.summary} aria-label={t('diagnose.zusammenfassung')}>
        <p className={hints.length === 0 ? styles.statusOk : styles.statusHint}>
          {hints.length === 0 ? <CheckIcon size={ICON_SIZE} /> : <WarningIcon size={ICON_SIZE} />}
          {hintsTitle(hints)}
        </p>
        {hints.length > 0 && (
          <ul className={styles.hints}>
            {hints.map((hint) => (
              <li key={hint.text} className={hint.tone === 'error' ? styles.error : undefined}>
                {hint.text}
              </li>
            ))}
          </ul>
        )}
        <div className={styles.actions}>
          {canShare && (
            <PressableButton type="button" onClick={handleShare}>
              <ShareIcon size={ICON_SIZE} />
              {t('diagnose.teilen')}
            </PressableButton>
          )}
          <PressableButton
            type="button"
            className={canShare ? styles.secondary : undefined}
            onClick={handleCopy}
          >
            {isCopied ? <CheckIcon size={ICON_SIZE} /> : <CopyIcon size={ICON_SIZE} />}
            {isCopied ? t('diagnose.kopiert') : t('diagnose.kopieren')}
          </PressableButton>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="diagnose-fehler">
        <h2 id="diagnose-fehler" className={styles.sectionTitle}>
          {t('diagnose.fehler')}
        </h2>
        {errors.length === 0 ? (
          <p className={styles.muted}>{t('diagnose.keineFehler')}</p>
        ) : (
          <>
            <ul className={styles.errors}>
              {errors.map((entry) => (
                <li key={`${entry.at}-${entry.message}`} className={styles.errorEntry}>
                  <span className={styles.small}>{errorPlaceText(entry)}</span>
                  <code className={styles.code}>{entry.message}</code>
                  {entry.origin !== undefined && (
                    <code className={styles.codeMuted}>{entry.origin}</code>
                  )}
                </li>
              ))}
            </ul>
            <div>
              <PillButton onClick={handleClearErrors}>{t('diagnose.fehlerLeeren')}</PillButton>
            </div>
          </>
        )}
      </section>

      <div className={styles.groupsArea}>
        <div className={styles.groups}>
          {groups.map((group) => (
            <Group
              key={group.id}
              title={group.title}
              brief={group.brief}
              briefTone={group.briefTone}
              isOpenAtStart={group.isOpenAtStart}
            >
              {/* At most one block of a group has no title. */}
              {group.blocks.map((block) => (
                <Rows
                  key={block.title ?? group.id}
                  block={block}
                  belowDesign={<GlassRow settings={settings} />}
                />
              ))}
            </Group>
          ))}

          <Group
            title={t('diagnose.werkzeuge')}
            brief={dice.text}
            briefTone={dice.tone}
            isOpenAtStart={false}
          >
            <div className={styles.tool}>
              {/* The result unfolds smoothly and the page scrolls to it, while the note it
                  replaces folds away, so nothing jumps (PO 15.12.2026). */}
              <div>
                <Unfold isOpen={diceTest === undefined}>
                  <p className={styles.muted}>
                    {t('diagnose.wuerfeltestInfo', { wuerfe: formatNumber(DICE_TEST_ROLLS) })}
                  </p>
                </Unfold>
                <Unfold isOpen={diceTest !== undefined}>
                  {diceTest !== undefined && (
                    <div className={styles.tool}>
                      <DiceBars result={diceTest} />
                      <p className={diceTest.isInconspicuous ? styles.ok : styles.error}>
                        {diceTestText(diceTest)}
                      </p>
                    </div>
                  )}
                </Unfold>
              </div>
              <p className={styles.small}>{t('diagnose.wuerfeltestHinweis')}</p>
              <div>
                <PillButton
                  icon={<DiceIcon size={PILL_ICON_SIZE} />}
                  onClick={() => {
                    setDiceTest(runDiceTest(rng));
                  }}
                >
                  {diceTest === undefined
                    ? t('diagnose.wuerfeltestStarten')
                    : t('diagnose.wuerfeltestNochmal')}
                </PillButton>
              </div>
            </div>
          </Group>
        </div>
      </div>
    </Page>
  );
}
