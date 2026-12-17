import { useId, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import {
  cleanName,
  countFellowPlayers,
  containsName,
  parsePersonId,
  tablesOfPerson,
  type CustomGame,
  type Group,
  type GroupId,
  type LocalDate,
  type Match,
  type Person,
  type PersonId,
  type PersonTable,
} from '@/core/model';
import { formatDate } from '@/i18n/format';
import { t } from '@/i18n/t';
import {
  useAllMatches,
  useCustomGames,
  useGroups,
  usePerson,
  usePersons,
} from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { useChangeMessages } from '@/ui/views/data/ChangeMessages';
import { ChevronIcon } from '@/ui/components/Icons';
import { MiniTable } from '@/ui/components/MiniTable';
import { Page } from '@/ui/components/Page';
import { PressableButton, PressableLink } from '@/ui/components/Pressable';
import { SearchButton, SearchRow } from '@/ui/components/SearchControls';
import { TabPanel, Tabs, type TabItem } from '@/ui/components/Tabs';
import { cx } from '@/ui/components/classNames';
import { winsText } from '@/ui/views/statistics/statsView';
import { ArchivedNameText, ArchivedStripe, ArchiveFold, ManageActions } from './ArchiveControls';
import { archivedNamed } from './archiveModel';
import { ResultDays } from './GroupResults';
import { bindingLabel } from './groupBinding';
import { matchesOfPerson, outcomeText, tableStanding, type TableStanding } from './personPage';
import { findMatches } from './recentMatches';
import overview from './Overview.module.css';
import personsStyles from './PersonsView.module.css';
import results from './GroupResults.module.css';
import styles from './Profile.module.css';
import own from './PersonView.module.css';
import tabbed from './TabbedPage.module.css';
import { useRenameForm } from './RenameForm';
import { useArchiveFlow } from './ArchiveFlow';
import { useToday } from '@/ui/views/games/useToday';

// From this many tables the list is collapsed to the first ones (design I1-E, D9).
const COLLAPSE_FROM = 7;
const VISIBLE_WHEN_COLLAPSED = 6;
const ROW_TABLE_DIAMETER = 44;
const CHEVRON_SIZE = 18;

type PersonTab = 'tische' | 'ergebnisse';

const PERSON_TABS: readonly TabItem<PersonTab>[] = [
  { key: 'tische', label: t('personen.tische') },
  { key: 'ergebnisse', label: t('ergebnisse.ergebnisse') },
];

// The tab from the address `?reiter=`; without it "Tische" (US-VW-09 AK-1).
function tabOf(value: string | null): PersonTab {
  return value === 'ergebnisse' ? value : 'tische';
}

const SEARCH_LABELS = {
  open: t('partien.suchen'),
  field: t('partien.suchfeld'),
  close: t('partien.suchfeldSchliessen'),
};

// Rank 1 to 3 in gold, silver and bronze as in the ranking of the statistics (design I3-D).
function rankClass(rank: number): string | undefined {
  return rank === 1 ? own.rank1 : rank === 2 ? own.rank2 : rank === 3 ? own.rank3 : undefined;
}

type TableRowsProps = {
  readonly person: Person;
  readonly tables: readonly PersonTable[];
  readonly customGames: readonly CustomGame[];
  readonly standings: ReadonlyMap<GroupId, TableStanding>;
};

// One table of the person with her colour, her rank and her wins.
function TableRow({
  person,
  table: { group, member },
  customGames,
  standing,
}: {
  readonly person: Person;
  readonly table: PersonTable;
  readonly customGames: readonly CustomGame[];
  readonly standing: TableStanding | undefined;
}): React.JSX.Element {
  return (
    <li>
      {/* US-VW-05 AK-3: a table of the person opens the table page. */}
      <PressableLink to={`/verwaltung/gruppen/${group.id}`} className={overview.row}>
        <MiniTable seats={group.members} diameter={ROW_TABLE_DIAMETER} highlightId={person.id} />
        <span className={overview.rowText}>
          <strong className={overview.rowTitle}>{group.name}</strong>
          <span className={overview.rowNote}>
            {t('personen.tischZeile', {
              bindung: bindingLabel(group, customGames),
              farbe: t(`farben.${member.groupColor}`),
            })}
          </span>
        </span>
        {/* US-VW-09 AK-2: her rank by wins at this table and her wins. */}
        {standing !== undefined && (
          <span className={own.standing}>
            <span className={cx(own.rank, rankClass(standing.rank))}>
              {t('personen.rang', { rang: standing.rank })}
            </span>
            <span className={own.wins}>{winsText(standing.wins)}</span>
          </span>
        )}
        <span className={overview.chevron}>
          <ChevronIcon size={CHEVRON_SIZE} />
        </span>
      </PressableLink>
    </li>
  );
}

function TableRows({ person, tables, customGames, standings }: TableRowsProps): React.JSX.Element {
  const [isExpanded, setIsExpanded] = useState(false);
  if (tables.length === 0) {
    return <p className={overview.hint}>{t('personen.sitztNirgends', { name: person.name })}</p>;
  }
  // Design I5-B K6: archived tables folded at the end.
  const active = tables.filter(({ group }) => !group.archived);
  const archived = tables.filter(({ group }) => group.archived);
  const isCollapsible = active.length >= COLLAPSE_FROM;
  const visible = isCollapsible && !isExpanded ? active.slice(0, VISIBLE_WHEN_COLLAPSED) : active;
  const row = (table: PersonTable): React.JSX.Element => (
    <TableRow
      key={table.group.id}
      person={person}
      table={table}
      customGames={customGames}
      standing={standings.get(table.group.id)}
    />
  );
  return (
    <>
      {active.length > 0 && (
        <ul className={overview.rows} aria-label={t('personen.tische')}>
          {visible.map(row)}
        </ul>
      )}
      {isCollapsible && (
        <PressableButton
          type="button"
          className={overview.more}
          aria-expanded={isExpanded}
          onClick={() => {
            setIsExpanded(!isExpanded);
          }}
        >
          {isExpanded
            ? t('personen.wenigerTische')
            : t('personen.alleTische', { anzahl: active.length })}
        </PressableButton>
      )}
      <ArchiveFold count={archived.length}>
        <ul className={overview.rows} aria-label={t('archiv.archiviert')}>
          {archived.map(row)}
        </ul>
      </ArchiveFold>
    </>
  );
}

type PersonResultsProps = {
  readonly person: Person;
  readonly matches: readonly Match[];
  readonly groups: readonly Group[];
  readonly persons: readonly Person[];
  readonly customGames: readonly CustomGame[];
  readonly query: string;
};

// US-VW-09 AK-3 to AK-5: her matches at all tables like "Letzte Partien", her result in front.
function PersonResults({
  person,
  matches,
  groups,
  persons,
  customGames,
  query,
}: PersonResultsProps): React.JSX.Element {
  if (matches.length === 0) {
    return (
      <div className={results.empty}>
        <strong>{t('ergebnisse.leer')}</strong>
      </div>
    );
  }
  const found = findMatches(matches, query, { groups, persons, customGames });
  if (found.length === 0) {
    return (
      <p className={personsStyles.hint}>{t('partien.keinTreffer', { suche: query.trim() })}</p>
    );
  }
  return (
    <ResultDays
      matches={found}
      groups={groups}
      persons={persons}
      customGames={customGames}
      hasTable
      outcomeOf={(match, group) => outcomeText(match, group, person.id, customGames)}
    />
  );
}

type PersonRenameProps = {
  readonly person: Person;
  readonly persons: readonly Person[];
  readonly card: React.JSX.Element;
  readonly actions: React.JSX.Element;
  readonly onClose: () => void;
};

// US-VW-06: the card stays, the field takes the place of the profile; messages below.
function PersonRename({
  person,
  persons,
  card,
  actions,
  onClose,
}: PersonRenameProps): React.JSX.Element {
  const { masterData } = useAppDependencies();
  const changeMessages = useChangeMessages();
  const otherNames = persons.filter((other) => other.id !== person.id).map((other) => other.name);
  const { form, notices } = useRenameForm({
    initialName: person.name,
    fieldLabel: t('personen.neuerName'),
    // AK-2, E-31: no other person may have the name; checked while typing.
    liveError: (name) => {
      if (!containsName(otherNames, name)) {
        return null;
      }
      // Design I5-B N1: a name of an archived person leads to her.
      const holder = archivedNamed(persons, name);
      return holder === undefined || holder.id === person.id ? (
        t('personen.gleicherName', { name: cleanName(name) })
      ) : (
        <ArchivedNameText name={holder.name} href={`/verwaltung/personen/${holder.id}`} />
      );
    },
    save: async (name) => {
      const renamed = await masterData.renamePerson({ personId: person.id, name });
      if (renamed.ok) {
        // I5-C: renaming takes no snapshot.
        changeMessages.changed(t('aenderung.geaendert', { name: renamed.value.name }), null);
      }
      return renamed;
    },
    // Only if a person was created in the meantime; the live check shows it right after.
    messageFor: (error, name) =>
      error === 'name-duplicate' ? t('personen.gleicherName', { name }) : t('verwaltung.nameLeer'),
    onClose,
  });
  return (
    <>
      <div className={styles.profile}>
        {card}
        <div className={styles.facts}>{form}</div>
      </div>
      {actions}
      {notices}
    </>
  );
}

// The standing of the person at each of her tables with matches (US-VW-09 AK-2).
function standingsOf(
  tables: readonly PersonTable[],
  matches: readonly Match[],
  personId: PersonId,
  customGames: readonly CustomGame[],
  today: LocalDate,
): Map<GroupId, TableStanding> {
  const standings = new Map<GroupId, TableStanding>();
  for (const { group } of tables) {
    const ofTable = matches.filter((match) => match.groupId === group.id);
    const standing = tableStanding(group, ofTable, personId, customGames, today);
    if (standing !== null) {
      standings.set(group.id, standing);
    }
  }
  return standings;
}

/**
 * Page of a person `#/verwaltung/personen/‹id›` (US-VW-05 AK-2, US-VW-09, design I1-E D9, I3-E2):
 * tabs "Tische | Ergebnisse" as on the page of a table. "Tische" shows a small playing card and
 * the profile with the number of tables and fellow players, below the person's tables with her
 * colour, her rank by wins and her wins at each of them; Catan colours only in the editor.
 * "Ergebnisse" shows her matches at all tables like "Letzte Partien", with her result in front
 * and the search of that list. Nothing is added up across tables (FA-ST-01, E-61).
 */
export function PersonView(): React.JSX.Element | null {
  const { db } = useAppDependencies();
  const { personId = '' } = useParams();
  const parsed = parsePersonId(personId);
  const person = usePerson(db, parsed.ok ? parsed.value : null);
  const groups = useGroups(db);
  const persons = usePersons(db);
  // The page deleted here, for the moment until the way back (design I5-B).
  const [leavingId, setLeavingId] = useState<string | null>(null);

  if (person === undefined || groups === undefined || persons === undefined) {
    return null;
  }
  if (person === null) {
    if (leavingId === personId) {
      return null;
    }
    return (
      <Page title={t('personen.titel')} backFallback="/verwaltung/personen">
        <p className={overview.hint}>{t('personen.nichtGefunden')}</p>
      </Page>
    );
  }
  // A new person, a new page: renaming or an open question does not carry over.
  return (
    <PersonPage
      key={person.id}
      person={person}
      groups={groups}
      persons={persons}
      onLeaving={(isLeaving) => {
        setLeavingId(isLeaving ? personId : null);
      }}
    />
  );
}

function PersonPage({
  person,
  groups,
  persons,
  onLeaving,
}: {
  readonly person: Person;
  readonly groups: readonly Group[];
  readonly persons: readonly Person[];
  readonly onLeaving: (isLeaving: boolean) => void;
}): React.JSX.Element {
  const { db, masterData } = useAppDependencies();
  const today = useToday();
  const customGames = useCustomGames(db);
  const allMatches = useAllMatches(db);
  const [isRenaming, setIsRenaming] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const tabsId = useId();
  const tab = tabOf(searchParams.get('reiter'));
  const tables = tablesOfPerson(groups, person.id);
  const flow = useArchiveFlow({
    facts: { kind: 'person', name: person.name, tables: tables.map(({ group }) => group) },
    isArchived: person.archived,
    calls: {
      archive: () => masterData.archivePerson(person.id),
      revive: () => masterData.revivePerson(person.id),
      remove: () => masterData.deletePerson(person.id),
    },
    // US-VW-01 AK-4: a person is never locked.
    lockOf: () => null,
    backFallback: '/verwaltung/personen',
    onLeaving,
  });

  const games = customGames ?? [];
  const fellows = countFellowPlayers(groups, person.id);
  const matches =
    allMatches === undefined ? undefined : matchesOfPerson(allMatches, groups, person.id);
  const standings =
    matches === undefined
      ? new Map<GroupId, TableStanding>()
      : standingsOf(tables, matches, person.id, games, today);
  const hasMatches = matches !== undefined && matches.length > 0;
  const isSearchShown = tab === 'ergebnisse' && hasMatches;
  const toggleSearch = (): void => {
    setIsSearchOpen(!isSearchOpen);
    setQuery('');
  };
  const selectTab = (key: PersonTab): void => {
    // The tab is part of the address, so the back key from a result returns to it; switching
    // tabs adds no entry to the history.
    setSearchParams(key === 'tische' ? {} : { reiter: key }, { replace: true });
  };
  const card = (
    <div className={styles.card} aria-hidden="true">
      <span className={styles.corner}>{tables.length}</span>
      <span className={styles.initial}>{person.name.charAt(0)}</span>
      <strong className={styles.cardName}>{person.name}</strong>
      <span className={styles.cornerBottom}>{tables.length}</span>
    </div>
  );
  // Design I5-B Q1: "Umbenennen · Archivieren", "Person löschen" below.
  const actions = (
    <ManageActions
      edit={{
        label: t('personen.umbenennen'),
        onClick: () => {
          setIsRenaming(true);
        },
      }}
      onArchive={person.archived ? null : flow.openArchive}
      deleteLabel={t('archiv.person.loeschen')}
      onDelete={flow.openDelete}
    />
  );
  return (
    <Page
      title={person.name}
      backFallback="/verwaltung/personen"
      actions={
        isSearchShown && (
          <div className={personsStyles.actions}>
            <SearchButton
              labels={SEARCH_LABELS}
              isOpen={isSearchOpen}
              className={personsStyles.iconButton}
              onToggle={toggleSearch}
            />
          </div>
        )
      }
    >
      <div className={cx(tabbed.layout, person.archived && tabbed.withStripe)}>
        {/* As on the page of a table: the profile belongs to "Tische"; from 1000 px it stays on
            the left. */}
        <div className={cx(tabbed.side, tab !== 'tische' && tabbed.onlyWide)}>
          {isRenaming ? (
            <PersonRename
              person={person}
              persons={persons}
              card={card}
              actions={actions}
              onClose={() => {
                setIsRenaming(false);
              }}
            />
          ) : (
            <>
              <div className={styles.profile}>
                {card}
                <div className={styles.facts}>
                  <strong className={styles.name}>{person.name}</strong>
                  <span className={styles.since}>
                    {t('personen.dabeiSeit', { datum: formatDate(person.createdAt) })}
                  </span>
                  <div className={overview.facts}>
                    <span className={overview.fact}>
                      <b>{tables.length}</b>
                      <span className={overview.factLabel}>
                        {t(tables.length === 1 ? 'personen.tisch' : 'personen.tische')}
                      </span>
                    </span>
                    <span className={overview.fact}>
                      <b>{fellows}</b>
                      <span className={overview.factLabel}>{t('personen.mitspieler')}</span>
                    </span>
                  </div>
                </div>
              </div>
              {actions}
            </>
          )}
        </div>
        <Tabs
          label={t('personen.reiter', { name: person.name })}
          idPrefix={tabsId}
          tabs={PERSON_TABS}
          selected={tab}
          onSelect={selectTab}
          className={tabbed.tabs}
        />
        {person.archived && <ArchivedStripe className={tabbed.stripe} onRevive={flow.revive} />}
        <TabPanel idPrefix={tabsId} tabKey={tab} className={tabbed.panel}>
          {tab === 'tische' && (
            <TableRows person={person} tables={tables} customGames={games} standings={standings} />
          )}
          {tab === 'ergebnisse' && matches !== undefined && (
            <div className={own.results}>
              {isSearchShown && (
                <SearchRow
                  isOpen={isSearchOpen}
                  labels={SEARCH_LABELS}
                  query={query}
                  closeClassName={personsStyles.iconButton}
                  onQuery={setQuery}
                  onClose={toggleSearch}
                />
              )}
              <PersonResults
                person={person}
                matches={matches}
                groups={groups}
                persons={persons}
                customGames={games}
                query={query}
              />
            </div>
          )}
        </TabPanel>
      </div>
      {flow.dialogs}
    </Page>
  );
}
