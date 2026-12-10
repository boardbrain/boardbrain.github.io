import { animate, useReducedMotion } from 'motion/react';
import { useEffect, useEffectEvent, useRef, type Ref } from 'react';
import type { CustomGame, Group, Match, MatchId, Person } from '@/core/model';
import { t } from '@/i18n/t';
import { useMatchesOfGroup } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { ChevronIcon, TrophyIcon } from '@/ui/components/Icons';
import { PressableLink } from '@/ui/components/Pressable';
import { GameSymbol } from '@/ui/views/games/GameSymbol';
import { MatchFilter } from '@/ui/views/statistics/MatchFilter';
import { dayHeading, daysNewestFirst, gameNameOf, winnerText } from './resultList';
import overview from './Overview.module.css';
import styles from './GroupResults.module.css';
import { useToday } from '@/ui/views/games/useToday';

const CHEVRON_SIZE = 18;
const BADGE_SIZE = 12;
const MAX_COINS = 3;
// HL1: the new entry lights up golden once and fades (design I3-C, Product Owner 23.11.2026).
const LIGHT_UP = { duration: 2.2, times: [0, 0.2, 1], ease: 'easeOut' as const };

/**
 * Address of a result of a table.
 */
export function resultHref(groupId: string, matchId: string): string {
  return `/verwaltung/gruppen/${groupId}/ergebnisse/${matchId}`;
}

type GroupResultsProps = {
  readonly group: Group;
  readonly persons: readonly Person[];
  readonly customGames: readonly CustomGame[];
  /** The result just stored, lit up once (design I3-C HL1). */
  readonly highlight: MatchId | null;
  /** Called once the highlight has been shown, so it does not show again. */
  readonly onHighlighted: () => void;
};

/**
 * The results of a table (US-ER-04 AK-1, design I3-C EM3): newest first, a heading per day, each
 * result as a row with the symbol of the game, its name and time and the coins of the winners;
 * a row opens the result (AK-2). The filter of the statistics stands above and applies here as
 * well (AK-3, K-39). The list updates itself on every change (US-ER-05 AK-3).
 */
export function GroupResults({
  group,
  persons,
  customGames,
  highlight,
  onHighlighted,
}: GroupResultsProps): React.JSX.Element | null {
  const { db } = useAppDependencies();
  const matches = useMatchesOfGroup(db, group.id);
  const listRef = useRef<HTMLDivElement>(null);
  const isReduced = useReducedMotion() === true;
  const isLoaded = matches !== undefined;
  const markShown = useEffectEvent(onHighlighted);

  // Motion and scrolling (external systems): the new entry comes into view and lights up once.
  useEffect(() => {
    const list = listRef.current;
    if (highlight === null || !isLoaded || list === null) {
      return;
    }
    const row = list.querySelector<HTMLElement>(`[data-match="${highlight}"]`);
    if (row === null) {
      return;
    }
    row.scrollIntoView({ block: 'center', behavior: isReduced ? 'auto' : 'smooth' });
    const gold = getComputedStyle(row).getPropertyValue('--color-accent-text').trim();
    if (!isReduced && gold !== '') {
      void animate(row, { backgroundColor: [`${gold}00`, `${gold}33`, `${gold}00`] }, LIGHT_UP);
    }
    markShown();
  }, [highlight, isLoaded, isReduced]);

  if (matches === undefined) {
    return null;
  }
  if (matches.length === 0) {
    return (
      <div className={styles.empty}>
        <strong>{t('ergebnisse.leer')}</strong>
      </div>
    );
  }
  return (
    <div className={styles.filtered}>
      <MatchFilter matches={matches} customGames={customGames}>
        {(selection) => (
          <ResultDays
            ref={listRef}
            matches={selection.matches}
            groups={[group]}
            persons={persons}
            customGames={customGames}
          />
        )}
      </MatchFilter>
    </div>
  );
}

/**
 * Results as in the list of a table (design I3-C EM3): newest first, a heading per day, each
 * result a row that opens it. Also the matches of a record (PO 27.11.2026), with `hasTable` the
 * matches of all tables (US-VW-08 AK-2, design K-23 Z2) and with `outcomeOf` those of a person
 * with her result in front (US-VW-09 AK-3).
 */
export function ResultDays({
  ref,
  matches,
  groups,
  persons,
  customGames,
  hasTable = false,
  outcomeOf,
  changeOf,
}: {
  readonly ref?: Ref<HTMLDivElement> | undefined;
  readonly matches: readonly Match[];
  /** The tables of the matches. */
  readonly groups: readonly Group[];
  readonly persons: readonly Person[];
  readonly customGames: readonly CustomGame[];
  /** Names the table of each result beside its time. */
  readonly hasTable?: boolean;
  /** The result of one person in a match, e.g. "Platz 2", put in front of the line. */
  readonly outcomeOf?: ((match: Match, group: Group) => string | null) | undefined;
  /** What changed at a match, a line of its own below, e.g. "Sieger geändert" (US-EI-06). */
  readonly changeOf?: ((match: Match) => string | null) | undefined;
}): React.JSX.Element {
  const today = useToday();
  const nameOf = (id: string): string => persons.find((person) => person.id === id)?.name ?? '';
  return (
    <div ref={ref} className={styles.days}>
      {daysNewestFirst(matches).map((day) => {
        const heading = dayHeading(day.date, today);
        return (
          <section key={day.date} className={styles.day}>
            <h3 className={styles.dayHead}>{heading}</h3>
            <ul className={overview.rows} aria-label={t('ergebnisse.liste', { datum: heading })}>
              {day.matches.map((match) => {
                const group = groups.find((candidate) => candidate.id === match.groupId);
                return (
                  group !== undefined && (
                    <li key={match.id}>
                      <ResultRow
                        match={match}
                        group={group}
                        gameName={gameNameOf(match.gameId, customGames)}
                        nameOf={nameOf}
                        hasTable={hasTable}
                        outcome={outcomeOf?.(match, group) ?? null}
                        change={changeOf?.(match) ?? null}
                      />
                    </li>
                  )
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

// The name of a row for screen readers and the line below the game: the time, with `hasTable`
// the time and the table (design K-23 Z2: "19:30 · Spieleabend").
function rowTexts(
  match: Match,
  table: string,
  spiel: string,
  sieger: string,
  hasTable: boolean,
): { readonly label: string; readonly note: string | null } {
  const zeit = match.time;
  if (hasTable) {
    return zeit === undefined
      ? { label: t('partien.zeileOhneZeit', { spiel, tisch: table, sieger }), note: table }
      : {
          label: t('partien.zeile', { spiel, zeit, tisch: table, sieger }),
          note: t('partien.notiz', { zeit, tisch: table }),
        };
  }
  return zeit === undefined
    ? { label: t('ergebnisse.zeileOhneZeit', { spiel, sieger }), note: null }
    : { label: t('ergebnisse.zeile', { spiel, zeit, sieger }), note: zeit };
}

// With the result of a person in front (US-VW-09 AK-3): "Platz 2 · 19:30 · Spieleabend".
function withOutcome(
  texts: { readonly label: string; readonly note: string | null },
  outcome: string | null,
): { readonly label: string; readonly note: string | null } {
  if (outcome === null) {
    return texts;
  }
  return {
    label: t('personen.zeileErgebnis', { ergebnis: outcome, zeile: texts.label }),
    note:
      texts.note === null
        ? outcome
        : t('personen.notizErgebnis', { ergebnis: outcome, notiz: texts.note }),
  };
}

function ResultRow({
  match,
  group,
  gameName,
  nameOf,
  hasTable,
  outcome,
  change,
}: {
  readonly match: Match;
  readonly group: Group;
  readonly gameName: string;
  readonly nameOf: (id: string) => string;
  readonly hasTable: boolean;
  readonly outcome: string | null;
  readonly change: string | null;
}): React.JSX.Element {
  const winners = match.winnerIds;
  const sieger = winnerText(winners.map(nameOf));
  const { label, note } = withOutcome(
    rowTexts(match, group.name, gameName, sieger, hasTable),
    outcome,
  );
  return (
    <PressableLink
      to={resultHref(group.id, match.id)}
      className={overview.row}
      aria-label={label}
      data-match={match.id}
    >
      <GameSymbol gameId={match.gameId} name={gameName} size={40} />
      <span className={overview.rowText}>
        <strong className={overview.rowTitle}>{gameName}</strong>
        {note !== null && <span className={overview.rowNote}>{note}</span>}
        {change !== null && <span className={overview.rowNote}>{change}</span>}
      </span>
      <WinnerCoins match={match} group={group} nameOf={nameOf} />
      <span className={overview.chevron}>
        <ChevronIcon size={CHEVRON_SIZE} />
      </span>
    </PressableLink>
  );
}

/**
 * The coins of the winners of a match in their table colour, a trophy at the last (design I3-C
 * EM3). Decorative: the row names the winners.
 */
export function WinnerCoins({
  match,
  group,
  nameOf,
}: {
  readonly match: Match;
  readonly group: Group;
  readonly nameOf: (id: string) => string;
}): React.JSX.Element {
  const winners = match.winnerIds;
  return (
    <span className={styles.winners} aria-hidden="true">
      {winners.slice(0, MAX_COINS).map((personId) => {
        const color = group.members.find((member) => member.personId === personId)?.groupColor;
        return (
          <span
            key={personId}
            className={styles.coin}
            style={color === undefined ? undefined : { background: `var(--color-group-${color})` }}
          >
            {nameOf(personId).charAt(0)}
          </span>
        );
      })}
      {winners.length > MAX_COINS && (
        <span className={styles.more}>
          {t('ergebnisse.mehr', { anzahl: winners.length - MAX_COINS })}
        </span>
      )}
      <span className={styles.badge}>
        <TrophyIcon size={BADGE_SIZE} />
      </span>
    </span>
  );
}
