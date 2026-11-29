import { useState } from 'react';
import { t } from '@/i18n/t';
import { useAllMatches, useCustomGames, useGroups, usePersons } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { Page } from '@/ui/components/Page';
import { SearchButton, SearchRow } from '@/ui/components/SearchControls';
import { ResultDays } from './GroupResults';
import { findMatches } from './recentMatches';
import persons from './PersonsView.module.css';
import results from './GroupResults.module.css';

const SEARCH_LABELS = {
  open: t('partien.suchen'),
  field: t('partien.suchfeld'),
  close: t('partien.suchfeldSchliessen'),
};

/**
 * Recent matches `#/verwaltung/partien` (US-VW-08, design K-23): the results of all tables, newest
 * first, a heading per day, each row as in the list of a table with the table beside the time
 * (AK-2, Z2). The magnifier searches game, table and persons (AK-3, S1); a row opens the result
 * (AK-4). Without results a hint as at a table (AK-5, L1); the list updates itself.
 */
export function RecentMatchesView(): React.JSX.Element {
  const { db } = useAppDependencies();
  const matches = useAllMatches(db);
  const groups = useGroups(db);
  const people = usePersons(db);
  const customGames = useCustomGames(db);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const isLoaded =
    matches !== undefined &&
    groups !== undefined &&
    people !== undefined &&
    customGames !== undefined;
  const hasMatches = isLoaded && matches.length > 0;
  const toggleSearch = (): void => {
    setIsSearchOpen(!isSearchOpen);
    setQuery('');
  };
  const found = isLoaded
    ? findMatches(matches, query, { groups, persons: people, customGames })
    : [];
  const trimmedQuery = query.trim();
  return (
    <Page
      title={t('partien.titel')}
      backFallback="/verwaltung"
      actions={
        hasMatches && (
          <div className={persons.actions}>
            <SearchButton
              labels={SEARCH_LABELS}
              isOpen={isSearchOpen}
              className={persons.iconButton}
              onToggle={toggleSearch}
            />
          </div>
        )
      }
    >
      {hasMatches && (
        <SearchRow
          isOpen={isSearchOpen}
          labels={SEARCH_LABELS}
          query={query}
          closeClassName={persons.iconButton}
          onQuery={setQuery}
          onClose={toggleSearch}
        />
      )}
      {isLoaded && !hasMatches && (
        <div className={results.empty}>
          <strong>{t('ergebnisse.leer')}</strong>
        </div>
      )}
      {hasMatches && found.length === 0 && (
        <p className={persons.hint}>{t('partien.keinTreffer', { suche: trimmedQuery })}</p>
      )}
      {isLoaded && found.length > 0 && (
        <ResultDays
          matches={found}
          groups={groups}
          persons={people}
          customGames={customGames}
          hasTable
        />
      )}
    </Page>
  );
}
