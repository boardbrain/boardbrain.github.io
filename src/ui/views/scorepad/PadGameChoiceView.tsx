import { useRef } from 'react';
import { Navigate } from 'react-router';
import { findByName } from '@/core/model';
import { t } from '@/i18n/t';
import { useCurrentScorePad, useCustomGames, usePlayedGames } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { BackButton } from '@/ui/components/BackButton';
import { PlusIcon } from '@/ui/components/Icons';
import { PressableLink } from '@/ui/components/Pressable';
import { SearchButton, SearchRow } from '@/ui/components/SearchControls';
import { useSearch } from '@/ui/components/useSearch';
import { cx } from '@/ui/components/classNames';
import { PageHead } from '@/ui/components/PageHead';
import { CustomGameCard, GameGrid } from '@/ui/views/games/GameCards';
import gameStyles from '@/ui/views/games/GameCards.module.css';
import {
  GAME_SEARCH_LABELS,
  SortButton,
  sortGames,
  useGameOrder,
  useSortGlide,
} from '@/ui/views/games/GameListTools';
import shared from '@/ui/views/match/Match.module.css';
import styles from './ScorePadView.module.css';
import { useToday } from '@/ui/views/games/useToday';

const PLUS_SIZE = 14;

/**
 * Game choice of the score pad `#/notizblock/neu` (US-NB-01 AK-1, design I3-C2 SL4): the active
 * custom games that count points as cards of the game list, with its search and its order (the
 * last played first or A–Z, PO 25.11.2026); a card leads to the table. Games without points enter
 * their result as before.
 */
export function PadGameChoiceView(): React.JSX.Element | null {
  const { db } = useAppDependencies();
  const customGames = useCustomGames(db);
  const played = usePlayedGames(db);
  const current = useCurrentScorePad(db);
  const today = useToday();
  const { order, orderWord, otherWord, toggle } = useGameOrder();
  const [search, searchRef] = useSearch();
  const { query } = search;
  const listRef = useRef<HTMLUListElement>(null);
  const withPoints = (customGames ?? []).filter(
    (game) => !game.archived && game.scoring !== undefined,
  );
  const games = findByName(sortGames(withPoints, played ?? new Map(), order), query);
  useSortGlide(listRef, order, games.map((game) => game.id).join(' '));
  if (customGames === undefined || played === undefined || current === undefined) {
    return null;
  }
  // E-51: while a score pad runs, its choice changes nothing; e.g. the back key leads here.
  if (current.status !== 'none') {
    return <Navigate to="/" replace />;
  }
  const trimmedQuery = query.trim();
  return (
    <main className={shared.main}>
      <PageHead
        back={<BackButton fallback="/" />}
        title={t('notizblock.titel')}
        subtitle={t('notizblock.spielwahl')}
        actions={
          withPoints.length > 0 && (
            <span className={gameStyles.headActions}>
              <SearchButton
                labels={GAME_SEARCH_LABELS}
                search={search}
                className={shared.iconBtn}
              />
              <SortButton
                order={order}
                orderWord={orderWord}
                otherWord={otherWord}
                className={shared.iconBtn}
                onToggle={toggle}
              />
            </span>
          )
        }
      />
      <SearchRow
        labels={GAME_SEARCH_LABELS}
        search={search}
        fieldRef={searchRef}
        closeClassName={shared.iconBtn}
      />
      {trimmedQuery !== '' && games.length === 0 && (
        <p className={cx(shared.muted, shared.small)}>
          {t('spiele.keinTreffer', { suche: trimmedQuery })}
        </p>
      )}
      {withPoints.length === 0 ? (
        <div className={styles.empty}>
          <strong>{t('notizblock.keinSpiel')}</strong>
          <span className={cx(shared.muted, shared.small)}>{t('notizblock.keinSpielText')}</span>
          <PressableLink to="/verwaltung/spiele" className={shared.pill}>
            <PlusIcon size={PLUS_SIZE} />
            {t('verwaltung.spiele')}
          </PressableLink>
        </div>
      ) : (
        <GameGrid
          listRef={listRef}
          label={t('spiele.karten')}
          hint={t('notizblock.spielwahlHinweis')}
        >
          {games.map((game) => (
            <CustomGameCard
              key={game.id}
              game={game}
              played={played.get(game.id)}
              today={today}
              target={{ to: `/notizblock/neu/${game.id}` }}
            />
          ))}
        </GameGrid>
      )}
    </main>
  );
}
