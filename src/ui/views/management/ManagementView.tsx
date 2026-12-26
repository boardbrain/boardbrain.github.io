import { t } from '@/i18n/t';
import { useAllMatches, useCustomGames } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { SortRecentIcon } from '@/ui/components/Icons';
import { PageHead } from '@/ui/components/PageHead';
import { PlayingCard } from '@/ui/components/PlayingCard';
import { useAreaCards } from '@/ui/views/areaCards';
import { recentCardNote } from './recentMatches';
import styles from './ManagementView.module.css';
import { useToday } from '@/ui/views/games/useToday';

/**
 * Overview of the management area `#/verwaltung` (Architecture 13.1, design D-3): persons,
 * tables and games as a grid of playing cards, then "Letzte Partien" with the number of all
 * matches and the latest one (US-VW-08 AK-1, design K-23 K1, N1); only here, not on the start.
 * The diagnostics moved to the settings with I6-B (design G1).
 */
export function ManagementView(): React.JSX.Element {
  const { db } = useAppDependencies();
  const areaCards = useAreaCards();
  const matches = useAllMatches(db);
  const customGames = useCustomGames(db);
  const today = useToday();
  // All cards appear together, so none moves when the others have loaded.
  const cards = matches === undefined || customGames === undefined ? undefined : areaCards;
  return (
    <main className={styles.page}>
      <PageHead title={t('verwaltung.titel')} />
      <nav aria-label={t('verwaltung.bereiche')}>
        <div className={styles.grid}>
          {/* The archive (I5) becomes a fifth card here, see
              docs/design/d3-start-navigation-final-preview.html. */}
          {cards?.map((card) => (
            <PlayingCard
              key={card.key}
              to={card.to}
              title={card.title}
              count={card.count}
              icon={card.icon}
              note={card.names.join(', ')}
            />
          ))}
          {cards !== undefined && matches !== undefined && customGames !== undefined && (
            <PlayingCard
              to="/verwaltung/partien"
              title={t('partien.titel')}
              count={matches.length}
              icon={SortRecentIcon}
              note={recentCardNote(matches, customGames, today)}
            />
          )}
        </div>
      </nav>
    </main>
  );
}
