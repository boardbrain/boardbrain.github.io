import { isCatanOnly } from '@/games/catan';
import { useHidesCatan } from '@/ui/views/settings/useHidesCatan';
import { useState } from 'react';
import { findGroups, type Group, type GroupMatch, type Person } from '@/core/model';
import { t } from '@/i18n/t';
import { useCustomGames, useGroups, useMatchesByGroup, usePersons } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { CardGrid, CardItem, cardParts } from '@/ui/components/CardGrid';
import { cx } from '@/ui/components/classNames';
import { EditorDialog } from '@/ui/components/EditorDialog';
import { CloseIcon, PlusIcon, SearchIcon } from '@/ui/components/Icons';
import { Notice } from '@/ui/components/Notice';
import { Page } from '@/ui/components/Page';
import { ArchiveFold } from './ArchiveControls';
import { GroupEditor } from './GroupEditor';
import { bindingLabel } from './groupBinding';
import { GroupTable, type TableSeat } from './GroupTable';
import styles from './GroupsView.module.css';
import personStyles from './PersonsView.module.css';
import { PressableButton, PressableLink } from '@/ui/components/Pressable';
import { Unfold } from '@/ui/components/Unfold';

const MIN_PERSONS_FOR_GROUP = 2;

function seatsOf(group: Group, persons: readonly Person[]): TableSeat[] {
  return group.members.map((member) => {
    const name = persons.find((person) => person.id === member.personId)?.name ?? '';
    return {
      id: member.personId,
      label: name,
      initial: name.charAt(0),
      groupColor: member.groupColor,
    };
  });
}

/**
 * Group management `#/verwaltung/gruppen` (US-PG-02, US-PG-03): all groups as tables in a
 * room, a search by group or person and "new table", which opens the editor (design F6
 * "Spielraum", Implementation Plan I1-C).
 */
export function GroupsView(): React.JSX.Element {
  const { db } = useAppDependencies();
  const persons = usePersons(db);
  const customGames = useCustomGames(db);
  const groups = useGroups(db);
  const matchesByGroup = useMatchesByGroup(db);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  // US-SP-05 AK-5, design I6-B T2: tables "Nur Catan" greyed, their results stay reachable.
  const isCatanHidden = useHidesCatan() === true;

  const activePersons = (persons ?? []).filter((person) => !person.archived);
  const canCreate = activePersons.length >= MIN_PERSONS_FOR_GROUP;
  const matches = findGroups(groups ?? [], persons ?? [], query);
  const trimmedQuery = query.trim();
  const activeMatches = matches.filter(({ group }) => !group.archived);
  const archivedMatches = matches.filter(({ group }) => group.archived);

  function card({ group, memberNames }: GroupMatch): React.JSX.Element {
    // K-41: the number of matches in the corners, like on the game cards (PO 09.12.2026).
    const count = matchesByGroup?.get(group.id)?.length ?? 0;
    return (
      <CardItem key={group.id}>
        {/* US-VW-05 AK-3: a table opens its page. */}
        <PressableLink
          to={`/verwaltung/gruppen/${group.id}`}
          look="card"
          className={cx(
            cardParts.card,
            styles.card,
            isCatanHidden && isCatanOnly(group.binding) && styles.catanHidden,
          )}
        >
          <span className={cardParts.corner} aria-hidden="true">
            {count}
          </span>
          <GroupTable seats={seatsOf(group, persons ?? [])} size="small" />
          {/* K-41: the name at most two lines, the lines below one each; the card keeps its
                size with every name. */}
          <span className={cardParts.nameSlot}>
            <strong className={cardParts.name}>{group.name}</strong>
          </span>
          <span className={cx(cardParts.line, styles.meta)}>
            {t('gruppen.bindungText', {
              bindung: bindingLabel(group, customGames ?? []),
              anzahl: group.members.length,
            })}
          </span>
          {/* Always there, so a hit of the search does not move the other parts. */}
          <span className={cx(cardParts.line, styles.match)}>
            {memberNames.length > 0 &&
              t(memberNames.length === 1 ? 'gruppen.treffer.einer' : 'gruppen.treffer.mehrere', {
                namen: memberNames.join(', '),
              })}
          </span>
          <span className={cardParts.cornerBottom} aria-hidden="true">
            {count}
          </span>
        </PressableLink>
      </CardItem>
    );
  }

  function toggleSearch(): void {
    setIsSearchOpen(!isSearchOpen);
    setQuery('');
  }

  return (
    <Page
      title={t('gruppen.titel')}
      backFallback="/verwaltung"
      actions={
        <div className={personStyles.actions}>
          <PressableButton
            type="button"
            className={styles.iconButton}
            aria-label={t('gruppen.suchen')}
            aria-expanded={isSearchOpen}
            onClick={toggleSearch}
          >
            <SearchIcon />
          </PressableButton>
          {/* As on "Personen": a new table without scrolling to the dashed card. */}
          <PressableButton
            type="button"
            className={personStyles.addButton}
            aria-label={t('gruppen.neu')}
            disabled={!canCreate}
            onClick={() => {
              setIsEditing(true);
            }}
          >
            <PlusIcon />
          </PressableButton>
        </div>
      }
    >
      {persons !== undefined && !canCreate && (
        <Notice tone="warning">
          <p>{t('gruppen.zuWenigPersonen')}</p>
        </Notice>
      )}
      <Unfold isOpen={isSearchOpen}>
        <div className={styles.searchRow}>
          <input
            className={styles.searchInput}
            type="search"
            autoComplete="off"
            autoFocus
            aria-label={t('gruppen.suchfeld')}
            placeholder={t('gruppen.suchfeld')}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
            }}
          />
          <PressableButton
            type="button"
            className={styles.iconButton}
            aria-label={t('gruppen.suchfeldSchliessen')}
            onClick={toggleSearch}
          >
            <CloseIcon />
          </PressableButton>
        </div>
      </Unfold>
      {trimmedQuery !== '' && matches.length === 0 && (
        <p className={styles.hint}>{t('gruppen.keinTreffer', { suche: trimmedQuery })}</p>
      )}
      <CardGrid
        size="large"
        label={t('gruppen.liste')}
        hint={groups !== undefined && groups.length > 0 ? t('gruppen.eckeHinweis') : undefined}
        hintClassName={styles.cornerHint}
      >
        <CardItem>
          <PressableButton
            type="button"
            look="card"
            className={cx(cardParts.newCard, styles.newCard)}
            disabled={!canCreate}
            onClick={() => {
              setIsEditing(true);
            }}
          >
            <span className={styles.plus} aria-hidden="true" />
            <strong className={cardParts.newLabel}>{t('gruppen.neu')}</strong>
          </PressableButton>
        </CardItem>
        {activeMatches.map(card)}
      </CardGrid>
      {/* Design I5-B C: archived tables folded at the end; a search finds them too. */}
      <ArchiveFold count={archivedMatches.length} isOpenAnyway={trimmedQuery !== ''}>
        <CardGrid size="large" label={t('archiv.archiviert')}>
          {archivedMatches.map(card)}
        </CardGrid>
      </ArchiveFold>
      {groups?.length === 0 && trimmedQuery === '' && (
        <p className={styles.hint}>{t('gruppen.leer')}</p>
      )}
      {isEditing && (
        <EditorDialog
          title={t('gruppen.neu')}
          onClose={() => {
            setIsEditing(false);
          }}
        >
          <GroupEditor
            persons={activePersons}
            customGames={customGames ?? []}
            otherGroups={groups ?? []}
            onSaved={() => {
              setIsEditing(false);
            }}
          />
        </EditorDialog>
      )}
    </Page>
  );
}
