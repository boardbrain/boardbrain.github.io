import { AnimatePresence, m } from 'motion/react';
import { useEffect, useEffectEvent, useRef, useState, useTransition } from 'react';
import { Navigate, useBlocker, useNavigate, useSearchParams } from 'react-router';
import type { ImportCommitError } from '@/app/services/importService';
import {
  isEmptyUserData,
  SELECT_ALL,
  type ImportAnalysis,
  type ImportDecision,
  type ImportDecisions,
  type ImportSelection,
} from '@/core/exchange';
import type { Group } from '@/core/model';
import type { SettingsChanges } from '@/core/settings';
import { useSettings } from '@/infra/db/readHooks';
import { t, type TextKey } from '@/i18n/t';
import { useAppDependencies } from '@/ui/AppDependencies';
import { CheckIcon, FileIcon, WarningIcon } from '@/ui/components/Icons';
import { Page } from '@/ui/components/Page';
import { PressableButton } from '@/ui/components/Pressable';
import { cx } from '@/ui/components/classNames';
import { GameSymbol } from '@/ui/views/games/GameSymbol';
import { useToday } from '@/ui/views/games/useToday';
import { MatchDialog } from '@/ui/views/match/MatchDialog';
import { SlidingSegments } from '@/ui/views/statistics/StatsMotion';
import overview from '@/ui/views/management/Overview.module.css';
import { countText } from './dataModel';
import {
  ImportCard,
  itemName,
  KnownCard,
  SettledCard,
  TablePicture,
  WinnerStack,
  type CardActions,
} from './ImportCards';
import {
  answered,
  unanswered,
  askedSteps,
  assignedHere,
  chooseMember,
  chooseSetting,
  chosenSetting,
  chooseTable,
  chosenTable,
  freeName,
  isItemDone,
  memberHolder,
  nextStep,
  settledStep,
  settleFlow,
  stepItems,
  stepStates,
  type FlowAnswers,
  type ImportItem,
  type ImportStep,
  type Proposal,
} from './importFlow';
import { importLookup, type ImportLookup } from './importLookup';
import { settingsLines } from './importSettings';
import {
  hasAnswers,
  markChoices,
  markedMatches,
  screenStep,
  selectionOf,
  stepScreen,
  markedRows,
  marksAfterRowDrag,
  toggleMarks,
  type MarkRowIds,
  type ImportScreen,
  type ImportSession,
} from './importSession';
import {
  AdoptSheet,
  ChooseSheet,
  CompareSheet,
  ScoringSheet,
  MatchSheet,
  NameSheet,
  SwapSheet,
  type ImportSheet,
} from './ImportSheets';
import {
  answerLines,
  comparisonOf,
  contentText,
  ruleChanges,
  summaryParts,
  type RuleChange,
  type SummaryPart,
} from './importTexts';
import { IconBox, MarkRow } from './MarkRow';
import { useDragMarking } from './useDragMarking';
import { snapshotMoment } from './snapshotsModel';
import floor from '@/ui/components/PageFloor.module.css';
import page from './DataView.module.css';
import restore from './SnapshotsPanel.module.css';
import styles from './ImportFlow.module.css';

const TAB = '/daten?reiter=import';
const BAR = { type: 'spring', stiffness: 260, damping: 30 } as const;
const POP = { type: 'spring', stiffness: 420, damping: 22 } as const;

type FlowProps = {
  readonly session: ImportSession | null;
  readonly screen: ImportScreen;
  readonly onSession: (session: ImportSession | null) => void;
};

/**
 * The pages of an import (US-EI-03 to US-EI-05, design I4-F): what to take over, the questions
 * step by step, what happens, and the end. Every page is an entry in the history, so the back key
 * goes one page back; leaving with answers asks first (B10). After a reload nothing is left, the
 * tab "Import" opens again (Specification 3.9 rule 3).
 */
export function ImportFlowView({ session, screen, onSession }: FlowProps): React.JSX.Element {
  // Right after "Importieren" the address may still name the page it came from for one render;
  // that page is replaced by "Import fertig".
  const shown =
    session !== null && session.result !== null && (screen === 'vorschau' || screen === 'nichts')
      ? 'fertig'
      : screen;
  if (session === null) {
    return <Navigate to={TAB} replace />;
  }
  const at = session.trail.lastIndexOf(shown);
  if (at === -1) {
    return <BackToChange />;
  }
  return <Flow session={session} screen={shown} at={at} onSession={onSession} />;
}

/**
 * L6 of PO 08.12.2026: forward to a page left behind by a changed answer goes back to the page of
 * the change, so no open question is passed; its "Weiter" leads on.
 */
function BackToChange(): null {
  const navigate = useNavigate();
  useEffect(() => {
    void navigate(-1);
  }, [navigate]);
  return null;
}

function Flow({
  session,
  screen,
  at,
  onSession,
}: Required<FlowProps> & {
  readonly session: ImportSession;
  readonly at: number;
}): React.JSX.Element {
  const { imports } = useAppDependencies();
  const navigate = useNavigate();
  const [, setSearchParams] = useSearchParams();
  const today = useToday();
  const isDone = session.result !== null;
  const blocker = useBlocker(({ nextLocation }) => {
    const isInside =
      nextLocation.pathname === '/daten' && new URLSearchParams(nextLocation.search).has('schritt');
    return !isInside && !isDone && hasAnswers(session);
  });
  const { prepared, selection } = session;
  const lookup = importLookup(prepared, selection, today);
  const analyze = (decisions: ImportDecisions): ImportAnalysis =>
    imports.analyze(prepared, selection, decisions);

  function go(next: ImportScreen, change: Partial<ImportSession> = {}): void {
    onSession({ ...session, ...change, trail: [...session.trail.slice(0, at + 1), next] });
    setSearchParams({ reiter: 'import', schritt: next });
  }
  // Out of the import to the tab: back over every page of it.
  function leave(): void {
    void navigate(-(at + 1));
  }
  const onLeaveDone = useEffectEvent(leave);
  // A page before "Import fertig" reached with the back key: the import is written, so out.
  useEffect(() => {
    if (isDone && screen !== 'fertig') {
      onLeaveDone();
    }
  }, [isDone, screen]);

  function start(chosen: ImportSelection, marks = session.marks): void {
    const settled = settleFlow(session.flow, (decisions) =>
      imports.analyze(prepared, chosen, decisions),
    );
    const first = askedSteps(settled.analysis)[0];
    go(first === undefined ? 'vorschau' : stepScreen(first), {
      selection: chosen,
      marks,
      flow: settled.flow,
    });
  }

  // L6 of PO 08.12.2026: a change drops the pages after this one, they may ask anew.
  const here = session.trail.slice(0, at + 1);
  const step = screenStep(screen);
  let content: React.JSX.Element;
  if (screen === 'datei') {
    content = (
      <FilePage
        session={session}
        onAll={() => {
          start(SELECT_ALL);
        }}
        onChoose={() => {
          go('auswahl');
        }}
      />
    );
  } else if (screen === 'auswahl') {
    content = (
      <PickPage
        session={session}
        lookup={importLookup(prepared, SELECT_ALL, today)}
        onMarks={(marks) => {
          onSession({ ...session, marks, trail: here });
        }}
        onNext={() => {
          start(selectionOf(prepared, session.marks));
        }}
      />
    );
  } else if (step !== null) {
    content = (
      <AskPage
        session={session}
        step={step}
        lookup={lookup}
        analyze={analyze}
        onFlow={(flow) => {
          onSession({ ...session, flow, trail: here });
        }}
        onNext={(next) => {
          go(next === null ? 'vorschau' : stepScreen(next));
        }}
      />
    );
  } else if (screen === 'vorschau' || screen === 'nichts') {
    content = (
      <SummaryPage
        session={session}
        lookup={lookup}
        isNothing={screen === 'nichts'}
        onClose={leave}
        onDone={(result) => {
          onSession({
            ...session,
            result,
            trail: [...session.trail.slice(0, at), 'fertig'],
          });
          setSearchParams({ reiter: 'import', schritt: 'fertig' }, { replace: true });
        }}
      />
    );
  } else {
    content = <DonePage session={session} lookup={lookup} analyze={analyze} onDone={leave} />;
  }
  return (
    <>
      {content}
      {blocker.state === 'blocked' && (
        <MatchDialog
          title={t('daten.importieren.abbrechenFrage')}
          lines={[t('daten.importieren.abbrechenText')]}
          cancelLabel={t('daten.importieren.weiterImportieren')}
          onCancel={() => {
            blocker.reset();
          }}
          confirmLabel={t('daten.importieren.importAbbrechen')}
          isDanger
          onConfirm={() => {
            blocker.proceed();
          }}
        />
      )}
    </>
  );
}

/**
 * The file as the subtitle of the import's pages: "Backup vom 29.11., 21:00" or "Teilexport vom
 * …" instead of its long name (PO 08.12.2026); the name stands once, on the first page.
 */
function fileMoment(prepared: ImportSession['prepared']): string {
  return t(
    prepared.file.scope.type === 'full'
      ? 'daten.importieren.backupVom'
      : 'daten.importieren.teilexportVom',
    { zeitpunkt: snapshotMoment(prepared.file.exportedAt, new Date()) },
  );
}

/**
 * The file chosen: kind, moment and content (design I4-F A1).
 */
function FileBox({ session }: { readonly session: ImportSession }): React.JSX.Element {
  const { file, fileName } = session.prepared;
  const games = new Set(file.data.matches.map((match) => match.gameId)).size;
  return (
    <div className={styles.fileBox}>
      <IconBox>
        <FileIcon size={22} />
      </IconBox>
      <div className={styles.fileText}>
        <strong>{fileName}</strong>
        <span>{fileMoment(session.prepared)}</span>
        <span>{contentText(file.data, games)}</span>
      </div>
    </div>
  );
}

function FilePage({
  session,
  onAll,
  onChoose,
}: {
  readonly session: ImportSession;
  readonly onAll: () => void;
  readonly onChoose: () => void;
}): React.JSX.Element {
  return (
    <Page
      title={t('daten.importieren.titel')}
      subtitle={t('daten.importieren.wasUebernehmen')}
      backFallback={TAB}
      hasFooter
    >
      <FileBox session={session} />
      <p className={styles.note}>{t('daten.importieren.erstDanach')}</p>
      <div className={cx(page.footer, floor.floor, styles.footer)}>
        <PressableButton type="button" className={styles.secondary} onClick={onChoose}>
          {t('daten.importieren.auswaehlen')}
        </PressableButton>
        <PressableButton type="button" className={styles.primary} onClick={onAll}>
          {t('daten.importieren.allesUebernehmen')}
        </PressableButton>
      </div>
    </Page>
  );
}

function PickPage({
  session,
  lookup,
  onMarks,
  onNext,
}: {
  readonly session: ImportSession;
  readonly lookup: ImportLookup;
  readonly onMarks: (marks: ReadonlySet<string>) => void;
  readonly onNext: () => void;
}): React.JSX.Element {
  const { prepared, marks } = session;
  const choices = markChoices(prepared);
  const count = markedMatches(prepared, marks);
  const isAny = count > 0 || prepared.file.data.groups.some((group) => marks.has(group.id));
  // Design I4-B Z1 as in the export: hold a row, then drag over others to mark them too.
  const rows: readonly MarkRowIds[] = [
    ...choices.tables.map(({ group, matchIds }) => ({
      id: group.id,
      ids: matchIds.length === 0 ? [group.id] : matchIds,
    })),
    ...choices.games.map(({ gameId, matchIds }) => ({ id: gameId, ids: matchIds })),
    ...choices.matches.map((match) => ({ id: match.id, ids: [match.id] })),
  ];
  const dragStart = useRef<{ marks: ReadonlySet<string>; rows: ReadonlySet<string> } | null>(null);
  const { listRef, footerRef, isClickOfDrag } = useDragMarking({
    isReady: rows.length > 0,
    order: rows.map((row) => row.id),
    marks: markedRows(rows, marks),
    onDragStart: () => {
      dragStart.current = { marks, rows: markedRows(rows, marks) };
    },
    onChange: (rowsAfter) => {
      const start = dragStart.current;
      if (start !== null) {
        onMarks(marksAfterRowDrag(start.marks, rows, start.rows, rowsAfter));
      }
    },
  });
  const toggle = (ids: readonly string[]): void => {
    if (!isClickOfDrag()) {
      onMarks(toggleMarks(marks, ids));
    }
  };
  const noteOf = (ids: readonly string[]): string => {
    const marked = ids.filter((id) => marks.has(id)).length;
    return marked > 0 && marked < ids.length
      ? t('daten.importieren.vonPartien', {
          teil: marked,
          partien: countText('partien', ids.length),
        })
      : countText('partien', ids.length);
  };
  return (
    <Page
      title={t('daten.importieren.auswaehlen')}
      subtitle={fileMoment(prepared)}
      backFallback={TAB}
      hasFooter
    >
      <div ref={listRef} className={styles.pickLists}>
        {choices.tables.length > 0 && (
          <section className={overview.section}>
            <h2 className={styles.sectionTitle}>{t('daten.importieren.schrittName.groups')}</h2>
            <ul className={overview.rows}>
              {choices.tables.map(({ group, matchIds }) => {
                const ids = matchIds.length === 0 ? [group.id] : matchIds;
                return (
                  <li key={group.id}>
                    <MarkRow
                      markId={group.id}
                      label={group.name}
                      title={group.name}
                      note={`${countText('personen', group.members.length)}${t('daten.trenner')}${noteOf(matchIds)}`}
                      picture={<TablePicture seats={group.members} />}
                      isMarked={ids.every((id) => marks.has(id))}
                      onToggle={() => {
                        toggle(ids);
                      }}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {choices.games.length > 0 && (
          <section className={overview.section}>
            <h2 className={styles.sectionTitle}>{t('daten.importieren.schrittName.games')}</h2>
            <ul className={overview.rows}>
              {choices.games.map(({ gameId, matchIds }) => (
                <li key={gameId}>
                  <MarkRow
                    markId={gameId}
                    label={lookup.gameName(gameId)}
                    title={lookup.gameName(gameId)}
                    note={noteOf(matchIds)}
                    picture={
                      <GameSymbol gameId={gameId} name={lookup.gameName(gameId)} size={40} />
                    }
                    isMarked={matchIds.every((id) => marks.has(id))}
                    onToggle={() => {
                      toggle(matchIds);
                    }}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
        {choices.matches.length > 0 && (
          <section className={overview.section}>
            <h2 className={styles.sectionTitle}>{t('daten.importieren.schrittName.matches')}</h2>
            <ul className={overview.rows}>
              {choices.matches.map((match) => {
                const name = lookup.gameName(match.gameId);
                const note = [
                  `${lookup.day(match.date)}${match.time === undefined ? '' : `, ${match.time}`}`,
                  lookup.tableName(match.groupId),
                ].join(t('daten.trenner'));
                return (
                  <li key={match.id}>
                    <MarkRow
                      markId={match.id}
                      label={`${name}, ${note}`}
                      title={name}
                      note={note}
                      picture={<GameSymbol gameId={match.gameId} name={name} size={40} />}
                      extra={<WinnerStack match={match} lookup={lookup} />}
                      isMarked={marks.has(match.id)}
                      onToggle={() => {
                        toggle([match.id]);
                      }}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
      <div ref={footerRef} className={cx(page.footer, floor.floor)}>
        <PressableButton
          type="button"
          className={styles.primary}
          disabled={!isAny}
          onClick={onNext}
        >
          {count === 0
            ? t('daten.importieren.weiter')
            : t('daten.importieren.weiterAnzahl', { anzahl: countText('partien', count) })}
        </PressableButton>
      </div>
    </Page>
  );
}

/** The bar of the steps (round 5: no ✓; the coloured bar fills with the answers). */
function StepBar({
  analysis,
  flow,
  step,
}: {
  readonly analysis: ImportAnalysis;
  readonly flow: FlowAnswers;
  readonly step: ImportStep;
}): React.JSX.Element {
  return (
    <ol className={styles.steps} aria-label={t('daten.importieren.schritte')}>
      {stepStates(analysis, flow, step).map((state) => {
        const share =
          state.place === 'past'
            ? 1
            : state.count === null || state.place === 'later'
              ? 0
              : state.count.done / state.count.all;
        return (
          <li
            key={state.step}
            className={cx(styles.stepItem, state.place === 'now' && styles.stepNow)}
            aria-current={state.place === 'now' ? 'step' : undefined}
          >
            <span className={styles.stepTrack}>
              <m.span
                className={cx(styles.stepFill, state.place === 'past' && styles.stepPast)}
                initial={false}
                animate={{ scaleX: share }}
                transition={BAR}
              />
            </span>
            <span>
              {t(`daten.importieren.schrittName.${state.step}`)}
              {/* A space, not a margin: at a line break it falls away, so "0/2" stays centred. */}
              {state.count !== null && ' '}
              {state.count !== null && (
                <b>
                  {t('daten.importieren.zaehler', {
                    fertig: state.count.done,
                    alle: state.count.all,
                  })}
                </b>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function AskPage({
  session,
  step,
  lookup,
  analyze,
  onFlow,
  onNext,
}: {
  readonly session: ImportSession;
  readonly step: ImportStep;
  readonly lookup: ImportLookup;
  readonly analyze: (decisions: ImportDecisions) => ImportAnalysis;
  readonly onFlow: (flow: FlowAnswers) => void;
  readonly onNext: (next: ImportStep | null) => void;
}): React.JSX.Element {
  const [sheets, setSheets] = useState<readonly ImportSheet[]>([]);
  const { flow } = session;
  const analysis = analyze(flow.answers.decisions);
  const items = stepItems(analysis, flow, step);
  const open = items.filter((item) => !isItemDone(item, flow)).length;
  const isDone = analysis.questions
    .filter((question) => items.some((item) => item.key === question.key))
    .every((question) => question.answer !== undefined);
  const next = nextStep(analysis, step);
  const number = ['games', 'groups', 'persons', 'matches'].indexOf(step) + 1;

  // Every change of an answer settles the others (B1): what it changed is asked again.
  function change(nextFlow: FlowAnswers): void {
    onFlow(settleFlow(nextFlow, analyze).flow);
  }
  function decide(key: string, decision: ImportDecision): void {
    change(answered(flow, key, decision));
  }
  function push(sheet: ImportSheet): void {
    setSheets([...sheets, sheet]);
  }
  function closeAll(): void {
    setSheets([]);
  }
  const findItem = (key: string, person?: string): ImportItem | undefined =>
    items.find((item) =>
      person === undefined
        ? item.kind === 'question' && item.key === key
        : item.kind === 'member' && item.question.key === key && item.member.person.id === person,
    );

  function take(item: ImportItem, proposal: Proposal): void {
    switch (proposal.kind) {
      case 'game':
        if (proposal.target.adoptable !== undefined && item.kind === 'question') {
          push({ kind: 'adopt', key: item.key, to: proposal.target.record.id });
        } else {
          decide(item.key, { kind: 'map', to: proposal.target.record.id });
        }
        break;
      case 'table':
        if (item.kind === 'question' && item.question.kind === 'group-unknown') {
          change(chooseTable(flow, item.question, proposal.target));
        }
        break;
      case 'person':
        decide(item.key, { kind: 'map', to: proposal.target.record.id });
        break;
      case 'member':
        if (item.kind === 'member') {
          change(chooseMember(flow, item.question, item.member.person.id, proposal.localId));
        }
        break;
      case 'match':
        decide(item.key, { kind: 'skip', with: proposal.match.id });
        break;
    }
  }

  const actions: CardActions = {
    onPropose: take,
    onChoose: (item) => {
      push(
        item.kind === 'member'
          ? { kind: 'choose', key: `${item.question.key}|${item.member.person.id}` }
          : { kind: 'choose', key: item.key },
      );
    },
    onKeepOrTake: (question, choice) => {
      decide(question.key, { kind: choice });
    },
    onSetting: (question, setting, choice) => {
      // E-82: the points of the file change my game, so they ask first (PO 08.12.2026).
      if (
        setting === 'scoring' &&
        choice === 'take' &&
        chosenSetting(flow, question, setting) !== 'take'
      ) {
        push({ kind: 'scoring', key: question.key });
        return;
      }
      change(chooseSetting(flow, question, setting, choice));
    },
    onCompare: (question) => {
      push({ kind: 'compare', key: question.key });
    },
  };

  const settled = analysis.settled.filter((record) => settledStep(record) === step);
  let footer: React.JSX.Element;
  if (open > 0 || !isDone) {
    footer = (
      <PressableButton type="button" className={styles.primary} disabled>
        {t('daten.importieren.nochOffen', { anzahl: Math.max(open, 1) })}
      </PressableButton>
    );
  } else {
    footer = (
      <PressableButton
        type="button"
        className={styles.primary}
        onClick={() => {
          onNext(next);
        }}
      >
        {t('daten.importieren.weiter')}
      </PressableButton>
    );
  }

  return (
    <Page
      title={t('daten.importieren.titel')}
      subtitle={t('daten.importieren.schritt', {
        nummer: number,
        name: t(`daten.importieren.schrittName.${step}`),
      })}
      backFallback={TAB}
      hasFooter
    >
      <StepBar analysis={analysis} flow={flow} step={step} />
      <div className={styles.lists}>
        <StepLists
          items={items}
          step={step}
          flow={flow}
          lookup={lookup}
          actions={actions}
          settledIds={new Set(settled.map((record) => record.record.id))}
          hereOf={(personId) => assignedHere(analysis, personId)}
        />
        {settled.length > 0 && (
          <>
            <h3 className={styles.listHead}>{t('daten.importieren.ohneFrage')}</h3>
            <ul className={styles.cards}>
              {settled.map((record) => (
                <SettledCard key={record.record.id} record={record} lookup={lookup} />
              ))}
            </ul>
          </>
        )}
      </div>
      <div className={cx(page.footer, floor.floor)}>{footer}</div>
      <SheetOf
        sheet={sheets.at(-1)}
        session={session}
        analyze={analyze}
        lookup={lookup}
        findItem={findItem}
        onPush={push}
        onPop={() => {
          setSheets(sheets.slice(0, -1));
        }}
        onReplace={(sheet) => {
          setSheets([...sheets.slice(0, -1), sheet]);
        }}
        onFlow={(nextFlow) => {
          change(nextFlow);
          closeAll();
        }}
      />
    </Page>
  );
}

// The cards of a step: tables with "Wer ist wer?" below them, persons under their table.
function StepLists({
  items,
  step,
  flow,
  lookup,
  actions,
  settledIds,
  hereOf,
}: {
  readonly items: readonly ImportItem[];
  readonly step: ImportStep;
  readonly flow: FlowAnswers;
  readonly lookup: ImportLookup;
  readonly actions: CardActions;
  readonly settledIds: ReadonlySet<string>;
  /** Who a person of the file is here, given at an assigned table. */
  readonly hereOf: (personId: string) => string | undefined;
}): React.JSX.Element {
  const card = (item: ImportItem): React.JSX.Element => (
    <ImportCard key={item.key} item={item} flow={flow} lookup={lookup} actions={actions} />
  );
  if (step === 'groups') {
    return (
      <>
        {items
          .filter((item) => item.kind === 'question')
          .map((tableItem) => {
            const members = items.filter(
              (item) => item.kind === 'member' && item.question.key === tableItem.key,
            );
            const openMembers = members.filter((item) => !isItemDone(item, flow)).length;
            return (
              <div key={tableItem.key} className={styles.lists}>
                <ul className={styles.cards}>{card(tableItem)}</ul>
                <AnimatePresence initial={false}>
                  {members.length > 0 && (
                    <m.div
                      key="who"
                      className={styles.lists}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22, ease: 'easeOut' }}
                    >
                      <h3 className={styles.listHead}>
                        {t('daten.importieren.werIstWer')}
                        <span className={styles.listCount}>
                          {openMembers === 0
                            ? t('daten.importieren.alleZugeordnet')
                            : t('daten.importieren.offen', { anzahl: openMembers })}
                        </span>
                      </h3>
                      <ul className={styles.cards}>{members.map(card)}</ul>
                    </m.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
      </>
    );
  }
  if (step === 'persons') {
    const byTable = new Map<string, { table: Group | undefined; items: ImportItem[] }>();
    const asked = new Set<string>();
    for (const item of items) {
      if (item.kind !== 'question') {
        continue;
      }
      asked.add(item.question.imported.id);
      const table = lookup.fileTables(item.question.imported.id)[0];
      const key = table?.id ?? '';
      const entry = byTable.get(key) ?? { table, items: [] };
      byTable.set(key, { ...entry, items: [...entry.items, item] });
    }
    // PO 08.12.2026: the other persons of the table stay visible, e.g. one known here by id.
    const knownOf = (table: Group | undefined): { id: string; hereId: string }[] =>
      (table?.members ?? []).flatMap(({ personId }) => {
        if (asked.has(personId) || settledIds.has(personId)) {
          return [];
        }
        const isHere = lookup.local.persons.some((person) => person.id === personId);
        const hereId = isHere ? personId : hereOf(personId);
        return hereId === undefined ? [] : [{ id: personId, hereId }];
      });
    return (
      <>
        {[...byTable].map(([key, { table, items: tableItems }]) => (
          <div key={key} className={styles.lists}>
            <h3 className={styles.listHead}>
              {table === undefined
                ? t('daten.importieren.anKeinemTischKopf')
                : t('daten.importieren.amTischKopf', { name: table.name })}
            </h3>
            <ul className={styles.cards}>
              {tableItems.map(card)}
              {knownOf(table).map(({ id, hereId }) => (
                <KnownCard key={id} personId={id} hereId={hereId} lookup={lookup} />
              ))}
            </ul>
          </div>
        ))}
      </>
    );
  }
  if (step === 'matches') {
    // P3: possible duplicates are perhaps mine, each card asks (M1 of round 7); a changed match
    // is mine for sure (same id, K2).
    const groups = [
      {
        head: t('daten.importieren.ausDerDateiKopf'),
        cards: items.filter(
          (item) => item.kind === 'question' && item.question.kind === 'match-duplicate',
        ),
      },
      {
        head: t('daten.importieren.schonDaAnders'),
        cards: items.filter(
          (item) => item.kind === 'question' && item.question.kind === 'match-changed',
        ),
      },
    ].filter((group) => group.cards.length > 0);
    return (
      <>
        {groups.map((group) => (
          <div key={group.head} className={styles.lists}>
            <h3 className={styles.listHead}>{group.head}</h3>
            <ul className={cx(styles.cards, styles.matchCards)}>{group.cards.map(card)}</ul>
          </div>
        ))}
      </>
    );
  }
  return <ul className={styles.cards}>{items.map(card)}</ul>;
}

// The top sheet of the questions with what it needs.
function SheetOf({
  sheet,
  session,
  analyze,
  lookup,
  findItem,
  onPush,
  onPop,
  onReplace,
  onFlow,
}: {
  readonly sheet: ImportSheet | undefined;
  readonly session: ImportSession;
  readonly analyze: (decisions: ImportDecisions) => ImportAnalysis;
  readonly lookup: ImportLookup;
  readonly findItem: (key: string, person?: string) => ImportItem | undefined;
  readonly onPush: (sheet: ImportSheet) => void;
  readonly onPop: () => void;
  readonly onReplace: (sheet: ImportSheet) => void;
  readonly onFlow: (flow: FlowAnswers) => void;
}): React.JSX.Element | null {
  if (sheet === undefined || sheet.kind === 'info') {
    return null;
  }
  const { flow } = session;
  const [key, person] = sheet.kind === 'choose' ? sheet.key.split('|') : [sheet.key];
  const item = findItem(key ?? '', person);
  if (item === undefined) {
    return null;
  }
  const question = item.question;
  const problemOf = (name: string): 'name-empty' | 'name-taken' | undefined => {
    const decisions = new Map(flow.answers.decisions);
    decisions.set(question.key, { kind: 'create', name });
    const problem = analyze(decisions).questions.find(
      (each) => each.key === question.key,
    )?.answerProblem;
    return problem === 'name-empty' || problem === 'name-taken' ? problem : undefined;
  };
  const nameOfFile = item.kind === 'question' && 'imported' in question ? question.imported : null;
  const proposedName = (): string =>
    question.answer?.kind === 'create'
      ? question.answer.name
      : freeName(nameOfFile !== null && 'name' in nameOfFile ? nameOfFile.name : '', problemOf);

  if (sheet.kind === 'choose') {
    if (item.kind === 'question' && question.kind === 'match-duplicate') {
      return (
        <MatchSheet
          key={sheet.key}
          question={question}
          lookup={lookup}
          onSkip={(id) => {
            onFlow(answered(flow, question.key, { kind: 'skip', with: id }));
          }}
          onBoth={() => {
            onFlow(answered(flow, question.key, { kind: 'both' }));
          }}
          onClose={onPop}
        />
      );
    }
    const isNameTaken =
      question.kind === 'game-changed' ||
      question.kind === 'game-unknown' ||
      question.kind === 'group-unknown' ||
      question.kind === 'person-unknown'
        ? question.isNameTaken
        : false;
    const isOtherGame =
      question.kind === 'game-changed' &&
      (question.answer?.kind === 'map' || question.answer?.kind === 'create');
    return (
      <ChooseSheet
        key={sheet.key}
        item={item}
        flow={flow}
        lookup={lookup}
        newName={item.kind === 'question' && isNameTaken ? proposedName() : null}
        onChoose={(id) => {
          if (item.kind === 'member') {
            onFlow(chooseMember(flow, item.question, item.member.person.id, id));
          } else if (question.kind === 'group-unknown') {
            const target = question.targets.find((choice) => choice.record.id === id);
            if (target !== undefined) {
              onFlow(chooseTable(flow, question, target));
            }
          } else {
            onFlow(answered(flow, question.key, { kind: 'map', to: id }));
          }
        }}
        onAsk={onPush}
        onNew={() => {
          onPush({ kind: 'name', key: question.key });
        }}
        onNewTable={() => {
          onReplace({ kind: 'name', key: question.key });
        }}
        onSame={
          isOtherGame
            ? () => {
                onFlow(unanswered(flow, question.key));
              }
            : null
        }
        onClose={onPop}
      />
    );
  }
  if (sheet.kind === 'scoring') {
    if (question.kind !== 'game-changed') {
      return null;
    }
    const setting = question.settings.find((each) => each.setting === 'scoring');
    return (
      <ScoringSheet
        key={`scoring:${sheet.key}`}
        name={question.local.name}
        scoring={question.imported.scoring}
        hasHadScoring={question.local.scoring !== undefined}
        mine={lookup.local.matches.filter((match) => match.gameId === question.local.id).length}
        redetermines={setting?.takeRedetermines ?? 0}
        onTake={() => {
          onFlow(chooseSetting(flow, question, 'scoring', 'take'));
        }}
        onClose={onPop}
      />
    );
  }
  if (sheet.kind === 'compare') {
    return (
      <CompareSheet
        key={`compare:${sheet.key}`}
        name={itemName(item, lookup)}
        fields={comparisonOf(question, lookup.personName, lookup.day, lookup.games)}
        onClose={onPop}
      />
    );
  }
  if (sheet.kind === 'name') {
    if (
      question.kind !== 'game-changed' &&
      question.kind !== 'game-unknown' &&
      question.kind !== 'group-unknown' &&
      question.kind !== 'person-unknown'
    ) {
      return null;
    }
    return (
      <NameSheet
        key={`name:${sheet.key}`}
        kind={question.kind}
        item={item}
        lookup={lookup}
        proposed={proposedName()}
        isNameTaken={question.isNameTaken}
        problemOf={problemOf}
        onCreate={(name) => {
          onFlow(answered(flow, question.key, { kind: 'create', name }));
        }}
        onClose={onPop}
      />
    );
  }
  if (sheet.kind === 'adopt') {
    if (question.kind !== 'game-unknown' && question.kind !== 'game-changed') {
      return null;
    }
    const target = question.targets.find((choice) => choice.record.id === sheet.to);
    if (target === undefined) {
      return null;
    }
    return (
      <AdoptSheet
        key={`adopt:${sheet.key}`}
        target={target}
        mine={lookup.local.matches.filter((match) => match.gameId === target.record.id).length}
        theirs={
          // Only matches new here go to the game (US-EI-04 AK-8).
          lookup.chosen.matches.filter(
            (match) =>
              match.gameId === question.imported.id &&
              !lookup.local.matches.some((each) => each.id === match.id),
          ).length
        }
        onAdopt={() => {
          onFlow(
            answered(flow, question.key, {
              kind: 'map',
              to: target.record.id,
              adoptScoring: true,
            }),
          );
        }}
        onNew={() => {
          onReplace({ kind: 'name', key: question.key });
        }}
        onClose={onPop}
      />
    );
  }
  // E1: swapping two persons of a table.
  if (question.kind !== 'group-unknown') {
    return null;
  }
  const target = chosenTable(flow, question);
  const member = target?.members.find((each) => each.person.id === sheet.person);
  const before =
    member === undefined
      ? undefined
      : (member.fixedTo ??
        (question.answer?.kind === 'map'
          ? question.answer.persons?.get(sheet.person)
          : flow.drafts.get(question.key)?.persons.get(sheet.person)));
  return (
    <SwapSheet
      key={`swap:${sheet.key}:${sheet.person}`}
      person={sheet.person}
      to={sheet.to}
      holder={memberHolder(flow, question, sheet.person, sheet.to) ?? sheet.holder}
      before={before}
      lookup={lookup}
      onSwap={() => {
        onFlow(chooseMember(flow, question, sheet.person, sheet.to));
      }}
      onClose={onPop}
    />
  );
}

function Parts({
  parts,
  children,
}: {
  readonly parts: readonly SummaryPart[];
  readonly children?: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className={restore.consequences}>
      {parts.map((part) => (
        <div
          key={part.label}
          className={cx(
            restore.part,
            part.tone === 'new' && restore.back,
            part.tone === 'changed' && restore.changed,
          )}
        >
          <p className={restore.partLabel}>{part.label}</p>
          {part.counts !== '' && <p className={restore.partSummary}>{part.counts}</p>}
          {part.lines.map((line) => (
            <p key={line} className={restore.item}>
              {line}
            </p>
          ))}
        </div>
      ))}
      {children}
    </div>
  );
}

type SettingsAnswer = 'keep' | 'adopt';

// FA-EI-10, design I6-B I1: the settings of a full backup that differ from mine, asked once
// before "Importieren"; undoing the import keeps them (L4).
function SettingsQuestion({
  differing,
  isAdopting,
  onAnswer,
}: {
  readonly differing: SettingsChanges;
  readonly isAdopting: boolean;
  readonly onAnswer: (answer: SettingsAnswer) => void;
}): React.JSX.Element | null {
  const { db } = useAppDependencies();
  const mine = useSettings(db);
  if (mine === undefined) {
    return null;
  }
  return (
    <div className={cx(restore.part, isAdopting && restore.back, styles.settings)}>
      <p className={restore.partLabel}>{t('daten.importieren.einstellungenDatei')}</p>
      {settingsLines(differing, mine).map((line) => (
        <p key={line} className={restore.item}>
          {line}
        </p>
      ))}
      <SlidingSegments
        label={t('daten.importieren.einstellungen')}
        options={[
          { key: 'keep', label: t('daten.importieren.meineBehalten') },
          { key: 'adopt', label: t('daten.importieren.einstellungenUebernehmen') },
        ]}
        selected={isAdopting ? 'adopt' : 'keep'}
        onSelect={onAnswer}
        isSmall
        className={styles.settingsChoice}
      />
      {isAdopting && differing.hidesCatan === true && (
        <p className={cx(restore.item, styles.settingsWarning)}>
          {t('daten.importieren.catanWirdAusgeblendet')}
        </p>
      )}
      <p className={cx(restore.item, styles.settingsNote)}>
        {t('daten.importieren.einstellungenBleiben')}
      </p>
    </div>
  );
}

const COMMIT_ERROR: Readonly<
  Record<Exclude<ImportCommitError, 'decisions-incomplete'>, readonly [TextKey, TextKey]>
> = {
  'data-changed': ['daten.importieren.fehler.geaendert', 'daten.importieren.fehler.geaendertText'],
  'storage-full': ['daten.importieren.fehler.voll', 'daten.importieren.fehler.vollText'],
  'session-active': ['daten.importieren.fehler.laeuft', 'daten.importieren.fehler.laeuftText'],
};

// B5: what the import will do, the changes of my data on top (E1); "Nichts Neues" if nothing.
function SummaryPage({
  session,
  lookup,
  isNothing,
  onClose,
  onDone,
}: {
  readonly session: ImportSession;
  readonly lookup: ImportLookup;
  readonly isNothing: boolean;
  readonly onClose: () => void;
  readonly onDone: (result: NonNullable<ImportSession['result']>) => void;
}): React.JSX.Element {
  const { imports } = useAppDependencies();
  const [failure, setFailure] = useState<Exclude<ImportCommitError, 'decisions-incomplete'> | null>(
    null,
  );
  const [error, setError] = useState<{ readonly error: unknown } | null>(null);
  const [settingsAnswer, setSettingsAnswer] = useState<SettingsAnswer | null>(null);
  const [isPending, startTransition] = useTransition();
  if (error !== null) {
    throw error.error;
  }
  const { prepared, selection, flow } = session;
  const differing = prepared.differingSettings;
  // L5 of I6-B: into empty data the settings come along, otherwise mine stay unless chosen.
  const isAdopting =
    differing !== null &&
    (settingsAnswer ?? (isEmptyUserData(prepared.local) ? 'adopt' : 'keep')) === 'adopt';
  const decisions = flow.answers.decisions;
  const preview = imports.preview(prepared, selection, decisions);
  if (!preview.ok) {
    return <Navigate to={TAB} replace />;
  }
  const analysis = imports.analyze(prepared, selection, decisions);
  const parts = summaryParts(preview.value.summary, linesOf(analysis, lookup));
  const changes = ruleChanges(preview.value.adopted, analysis);
  const hasChanges = preview.value.hasChanges && !isNothing;
  // Settings alone are something to import, too (FA-EI-10), but take no snapshot.
  const canImport = hasChanges || isAdopting;

  function run(): void {
    startTransition(async () => {
      try {
        const result = await imports.commit(prepared, selection, decisions, isAdopting);
        if (result.ok) {
          onDone(result.value);
        } else if (result.error !== 'decisions-incomplete') {
          setFailure(result.error);
        }
      } catch (caught: unknown) {
        setError({ error: caught });
      }
    });
  }
  const failureText = failure === null ? null : COMMIT_ERROR[failure];
  return (
    <Page
      title={t(
        hasChanges || differing !== null
          ? 'daten.importieren.dasPassiert'
          : 'daten.importieren.nichtsNeues',
      )}
      subtitle={fileMoment(prepared)}
      backFallback={TAB}
      hasFooter
    >
      {isNothing && <FileBox session={session} />}
      {!hasChanges && <p className={page.status}>{t('daten.importieren.allesSchonDa')}</p>}
      {hasChanges && changes.length > 0 && <Changes changes={changes} />}
      <Parts parts={parts}>
        {differing !== null && (
          <SettingsQuestion
            differing={differing}
            isAdopting={isAdopting}
            onAnswer={setSettingsAnswer}
          />
        )}
      </Parts>
      {hasChanges && <p className={page.status}>{t('daten.importieren.vorher')}</p>}
      <div className={cx(page.footer, floor.floor)}>
        {canImport ? (
          <PressableButton
            type="button"
            className={styles.primary}
            disabled={isPending}
            onClick={run}
          >
            {t('daten.importieren.importieren')}
          </PressableButton>
        ) : (
          <PressableButton type="button" className={styles.primary} onClick={onClose}>
            {t('daten.importieren.schliessen')}
          </PressableButton>
        )}
      </div>
      {failureText !== null && (
        <MatchDialog
          title={t(failureText[0])}
          lines={[t(failureText[1])]}
          cancelLabel={t('daten.importieren.fehler.ok')}
          onCancel={() => {
            setFailure(null);
            if (failure === 'data-changed') {
              onClose();
            }
          }}
        />
      )}
    </Page>
  );
}

// L1 of PO 08.12.2026: every rule of a game of mine that changes, also one taken by K2.
function Changes({ changes }: { readonly changes: readonly RuleChange[] }): React.JSX.Element {
  return (
    <section className={styles.changes}>
      <h2 className={styles.changesHead}>{t('daten.importieren.aendertSichBeiDir')}</h2>
      <ul className={overview.rows}>
        {changes.map((change) => (
          <li key={change.title}>
            <div className={overview.row}>
              <span className={styles.warnBox} aria-hidden="true">
                <WarningIcon size={20} />
              </span>
              <span className={overview.rowText}>
                <strong className={cx(overview.rowTitle, page.wrap)}>{change.title}</strong>
                <span className={cx(overview.rowNote, page.wrap)}>{change.note}</span>
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

// The names of "Das passiert" and of the end: records here are named by their name here.
function linesOf(analysis: ImportAnalysis, lookup: ImportLookup): ReturnType<typeof answerLines> {
  const nameHere = (id: string): string =>
    [
      lookup.personName(id),
      lookup.tableName(id),
      lookup.local.games.find((game) => game.id === id)?.name ?? '',
    ].find((name) => name !== '') ?? '';
  return answerLines(analysis, nameHere, lookup.games);
}

// Design I6-B I1: what became of the settings of the file.
function SettingsDone({
  adopted,
}: {
  readonly adopted: SettingsChanges | null;
}): React.JSX.Element {
  let summary: TextKey = 'daten.importieren.einstellungenBehalten';
  if (adopted !== null) {
    summary =
      adopted.hidesCatan === true
        ? 'daten.importieren.einstellungenUebernommenCatan'
        : 'daten.importieren.einstellungenUebernommen';
  }
  return (
    <div className={cx(restore.part, adopted !== null && restore.back)}>
      <p className={restore.partLabel}>{t('daten.importieren.einstellungen')}</p>
      <p className={restore.partSummary}>{t(summary)}</p>
    </div>
  );
}

// D1: after importing, what was taken over; "Fertig" leads back to the tab.
function DonePage({
  session,
  lookup,
  analyze,
  onDone,
}: {
  readonly session: ImportSession;
  readonly lookup: ImportLookup;
  readonly analyze: (decisions: ImportDecisions) => ImportAnalysis;
  readonly onDone: () => void;
}): React.JSX.Element {
  const result = session.result;
  const adopted = result?.adoptedSettings ?? null;
  // L8 of PO 08.12.2026: the names as on "Das passiert", not only the numbers.
  const parts =
    result === null
      ? []
      : summaryParts(result.summary, linesOf(analyze(session.flow.answers.decisions), lookup));
  return (
    <Page title={t('daten.importieren.fertig')} subtitle={fileMoment(session.prepared)} hasFooter>
      {/* PO 08.12.2026: the import itself is the news, the snapshot only a note below. */}
      <div className={styles.doneHero}>
        <m.span
          className={styles.doneMark}
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={POP}
        >
          <CheckIcon size={36} />
        </m.span>
        <h2 className={styles.doneHead}>{t('daten.importieren.uebernommen')}</h2>
      </div>
      <Parts parts={parts}>
        {session.prepared.differingSettings !== null && <SettingsDone adopted={adopted} />}
      </Parts>
      <p className={page.status}>
        {t(
          adopted === null
            ? 'daten.importieren.rueckgaengigUnter'
            : 'daten.importieren.rueckgaengigUnterEinstellungen',
        )}
      </p>
      <div className={cx(page.footer, floor.floor)}>
        <PressableButton type="button" className={styles.primary} onClick={onDone}>
          {t('daten.importieren.fertigKnopf')}
        </PressableButton>
      </div>
    </Page>
  );
}
