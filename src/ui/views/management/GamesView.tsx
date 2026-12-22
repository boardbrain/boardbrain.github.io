import { useState } from 'react';
import { findByName, sortByName, type CustomGame } from '@/core/model';
import { CATAN_GAME_ID } from '@/games/catan';
import { SUPPORTED_GAMES } from '@/games/registry';
import { useCustomGames, usePlayedGames } from '@/infra/db/readHooks';
import { t } from '@/i18n/t';
import { useAppDependencies } from '@/ui/AppDependencies';
import { EditorDialog } from '@/ui/components/EditorDialog';
import { PlusIcon } from '@/ui/components/Icons';
import { Page } from '@/ui/components/Page';
import { PressableLink } from '@/ui/components/Pressable';
import { SearchButton, SearchRow } from '@/ui/components/SearchControls';
import { useGoBack } from '@/ui/components/useGoBack';
import { GameEditor } from '@/ui/views/games/GameEditor';
import { CatanGameCard, CustomGameCard, GameGrid, NewGameCard } from '@/ui/views/games/GameCards';
import { ArchiveFold } from './ArchiveControls';
import persons from './PersonsView.module.css';
import { useToday } from '@/ui/views/games/useToday';
import { SettingHint } from '@/ui/views/settings/SettingHint';
import { useHidesCatan } from '@/ui/views/settings/useHidesCatan';

const SEARCH_LABELS = {
  open: t('spiele.suchen'),
  field: t('spiele.suchfeld'),
  close: t('spiele.suchfeldSchliessen'),
};

/**
 * Names of all games except `except`, Catan included (US-SP-02 AK-2, US-VW-07 AK-1).
 */
export function otherGameNames(customGames: readonly CustomGame[], except?: CustomGame): string[] {
  return [
    ...SUPPORTED_GAMES.map((game) => t(game.nameKey)),
    ...customGames.filter((game) => game.id !== except?.id).map((game) => game.name),
  ];
}

/**
 * Games `#/verwaltung/spiele` (US-SP-02, US-SP-03, design I3-B): "Neues Spiel" first, then all
 * games in one grid with the same cards as the game list of "Partie" (AK-1). A custom game opens
 * its page (US-VW-07); Catan is built in and has none. Under `#/verwaltung/spiele/neu` the editor
 * for a new game lies over the page, as "Neuer Tisch" does (US-SP-02 AK-1).
 */
export function GamesView({
  isCreating = false,
}: {
  readonly isCreating?: boolean;
}): React.JSX.Element {
  const { db } = useAppDependencies();
  const customGames = useCustomGames(db);
  const played = usePlayedGames(db);
  const closeEditor = useGoBack('/verwaltung/spiele');
  const today = useToday();
  const sorted = sortByName(customGames ?? []);
  const active = sorted.filter((game) => !game.archived);
  // Design I5-B C: archived games folded at the end; a search finds them too.
  const archived = sorted.filter((game) => game.archived);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const trimmedQuery = query.trim();
  const isCatanHidden = useHidesCatan();
  // US-SP-05 AK-3: with "Ich hasse Catan!" no Catan in the management of the games.
  const isCatanFound =
    isCatanHidden === false && findByName([{ name: t('spiele.namen.catan') }], query).length > 0;
  const found = findByName(active, query);
  const foundArchived = findByName(archived, query);
  const toggleSearch = (): void => {
    setIsSearchOpen(!isSearchOpen);
    setQuery('');
  };
  return (
    <Page
      title={t('spiele.titel')}
      backFallback="/verwaltung"
      actions={
        <div className={persons.actions}>
          <SearchButton
            labels={SEARCH_LABELS}
            isOpen={isSearchOpen}
            className={persons.iconButton}
            onToggle={toggleSearch}
          />
          {/* As on "Personen": a new game without scrolling to the dashed card. */}
          <PressableLink
            to="/verwaltung/spiele/neu"
            className={persons.addButton}
            aria-label={t('spiele.neuesSpiel')}
          >
            <PlusIcon />
          </PressableLink>
        </div>
      }
    >
      <SearchRow
        isOpen={isSearchOpen}
        labels={SEARCH_LABELS}
        query={query}
        closeClassName={persons.iconButton}
        onQuery={setQuery}
        onClose={toggleSearch}
      />
      {trimmedQuery !== '' && found.length === 0 && foundArchived.length === 0 && !isCatanFound && (
        <p className={persons.hint}>{t('spiele.keinTreffer', { suche: trimmedQuery })}</p>
      )}
      {customGames !== undefined && played !== undefined && isCatanHidden !== undefined && (
        <>
          <GameGrid
            label={t('spiele.karten')}
            hint={t(active.length === 0 ? 'spiele.keineEigenen' : 'spiele.eckeHinweis')}
          >
            {trimmedQuery === '' && <NewGameCard to="/verwaltung/spiele/neu" />}
            {isCatanFound && <CatanGameCard played={played.get(CATAN_GAME_ID)} today={today} />}
            {found.map((game) => (
              <CustomGameCard
                key={game.id}
                game={game}
                played={played.get(game.id)}
                today={today}
                target={{ to: `/verwaltung/spiele/${game.id}` }}
              />
            ))}
          </GameGrid>
          {/* Design I6-B N2: why Catan is missing, and the way back to it. */}
          {isCatanHidden && trimmedQuery === '' && (
            <SettingHint text={t('einstellungen.ausgeblendet')} setting="hidesCatan" />
          )}
          <ArchiveFold count={foundArchived.length} isOpenAnyway={trimmedQuery !== ''}>
            <GameGrid label={t('archiv.archiviert')}>
              {foundArchived.map((game) => (
                <CustomGameCard
                  key={game.id}
                  game={game}
                  played={played.get(game.id)}
                  today={today}
                  target={{ to: `/verwaltung/spiele/${game.id}` }}
                />
              ))}
            </GameGrid>
          </ArchiveFold>
        </>
      )}
      {isCreating && customGames !== undefined && (
        <EditorDialog title={t('spiele.neuesSpiel')} isNarrow onClose={closeEditor}>
          <GameEditor
            otherNames={otherGameNames(customGames)}
            otherGames={customGames}
            scoredCount={0}
            onSaved={closeEditor}
          />
        </EditorDialog>
      )}
    </Page>
  );
}
