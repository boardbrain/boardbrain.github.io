import { useState, type ReactNode } from 'react';
import { Navigate, useLocation, useParams } from 'react-router';
import type { DeliveryMode, DeliveryOutcome } from '@/app/ports';
import type { PartialScope } from '@/core/exchange';
import {
  parseGroupId,
  type CustomGame,
  type GameId,
  type Group,
  type GroupId,
  type Match,
  type Person,
} from '@/core/model';
import { t } from '@/i18n/t';
import {
  useAllMatches,
  useCustomGames,
  useGroup,
  useGroups,
  useMatchesOfGroup,
  usePersons,
} from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { ChevronIcon, TableIcon } from '@/ui/components/Icons';
import { Page } from '@/ui/components/Page';
import { PressableLink } from '@/ui/components/Pressable';
import { cx } from '@/ui/components/classNames';
import { GameSymbol } from '@/ui/views/games/GameSymbol';
import { localToday } from '@/ui/views/games/dates';
import { gameNameOf, WinnerCoins } from '@/ui/views/management/GroupResults';
import overview from '@/ui/views/management/Overview.module.css';
import results from '@/ui/views/management/GroupResults.module.css';
import { dayHeading, daysNewestFirst, winnerText } from '@/ui/views/management/resultList';
import { SlidingSegments } from '@/ui/views/statistics/StatsMotion';
import {
  gameChoices,
  gameFilterOptions,
  groupChoices,
  markedText,
  tableChoices,
  type GameFilterKey,
  type MarkChoice,
} from './dataModel';
import { DeliverButtons } from './DeliverButtons';
import { IconBox, MarkRow } from './MarkRow';
import page from './DataView.module.css';
import styles from './Selection.module.css';
import { useDragMarking } from './useDragMarking';

const ROW_ICON_SIZE = 22;
const CHEVRON_SIZE = 18;

/** What a list of marks exports: whole tables or whole games. */
export type MarkListKind = 'tische' | 'spiele';

function toggled<T>(marks: ReadonlySet<T>, id: T): ReadonlySet<T> {
  const next = new Set(marks);
  if (!next.delete(id)) {
    next.add(id);
  }
  return next;
}

// Design I4-B Z1: the hint on holding and dragging, once there is more than one row.
function DragHint({ rows }: { readonly rows: number }): ReactNode {
  return rows > 1 && <p className={styles.dragHint}>{t('daten.ziehenHinweis')}</p>;
}

// The partial export of the marks; a scope that no longer exists cannot be marked here.
function useDeliverPartial(): (
  scope: PartialScope,
  mode: DeliveryMode,
) => Promise<DeliveryOutcome> {
  const { exports } = useAppDependencies();
  return async (scope, mode) => {
    const delivered = await exports.deliverPartialExport(scope, mode);
    if (!delivered.ok) {
      throw new Error(`Partial export failed: ${delivered.error}`);
    }
    return delivered.value;
  };
}

/**
 * Tables or games with all their matches `#/daten/tische`, `#/daten/spiele` (US-EI-02 AK-1,
 * design I4-B M1, H3): every row a checkbox, archived ones dimmed at the end; the buttons below
 * share or save the marked ones (S5).
 */
export function MarkListView({ kind }: { readonly kind: MarkListKind }): React.JSX.Element {
  const { db } = useAppDependencies();
  const groups = useGroups(db);
  const customGames = useCustomGames(db);
  const matches = useAllMatches(db);
  const title = kind === 'tische' ? t('daten.teil.tische') : t('daten.teil.spiele');
  if (groups === undefined || customGames === undefined || matches === undefined) {
    return <Page title={title} backFallback="/daten" />;
  }
  return (
    <MarkList
      kind={kind}
      title={title}
      tables={groupChoices(groups, matches)}
      games={gameChoices(customGames, matches)}
    />
  );
}

function MarkList({
  kind,
  title,
  tables,
  games,
}: {
  readonly kind: MarkListKind;
  readonly title: string;
  readonly tables: readonly MarkChoice<GroupId>[];
  readonly games: readonly MarkChoice<GameId>[];
}): React.JSX.Element {
  const deliverPartial = useDeliverPartial();
  const [marks, setMarks] = useState<ReadonlySet<string>>(new Set());
  const rows = kind === 'tische' ? tables : games;
  const { listRef, footerRef, isClickOfDrag } = useDragMarking({
    isReady: rows.length > 0,
    order: rows.map((row) => row.id),
    marks,
    onChange: setMarks,
  });
  const markedGroups = tables.flatMap((row) => (marks.has(row.id) ? [row.id] : []));
  const markedGames = games.flatMap((row) => (marks.has(row.id) ? [row.id] : []));
  const count = kind === 'tische' ? markedGroups.length : markedGames.length;
  const scope: PartialScope =
    kind === 'tische' ? { type: 'groups', ids: markedGroups } : { type: 'games', ids: markedGames };
  const toggle = (id: string): void => {
    if (!isClickOfDrag()) {
      setMarks(toggled(marks, id));
    }
  };
  return (
    <Page title={title} backFallback="/daten" hasFooter>
      {rows.length === 0 ? (
        <p className={overview.hint}>
          {kind === 'tische' ? t('daten.keineTische') : t('daten.keineSpiele')}
        </p>
      ) : (
        <>
          <DragHint rows={rows.length} />
          <div ref={listRef}>
            <ul className={overview.rows}>
              {kind === 'tische'
                ? tables.map((row) => (
                    <li key={row.id}>
                      <MarkRow
                        markId={row.id}
                        label={row.name}
                        title={row.name}
                        note={row.note}
                        picture={
                          <IconBox>
                            <TableIcon size={ROW_ICON_SIZE} />
                          </IconBox>
                        }
                        isMarked={marks.has(row.id)}
                        isDimmed={row.isArchived}
                        onToggle={() => {
                          toggle(row.id);
                        }}
                      />
                    </li>
                  ))
                : games.map((row) => (
                    <li key={row.id}>
                      <MarkRow
                        markId={row.id}
                        label={row.name}
                        title={row.name}
                        note={row.note}
                        picture={<GameSymbol gameId={row.id} name={row.name} size={40} />}
                        isMarked={marks.has(row.id)}
                        isDimmed={row.isArchived}
                        onToggle={() => {
                          toggle(row.id);
                        }}
                      />
                    </li>
                  ))}
            </ul>
          </div>
        </>
      )}
      <div ref={footerRef} className={page.footer}>
        <DeliverButtons
          purpose="partial"
          what={markedText(kind, count)}
          isDisabled={count === 0}
          onDeliver={(mode) => deliverPartial(scope, mode)}
        />
      </div>
    </Page>
  );
}

/**
 * "Von welchem Tisch?" `#/daten/partien` (US-EI-02 AK-1, design I4-B): the table played last
 * first, tables without matches dimmed and not to tap, archived ones at the end.
 */
export function TableChoiceView(): React.JSX.Element {
  const { db } = useAppDependencies();
  const groups = useGroups(db);
  const matches = useAllMatches(db);
  if (groups === undefined || matches === undefined) {
    return <Page title={t('daten.teil.partien')} backFallback="/daten" />;
  }
  return (
    <Page title={t('daten.teil.partien')} intro={t('daten.tischWahl')} backFallback="/daten">
      <ul className={overview.rows}>
        {tableChoices(groups, matches, localToday()).map((row) => {
          const content = (
            <>
              <IconBox>
                <TableIcon size={ROW_ICON_SIZE} />
              </IconBox>
              <span className={overview.rowText}>
                <strong className={overview.rowTitle}>{row.group.name}</strong>
                <span className={overview.rowNote}>{row.note}</span>
              </span>
              <span className={overview.chevron}>
                <ChevronIcon size={CHEVRON_SIZE} />
              </span>
            </>
          );
          return (
            <li key={row.group.id}>
              {row.isEmpty ? (
                <div className={cx(overview.row, page.off)} aria-disabled="true">
                  {content}
                </div>
              ) : (
                <PressableLink
                  to={`/daten/partien/${row.group.id}`}
                  className={cx(overview.row, row.isArchived && page.dimmed)}
                >
                  {content}
                </PressableLink>
              )}
            </li>
          );
        })}
      </ul>
    </Page>
  );
}

// The matches "Zuletzt eingetragen" hands over (design I4-B L1); anything else marks nothing.
function marksOf(state: unknown): ReadonlySet<string> {
  if (typeof state !== 'object' || state === null || !('marked' in state)) {
    return new Set();
  }
  const { marked } = state;
  return new Set(
    Array.isArray(marked)
      ? marked.filter((id: unknown): id is string => typeof id === 'string')
      : [],
  );
}

/**
 * The matches of one table `#/daten/partien/:groupId` (US-EI-02 AK-1, design I4-B P1, M1): a
 * heading per day like the results, every match a checkbox, the game filter above with more
 * than one game. "Zuletzt eingetragen" opens it with its matches marked (AK-5).
 */
export function MatchMarkView(): React.JSX.Element {
  const { groupId = '' } = useParams();
  const parsed = parseGroupId(groupId);
  if (!parsed.ok) {
    return <Navigate to="/daten/partien" replace />;
  }
  return <MatchMarks groupId={parsed.value} />;
}

function MatchMarks({ groupId }: { readonly groupId: GroupId }): React.JSX.Element {
  const { db } = useAppDependencies();
  const location = useLocation();
  const group = useGroup(db, groupId);
  const matches = useMatchesOfGroup(db, groupId);
  const persons = usePersons(db);
  const customGames = useCustomGames(db);
  if (group === null) {
    return <Navigate to="/daten/partien" replace />;
  }
  if (
    group === undefined ||
    matches === undefined ||
    persons === undefined ||
    customGames === undefined
  ) {
    return <Page title={t('daten.teil.partien')} backFallback="/daten/partien" />;
  }
  return (
    <MatchMarkList
      group={group}
      matches={matches}
      persons={persons}
      customGames={customGames}
      initialMarks={marksOf(location.state)}
    />
  );
}

function MatchMarkList({
  group,
  matches,
  persons,
  customGames,
  initialMarks,
}: {
  readonly group: Group;
  readonly matches: readonly Match[];
  readonly persons: readonly Person[];
  readonly customGames: readonly CustomGame[];
  readonly initialMarks: ReadonlySet<string>;
}): React.JSX.Element {
  const deliverPartial = useDeliverPartial();
  const [marks, setMarks] = useState(initialMarks);
  const [filter, setFilter] = useState<GameFilterKey>('all');
  const nameOfGame = (gameId: GameId): string => gameNameOf(gameId, customGames);
  const nameOf = (id: string): string => persons.find((person) => person.id === id)?.name ?? '';
  const options = gameFilterOptions(matches, nameOfGame);
  const chosen = options.some((option) => option.key === filter) ? filter : 'all';
  const shown = chosen === 'all' ? matches : matches.filter((match) => match.gameId === chosen);
  const marked = matches.flatMap((match) => (marks.has(match.id) ? [match.id] : []));
  const days = daysNewestFirst(shown);
  const { listRef, footerRef, isClickOfDrag } = useDragMarking({
    isReady: true,
    order: days.flatMap((day) => day.matches.map((match) => match.id)),
    marks,
    onChange: setMarks,
  });
  const today = localToday();
  return (
    <Page title={group.name} backFallback="/daten/partien" hasFooter>
      {options.length > 0 && (
        <div className={styles.filterBar}>
          <SlidingSegments
            label={t('daten.spiel')}
            options={options}
            selected={chosen}
            onSelect={setFilter}
          />
        </div>
      )}
      <DragHint rows={shown.length} />
      <div ref={listRef} className={results.days}>
        {days.map((day) => {
          const heading = dayHeading(day.date, today);
          return (
            <section key={day.date} className={results.day}>
              <h3 className={results.dayHead}>{heading}</h3>
              <ul className={overview.rows} aria-label={t('daten.partienAm', { datum: heading })}>
                {day.matches.map((match) => (
                  <li key={match.id}>
                    <MatchMark
                      match={match}
                      group={group}
                      gameName={nameOfGame(match.gameId)}
                      nameOf={nameOf}
                      isMarked={marks.has(match.id)}
                      onToggle={() => {
                        if (!isClickOfDrag()) {
                          setMarks(toggled(marks, match.id));
                        }
                      }}
                    />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <div ref={footerRef} className={page.footer}>
        <DeliverButtons
          purpose="partial"
          what={markedText('partien', marked.length)}
          isDisabled={marked.length === 0}
          onDeliver={(mode) =>
            deliverPartial({ type: 'matches', groupId: group.id, ids: marked }, mode)
          }
        />
      </div>
    </Page>
  );
}

function MatchMark({
  match,
  group,
  gameName,
  nameOf,
  isMarked,
  onToggle,
}: {
  readonly match: Match;
  readonly group: Group;
  readonly gameName: string;
  readonly nameOf: (id: string) => string;
  readonly isMarked: boolean;
  readonly onToggle: () => void;
}): React.JSX.Element {
  const sieger = winnerText(match.winnerIds.map(nameOf));
  const label =
    match.time === undefined
      ? t('ergebnisse.zeileOhneZeit', { spiel: gameName, sieger })
      : t('ergebnisse.zeile', { spiel: gameName, zeit: match.time, sieger });
  return (
    <MarkRow
      markId={match.id}
      label={label}
      title={gameName}
      note={match.time ?? null}
      picture={<GameSymbol gameId={match.gameId} name={gameName} size={40} />}
      extra={<WinnerCoins match={match} group={group} nameOf={nameOf} />}
      isMarked={isMarked}
      onToggle={onToggle}
    />
  );
}
