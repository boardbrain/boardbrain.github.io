import { isSameName, type GameId, type Group, type GroupId } from '@/core/model';
import { t } from '@/i18n/t';
import type { CurrentScorePad, CurrentSession } from '@/infra/db/readHooks';
import type { LockKind } from '@/ui/views/data/RestoreLock';

/** A table named in a question, as a link to its page. */
export type TableLink = {
  readonly name: string;
  readonly href: string;
  readonly isArchived: boolean;
};

/** The question before archiving (design I5-B D1): what changes, what stays. */
export type ArchiveQuestion = {
  readonly title: string;
  readonly lines: readonly string[];
};

/**
 * The question before deleting (design I5-B D1, W1, T2), or why it is not possible, with the
 * tables that hold it back as links.
 */
export type DeleteQuestion =
  | {
      readonly isPossible: true;
      readonly title: string;
      /** What goes with it, in the colour of loss as in the sheet of a snapshot (acceptance I5-B). */
      readonly loss: string | null;
      readonly lines: readonly string[];
      readonly confirm: string;
    }
  | {
      readonly isPossible: false;
      readonly title: string;
      readonly lines: readonly string[];
      readonly links: readonly TableLink[];
    };

/** What the page knows of the person, table or game, for its questions. */
export type ArchiveFacts =
  | { readonly kind: 'person'; readonly name: string; readonly tables: readonly Group[] }
  | { readonly kind: 'table'; readonly name: string; readonly matches: number }
  | {
      readonly kind: 'game';
      readonly name: string;
      readonly results: number;
      readonly tables: readonly Group[];
    };

/** The page of a table. */
export function tableHref(groupId: GroupId): string {
  return `/verwaltung/gruppen/${groupId}`;
}

function linkOf(group: Group): TableLink {
  return { name: group.name, href: tableHref(group.id), isArchived: group.archived };
}

/**
 * The question before archiving (US-VW-01 AK-4, US-VW-03 AK-1, US-VW-04 AK-4, AK-6): a person is no
 * longer offered for new tables and plays on at hers; a table takes nothing new; a game is no
 * longer offered for results, and the tables bound to it play nothing new.
 */
export function archiveQuestion(facts: ArchiveFacts): ArchiveQuestion {
  const title = t('archiv.frageArchivieren', { name: facts.name });
  if (facts.kind === 'table') {
    return { title, lines: [t('archiv.tisch.keineNeuen'), t('archiv.tisch.bleiben')] };
  }
  const active = facts.tables.filter((group) => !group.archived);
  if (facts.kind === 'person') {
    const playsOn =
      active.length === 0
        ? t('archiv.person.ergebnisseBleiben')
        : active.length === 1
          ? t('archiv.person.spieltWeiterEinem')
          : t('archiv.person.spieltWeiter', { anzahl: active.length });
    return { title, lines: [t('archiv.person.nichtWaehlbar'), playsOn] };
  }
  const lines = [t('archiv.spiel.nichtWaehlbar')];
  const [first] = active;
  if (active.length === 1 && first !== undefined) {
    lines.push(t('archiv.spiel.tischSpieltNichts', { name: first.name }));
  } else if (active.length > 1) {
    lines.push(
      t('archiv.spiel.tischeSpielenNichts', {
        namen: active.map((group) => group.name).join(', '),
      }),
    );
  }
  return { title, lines };
}

// US-VW-01 AK-2: a person at a table, an archived one included, stays.
function personTablesLine(tables: readonly Group[]): string {
  const hasArchived = tables.some((group) => group.archived);
  if (tables.length === 1) {
    return t(hasArchived ? 'archiv.person.sitztAnEinemArchivierten' : 'archiv.person.sitztAnEinem');
  }
  return t(hasArchived ? 'archiv.person.sitztAnAuchArchivierten' : 'archiv.person.sitztAn', {
    anzahl: tables.length,
  });
}

/**
 * The question before deleting (US-VW-01 AK-2, AK-3, US-VW-03 AK-3, US-VW-04 AK-2, AK-3, AK-6): a
 * table always with the number of its matches in the button; a person only without tables, a game
 * only without results and tables, otherwise the reasons with the tables as links. Every deletion
 * names the snapshot "Vor Löschen" that brings it back (design I5-B T2).
 */
export function deleteQuestion(facts: ArchiveFacts): DeleteQuestion {
  const title = t('archiv.frageLoeschen', { name: facts.name });
  const notPossible = t('archiv.nichtLoeschbar', { name: facts.name });
  const back = t('aenderung.zurueckholbar');
  if (facts.kind === 'table') {
    const { matches } = facts;
    if (matches === 0) {
      return {
        isPossible: true,
        title,
        loss: null,
        lines: [t('archiv.tisch.ohnePartien'), back],
        confirm: t('archiv.tisch.loeschen'),
      };
    }
    return {
      isPossible: true,
      title,
      loss:
        matches === 1
          ? t('archiv.tisch.verliertEinePartie')
          : t('archiv.tisch.verliertPartien', { anzahl: matches }),
      lines: [t('archiv.tisch.personenBleiben'), back],
      // The line above already names the matches; a short label keeps the button on one line.
      confirm: t('archiv.tisch.loeschen'),
    };
  }
  if (facts.kind === 'person') {
    if (facts.tables.length > 0) {
      return {
        isPossible: false,
        title: notPossible,
        lines: [personTablesLine(facts.tables)],
        links: facts.tables.map(linkOf),
      };
    }
    return {
      isPossible: true,
      title,
      loss: null,
      lines: [t('archiv.person.sitztNirgends'), back],
      confirm: t('archiv.person.loeschen'),
    };
  }
  if (facts.results > 0 || facts.tables.length > 0) {
    const lines: string[] = [];
    if (facts.results > 0) {
      lines.push(
        facts.results === 1
          ? t('archiv.spiel.einErgebnis')
          : t('archiv.spiel.ergebnisse', { anzahl: facts.results }),
      );
    }
    if (facts.tables.length > 0) {
      lines.push(
        facts.tables.length === 1
          ? t('archiv.spiel.einTischGebunden')
          : t('archiv.spiel.tischeGebunden', { anzahl: facts.tables.length }),
      );
    }
    return { isPossible: false, title: notPossible, lines, links: facts.tables.map(linkOf) };
  }
  return {
    isPossible: true,
    title,
    loss: null,
    lines: [t('archiv.spiel.nieGespielt'), back],
    confirm: t('archiv.spiel.loeschen'),
  };
}

/**
 * What holds back archiving or deleting a table (US-VW-03 AK-5, Specification 3.5): its match in
 * generation or running, or its score pad. One of an unknown version holds back if it is at this
 * table, or if the service reported a lock the page could not see (as in the editor, K-22).
 */
export function tableLock(
  groupId: GroupId,
  current: CurrentSession,
  pad: CurrentScorePad,
  isLockReported: boolean,
): LockKind | null {
  if (
    (current.status === 'active' && current.session.groupId === groupId) ||
    (current.status === 'unsupported' && (current.groupId === groupId || isLockReported))
  ) {
    return 'match';
  }
  if (
    (pad.status === 'active' && pad.pad.groupId === groupId) ||
    (pad.status === 'unsupported' && isLockReported)
  ) {
    return 'score-pad';
  }
  return null;
}

/**
 * What holds back archiving or deleting a game (US-VW-04 AK-7, E-94): its running score pad; one of
 * an unknown version if the service reported a lock.
 */
export function gameLock(
  gameId: GameId,
  pad: CurrentScorePad,
  isLockReported: boolean,
): LockKind | null {
  return (pad.status === 'active' && pad.pad.gameId === gameId) ||
    (pad.status === 'unsupported' && isLockReported)
    ? 'score-pad'
    : null;
}

/**
 * The archived one that holds a name (design I5-B N1): a new or changed name may not be the name of
 * an archived person, table or game either (E-31), so the hint leads to it; `undefined` if no
 * archived one holds the name.
 */
export function archivedNamed<T extends { readonly name: string; readonly archived: boolean }>(
  records: readonly T[],
  name: string,
): T | undefined {
  return records.find((record) => record.archived && isSameName(record.name, name));
}
