import type {
  BlockReason,
  DuplicateHint,
  ImportAnalysis,
  ImportQuestion,
  ImportSummary,
  KindSummary,
  UserData,
} from '@/core/exchange';
import { isSameName, type Match, type ScoringDirection } from '@/core/model';
import { t, type TextKey } from '@/i18n/t';
import { countText } from './dataModel';

/**
 * The rule of a game in words: "Meiste Punkte gewinnen", "Wenigste …" or "Keine Punkte".
 */
export function scoringText(scoring: ScoringDirection | undefined): string {
  if (scoring === undefined) {
    return t('spiele.wertung.keine');
  }
  return t(scoring === 'highest-wins' ? 'spiele.wertung.meiste' : 'spiele.wertung.wenigste');
}

const BLOCK_TEXT: Readonly<Record<Exclude<BlockReason, 'person-taken' | 'match-taken'>, TextKey>> =
  {
    'name-taken': 'daten.importieren.gesperrt.nameVergeben',
    'matches-do-not-fit': 'daten.importieren.gesperrt.partienPunkte',
    'local-matches-do-not-fit': 'daten.importieren.gesperrt.meinePunkte',
    'person-elsewhere': 'daten.importieren.gesperrt.personenPassen',
    'persons-taken': 'daten.importieren.gesperrt.personenVergeben',
  };

/**
 * Why an option cannot be chosen (US-EI-04 AK-5); a taken one names for whom (B6 of I4-F).
 * @param takenBy The name of the person or the match of the file it is given to.
 */
export function blockText(reason: BlockReason, takenBy: string): string {
  if (reason === 'person-taken') {
    return t('daten.importieren.gesperrt.personVergeben', { name: takenBy });
  }
  if (reason === 'match-taken') {
    return t('daten.importieren.gesperrt.partieVergeben', { partie: takenBy });
  }
  return t(BLOCK_TEXT[reason]);
}

const HOUR = 60;

function durationText(minutes: number): string {
  if (minutes < HOUR) {
    return t('daten.importieren.minuten', { anzahl: minutes });
  }
  const hours = Math.floor(minutes / HOUR);
  const rest = minutes % HOUR;
  return rest === 0
    ? t('daten.importieren.stunden', { anzahl: hours })
    : t('daten.importieren.stundenMinuten', { stunden: hours, minuten: rest });
}

const POINTS_TEXT: Readonly<Record<DuplicateHint['points'], TextKey | null>> = {
  same: 'daten.importieren.punkteGleich',
  different: 'daten.importieren.punkteAnders',
  'file-only': 'daten.importieren.punkteDatei',
  'here-only': 'daten.importieren.punkteBeiDir',
  none: null,
};

/** One part of a hint; different points speak against the same match and stand out. */
export type HintPart = { readonly text: string; readonly isWarn: boolean };

/**
 * How close one of my matches is to the match of the file (P3 of I4-F), naming both sides, e.g.
 * "7 Min. auseinander · Datei mit Punkten, deine ohne"; both times stand in the card, so the
 * direction is left out. The time helps, it never decides; different points are marked as a
 * warning (PO 08.12.2026).
 */
export function hintParts(hint: DuplicateHint): readonly HintPart[] {
  const parts: HintPart[] = [];
  const time =
    hint.minutes === undefined
      ? t('daten.importieren.eineOhneUhrzeit')
      : hint.minutes === 0
        ? t('daten.importieren.gleicheZeit')
        : t('daten.importieren.abstand', { dauer: durationText(Math.abs(hint.minutes)) });
  parts.push({ text: time, isWarn: false });
  const points = POINTS_TEXT[hint.points];
  if (points !== null) {
    parts.push({ text: t(points), isWarn: hint.points === 'different' });
  }
  return parts;
}

/** The hint of `hintParts` as one line, e.g. for the search. */
export function hintText(hint: DuplicateHint): string {
  return hintParts(hint)
    .map((part) => part.text)
    .join(t('daten.trenner'));
}

const FIELD_TEXT: Readonly<Record<string, TextKey>> = {
  name: 'daten.importieren.felder.name',
  scoring: 'daten.importieren.felder.scoring',
  binding: 'daten.importieren.felder.binding',
  members: 'daten.importieren.felder.members',
  date: 'daten.importieren.felder.date',
  time: 'daten.importieren.felder.time',
  winnerIds: 'daten.importieren.felder.winnerIds',
  scores: 'daten.importieren.felder.scores',
  places: 'daten.importieren.felder.places',
  rounds: 'daten.importieren.felder.rounds',
  target: 'daten.importieren.felder.target',
  catanColors: 'daten.importieren.felder.catanColors',
  durationMinutes: 'daten.importieren.felder.durationMinutes',
  notes: 'daten.importieren.felder.notes',
  edition: 'daten.importieren.felder.edition',
  mode: 'daten.importieren.felder.mode',
};

function fieldText(field: string): string {
  return t(FIELD_TEXT[field] ?? 'daten.importieren.felder.sonst');
}

/**
 * What differs between my record and the one of the file (US-EI-04 AK-1), e.g. "Bei dir anders:
 * Name, Farben"; a word appears once.
 */
export function differencesText(fields: readonly string[]): string {
  const words = [...new Set(fields.map(fieldText))];
  return t('daten.importieren.bisherAnders', { felder: words.join(', ') });
}

// The value of one field of a match in words; persons are named by `nameOf`.
function matchFieldValue(
  match: Match,
  field: string,
  nameOf: (id: string) => string,
  dayOf: (date: Match['date']) => string,
): string {
  const people = (record: Readonly<Record<string, number>> | undefined): string =>
    record === undefined
      ? t('daten.importieren.werte.keine')
      : Object.entries(record)
          .map(([id, value]) => `${nameOf(id)} ${String(value)}`)
          .join(', ');
  switch (field) {
    case 'notes':
      return match.notes === undefined
        ? t('daten.importieren.werte.ohneNotiz')
        : t('daten.importieren.werte.zitat', { text: match.notes });
    case 'winnerIds':
      return match.winnerIds.map(nameOf).join(', ');
    case 'scores':
      return people(match.scores);
    case 'places':
      return people(match.places);
    case 'date':
      return dayOf(match.date);
    case 'time':
      return match.time ?? t('daten.importieren.ohneUhrzeit');
    case 'durationMinutes':
      return match.durationMinutes === undefined
        ? t('daten.importieren.werte.keine')
        : durationText(match.durationMinutes);
    default:
      return t('daten.importieren.werte.anders');
  }
}

/**
 * The values of a match that differ from the other one (US-EI-04 AK-1), e.g. "Notiz: Revanche
 * folgt" or "Sieger: Ben · ohne Notiz"; with one difference only the value. Persons are named by
 * `nameOf`, both matches use the ids here.
 */
export function matchValuesText(
  match: Match,
  fields: readonly string[],
  nameOf: (id: string) => string,
  dayOf: (date: Match['date']) => string,
): string {
  const shown = [...new Set(fields)];
  if (shown.length === 1 && shown[0] !== undefined) {
    return matchFieldValue(match, shown[0], nameOf, dayOf);
  }
  return shown
    .map((field) =>
      t('daten.importieren.werte.feld', {
        feld: fieldText(field),
        wert: matchFieldValue(match, field, nameOf, dayOf),
      }),
    )
    .join(t('daten.trenner'));
}

/** One field of two versions of a record: its word and both values whole. */
export type ComparedField = {
  readonly label: string;
  readonly mine: string;
  readonly theirs: string;
};

/**
 * Both versions of a changed record field by field, for the sheet "Vergleichen" (US-EI-04 AK-1,
 * I4-F): the cards show a value in two lines at most, the sheet every value whole, also a long
 * note. Games compare their differing settings, tables and persons their name, matches every
 * differing field; other questions compare nothing.
 */
export function comparisonOf(
  question: ImportQuestion,
  nameOf: (id: string) => string,
  dayOf: (date: Match['date']) => string,
): readonly ComparedField[] {
  if (question.kind === 'game-changed') {
    return question.differences.map((setting) => ({
      label: fieldText(setting),
      mine: setting === 'name' ? question.local.name : scoringText(question.local.scoring),
      theirs: setting === 'name' ? question.imported.name : scoringText(question.imported.scoring),
    }));
  }
  if (question.kind === 'match-changed') {
    return [...new Set(question.differences)].map((field) => ({
      label: fieldText(field),
      mine: matchFieldValue(question.local, field, nameOf, dayOf),
      theirs: matchFieldValue(question.imported, field, nameOf, dayOf),
    }));
  }
  if (
    (question.kind === 'group-changed' || question.kind === 'person-changed') &&
    question.differences.includes('name')
  ) {
    return [
      { label: fieldText('name'), mine: question.local.name, theirs: question.imported.name },
    ];
  }
  return [];
}

/**
 * What a file holds: "2 Tische · 4 Personen · 3 Spiele · 12 Partien".
 * @param games The number of games its matches are of.
 */
export function contentText(data: UserData, games: number): string {
  return [
    countText('tische', data.groups.length),
    countText('personen', data.persons.length),
    countText('spiele', games),
    countText('partien', data.matches.length),
  ].join(t('daten.trenner'));
}

/** One kind of records on "Das passiert" (B5 of I4-F), like the consequences of a restore. */
export type SummaryPart = {
  readonly label: string;
  readonly counts: string;
  /** Lines with names, e.g. "Frieda · neu" or "Fritz → Fred". */
  readonly lines: readonly string[];
  readonly isNew: boolean;
};

function counts(
  summary: KindSummary,
  kinds: readonly ('added' | 'updated' | 'mapped' | 'skipped')[],
): string {
  const words: Readonly<Record<'added' | 'updated' | 'mapped' | 'skipped', TextKey>> = {
    added: 'daten.importieren.zahl.neu',
    updated: 'daten.importieren.zahl.aktualisiert',
    mapped: 'daten.importieren.zahl.zugeordnet',
    skipped: 'daten.importieren.zahl.schonDa',
  };
  return kinds
    .filter((kind) => summary[kind] > 0)
    .map((kind) => t(words[kind], { anzahl: summary[kind] }))
    .join(t('daten.trenner'));
}

const SAME_NAMES_SHOWN = 3;

type NameLines = { readonly create: string[]; readonly to: string[]; readonly same: string[] };

function emptyLines(): NameLines {
  return { create: [], to: [], same: [] };
}

/**
 * The names on "Das passiert": what is created, under which name, and what is assigned to whom.
 * @param nameHere The name of a record here by its id.
 */
export function answerLines(
  analysis: ImportAnalysis,
  nameHere: (id: string) => string,
): { readonly games: NameLines; readonly groups: NameLines; readonly persons: NameLines } {
  const lines = { games: emptyLines(), groups: emptyLines(), persons: emptyLines() };
  for (const record of analysis.settled) {
    const kind = record.kind === 'game' ? 'games' : record.kind === 'group' ? 'groups' : 'persons';
    lines[kind].create.push(t('daten.importieren.zeileNeu', { name: record.record.name }));
  }
  for (const question of analysis.questions) {
    if (
      question.kind !== 'game-unknown' &&
      question.kind !== 'group-unknown' &&
      question.kind !== 'person-unknown'
    ) {
      continue;
    }
    const kind =
      question.kind === 'game-unknown'
        ? 'games'
        : question.kind === 'group-unknown'
          ? 'groups'
          : 'persons';
    const name = question.imported.name;
    const decision = question.answer;
    if (decision?.kind === 'create') {
      lines[kind].create.push(
        isSameName(decision.name, name)
          ? t('daten.importieren.zeileNeu', { name })
          : t('daten.importieren.zeileNeuAls', { name, als: decision.name }),
      );
    } else if (decision?.kind === 'map') {
      const ziel = nameHere(decision.to);
      if (isSameName(ziel, name)) {
        lines[kind].same.push(name);
      } else {
        lines[kind].to.push(t('daten.importieren.zeileZu', { name, ziel }));
      }
    }
  }
  return lines;
}

/**
 * @param isOnlySame Everything of the kind is assigned by the same name, so the count above
 *   already says "zugeordnet" and the names stand alone.
 */
function nameRows(lines: NameLines, isOnlySame: boolean): string[] {
  const rows = [...lines.create, ...lines.to];
  if (lines.same.length > 0) {
    const shown = lines.same.slice(0, SAME_NAMES_SHOWN).join(', ');
    const namen =
      lines.same.length > SAME_NAMES_SHOWN
        ? t('daten.importieren.zeileUndWeitere', {
            namen: shown,
            anzahl: lines.same.length - SAME_NAMES_SHOWN,
          })
        : shown;
    rows.push(isOnlySame ? namen : t('daten.importieren.zeileGleich', { namen }));
  }
  return rows;
}

/**
 * The parts of "Das passiert" and of the summary after the import (US-EI-03 AK-6), the kinds
 * with something new first.
 */
export function summaryParts(
  summary: ImportSummary,
  lines: ReturnType<typeof answerLines> | null,
): SummaryPart[] {
  const matches: SummaryPart = {
    label: t('daten.importieren.teil.partien'),
    counts: counts(summary.matches, ['added', 'updated', 'skipped']),
    lines:
      summary.matches.redetermined > 0
        ? [t('daten.importieren.zahl.neuBestimmt', { anzahl: summary.matches.redetermined })]
        : [],
    isNew: summary.matches.added > 0,
  };
  const part = (label: TextKey, kind: Exclude<keyof ImportSummary, 'matches'>): SummaryPart => ({
    label: t(label),
    counts: counts(summary[kind], ['added', 'updated', 'mapped', 'skipped']),
    lines:
      lines === null
        ? []
        : nameRows(
            lines[kind],
            lines[kind].create.length === 0 &&
              lines[kind].to.length === 0 &&
              summary[kind].added + summary[kind].updated + summary[kind].skipped === 0,
          ),
    isNew: summary[kind].added > 0,
  });
  return [
    matches,
    part('daten.importieren.teil.personen', 'persons'),
    part('daten.importieren.teil.tische', 'groups'),
    part('daten.importieren.teil.spiele', 'games'),
  ].filter((each) => each.counts !== '' || each.lines.length > 0);
}
