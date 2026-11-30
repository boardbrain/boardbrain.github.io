import { m } from 'motion/react';
import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import type { CustomGame, GameId, Group, MatchId, Person, PersonId } from '@/core/model';
import {
  computeStatistics,
  podiumOf,
  PROGRESSION_MIN_MATCHES,
  rankingCriteria,
  rankPersons,
  selectMatches,
  type GroupStatistics as Statistics,
  type MatchRecord,
  type PersonStatistics,
  type RankedPerson,
  type RankingCriterion,
  type RunRecord,
  type StatsPeriod,
  type StatsSelection,
  winProgression,
} from '@/core/stats';
import { t } from '@/i18n/t';
import { useMatchesOfGroup } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import {
  BoltIcon,
  CactusIcon,
  CalendarIcon,
  ChevronDownIcon,
  ChevronIcon,
  ClockIcon,
  CrownIcon,
  FlameIcon,
  InfoIcon,
  MedalIcon,
  PlusIcon,
} from '@/ui/components/Icons';
import { PressableButton, PressableLink } from '@/ui/components/Pressable';
import { Unfold } from '@/ui/components/Unfold';
import { cx } from '@/ui/components/classNames';
import { GameSymbol } from '@/ui/views/games/GameSymbol';
import { localToday } from '@/ui/views/games/dates';
import { gameNameOf, resultHref } from '@/ui/views/management/GroupResults';
import { durationText } from '@/ui/views/management/resultList';
import { PeriodSheet } from './PeriodSheet';
import { RecordMatchesSheet } from './RecordMatchesSheet';
import { StatsInfoSheet } from './StatsInfoSheet';
import { WinsChart } from './WinsChart';
import {
  CountUp,
  GrowBar,
  RevealBar,
  SlidingSegments,
  useGlide,
  useRowReveal,
} from './StatsMotion';
import {
  averageText,
  criterionText,
  editionText,
  fullDate,
  initialOf,
  matchCountText,
  metricOf,
  namesOf,
  percentText,
  periodLabel,
  readStatsParams,
  runText,
  shareOf,
  spanText,
  statsGameOf,
  winsText,
  writeStatsParams,
} from './statsView';
import styles from './GroupStatistics.module.css';

const RISE = { duration: 0.5, ease: [0.22, 1, 0.36, 1] } as const;
const RISE_STEP = 0.04;
// A part rises once a little of it is on screen (PO 30.11.2026, I3-E).
const RISE_VISIBLE = 0.1;
const STEP_HEIGHT = { 1: 96, 2: 66, 3: 44 } as const;
// Space between a person and the top of its block, as the gap of a step.
const STEP_GAP = 4;
const MAX_PLACE_COLOUR = 4;

type Names = (personId: PersonId) => string;

type GroupStatisticsProps = {
  readonly group: Group;
  readonly persons: readonly Person[];
  readonly customGames: readonly CustomGame[];
};

/**
 * The tab "Statistik" of a table (US-ST-01 to US-ST-03, US-ST-05, US-ST-06, design I3-D RA, EH3):
 * the filter bar, a podium of the first three by the chosen criterion, the current series as its
 * own card, the ranking to unfold, records, places and matches per game. The filter stands in the
 * address, so the back key from a record returns to the same view; everything updates itself on
 * every change of a result (US-ER-05 AK-3).
 */
export function GroupStatistics({
  group,
  persons,
  customGames,
}: GroupStatisticsProps): React.JSX.Element | null {
  const { db } = useAppDependencies();
  const matches = useMatchesOfGroup(db, group.id);
  const [searchParams, setSearchParams] = useSearchParams();
  const [openPerson, setOpenPerson] = useState<PersonId | null>(null);
  const [isPeriodOpen, setPeriodOpen] = useState(false);
  const [isInfoOpen, setInfoOpen] = useState(false);
  const [shownRecord, setShownRecord] = useState<ShownRecord | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const { request, criterion: requested } = readStatsParams(searchParams);
  useGlide(rootRef, searchParams.toString());
  // New rows also come with the loaded matches, not only with another filter.
  useRowReveal(rootRef, `${searchParams.toString()}|${String(matches?.length ?? -1)}`);

  if (matches === undefined) {
    return null;
  }
  const today = localToday();
  const selection = selectMatches(matches, request, today);
  const participants = group.members.map((member) => member.personId);
  const stats = computeStatistics(
    selection.matches,
    participants,
    selection.gameId,
    statsGameOf(customGames),
    selection.isCurrent,
  );
  const criteria = rankingCriteria(stats);
  const criterion = criteria.includes(requested) ? requested : 'wins';
  const ranking = rankPersons(stats, criterion);
  const nameOf = namesOf(persons);
  const colorOf = (personId: PersonId): string => {
    const color = group.members.find((member) => member.personId === personId)?.groupColor;
    return color === undefined ? 'transparent' : `var(--color-group-${color})`;
  };
  const update = (change: Parameters<typeof writeStatsParams>[1]): void => {
    setOpenPerson(null);
    setSearchParams(writeStatsParams(searchParams, change), { replace: true });
  };
  const coin = (
    personId: PersonId,
    size: number,
    rank?: number,
    hasCrown = false,
  ): React.JSX.Element => (
    <Coin
      name={nameOf(personId)}
      color={colorOf(personId)}
      size={size}
      rank={rank}
      hasCrown={hasCrown}
    />
  );

  if (matches.length === 0) {
    return (
      <div className={styles.empty}>
        <EmptyArt />
        <strong>{t('statistik.leer')}</strong>
        <span className={styles.muted}>{t('statistik.leerText')}</span>
        {!group.archived && (
          <PressableLink to={`/verwaltung/gruppen/${group.id}/ergebnis`} className={styles.pill}>
            <PlusIcon size={15} />
            {t('ergebnisse.eintragen')}
          </PressableLink>
        )}
      </div>
    );
  }

  const singleGame = selection.gameId;
  return (
    <div ref={rootRef} className={styles.stats}>
      <FilterBar
        selection={selection}
        period={request.period}
        customGames={customGames}
        onGame={(gameId) => {
          update({ gameId });
        }}
        onEdition={(edition) => {
          update({ edition });
        }}
        onPeriod={() => {
          setPeriodOpen(true);
        }}
      />
      {selection.matches.length === 0 ? (
        <div className={styles.empty}>
          <EmptyArt />
          <strong>{t('statistik.keineImZeitraum')}</strong>
          <span className={styles.muted}>{t('statistik.andererZeitraum')}</span>
          <PressableButton
            type="button"
            className={styles.pill}
            onClick={() => {
              setPeriodOpen(true);
            }}
          >
            <CalendarIcon size={15} />
            {t('statistik.zeitraumAendern')}
          </PressableButton>
        </div>
      ) : (
        <>
          <Rise order={0}>
            <section
              className={styles.hero}
              aria-label={t('statistik.podest', {
                kriterium: criterionText(criterion, singleGame),
              })}
            >
              <span className={styles.glow} aria-hidden="true" />
              <SlidingSegments
                label={t('statistik.kriterium')}
                options={criteria.map((key) => ({ key, label: criterionText(key, singleGame) }))}
                selected={criterion}
                onSelect={(key) => {
                  update({ criterion: key });
                }}
                className={styles.criteria}
              />
              <Podium
                ranking={ranking}
                criterion={criterion}
                gameId={singleGame}
                nameOf={nameOf}
                coin={coin}
              />
              <Overview stats={stats} />
            </section>
          </Rise>
          {stats.currentStreak !== null && (
            <Rise order={1} className={styles.streakPart}>
              <PressableButton
                type="button"
                className={styles.streak}
                aria-label={t('statistik.serieKarte', {
                  name: nameOf(stats.currentStreak.personId),
                  anzahl: stats.currentStreak.length,
                })}
                onClick={() => {
                  setOpenPerson(stats.currentStreak?.personId ?? null);
                }}
              >
                <span className={styles.streakIcon}>
                  <FlameIcon size={18} />
                </span>
                {coin(stats.currentStreak.personId, 30)}
                <span className={styles.streakText}>
                  <strong>{nameOf(stats.currentStreak.personId)}</strong>
                  <small>{t('statistik.aktuelleSerie')}</small>
                </span>
                <span className={styles.streakValue}>
                  <CountUp value={stats.currentStreak.length} format={wholeNumber} />
                  <small>{t('statistik.einheit.inFolge')}</small>
                </span>
              </PressableButton>
            </Rise>
          )}
          <div className={styles.part}>
            <Ranking
              stats={stats}
              ranking={ranking}
              criterion={criterion}
              gameId={singleGame}
              customGames={customGames}
              openPerson={openPerson}
              onToggle={(personId) => {
                setOpenPerson(openPerson === personId ? null : personId);
              }}
              onInfo={() => {
                setInfoOpen(true);
              }}
              nameOf={nameOf}
              coin={coin}
            />
          </div>
          {selection.matches.length >= PROGRESSION_MIN_MATCHES && (
            <div className={styles.part}>
              <section className={styles.section} aria-label={t('statistik.verlauf')}>
                <div className={styles.sectionHead}>
                  <h3 className={styles.sectionTitle}>{t('statistik.verlauf')}</h3>
                  <span className={styles.note}>{t('statistik.verlaufHinweis')}</span>
                </div>
                <WinsChart
                  progression={winProgression(selection.matches, participants)}
                  matches={selection.matches}
                  nameOf={nameOf}
                  colorOf={colorOf}
                  gameNameOf={(gameId) => gameNameOf(gameId, customGames)}
                />
              </section>
            </div>
          )}
          <div className={styles.part}>
            <Records
              stats={stats}
              groupId={group.id}
              nameOf={nameOf}
              coin={coin}
              onShow={setShownRecord}
            />
          </div>
          <div className={styles.part}>
            <Places stats={stats} ranking={ranking} nameOf={nameOf} coin={coin} />
          </div>
          {singleGame === null && selection.games.length > 1 && (
            <div className={styles.part}>
              <Games
                selection={selection}
                customGames={customGames}
                onGame={(gameId) => {
                  update({ gameId });
                }}
              />
            </div>
          )}
        </>
      )}
      {shownRecord !== null && (
        <RecordMatchesSheet
          title={shownRecord.title}
          head={
            <>
              <strong className={styles.recordValue}>{shownRecord.value}</strong>
              <RecordHolder entry={shownRecord.entry} nameOf={nameOf} coin={coin} />
            </>
          }
          matchIds={shownRecord.entry.matchIds}
          matches={selection.matches}
          group={group}
          persons={persons}
          customGames={customGames}
          onClose={() => {
            setShownRecord(null);
          }}
        />
      )}
      {isInfoOpen && (
        <StatsInfoSheet
          onClose={() => {
            setInfoOpen(false);
          }}
        />
      )}
      {isPeriodOpen && (
        <PeriodSheet
          matches={matches}
          period={request.period}
          years={selection.years}
          today={today}
          onChoose={(period: StatsPeriod) => {
            setPeriodOpen(false);
            update({ period });
          }}
          onClose={() => {
            setPeriodOpen(false);
          }}
        />
      )}
    </div>
  );
}

function wholeNumber(value: number): string {
  return String(Math.round(value));
}

// The parts rise gently one after another when they come into view (design I3-D, PO 30.11.2026).
function Rise({
  order,
  className,
  children,
}: {
  readonly order: number;
  readonly className?: string | undefined;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <m.div
      className={cx(styles.part, className)}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: RISE_VISIBLE }}
      transition={{ ...RISE, delay: order * RISE_STEP }}
    >
      {children}
    </m.div>
  );
}

function EmptyArt(): React.JSX.Element {
  return (
    <span className={styles.emptyArt} aria-hidden="true">
      <i className={styles.emptyBar1} />
      <i className={styles.emptyBar2} />
      <i className={styles.emptyBar3} />
    </span>
  );
}

/**
 * A person as a coin in the table colour; on the podium and in the ranking with a ring in gold,
 * silver or bronze, the leader with a crown (design I3-D).
 */
function Coin({
  name,
  color,
  size,
  rank,
  hasCrown,
}: {
  readonly name: string;
  readonly color: string;
  readonly size: number;
  readonly rank?: number | undefined;
  readonly hasCrown: boolean;
}): React.JSX.Element {
  const ring =
    rank === 1 ? styles.ring1 : rank === 2 ? styles.ring2 : rank === 3 ? styles.ring3 : undefined;
  return (
    <span
      className={cx(styles.coin, ring)}
      style={{
        width: `${String(size)}px`,
        height: `${String(size)}px`,
        fontSize: `${String(Math.round(size * 0.42))}px`,
        background: color,
      }}
      aria-hidden="true"
    >
      {hasCrown && (
        <span className={styles.crown}>
          <CrownIcon size={Math.round(size * 0.42)} />
        </span>
      )}
      {initialOf(name)}
    </span>
  );
}

type CoinOf = (
  personId: PersonId,
  size: number,
  rank?: number,
  hasCrown?: boolean,
) => React.JSX.Element;

function FilterBar({
  selection,
  period,
  customGames,
  onGame,
  onEdition,
  onPeriod,
}: {
  readonly selection: StatsSelection;
  readonly period: StatsPeriod;
  readonly customGames: readonly CustomGame[];
  readonly onGame: (gameId: GameId | null) => void;
  readonly onEdition: (edition: string | null) => void;
  readonly onPeriod: () => void;
}): React.JSX.Element {
  const total = selection.games.reduce((sum, game) => sum + game.matchCount, 0);
  const label = periodLabel(period);
  return (
    <div className={styles.filterBar}>
      <div className={styles.filterRow}>
        {selection.canChooseGame ? (
          <SlidingSegments
            label={t('statistik.spiel')}
            options={[
              { key: 'all', label: t('statistik.alle'), note: String(total) },
              ...selection.games.map((game) => ({
                key: game.gameId,
                label: gameNameOf(game.gameId, customGames),
                note: String(game.matchCount),
              })),
            ]}
            selected={selection.gameId ?? 'all'}
            onSelect={(key) => {
              onGame(
                key === 'all'
                  ? null
                  : (selection.games.find((game) => game.gameId === key)?.gameId ?? null),
              );
            }}
            className={styles.games}
          />
        ) : (
          <>
            {/* Only one game played: it stands where the choice would be, as the chosen one. */}
            {selection.gameId !== null && (
              <SlidingSegments
                label={t('statistik.spiel')}
                options={[
                  {
                    key: selection.gameId,
                    label: gameNameOf(selection.gameId, customGames),
                    note: String(total),
                  },
                ]}
                selected={selection.gameId}
                onSelect={() => undefined}
              />
            )}
            <span className={styles.grow} />
          </>
        )}
        <PressableButton
          type="button"
          className={cx(styles.pill, period.kind !== 'all' && styles.pillOn)}
          aria-label={t('statistik.zeitraumWaehlen', { zeitraum: label })}
          onClick={onPeriod}
        >
          <CalendarIcon size={15} />
          <span className={styles.pillText}>{label}</span>
          <ChevronDownIcon size={14} />
        </PressableButton>
      </div>
      {selection.editions.length > 1 && (
        <SlidingSegments
          label={t('statistik.spielversion')}
          options={[
            { key: 'all', label: t('statistik.gesamt') },
            ...selection.editions.map((edition) => ({ key: edition, label: editionText(edition) })),
          ]}
          selected={selection.edition ?? 'all'}
          onSelect={(key) => {
            onEdition(key === 'all' ? null : key);
          }}
          isSmall
        />
      )}
    </div>
  );
}

// Coin sizes on the podium: alone, two together, three or more (PO 26.11.2026).
const STEP_COIN = { 1: [68, 46, 38], 2: [54, 40, 32], 3: [54, 40, 32] } as const;
const STEP_COINS_SHOWN = 3;

function Podium({
  ranking,
  criterion,
  gameId,
  nameOf,
  coin,
}: {
  readonly ranking: readonly RankedPerson[];
  readonly criterion: RankingCriterion;
  readonly gameId: GameId | null;
  readonly nameOf: Names;
  readonly coin: CoinOf;
}): React.JSX.Element | null {
  const steps = podiumOf(ranking, criterion);
  const [best, next, third] = steps;
  const order = [next, best, third].filter((step) => step !== undefined);
  if (order.length === 0) {
    return null;
  }
  // The blocks stand still in their columns; only the persons glide to their new step when the
  // ranking changes (PO 30.11.2026). Both lie in the same grid cell, the persons on top of their
  // block; keyed by person, so a number counts from its old value.
  const podiumClass = cx(
    styles.podium,
    order.length === 2 && styles.podiumTwo,
    order.length === 1 && styles.podiumOne,
  );
  return (
    <div className={podiumClass}>
      {order.map(({ rank }, index) => {
        const place = rank === 1 ? 1 : rank === 2 ? 2 : 3;
        return (
          <span
            key={`block-${String(place)}`}
            className={cx(
              styles.block,
              place === 1 ? styles.block1 : place === 2 ? styles.block2 : styles.block3,
            )}
            style={{ height: `${String(STEP_HEIGHT[place])}px`, gridColumn: index + 1, gridRow: 1 }}
            aria-hidden="true"
          >
            <b>{rank}</b>
          </span>
        );
      })}
      <ol className={styles.podiumPersons}>
        {order.map(({ rank, persons }, index) => {
          const place = rank === 1 ? 1 : rank === 2 ? 2 : 3;
          const [lead] = persons;
          if (lead === undefined) {
            return null;
          }
          const metric = metricOf(lead, criterion, gameId);
          const names = persons.map((person) => nameOf(person.personId));
          const size = STEP_COIN[place][Math.min(persons.length, STEP_COINS_SHOWN) - 1] ?? 32;
          return (
            <li
              key={lead.personId}
              className={cx(styles.step, place === 1 && styles.stepFirst)}
              style={{
                gridColumn: index + 1,
                gridRow: 1,
                marginBottom: `${String(STEP_HEIGHT[place] + STEP_GAP)}px`,
              }}
              data-flip={`podium-${lead.personId}`}
              aria-label={t('statistik.podestPlatz', {
                rang: rank,
                name: names.join(', '),
                wert: `${metric.text} ${metric.unit}`.trim(),
              })}
            >
              <span className={cx(styles.stepCoins, persons.length > 1 && styles.stepCoinsMany)}>
                {/* Everybody on step 1 wears the crown, not only the first (PO 27.11.2026). */}
                {persons.slice(0, STEP_COINS_SHOWN).map((person) => (
                  <span key={person.personId}>
                    {coin(person.personId, size, place, rank === 1)}
                  </span>
                ))}
                {persons.length > STEP_COINS_SHOWN && (
                  <span className={styles.stepMore}>
                    {t('statistik.mehrPersonen', { anzahl: persons.length - STEP_COINS_SHOWN })}
                  </span>
                )}
              </span>
              <strong className={styles.stepName}>
                {names.length <= 2
                  ? names.join(', ')
                  : t('statistik.namenMehr', {
                      namen: names.slice(0, 2).join(', '),
                      anzahl: names.length - 2,
                    })}
              </strong>
              <span className={styles.stepValue} aria-hidden="true">
                {metric.value === null ? (
                  <span className={styles.stepNumber}>{metric.text}</span>
                ) : (
                  <CountUp
                    value={metric.value}
                    format={metric.isDecimal ? averageText : wholeNumber}
                    className={styles.stepNumber}
                  />
                )}
                <small>{metric.unit}</small>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Overview({ stats }: { readonly stats: Statistics }): React.JSX.Element {
  // A filter that ends before the latest match shows its span, not "since" (PO 26.11.2026).
  const span =
    stats.firstDate === null || stats.lastDate === null
      ? null
      : stats.isCurrent
        ? t('statistik.seitDatum', { datum: fullDate(stats.firstDate) })
        : spanText(stats.firstDate, stats.lastDate);
  return (
    <p className={styles.overview}>
      <span className={styles.count}>
        <CountUp value={stats.matchCount} format={wholeNumber} className={styles.strong} />
        <span>
          {stats.matchCount === 1 ? t('statistik.partieWort') : t('statistik.partienWort')}
        </span>
      </span>
      {span !== null && <span className={styles.muted}>{span}</span>}
      {stats.tracksDuration && (
        <span>
          {t('statistik.dauerSchnitt', {
            dauer:
              stats.averageDuration === null
                ? t('statistik.keinWert')
                : durationText(Math.round(stats.averageDuration)),
          })}
        </span>
      )}
    </p>
  );
}

function FormDots({
  person,
  isLarge = false,
}: {
  readonly person: PersonStatistics;
  readonly isLarge?: boolean;
}): React.JSX.Element {
  const words = person.form.map(({ result }) =>
    result === 'win'
      ? t('statistik.formSieg')
      : result === 'draw'
        ? t('statistik.formUnentschieden')
        : t('statistik.formKeins'),
  );
  return (
    <span
      className={cx(styles.form, isLarge && styles.formLarge)}
      role="img"
      aria-label={t('statistik.formListe', { liste: words.join(', ') })}
    >
      {person.form.map(({ matchId, result }) => (
        <i
          key={matchId}
          className={
            result === 'win'
              ? styles.formWin
              : result === 'draw'
                ? styles.formDraw
                : styles.formNone
          }
        />
      ))}
    </span>
  );
}

function Ranking({
  stats,
  ranking,
  criterion,
  gameId,
  customGames,
  openPerson,
  onToggle,
  onInfo,
  nameOf,
  coin,
}: {
  readonly stats: Statistics;
  readonly ranking: readonly RankedPerson[];
  readonly criterion: RankingCriterion;
  readonly gameId: GameId | null;
  readonly customGames: readonly CustomGame[];
  readonly openPerson: PersonId | null;
  readonly onToggle: (personId: PersonId) => void;
  readonly onInfo: () => void;
  readonly nameOf: Names;
  readonly coin: CoinOf;
}): React.JSX.Element {
  return (
    <section className={styles.section}>
      <div className={styles.rankHead}>
        <h3 className={styles.sectionTitle}>{t('statistik.rangliste')}</h3>
        <PressableButton
          type="button"
          className={styles.info}
          aria-label={t('statistik.info.oeffnen')}
          onClick={onInfo}
        >
          <InfoIcon size={17} />
        </PressableButton>
      </div>
      <ol className={styles.card}>
        {ranking.map((entry) => {
          const { person, rank } = entry;
          const metric = metricOf(person, criterion, gameId);
          const isOpen = openPerson === person.personId;
          const name = nameOf(person.personId);
          const note = criterion === 'wins' ? percentText(person.winRate) : metric.unit;
          return (
            <li
              key={person.personId}
              className={cx(styles.rankItem, isOpen && styles.rankItemOpen)}
              data-flip={`rank-${person.personId}`}
              data-reveal
            >
              <PressableButton
                type="button"
                className={styles.rankRow}
                aria-expanded={isOpen}
                aria-label={t('statistik.rangZeile', {
                  rang: rank,
                  name,
                  wert: `${metric.text} ${metric.unit}`.trim(),
                })}
                onClick={() => {
                  onToggle(person.personId);
                }}
              >
                <span
                  className={cx(styles.rankNumber, rank <= 3 && styles[`rank${String(rank)}`])}
                  aria-hidden="true"
                >
                  {rank}
                </span>
                {coin(person.personId, 40, rank <= 3 ? rank : undefined)}
                <span className={styles.rankMiddle} aria-hidden="true">
                  <span className={styles.rankName}>
                    <strong>{name}</strong>
                    <FormDots person={person} />
                  </span>
                  <span className={styles.track}>
                    <GrowBar
                      share={shareOf(stats, person, criterion)}
                      className={rank === 1 ? styles.barGold : styles.bar}
                    />
                  </span>
                </span>
                <span className={styles.rankValue} aria-hidden="true">
                  {metric.value === null ? (
                    <span className={styles.rankNumberValue}>{metric.text}</span>
                  ) : (
                    <CountUp
                      value={metric.value}
                      format={metric.isDecimal ? averageText : wholeNumber}
                      className={styles.rankNumberValue}
                    />
                  )}
                  <small>{note}</small>
                </span>
              </PressableButton>
              <Unfold isOpen={isOpen}>
                <PersonDetails
                  stats={stats}
                  person={person}
                  name={name}
                  gameId={gameId}
                  customGames={customGames}
                />
              </Unfold>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Figure({
  label,
  children,
}: {
  readonly label: string;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className={styles.figure}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function PersonDetails({
  stats,
  person,
  name,
  gameId,
  customGames,
}: {
  readonly stats: Statistics;
  readonly person: PersonStatistics;
  readonly name: string;
  readonly gameId: GameId | null;
  readonly customGames: readonly CustomGame[];
}): React.JSX.Element {
  const hasScores = stats.persons.some((other) => other.averageScore !== null);
  return (
    <div
      className={styles.details}
      role="group"
      aria-label={t('statistik.kennzahlenVon', { name })}
    >
      <div className={styles.formRow}>
        <span className={styles.label}>{t('statistik.form')}</span>
        <FormDots person={person} isLarge />
      </div>
      <dl className={styles.figures}>
        <Figure label={t('statistik.kennzahlen.siege')}>{person.wins}</Figure>
        <Figure label={t('statistik.kennzahlen.siegquote')}>{percentText(person.winRate)}</Figure>
        <Figure label={t('statistik.kennzahlen.durststrecke')}>
          {person.drought}
          {person.longestDrought !== null && (
            <small className={styles.figureNote}>
              {t('statistik.laengsteWert', { anzahl: person.longestDrought.length })}
            </small>
          )}
        </Figure>
        <Figure label={t('statistik.kennzahlen.laengsteSerie')}>
          {person.longestStreak?.length ?? 0}
        </Figure>
        {stats.hasDraws && (
          <Figure label={t('statistik.kennzahlen.unentschieden')}>{person.draws}</Figure>
        )}
        {stats.placedMatchCount > 0 && (
          <Figure label={t('statistik.kennzahlen.platz')}>
            {averageText(person.averagePlace)}
          </Figure>
        )}
        {hasScores && (
          <Figure label={criterionText('average-score', gameId)}>
            {averageText(person.averageScore)}
          </Figure>
        )}
        {stats.placedMatchCount > 0 && (
          <Figure label={t('statistik.kennzahlen.letzter')}>{person.lastCount}</Figure>
        )}
      </dl>
      {person.placedMatches > 0 && (
        <div className={styles.placeMini}>
          <span className={styles.label}>
            {t('statistik.plaetzePerson', { anzahl: person.placedMatches })}
          </span>
          <PlaceBar person={person} />
          <PlaceLegend size={stats.persons.length} />
        </div>
      )}
      {person.favoriteGames.map((favorite) => (
        <div key={favorite.gameId} className={styles.favorite}>
          <GameSymbol
            gameId={favorite.gameId}
            name={gameNameOf(favorite.gameId, customGames)}
            size={36}
          />
          <span className={styles.favoriteText}>
            <span className={styles.label}>{t('statistik.paradespiel')}</span>
            <strong>{gameNameOf(favorite.gameId, customGames)}</strong>
          </span>
          <span className={styles.favoriteRate}>
            <b>{percentText(favorite.winRate)}</b>
            <small>
              {t('statistik.paradeAnteil', { siege: favorite.wins, partien: favorite.matchCount })}
            </small>
          </span>
        </div>
      ))}
    </div>
  );
}

function PlaceBar({ person }: { readonly person: PersonStatistics }): React.JSX.Element {
  const places = [...person.placeCounts].toSorted(([a], [b]) => a - b);
  const parts = [
    ...places.map(([place, count]) => t('statistik.platzAnzahl', { platz: place, anzahl: count })),
    t('statistik.letzterAnzahl', { anzahl: person.lastCount }),
  ];
  // Every part shows its number, a short one is just wide enough for it (PO 27.11.2026).
  const segment = (
    key: string,
    count: number,
    className: string | undefined,
  ): React.JSX.Element => (
    <span key={key} className={cx(styles.segment, className)} style={{ flexGrow: count }}>
      {count}
    </span>
  );
  return (
    <RevealBar className={styles.placeBar} label={parts.join(', ')}>
      {places.map(([place, count]) =>
        segment(String(place), count, styles[`place${String(Math.min(place, MAX_PLACE_COLOUR))}`]),
      )}
      {person.lastCount > 0 && segment('last', person.lastCount, styles.placeLast)}
    </RevealBar>
  );
}

function PlaceLegend({ size }: { readonly size: number }): React.JSX.Element {
  // The largest place is always "Letzter", so the numbers go up to one below the table size.
  const numbers = Array.from(
    { length: Math.min(size - 1, MAX_PLACE_COLOUR) },
    (_, index) => index + 1,
  );
  return (
    <span className={styles.legend} aria-hidden="true">
      {numbers.map((place) => (
        <span key={place}>
          <i className={styles[`place${String(place)}`]} />
          {place === MAX_PLACE_COLOUR && size - 1 > MAX_PLACE_COLOUR
            ? t('statistik.platzAbVier')
            : t('statistik.platzKurz', { platz: place })}
        </span>
      ))}
      <span>
        <i className={styles.placeLast} />
        {t('statistik.letzter')}
      </span>
    </span>
  );
}

// One holder of a record: who, when, and its matches: one opens directly, several in a sheet.
type RecordEntry = {
  readonly key: string;
  readonly who: readonly PersonId[];
  readonly when: string;
  readonly matchIds: readonly MatchId[];
};

// A record whose matches show in a sheet (PO 27.11.2026).
type ShownRecord = {
  readonly title: string;
  readonly value: string;
  readonly entry: RecordEntry;
};

// How many holders of one record show before "+N weitere".
const SHOWN_HOLDERS = 3;

function runEntries(records: readonly RunRecord[]): RecordEntry[] {
  return records.map((record) => ({
    key: `${record.personId}-${record.firstDate}`,
    who: [record.personId],
    when: runText(record),
    matchIds: record.matchIds,
  }));
}

function matchEntries(records: readonly MatchRecord[]): RecordEntry[] {
  return records.map((record) => ({
    key: record.matchId,
    who: record.personIds,
    when: fullDate(record.date),
    matchIds: [record.matchId],
  }));
}

function Records({
  stats,
  groupId,
  nameOf,
  coin,
  onShow,
}: {
  readonly stats: Statistics;
  readonly groupId: string;
  readonly nameOf: Names;
  readonly coin: CoinOf;
  readonly onShow: (shown: ShownRecord) => void;
}): React.JSX.Element | null {
  const { records } = stats;
  const cards = [
    {
      key: 'streak',
      title: t('statistik.ewigeSerie'),
      value: winsText(records.longestStreak[0]?.length ?? 0),
      amount: records.longestStreak[0]?.length ?? 0,
      format: winsText,
      entries: runEntries(records.longestStreak),
      icon: <FlameIcon size={18} />,
      tone: styles.recordStreak,
    },
    {
      key: 'drought',
      title: t('statistik.laengsteDurststrecke'),
      value: matchCountText(records.longestDrought[0]?.length ?? 0),
      amount: records.longestDrought[0]?.length ?? 0,
      format: matchCountText,
      entries: runEntries(records.longestDrought),
      icon: <CactusIcon size={18} />,
      tone: styles.recordDrought,
    },
    {
      key: 'long',
      title: t('statistik.laengstePartie'),
      value: durationText(records.longestMatch[0]?.value ?? 0),
      amount: records.longestMatch[0]?.value ?? 0,
      format: durationText,
      entries: matchEntries(records.longestMatch),
      icon: <ClockIcon size={18} />,
      tone: styles.recordLong,
    },
    {
      key: 'short',
      title: t('statistik.kuerzestePartie'),
      value: durationText(records.shortestMatch[0]?.value ?? 0),
      amount: records.shortestMatch[0]?.value ?? 0,
      format: durationText,
      entries: matchEntries(records.shortestMatch),
      icon: <BoltIcon size={18} />,
      tone: styles.recordShort,
    },
    {
      key: 'best',
      title:
        stats.scoring === 'lowest-wins' ? t('statistik.bestwertWenigste') : t('statistik.bestwert'),
      value: t('statistik.punkteAnzahl', { anzahl: records.bestScore[0]?.value ?? 0 }),
      amount: records.bestScore[0]?.value ?? 0,
      format: (anzahl: number) => t('statistik.punkteAnzahl', { anzahl }),
      entries: matchEntries(records.bestScore),
      icon: <MedalIcon size={18} />,
      tone: styles.recordBest,
    },
  ].filter((card) => card.entries.length > 0);
  if (cards.length === 0) {
    return null;
  }
  return (
    <section className={styles.section}>
      <h3 className={styles.sectionTitle}>{t('statistik.rekorde')}</h3>
      <div className={styles.recordRail}>
        {cards.map(({ key, ...card }) => (
          <RecordCard
            key={key}
            {...card}
            groupId={groupId}
            nameOf={nameOf}
            coin={coin}
            onShow={onShow}
          />
        ))}
      </div>
    </section>
  );
}

/**
 * A record as a card (US-ST-05, design I3-D): every holder of the record value below its title
 * (PO 26.11.2026), at most three and then "+N weitere". A tap on the card, or with several holders
 * on a line, shows the matches of the record: a single match opens, a streak or drought shows its
 * matches in a sheet (PO 27.11.2026).
 */
function RecordCard({
  title,
  value,
  amount,
  format,
  entries,
  icon,
  tone,
  groupId,
  nameOf,
  coin,
  onShow,
}: {
  readonly title: string;
  readonly value: string;
  /** The record value as a number; it counts up when the card comes into view (PO 30.11.2026). */
  readonly amount: number;
  readonly format: (amount: number) => string;
  readonly entries: readonly RecordEntry[];
  readonly icon: React.JSX.Element;
  readonly tone: string | undefined;
  readonly groupId: string;
  readonly nameOf: Names;
  readonly coin: CoinOf;
  readonly onShow: (shown: ShownRecord) => void;
}): React.JSX.Element {
  const [isAllShown, setAllShown] = useState(false);
  const head = (
    <>
      <span className={styles.recordIcon} aria-hidden="true">
        {icon}
      </span>
      <span className={styles.label}>{title}</span>
      <CountUp
        value={amount}
        format={(current) => format(Math.round(current))}
        className={styles.recordValue}
      />
    </>
  );
  const [only] = entries;
  const [onlyMatch, ...more] = only?.matchIds ?? [];
  if (entries.length === 1 && only !== undefined && onlyMatch !== undefined && more.length === 0) {
    return (
      <PressableLink
        to={resultHref(groupId, onlyMatch)}
        className={cx(styles.record, tone)}
        data-reveal
        aria-label={t('statistik.rekordOeffnen', { titel: title, wert: value })}
      >
        {head}
        <RecordHolder entry={only} nameOf={nameOf} coin={coin} />
        <span className={styles.recordGo} aria-hidden="true">
          <ChevronIcon size={16} />
        </span>
      </PressableLink>
    );
  }
  const show = (entry: RecordEntry): void => {
    onShow({ title, value, entry });
  };
  if (entries.length === 1 && only !== undefined) {
    return (
      <PressableButton
        type="button"
        className={cx(styles.record, tone)}
        data-reveal
        aria-label={t('statistik.rekordPartienZeigen', { titel: title, wert: value })}
        onClick={() => {
          show(only);
        }}
      >
        {head}
        <RecordHolder entry={only} nameOf={nameOf} coin={coin} />
        <span className={styles.recordGo} aria-hidden="true">
          <ChevronIcon size={16} />
        </span>
      </PressableButton>
    );
  }
  const go = (
    <span className={styles.recordLineGo} aria-hidden="true">
      <ChevronIcon size={14} />
    </span>
  );
  const line = (entry: RecordEntry): React.JSX.Element => {
    const [matchId, ...others] = entry.matchIds;
    return (
      <li key={entry.key}>
        {matchId !== undefined && others.length === 0 ? (
          <PressableLink
            to={resultHref(groupId, matchId)}
            className={cx(styles.recordLine, styles.recordLink)}
            aria-label={t('statistik.rekordPartie', {
              titel: title,
              wert: value,
              datum: entry.when,
            })}
          >
            <RecordHolder entry={entry} nameOf={nameOf} coin={coin} />
            {go}
          </PressableLink>
        ) : (
          <PressableButton
            type="button"
            className={cx(styles.recordLine, styles.recordLink)}
            aria-label={t('statistik.rekordFolgePartien', {
              titel: title,
              wert: value,
              wer: entry.who.map(nameOf).join(', '),
              zeit: entry.when,
            })}
            onClick={() => {
              show(entry);
            }}
          >
            <RecordHolder entry={entry} nameOf={nameOf} coin={coin} />
            {go}
          </PressableButton>
        )}
      </li>
    );
  };
  const rest = entries.slice(SHOWN_HOLDERS);
  return (
    <div className={cx(styles.record, tone)} data-reveal>
      {head}
      <ul className={styles.recordLines}>{entries.slice(0, SHOWN_HOLDERS).map(line)}</ul>
      {rest.length > 0 && (
        <>
          <Unfold isOpen={isAllShown}>
            <ul className={styles.recordLines}>{rest.map(line)}</ul>
          </Unfold>
          <PressableButton
            type="button"
            className={styles.recordMore}
            aria-expanded={isAllShown}
            onClick={() => {
              setAllShown(!isAllShown);
            }}
          >
            {isAllShown ? t('statistik.weniger') : t('statistik.weitere', { anzahl: rest.length })}
          </PressableButton>
        </>
      )}
    </div>
  );
}

function RecordHolder({
  entry,
  nameOf,
  coin,
}: {
  readonly entry: RecordEntry;
  readonly nameOf: Names;
  readonly coin: CoinOf;
}): React.JSX.Element {
  return (
    <span className={styles.recordHolder}>
      <span className={styles.recordWho}>
        <span className={styles.coins}>
          {entry.who.slice(0, SHOWN_HOLDERS).map((personId) => (
            <span key={personId}>{coin(personId, 22)}</span>
          ))}
        </span>
        <span className={styles.recordNames}>{entry.who.map(nameOf).join(', ')}</span>
      </span>
      <small className={styles.recordWhen}>{entry.when}</small>
    </span>
  );
}

function Places({
  stats,
  ranking,
  nameOf,
  coin,
}: {
  readonly stats: Statistics;
  readonly ranking: readonly RankedPerson[];
  readonly nameOf: Names;
  readonly coin: CoinOf;
}): React.JSX.Element | null {
  if (stats.placedMatchCount === 0) {
    return null;
  }
  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <h3 className={styles.sectionTitle}>{t('statistik.plaetze')}</h3>
        <span className={styles.note}>
          {t('statistik.plaetzeHinweis', { anzahl: stats.placedMatchCount })}
        </span>
      </div>
      <ul className={styles.card}>
        {ranking.map(({ person }) => (
          <li
            key={person.personId}
            className={styles.placeRow}
            data-flip={`places-${person.personId}`}
            data-reveal
          >
            {coin(person.personId, 30)}
            <span className={styles.placeMiddle}>
              <span className={styles.placeName}>
                <strong>{nameOf(person.personId)}</strong>
                <small>
                  {t('statistik.platzSchnitt', { wert: averageText(person.averagePlace) })}
                </small>
              </span>
              <PlaceBar person={person} />
            </span>
          </li>
        ))}
      </ul>
      <PlaceLegend size={stats.persons.length} />
    </section>
  );
}

function Games({
  selection,
  customGames,
  onGame,
}: {
  readonly selection: StatsSelection;
  readonly customGames: readonly CustomGame[];
  readonly onGame: (gameId: GameId) => void;
}): React.JSX.Element {
  const most = Math.max(...selection.games.map((game) => game.matchCount));
  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <h3 className={styles.sectionTitle}>{t('statistik.spiele')}</h3>
        <span className={styles.note}>{t('statistik.spieleHinweis')}</span>
      </div>
      <ul className={styles.card}>
        {selection.games.map((game) => {
          const name = gameNameOf(game.gameId, customGames);
          return (
            <li key={game.gameId} data-reveal>
              <PressableButton
                type="button"
                className={styles.gameRow}
                aria-label={t('statistik.spielFiltern', {
                  spiel: name,
                  partien: matchCountText(game.matchCount),
                })}
                onClick={() => {
                  onGame(game.gameId);
                }}
              >
                <GameSymbol gameId={game.gameId} name={name} size={32} />
                <span className={styles.gameMiddle} aria-hidden="true">
                  <strong>{name}</strong>
                  <span className={styles.trackThin}>
                    <GrowBar share={game.matchCount / most} className={styles.barGold} />
                  </span>
                </span>
                <CountUp
                  value={game.matchCount}
                  format={wholeNumber}
                  className={styles.gameCount}
                />
              </PressableButton>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
