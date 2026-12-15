import { useId, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import {
  parseGroupId,
  parseMatchId,
  type CustomGame,
  type Group,
  type GroupMember,
  type MatchId,
  type Person,
} from '@/core/model';
import { formatDate } from '@/i18n/format';
import { t } from '@/i18n/t';
import {
  useCustomGames,
  useGroup,
  useGroups,
  useMatchesByGroup,
  usePersons,
} from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { EditorDialog } from '@/ui/components/EditorDialog';
import { ChevronIcon, PlusIcon } from '@/ui/components/Icons';
import { Page } from '@/ui/components/Page';
import { TabPanel, Tabs, type TabItem } from '@/ui/components/Tabs';
import { cx } from '@/ui/components/classNames';
import { useGoBack } from '@/ui/components/useGoBack';
import { GroupStatistics } from '@/ui/views/statistics/GroupStatistics';
import { ArchivedNote, ArchivedStripe, ArchiveFold, ManageActions } from './ArchiveControls';
import { tableLock } from './archiveModel';
import { GroupResults } from './GroupResults';
import { GroupEditor } from './GroupEditor';
import { bindingLongLabel } from './groupBinding';
import { GroupTable, type TableSeat } from './GroupTable';
import overview from './Overview.module.css';
import styles from './GroupView.module.css';
import tabbed from './TabbedPage.module.css';
import { PressableLink } from '@/ui/components/Pressable';
import { useArchiveFlow } from './ArchiveFlow';

const CHEVRON_SIZE = 18;
const PLUS_SIZE = 22;

type TableTab = 'am-tisch' | 'ergebnisse' | 'statistik';

const TABLE_TABS: readonly TabItem<TableTab>[] = [
  { key: 'am-tisch', label: t('ergebnisse.amTisch') },
  { key: 'ergebnisse', label: t('ergebnisse.ergebnisse') },
  { key: 'statistik', label: t('ergebnisse.statistik') },
];

// The tab from the address `?reiter=`; without it "Am Tisch", reached through the statistics
// (`#/statistik/‹id›`) "Statistik".
function tabOf(value: string | null, home: TableTab): TableTab {
  return value === 'am-tisch' || value === 'ergebnisse' || value === 'statistik' ? value : home;
}

// The address with another tab; everything else in it, the filter, stays (K-39).
function withTab(current: URLSearchParams, tab: TableTab | null): URLSearchParams {
  const next = new URLSearchParams(current);
  if (tab === null) {
    next.delete('reiter');
  } else {
    next.set('reiter', tab);
  }
  return next;
}

// The result just stored, passed along by the form (design I3-C HL1); anything else is ignored.
function highlightOf(state: unknown): MatchId | null {
  if (typeof state !== 'object' || state === null || !('highlight' in state)) {
    return null;
  }
  const { highlight } = state;
  if (typeof highlight !== 'string') {
    return null;
  }
  const parsed = parseMatchId(highlight);
  return parsed.ok ? parsed.value : null;
}

function groupHref(id: string): string {
  return `/verwaltung/gruppen/${id}`;
}

function personHref(id: string): string {
  return `/verwaltung/personen/${id}`;
}

// The seats of the big table: initial and group colour, no Catan colour (only in the editor).
function seatsOf(group: Group, persons: readonly Person[]): TableSeat[] {
  return group.members.map((member) => {
    const name = persons.find((person) => person.id === member.personId)?.name ?? '';
    return {
      id: member.personId,
      label: t('gruppen.platz', { name, farbe: t(`farben.${member.groupColor}`) }),
      initial: name.charAt(0),
      groupColor: member.groupColor,
    };
  });
}

type GroupViewProps = {
  /** `#/verwaltung/gruppen/‹id›/bearbeiten`: the editor is open above the page (US-VW-02). */
  readonly isEditing?: boolean;
  /**
   * `#/statistik/‹id›`: the same page reached through the card "Statistik" (US-ST-01 AK-7,
   * design I3-D KS2); it opens on "Statistik" and leads back to the table cards.
   */
  readonly isStatistics?: boolean;
};

/**
 * Page of a table `#/verwaltung/gruppen/‹id›` (US-VW-05 AK-3, AK-4, design I1-E T7, I3-C RT2):
 * tabs "Am Tisch | Ergebnisse | Statistik" right below the head. "Am Tisch" shows the big round
 * table with the seats as links, the binding, the number of persons and the date, and the
 * members with their colours; "Ergebnisse" the results (US-ER-04); "Statistik" the statistics
 * (US-ST-01 to US-ST-06, design I3-D). "Bearbeiten" opens the editor at its own address, so the
 * Android back key closes it (US-VW-02, design I1-F); the plus in the head enters a result
 * (US-ER-01 AK-1).
 */
export function GroupView({
  isEditing = false,
  isStatistics = false,
}: GroupViewProps): React.JSX.Element | null {
  const { db } = useAppDependencies();
  const { groupId = '' } = useParams();
  const parsed = parseGroupId(groupId);
  const group = useGroup(db, parsed.ok ? parsed.value : null);
  const persons = usePersons(db);
  const customGames = useCustomGames(db);
  const groups = useGroups(db);
  const matchesByGroup = useMatchesByGroup(db);
  // The page deleted here, for the moment until the way back (design I5-B).
  const [leavingId, setLeavingId] = useState<string | null>(null);

  if (group === undefined || persons === undefined || matchesByGroup === undefined) {
    return null;
  }
  if (group === null) {
    if (leavingId === groupId) {
      return null;
    }
    return (
      <Page
        title={t('gruppen.titel')}
        backFallback={isStatistics ? '/statistik' : '/verwaltung/gruppen'}
      >
        <p className={overview.hint}>{t('gruppen.nichtGefunden')}</p>
      </Page>
    );
  }
  return (
    <GroupPage
      // A new table, a new page: the open question does not carry over.
      key={group.id}
      group={group}
      persons={persons}
      customGames={customGames ?? []}
      groups={groups ?? []}
      matchCount={matchesByGroup.get(group.id)?.length ?? 0}
      isEditing={isEditing}
      isStatistics={isStatistics}
      onLeaving={(isLeaving) => {
        setLeavingId(isLeaving ? groupId : null);
      }}
    />
  );
}

// A member of the table as a row; a tap opens the person's page.
function MemberRow({
  member,
  persons,
}: {
  readonly member: GroupMember;
  readonly persons: readonly Person[];
}): React.JSX.Element {
  const name = persons.find((person) => person.id === member.personId)?.name ?? '';
  return (
    <li key={member.personId}>
      {/* US-VW-05 AK-4: a member opens the person's page. */}
      <PressableLink to={personHref(member.personId)} className={overview.row}>
        <span
          className={styles.seat}
          style={{ background: `var(--color-group-${member.groupColor})` }}
          aria-hidden="true"
        >
          {name.charAt(0)}
        </span>
        <span className={overview.rowText}>
          <strong className={overview.rowTitle}>{name}</strong>
          <span className={overview.rowNote}>{t(`farben.${member.groupColor}`)}</span>
        </span>
        <span className={overview.chevron}>
          <ChevronIcon size={CHEVRON_SIZE} />
        </span>
      </PressableLink>
    </li>
  );
}

type GroupPageProps = {
  readonly group: Group;
  readonly persons: readonly Person[];
  readonly customGames: readonly CustomGame[];
  readonly groups: readonly Group[];
  readonly matchCount: number;
  readonly isEditing: boolean;
  readonly isStatistics: boolean;
  readonly onLeaving: (isLeaving: boolean) => void;
};

// The archived game a table is bound to (US-VW-04 AK-6): the table plays nothing new.
function archivedGameOf(group: Group, customGames: readonly CustomGame[]): CustomGame | null {
  const { binding } = group;
  if (binding.kind !== 'game') {
    return null;
  }
  const game = customGames.find((candidate) => candidate.id === binding.gameId);
  return game?.archived === true ? game : null;
}

function GroupPage({
  group,
  persons,
  customGames,
  groups,
  matchCount,
  isEditing,
  isStatistics,
  onLeaving,
}: GroupPageProps): React.JSX.Element {
  const { masterData } = useAppDependencies();
  const closeEditor = useGoBack(groupHref(group.id));
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const tabsId = useId();
  const backFallback = isStatistics ? '/statistik' : '/verwaltung/gruppen';
  const flow = useArchiveFlow({
    facts: { kind: 'table', name: group.name, matches: matchCount },
    isArchived: group.archived,
    calls: {
      archive: () => masterData.archiveGroup(group.id),
      revive: () => masterData.reviveGroup(group.id),
      remove: () => masterData.deleteGroup(group.id),
    },
    lockOf: (current, pad, isLockReported) => tableLock(group.id, current, pad, isLockReported),
    backFallback,
    onLeaving,
  });
  const home: TableTab = isStatistics ? 'statistik' : 'am-tisch';
  const tab = tabOf(searchParams.get('reiter'), home);
  const highlight = highlightOf(location.state);
  const binding = bindingLongLabel(group, customGames);
  const archivedGame = archivedGameOf(group, customGames);
  const count = group.members.length;
  const isArchivedPerson = (member: GroupMember): boolean =>
    persons.find((person) => person.id === member.personId)?.archived === true;
  const activeMembers = group.members.filter((member) => !isArchivedPerson(member));
  const archivedMembers = group.members.filter(isArchivedPerson);
  const selectTab = (key: TableTab): void => {
    // The tab is part of the address, so the back key from a result returns to it; switching
    // tabs adds no entry to the history. The filter stays, "Statistik" and "Ergebnisse" share it
    // until the page is left (K-39).
    setSearchParams(withTab(searchParams, key === home ? null : key), { replace: true });
  };
  return (
    <Page
      title={group.name}
      backFallback={backFallback}
      actions={
        // SW4: "Ergebnis eintragen" as a round plus in the head, in every tab (US-ER-01 AK-1);
        // not at an archived table or one whose game is archived (US-VW-03 AK-1, US-VW-04 AK-6).
        !group.archived &&
        archivedGame === null && (
          <PressableLink
            to={`${groupHref(group.id)}/ergebnis`}
            className={styles.plus}
            aria-label={t('ergebnisse.eintragen')}
          >
            <PlusIcon size={PLUS_SIZE} />
          </PressableLink>
        )
      }
    >
      <div className={cx(tabbed.layout, group.archived && tabbed.withStripe)}>
        {/* RT2: the big table belongs to "Am Tisch"; from 1000 px it stays on the left. */}
        <div className={cx(tabbed.side, tab !== 'am-tisch' && tabbed.onlyWide)}>
          <GroupTable
            seats={seatsOf(group, persons)}
            size="detail"
            seatHref={personHref}
            title={group.name}
            subtitle={binding}
          />
          <div className={[overview.facts, overview.centered].join(' ')}>
            <span className={overview.fact}>
              <span className={overview.factText}>{binding}</span>
            </span>
            <span className={overview.fact}>
              <b>{count}</b>
              <span className={overview.factLabel}>
                {t(count === 1 ? 'gruppen.person' : 'gruppen.personen')}
              </span>
            </span>
            <span className={overview.fact}>
              <span className={overview.factLabel}>
                {t('gruppen.angelegtAm', { datum: formatDate(group.createdAt) })}
              </span>
            </span>
          </div>
          {archivedGame !== null && !group.archived && (
            <ArchivedNote
              name={archivedGame.name}
              href={`/verwaltung/spiele/${archivedGame.id}`}
              hasIcon
            />
          )}
          {/* Design I5-B Q1: "Bearbeiten · Archivieren", "Tisch löschen" below. */}
          <ManageActions
            edit={{ label: t('gruppen.bearbeiten'), to: `${groupHref(group.id)}/bearbeiten` }}
            onArchive={group.archived ? null : flow.openArchive}
            deleteLabel={t('archiv.tisch.loeschen')}
            onDelete={flow.openDelete}
            isCentered
          />
        </div>
        <Tabs
          label={t('ergebnisse.reiter', { name: group.name })}
          idPrefix={tabsId}
          tabs={TABLE_TABS}
          selected={tab}
          onSelect={selectTab}
          className={tabbed.tabs}
        />
        {group.archived && <ArchivedStripe className={tabbed.stripe} onRevive={flow.revive} />}
        <TabPanel idPrefix={tabsId} tabKey={tab} className={tabbed.panel}>
          {tab === 'am-tisch' && (
            <>
              <ul className={overview.rows} aria-label={t('gruppen.mitglieder')}>
                {activeMembers.map((member) => (
                  <MemberRow key={member.personId} member={member} persons={persons} />
                ))}
              </ul>
              {/* Design I5-B K6: archived persons folded at the end. */}
              <ArchiveFold count={archivedMembers.length}>
                <ul className={overview.rows} aria-label={t('archiv.archiviert')}>
                  {archivedMembers.map((member) => (
                    <MemberRow key={member.personId} member={member} persons={persons} />
                  ))}
                </ul>
              </ArchiveFold>
            </>
          )}
          {tab === 'ergebnisse' && (
            <GroupResults
              group={group}
              persons={persons}
              customGames={customGames}
              highlight={highlight}
              onHighlighted={() => {
                // The light-up shows once; back from a result it does not repeat.
                void navigate({ search: location.search }, { replace: true, state: null });
              }}
            />
          )}
          {tab === 'statistik' && (
            <GroupStatistics group={group} persons={persons} customGames={customGames} />
          )}
        </TabPanel>
      </div>
      {isEditing && (
        <EditorDialog title={t('gruppen.bearbeitenTitel')} onClose={closeEditor}>
          <GroupEditor
            group={group}
            persons={persons}
            otherGroups={groups.filter((other) => other.id !== group.id)}
            customGames={customGames}
            onSaved={closeEditor}
          />
        </EditorDialog>
      )}
      {flow.dialogs}
    </Page>
  );
}
