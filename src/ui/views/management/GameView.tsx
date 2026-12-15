import { useState } from 'react';
import { useParams } from 'react-router';
import { parseGameId, tablesOfGame, type CustomGame, type Group } from '@/core/model';
import { formatDate } from '@/i18n/format';
import { t } from '@/i18n/t';
import {
  useCustomGame,
  useCustomGames,
  useGroups,
  usePlayedGames,
  useScoredMatchCount,
} from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { EditorDialog } from '@/ui/components/EditorDialog';
import { ChevronIcon } from '@/ui/components/Icons';
import { MiniTable } from '@/ui/components/MiniTable';
import { Page } from '@/ui/components/Page';
import { PressableLink } from '@/ui/components/Pressable';
import { useGoBack } from '@/ui/components/useGoBack';
import { GameLetter } from '@/ui/views/games/GameCards';
import { GameEditor } from '@/ui/views/games/GameEditor';
import { ArchivedStripe, ArchiveFold, ManageActions } from './ArchiveControls';
import { useArchiveFlow } from './ArchiveFlow';
import { gameLock } from './archiveModel';
import { otherGameNames } from './GamesView';
import overview from './Overview.module.css';
import styles from './Profile.module.css';

const ROW_TABLE_DIAMETER = 44;
const CHEVRON_SIZE = 18;

function ScoringFact({ game }: { readonly game: CustomGame }): React.JSX.Element {
  if (game.scoring === undefined) {
    return (
      <span className={overview.fact}>
        <b>{t('spiele.wertungPille.keine')}</b>
        <span className={overview.factLabel}>{t('spiele.wertungPille.punkte')}</span>
      </span>
    );
  }
  return (
    <span className={overview.fact}>
      <b>
        {t(
          game.scoring === 'highest-wins'
            ? 'spiele.wertungPille.meiste'
            : 'spiele.wertungPille.wenigste',
        )}
      </b>
      <span className={overview.factLabel}>{t('spiele.wertungPille.gewinnen')}</span>
    </span>
  );
}

/**
 * Page of a custom game `#/verwaltung/spiele/‹id›` (US-VW-07, design I3-B): a small playing card
 * with its letter, name, date, scoring and tables, "Bearbeiten" and the tables that play only
 * this game. Under `…/bearbeiten` the editor lies over the page, as for tables (AK-1, AK-3).
 * Supported games such as Catan have no page (AK-2).
 */
export function GameView({
  isEditing = false,
}: {
  readonly isEditing?: boolean;
}): React.JSX.Element | null {
  const { db } = useAppDependencies();
  const { gameId = '' } = useParams();
  const parsed = parseGameId(gameId);
  const game = useCustomGame(db, parsed.ok ? parsed.value : null);
  const groups = useGroups(db);
  const played = usePlayedGames(db);
  // The page deleted here, for the moment until the way back (design I5-B).
  const [leavingId, setLeavingId] = useState<string | null>(null);

  if (game === undefined || groups === undefined || played === undefined) {
    return null;
  }
  if (game === null) {
    if (leavingId === gameId) {
      return null;
    }
    return (
      <Page title={t('spiele.spiel')} backFallback="/verwaltung/spiele">
        <p className={overview.hint}>{t('spiele.nichtGefunden')}</p>
      </Page>
    );
  }
  return (
    <GamePage
      key={game.id}
      game={game}
      groups={groups}
      results={played.get(game.id)?.matches ?? 0}
      isEditing={isEditing}
      onLeaving={(isLeaving) => {
        setLeavingId(isLeaving ? gameId : null);
      }}
    />
  );
}

// A table that plays only this game.
function TableRow({ group }: { readonly group: Group }): React.JSX.Element {
  return (
    <li>
      <PressableLink to={`/verwaltung/gruppen/${group.id}`} className={overview.row}>
        <MiniTable seats={group.members} diameter={ROW_TABLE_DIAMETER} />
        <span className={overview.rowText}>
          <strong className={overview.rowTitle}>{group.name}</strong>
          <span className={overview.rowNote}>
            {t('spiele.personenAnzahl', { anzahl: group.members.length })}
          </span>
        </span>
        <span className={overview.chevron}>
          <ChevronIcon size={CHEVRON_SIZE} />
        </span>
      </PressableLink>
    </li>
  );
}

function GamePage({
  game,
  groups,
  results,
  isEditing,
  onLeaving,
}: {
  readonly game: CustomGame;
  readonly groups: readonly Group[];
  readonly results: number;
  readonly isEditing: boolean;
  readonly onLeaving: (isLeaving: boolean) => void;
}): React.JSX.Element {
  const { db, masterData } = useAppDependencies();
  const customGames = useCustomGames(db);
  const scoredCount = useScoredMatchCount(db, game.id);
  const closeEditor = useGoBack(`/verwaltung/spiele/${game.id}`);
  const tables = tablesOfGame(groups, game.id);
  const flow = useArchiveFlow({
    facts: { kind: 'game', name: game.name, results, tables },
    isArchived: game.archived,
    calls: {
      archive: () => masterData.archiveCustomGame(game.id),
      revive: () => masterData.reviveCustomGame(game.id),
      remove: () => masterData.deleteCustomGame(game.id),
    },
    lockOf: (_current, pad, isLockReported) => gameLock(game.id, pad, isLockReported),
    backFallback: '/verwaltung/spiele',
    onLeaving,
  });
  // Design I5-B K6: archived tables folded at the end.
  const active = tables.filter((group) => !group.archived);
  const archived = tables.filter((group) => group.archived);
  return (
    <Page title={game.name} backFallback="/verwaltung/spiele">
      {/* S1: without tabs the stripe stands below the head. */}
      {game.archived && <ArchivedStripe className={styles.stripe} onRevive={flow.revive} />}
      {/* The actions stand centred below card and facts, not in the middle of a wide page. */}
      <div className={styles.head}>
        <div className={styles.profile}>
          <div className={styles.card} aria-hidden="true">
            <GameLetter name={game.name} />
            <strong className={styles.gameName}>{game.name}</strong>
          </div>
          <div className={styles.facts}>
            <strong className={styles.name}>{game.name}</strong>
            <span className={styles.since}>
              {t('spiele.angelegtAm', { datum: formatDate(game.createdAt) })}
            </span>
            <div className={overview.facts}>
              <ScoringFact game={game} />
              <span className={overview.fact}>
                <b>{tables.length}</b>
                <span className={overview.factLabel}>
                  {t(tables.length === 1 ? 'spiele.tisch' : 'spiele.tische')}
                </span>
              </span>
            </div>
          </div>
        </div>
        {/* Design I5-B Q1: "Bearbeiten · Archivieren", "Spiel löschen" below. */}
        <ManageActions
          edit={{ label: t('spiele.bearbeiten'), to: `/verwaltung/spiele/${game.id}/bearbeiten` }}
          onArchive={game.archived ? null : flow.openArchive}
          deleteLabel={t('archiv.spiel.loeschen')}
          onDelete={flow.openDelete}
        />
      </div>
      <section className={overview.section}>
        <h2 className={overview.sectionTitle}>
          {t('spiele.tischeUeberschrift', { anzahl: tables.length })}
        </h2>
        {tables.length === 0 ? (
          <p className={overview.hint}>{t('spiele.keinTisch', { spiel: game.name })}</p>
        ) : (
          <>
            {active.length > 0 && (
              <ul
                className={overview.rows}
                aria-label={t('spiele.tischeListe', { spiel: game.name })}
              >
                {active.map((group) => (
                  <TableRow key={group.id} group={group} />
                ))}
              </ul>
            )}
            <ArchiveFold count={archived.length}>
              <ul className={overview.rows} aria-label={t('archiv.archiviert')}>
                {archived.map((group) => (
                  <TableRow key={group.id} group={group} />
                ))}
              </ul>
            </ArchiveFold>
          </>
        )}
      </section>
      {isEditing && customGames !== undefined && scoredCount !== undefined && (
        <EditorDialog title={t('spiele.bearbeitenTitel')} isNarrow onClose={closeEditor}>
          <GameEditor
            game={game}
            otherNames={otherGameNames(customGames, game)}
            otherGames={customGames.filter((other) => other.id !== game.id)}
            scoredCount={scoredCount}
            onSaved={closeEditor}
          />
        </EditorDialog>
      )}
      {flow.dialogs}
    </Page>
  );
}
