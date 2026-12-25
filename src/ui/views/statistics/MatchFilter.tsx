import { useState } from 'react';
import { useSearchParams } from 'react-router';
import type { CustomGame, GameId, Match } from '@/core/model';
import { selectMatches, type StatsPeriod, type StatsSelection } from '@/core/stats';
import { t } from '@/i18n/t';
import { CalendarIcon, ChevronDownIcon } from '@/ui/components/Icons';
import { PressableButton } from '@/ui/components/Pressable';
import { StickyBar } from '@/ui/components/StickyBar';
import { cx } from '@/ui/components/classNames';
import { useToday } from '@/ui/views/games/useToday';
import { gameNameOf } from '@/ui/views/management/resultList';
import { PeriodSheet } from './PeriodSheet';
import { SlidingSegments } from './StatsMotion';
import {
  editionOrder,
  editionText,
  periodLabel,
  periodParam,
  readStatsParams,
  writeStatsParams,
} from './statsView';
import styles from './MatchFilter.module.css';

type MatchFilterProps = {
  /** All matches of the table; the filter keeps those that fit. */
  readonly matches: readonly Match[];
  readonly customGames: readonly CustomGame[];
  /** The children are a list: filtered anew, it begins right below the filter. */
  readonly isList?: boolean;
  /** Called on every change of the filter, e.g. to close what was unfolded. */
  readonly onChange?: (() => void) | undefined;
  /** What the filter keeps; only called with at least one match. */
  readonly children: (selection: StatsSelection) => React.ReactNode;
};

/**
 * The filter of the matches of a table (US-ST-03, design I3-D ZE2): game, edition and period in a
 * bar that stays at the top, the period in its own sheet. It stands in the address, so the tabs
 * "Statistik" and "Ergebnisse" share it and the back key returns to the same view (K-39). Without
 * a match in the period a hint offers another period (US-ST-03 AK-6), else `children` show the
 * matches that fit.
 */
export function MatchFilter({
  matches,
  customGames,
  isList = false,
  onChange,
  children,
}: MatchFilterProps): React.JSX.Element {
  const today = useToday();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isPeriodOpen, setPeriodOpen] = useState(false);
  const { request } = readStatsParams(searchParams);
  const selection = selectMatches(matches, request, today);
  const update = (change: Parameters<typeof writeStatsParams>[1]): void => {
    onChange?.();
    setSearchParams(writeStatsParams(searchParams, change), { replace: true });
  };
  const openPeriod = (): void => {
    setPeriodOpen(true);
  };
  return (
    <>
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
        onPeriod={openPeriod}
        listOf={
          isList
            ? [selection.gameId, selection.edition, periodParam(request.period)].join(' ')
            : null
        }
      />
      {selection.matches.length === 0 ? (
        <div className={styles.empty}>
          <EmptyArt />
          <strong>{t('statistik.keineImZeitraum')}</strong>
          <span className={styles.muted}>{t('statistik.andererZeitraum')}</span>
          <PressableButton type="button" className={styles.pill} onClick={openPeriod}>
            <CalendarIcon size={15} />
            {t('statistik.zeitraumAendern')}
          </PressableButton>
        </div>
      ) : (
        children(selection)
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
    </>
  );
}

/**
 * The picture of an empty statistics: three bars (design I3-D).
 */
export function EmptyArt(): React.JSX.Element {
  return (
    <span className={styles.emptyArt} aria-hidden="true">
      <i className={styles.emptyBar1} />
      <i className={styles.emptyBar2} />
      <i className={styles.emptyBar3} />
    </span>
  );
}

function FilterBar({
  selection,
  period,
  customGames,
  onGame,
  onEdition,
  onPeriod,
  listOf,
}: {
  readonly selection: StatsSelection;
  readonly period: StatsPeriod;
  readonly customGames: readonly CustomGame[];
  readonly onGame: (gameId: GameId | null) => void;
  readonly onEdition: (edition: string | null) => void;
  readonly onPeriod: () => void;
  readonly listOf: string | null;
}): React.JSX.Element {
  const total = selection.games.reduce((sum, game) => sum + game.matchCount, 0);
  const label = periodLabel(period);
  return (
    <StickyBar className={styles.filterBar} listOf={listOf}>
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
            ...editionOrder(selection.gameId, selection.editions).map((edition) => ({
              key: edition,
              label: editionText(edition),
            })),
          ]}
          selected={selection.edition ?? 'all'}
          onSelect={(key) => {
            onEdition(key === 'all' ? null : key);
          }}
          isSmall
        />
      )}
    </StickyBar>
  );
}
