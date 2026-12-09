import { useState } from 'react';
import { useNavigate } from 'react-router';
import { findGroups, type Group, type Person, type PersonId } from '@/core/model';
import { CATAN_GAME_ID, CATAN_MODULE, canPlayCatan } from '@/games/catan';
import { t } from '@/i18n/t';
import { useGroups, usePersons } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { BackButton } from '@/ui/components/BackButton';
import { CardGrid, CardItem, cardParts } from '@/ui/components/CardGrid';
import { MiniTable } from '@/ui/components/MiniTable';
import { SearchButton, SearchRow } from '@/ui/components/SearchControls';
import { PressableButton, PressableLink } from '@/ui/components/Pressable';
import { useLongPress } from '@/ui/components/useLongPress';
import { MatchDialog } from './MatchDialog';
import { preparationFor } from './preparation';
import { usePreparationContext } from './PreparationLayout';
import { WizardDots } from './WizardDots';
import shared from './Match.module.css';
import styles from './TableChoiceView.module.css';
import { cx } from '@/ui/components/classNames';

const FULL_CIRCLE_DEGREES = 360;
/**
 * Texts of the search in a table choice (Product Owner 20.11.2026, as on "Tische").
 */
export const TABLE_SEARCH_LABELS = {
  open: t('ergebnis.tischeSuchen'),
  field: t('ergebnis.tischSuchfeld'),
  close: t('ergebnis.suchfeldSchliessen'),
};
const DETAIL_SEAT_RADIUS = 41;
// K-41: the table of a card grows with the card (cqi of the card), 96 px on a phone.
const ROOM_TABLE_DIAMETER = 'clamp(64px, 58cqi, 120px)';
// From this many seats they get smaller so they still fit around the table.
const DENSE_FROM = 7;
// Catan colours appear in the details only where Catan is possible (C-G-9: from the Catan module).
const CATAN_MAX_SEATS = CATAN_MODULE.playerCount.max;

/**
 * The names of the members in seat order.
 */
export function namesOf(group: Group, persons: ReadonlyMap<PersonId, Person>): string[] {
  return group.members.map((member) => persons.get(member.personId)?.name ?? '');
}

function isCatanOnly(group: Group): boolean {
  return group.binding.kind === 'game' && group.binding.gameId === CATAN_GAME_ID;
}

/**
 * Table choice `#/partie/neu/tisch` (US-AB-01 AK-1, AK-2, design I2-C page 2, T2): only active
 * tables that can play Catan. A tap leads on to the options, holding shows the details.
 */
export function TableChoiceView(): React.JSX.Element | null {
  const { db, session } = useAppDependencies();
  const groups = useGroups(db);
  const persons = usePersons(db);
  const { preparation, setPreparation } = usePreparationContext();
  const navigate = useNavigate();
  const [details, setDetails] = useState<Group | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  if (groups === undefined || persons === undefined) {
    return null;
  }
  const byId = new Map(persons.map((person) => [person.id, person]));
  const playable = groups.filter(canPlayCatan);
  const tables = findGroups(playable, persons, query).map((match) => match.group);
  const trimmedQuery = query.trim();
  const toggleSearch = (): void => {
    setIsSearchOpen(!isSearchOpen);
    setQuery('');
  };

  const choose = async (group: Group): Promise<void> => {
    setDetails(null);
    if (preparation?.base.groupId !== group.id) {
      const prepared = await session.prepare(group.id);
      if (!prepared.ok) {
        return;
      }
      setPreparation(preparationFor(prepared.value, preparation));
    }
    await navigate('/partie/neu/optionen');
  };

  return (
    <main className={shared.main}>
      <div className={shared.pageHead}>
        <BackButton fallback="/partie/neu" />
        <div className={shared.titles}>
          <h1 className={shared.title}>{t('partie.tischTitel')}</h1>
          <div className={shared.sub}>
            {t('partie.schritt', { spiel: t('spiele.namen.catan'), nummer: 1 })}
          </div>
        </div>
        {playable.length > 0 && (
          <SearchButton
            labels={TABLE_SEARCH_LABELS}
            isOpen={isSearchOpen}
            className={shared.iconBtn}
            onToggle={toggleSearch}
          />
        )}
      </div>
      <WizardDots done={1} />
      <SearchRow
        isOpen={isSearchOpen}
        labels={TABLE_SEARCH_LABELS}
        query={query}
        closeClassName={shared.iconBtn}
        onQuery={setQuery}
        onClose={toggleSearch}
      />
      {trimmedQuery !== '' && tables.length === 0 && (
        <p className={cx(shared.small, shared.muted)}>
          {t('ergebnis.keinTischGefunden', { suche: trimmedQuery })}
        </p>
      )}
      {playable.length === 0 ? (
        <div className={cx(shared.card, styles.emptyTables)}>
          <strong>{t('partie.keinTischTitel')}</strong>
          <span className={cx(shared.small, shared.muted)}>{t('partie.keinTischText')}</span>
          <PressableLink to="/verwaltung/gruppen" className={shared.secondary}>
            {t('partie.tischeVerwalten')}
          </PressableLink>
        </div>
      ) : (
        <>
          <CardGrid size="large">
            {tables.map((group) => (
              <TableCard
                key={group.id}
                group={group}
                names={namesOf(group, byId)}
                boundTag={
                  isCatanOnly(group)
                    ? t('partie.nurSpiel', { spiel: t('spiele.namen.catan') })
                    : undefined
                }
                isSelected={preparation?.base.groupId === group.id}
                onChoose={() => void choose(group)}
                onHold={() => {
                  setDetails(group);
                }}
              />
            ))}
          </CardGrid>
          <p className={shared.hint}>{t('partie.tischHinweis')}</p>
        </>
      )}
      {details !== null && (
        <MatchDialog
          cancelLabel={t('partie.schliessen')}
          confirmLabel={t('partie.tischWaehlen')}
          onCancel={() => {
            setDetails(null);
          }}
          onConfirm={() => void choose(details)}
        >
          <TableDetails
            group={details}
            persons={byId}
            binding={
              isCatanOnly(details)
                ? t('partie.nurSpiel', { spiel: t('spiele.namen.catan') })
                : t('partie.alleSpiele')
            }
          />
        </MatchDialog>
      )}
    </main>
  );
}

type TableCardProps = {
  readonly group: Group;
  readonly names: readonly string[];
  /** "nur Catan" on a table bound to the game. */
  readonly boundTag?: string | undefined;
  readonly isSelected: boolean;
  readonly onChoose: () => void;
  readonly onHold: () => void;
};

/**
 * One table of the room with fixed rows: table, name and names, number of persons (design I2-C
 * T2); a tap chooses, holding shows the details. Also the table choice of a result (I3-B).
 */
export function TableCard({
  group,
  names,
  boundTag,
  isSelected,
  onChoose,
  onHold,
}: TableCardProps): React.JSX.Element {
  const press = useLongPress(onHold, onChoose);
  return (
    <CardItem>
      <PressableButton
        type="button"
        look="card"
        className={cx(cardParts.card, styles.roomCard)}
        aria-pressed={isSelected}
        aria-label={t('partie.tischBeschriftung', { tisch: group.name, namen: names.join(', ') })}
        {...press}
      >
        {boundTag !== undefined && <span className={styles.boundTag}>{boundTag}</span>}
        <span className={styles.mini}>
          <MiniTable
            seats={group.members.map(({ personId, groupColor }) => ({ personId, groupColor }))}
            diameter={ROOM_TABLE_DIAMETER}
            hasSeatRims
          />
        </span>
        <span className={styles.cardText}>
          {/* K-41: the name in two lines of room, so the names below line up in a row. */}
          <span className={cardParts.nameSlot}>
            <strong className={cardParts.name}>{group.name}</strong>
          </span>
          <span className={styles.names}>{names.join(', ')}</span>
        </span>
        <span className={styles.count}>
          {t('partie.personenAnzahl', { anzahl: group.members.length })}
        </span>
      </PressableButton>
    </CardItem>
  );
}

type TableDetailsProps = {
  readonly group: Group;
  readonly persons: ReadonlyMap<PersonId, Person>;
  /** What the table plays, e.g. "alle Spiele". */
  readonly binding: string;
};

/**
 * Details after holding a table: the large table with initials, full name, binding, everyone.
 */
export function TableDetails({ group, persons, binding }: TableDetailsProps): React.JSX.Element {
  const count = group.members.length;
  return (
    <>
      <div className={styles.detailHead}>
        <span className={styles.seatTable} aria-hidden="true">
          <span className={styles.seatTableTop} />
          {group.members.map((member, index) => {
            const radians = (((index / count) * FULL_CIRCLE_DEGREES - 90) * Math.PI) / 180;
            const name = persons.get(member.personId)?.name ?? '';
            return (
              <span
                key={member.personId}
                className={count >= DENSE_FROM ? styles.denseSeat : styles.seat}
                style={{
                  left: `${String(50 + DETAIL_SEAT_RADIUS * Math.cos(radians))}%`,
                  top: `${String(50 + DETAIL_SEAT_RADIUS * Math.sin(radians))}%`,
                  background: `var(--color-group-${member.groupColor})`,
                }}
              >
                {name.slice(0, 1)}
                {count <= CATAN_MAX_SEATS && member.catanColor !== undefined && (
                  <span
                    className={styles.catanMark}
                    style={{ background: `var(--color-catan-${member.catanColor})` }}
                  />
                )}
              </span>
            );
          })}
        </span>
        <h2 className={styles.detailTitle}>{group.name}</h2>
        <span className={cx(shared.small, shared.muted)}>
          {t('partie.tischDetails', { anzahl: count, bindung: binding })}
        </span>
      </div>
      <ul className={styles.detailPeople}>
        {group.members.map((member) => (
          <li key={member.personId} className={styles.detailPerson}>
            <span
              className={styles.dot}
              style={{ background: `var(--color-group-${member.groupColor})` }}
            />
            {persons.get(member.personId)?.name}
          </li>
        ))}
      </ul>
    </>
  );
}
