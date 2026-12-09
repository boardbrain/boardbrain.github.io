import type {
  BlockReason,
  DuplicateHint,
  ImportAnalysis,
  ImportQuestion,
  ImportSummary,
  KindSummary,
  UserData,
} from '@/core/exchange';
import {
  isSameName,
  type CatanColorKey,
  type CustomGame,
  type Group,
  type Match,
  type ScoringDirection,
} from '@/core/model';
import { CATAN_EDITIONS } from '@/games/catan';
import { t, type TextKey } from '@/i18n/t';
import { bindingLongLabel } from '@/ui/views/management/groupBinding';
import { editionName } from '@/ui/views/match/matchTexts';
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

/** A person with their Catan colour, drawn as a coin (PO 08.12.2026, F1 and K1 of round 6). */
export type ColorSeat = {
  readonly id: string;
  readonly name: string;
  readonly color: CatanColorKey;
};

/**
 * One part of a hint or of the values of a card; different points speak against the same match
 * and stand out. With `seats` the colours follow the text as coins.
 */
export type HintPart = {
  readonly text: string;
  readonly isWarn: boolean;
  readonly seats?: readonly ColorSeat[];
};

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

/**
 * The hint under one of my matches as an answer: its day if it is another one (across midnight,
 * marked like different points, PO 09.12.2026), how close it is, then what the answer does
 * (W1 of round 7): mine stays as it is.
 */
export function keptParts(hint: DuplicateHint, day: string): readonly HintPart[] {
  return [
    ...(hint.days === undefined ? [] : [{ text: day, isWarn: true }]),
    ...hintParts(hint),
    { text: t('daten.importieren.deineBleibt'), isWarn: false },
  ];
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

// The name comes first wherever fields are listed, e.g. "Name, Was gespielt wird".
function nameFirst(fields: readonly string[]): string[] {
  return [...new Set(fields)].sort(
    (one, other) => Number(other === 'name') - Number(one === 'name'),
  );
}

/**
 * The fields in words, the name first and each word once, e.g. "Sieger, Punkte".
 */
export function fieldWords(fields: readonly string[]): string {
  return [...new Set(nameFirst(fields).map(fieldText))].join(', ');
}

/**
 * What differs between my record and the one of the file (US-EI-04 AK-1), e.g. "Bei dir anders:
 * Name, Farben"; a word appears once.
 */
export function differencesText(fields: readonly string[]): string {
  return t('daten.importieren.bisherAnders', { felder: fieldWords(fields) });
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
    case 'catanColors':
      return match.catanColors === undefined
        ? t('daten.importieren.werte.keine')
        : Object.entries(match.catanColors)
            .map(([id, color]) =>
              t('daten.importieren.werte.farbe', { name: nameOf(id), farbe: colorName(color) }),
            )
            .join(', ');
    case 'edition': {
      const edition = CATAN_EDITIONS.find((each) => each === match.edition);
      return edition === undefined ? t('daten.importieren.werte.anders') : editionName(edition);
    }
    case 'rounds':
      return match.rounds === undefined
        ? t('daten.importieren.werte.keine')
        : t('daten.importieren.werte.runden', { anzahl: match.rounds.length });
    case 'target':
      return match.target === undefined
        ? t('daten.importieren.werte.keine')
        : t(
            match.target.kind === 'points'
              ? 'daten.importieren.werte.zielPunkte'
              : 'daten.importieren.werte.zielRunden',
            { wert: match.target.value },
          );
    default:
      return t('daten.importieren.werte.anders');
  }
}

function colorName(color: CatanColorKey): string {
  return t(`farben.${color}`);
}

// The value of one field of a table; its colours never differ (PO 08.12.2026, they stay mine).
function groupFieldValue(group: Group, field: string, games: readonly CustomGame[]): string {
  switch (field) {
    case 'name':
      return group.name;
    case 'binding':
      return bindingLongLabel(group, games);
    default:
      return t('daten.importieren.werte.anders');
  }
}

/**
 * The values of a table that differ from the other version (US-EI-04 AK-1, PO 08.12.2026), e.g.
 * "Nur Kniffel" or "Name: Zu zweit · Was gespielt wird: Alle Spiele"; with one difference only
 * the value.
 * @param games The games here and of the file, for the name of a bound game.
 */
export function groupValuesText(
  group: Group,
  fields: readonly string[],
  games: readonly CustomGame[],
): string {
  const shown = nameFirst(fields);
  if (shown.length === 1 && shown[0] !== undefined) {
    return groupFieldValue(group, shown[0], games);
  }
  return shown
    .map((field) =>
      t('daten.importieren.werte.feld', {
        feld: fieldText(field),
        wert: groupFieldValue(group, field, games),
      }),
    )
    .join(t('daten.trenner'));
}

// How many games a binding allows: all, all but Catan, one.
function openness(binding: Group['binding']): number {
  if (binding.kind === 'game') {
    return 0;
  }
  return binding.excludesCatan === true ? 1 : 2;
}

/**
 * The answer that leaves a table open to more games when only what it plays differs, e.g. "Alle
 * Spiele" against "Nur Kniffel" (PO 08.12.2026: "lässt mehr offen"); `null` if it is not only
 * that or both allow as much. Only a hint: nothing is chosen (Specification 3.9 rule 3).
 */
export function openerSide(question: {
  readonly local: Group;
  readonly imported: Group;
  readonly differences: readonly string[];
}): 'keep' | 'take' | null {
  if (question.differences.some((field) => field !== 'binding')) {
    return null;
  }
  const mine = openness(question.local.binding);
  const theirs = openness(question.imported.binding);
  if (mine === theirs) {
    return null;
  }
  return mine > theirs ? 'keep' : 'take';
}

/**
 * The Catan colours of a match as coins, empty without colours. Both versions list the persons
 * in my order, persons only of the file last, so the coins line up.
 * @param mine My version of the match, for the order.
 */
export function colorSeats(
  match: Match,
  mine: Match,
  nameOf: (id: string) => string,
): readonly ColorSeat[] {
  const colors = new Map<string, CatanColorKey>(Object.entries(match.catanColors ?? {}));
  const order = new Set([...Object.keys(mine.catanColors ?? {}), ...colors.keys()]);
  return [...order].flatMap((id) => {
    const color = colors.get(id);
    return color === undefined ? [] : [{ id, name: nameOf(id), color }];
  });
}

/**
 * The values of a match like `matchValuesText` in parts for a card: the colours as coins after
 * "Farben:" (K1 of round 6, PO 08.12.2026), the rest as text.
 * @param mine My version of the match, so both list the persons in the same order.
 */
export function matchValueParts(
  match: Match,
  mine: Match,
  fields: readonly string[],
  nameOf: (id: string) => string,
  dayOf: (date: Match['date']) => string,
): readonly HintPart[] {
  const shown = [...new Set(fields)];
  return shown.map((field) => {
    const seats = field === 'catanColors' ? colorSeats(match, mine, nameOf) : [];
    if (seats.length > 0) {
      return {
        text:
          shown.length === 1
            ? ''
            : t('daten.importieren.werte.feldOhneWert', { feld: fieldText(field) }),
        isWarn: false,
        seats,
      };
    }
    const value = matchFieldValue(match, field, nameOf, dayOf);
    return {
      text:
        shown.length === 1
          ? value
          : t('daten.importieren.werte.feld', { feld: fieldText(field), wert: value }),
      isWarn: false,
    };
  });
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
  /** Catan colours as coins with names (F1 of round 6); the text stays for an empty side. */
  readonly seats?: { readonly mine: readonly ColorSeat[]; readonly theirs: readonly ColorSeat[] };
};

/**
 * Both versions of a changed record field by field, for the sheet "Vergleichen" (US-EI-04 AK-1,
 * I4-F): the cards show a value in two lines at most, the sheet every value whole, also a long
 * note. Games compare their differing settings, persons their name, tables and matches every
 * differing field; other questions compare nothing.
 * @param games The games here and of the file, for the name of a game a table is bound to.
 */
export function comparisonOf(
  question: ImportQuestion,
  nameOf: (id: string) => string,
  dayOf: (date: Match['date']) => string,
  games: readonly CustomGame[],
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
      ...(field === 'catanColors'
        ? {
            seats: {
              mine: colorSeats(question.local, question.local, nameOf),
              theirs: colorSeats(question.imported, question.local, nameOf),
            },
          }
        : {}),
    }));
  }
  if (question.kind === 'group-changed') {
    return nameFirst(question.differences).map((field) => ({
      label: fieldText(field),
      mine: groupFieldValue(question.local, field, games),
      theirs: groupFieldValue(question.imported, field, games),
    }));
  }
  if (question.kind === 'person-changed' && question.differences.includes('name')) {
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
  /** PO 08.12.2026: new is green, a change of my data blue, only what stays is grey. */
  readonly tone: PartTone;
};

/** What a part of the summary does to my data; a change outweighs something new. */
export type PartTone = 'changed' | 'new' | 'same';

function toneOf(added: number, changed: number): PartTone {
  if (changed > 0) {
    return 'changed';
  }
  return added > 0 ? 'new' : 'same';
}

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

type NameLines = {
  readonly create: string[];
  readonly to: string[];
  /** Records of mine that take something of the file (K2), e.g. "Azul → Azul Sommerpavillon". */
  readonly changed: string[];
  readonly same: string[];
};

function emptyLines(): NameLines {
  return { create: [], to: [], changed: [], same: [] };
}

// K2 taken: what changes at a record of mine, named (L2, PO 08.12.2026).
function changedLine(question: ImportQuestion, games: readonly CustomGame[]): string | null {
  switch (question.kind) {
    case 'game-changed': {
      const decision = question.answer;
      if (decision?.kind !== 'settings') {
        return null;
      }
      const { local, imported } = question;
      const name =
        decision.name === 'take'
          ? t('daten.importieren.zeileZu', { name: local.name, ziel: imported.name })
          : local.name;
      return decision.scoring === 'take'
        ? t('daten.importieren.zeileGeaendert', { name, was: scoringText(imported.scoring) })
        : decision.name === 'take'
          ? name
          : null;
    }
    case 'group-changed':
    case 'person-changed': {
      if (question.answer?.kind !== 'take') {
        return null;
      }
      const { local, imported, differences } = question;
      const name = differences.includes('name')
        ? t('daten.importieren.zeileZu', { name: local.name, ziel: imported.name })
        : local.name;
      if (question.kind === 'person-changed') {
        return name;
      }
      return differences.includes('binding')
        ? t('daten.importieren.zeileGeaendert', {
            name,
            was: bindingLongLabel(question.imported, games),
          })
        : name;
    }
    case 'game-unknown':
    case 'group-unknown':
    case 'person-unknown':
    case 'match-changed':
    case 'match-duplicate':
      return null;
  }
}

/** A rule of a game of mine that changes with the import (E-84, K2; L1 of PO 08.12.2026). */
export type RuleChange = { readonly title: string; readonly note: string };

/**
 * What "Das ändert sich bei dir" lists: my games that count points from now on (E-84) and my games
 * that take the points of the file (K2), with what happens to my matches.
 * @param adopted My games without points that take the points of a game of the file.
 */
export function ruleChanges(
  adopted: readonly CustomGame[],
  analysis: ImportAnalysis,
): RuleChange[] {
  const kept = (scoring: ScoringDirection | undefined): string =>
    t('daten.importieren.spielZaehltNotiz', { wertung: scoringText(scoring) });
  const changes: RuleChange[] = adopted.map((game) => ({
    title: t('daten.importieren.spielZaehlt', { name: game.name }),
    note: kept(game.scoring),
  }));
  for (const question of analysis.questions) {
    if (
      question.kind !== 'game-changed' ||
      question.answer?.kind !== 'settings' ||
      question.answer.scoring !== 'take'
    ) {
      continue;
    }
    const before = question.local.scoring;
    const after = question.imported.scoring;
    const name = question.local.name;
    const redetermines =
      question.settings.find((setting) => setting.setting === 'scoring')?.takeRedetermines ?? 0;
    changes.push({
      title:
        before === undefined
          ? t('daten.importieren.spielZaehlt', { name })
          : after === undefined
            ? t('daten.importieren.spielZaehltNicht', { name })
            : t('daten.importieren.spielZaehltAnders', { name }),
      note:
        redetermines > 0
          ? t('daten.importieren.spielZaehltNeuBestimmt', {
              wertung: scoringText(after),
              partien: countText('partien', redetermines),
            })
          : kept(after),
    });
  }
  return changes;
}

/**
 * The names on "Das passiert" and after the import: what is created, under which name, what is
 * assigned to whom and what changes at mine.
 * @param nameHere The name of a record here by its id.
 * @param games The games here and of the file, for the game a table is bound to.
 */
export function answerLines(
  analysis: ImportAnalysis,
  nameHere: (id: string) => string,
  games: readonly CustomGame[],
): { readonly games: NameLines; readonly groups: NameLines; readonly persons: NameLines } {
  const lines = { games: emptyLines(), groups: emptyLines(), persons: emptyLines() };
  for (const record of analysis.settled) {
    const kind = record.kind === 'game' ? 'games' : record.kind === 'group' ? 'groups' : 'persons';
    lines[kind].create.push(t('daten.importieren.zeileNeu', { name: record.record.name }));
  }
  for (const question of analysis.questions) {
    const changed = changedLine(question, games);
    if (changed !== null) {
      const kind =
        question.kind === 'game-changed'
          ? 'games'
          : question.kind === 'group-changed'
            ? 'groups'
            : 'persons';
      lines[kind].changed.push(changed);
    }
    if (
      question.kind !== 'game-changed' &&
      question.kind !== 'game-unknown' &&
      question.kind !== 'group-unknown' &&
      question.kind !== 'person-unknown'
    ) {
      continue;
    }
    // A game of mine in the file that is another game (US-EI-04 AK-8) reads like an unknown one.
    const kind =
      question.kind === 'game-unknown' || question.kind === 'game-changed'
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
  const rows = [...lines.create, ...lines.to, ...lines.changed];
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
    tone: toneOf(summary.matches.added, summary.matches.updated + summary.matches.redetermined),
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
              lines[kind].changed.length === 0 &&
              summary[kind].added + summary[kind].updated + summary[kind].skipped === 0,
          ),
    tone: toneOf(summary[kind].added, summary[kind].updated),
  });
  return [
    matches,
    part('daten.importieren.teil.personen', 'persons'),
    part('daten.importieren.teil.tische', 'groups'),
    part('daten.importieren.teil.spiele', 'games'),
  ].filter((each) => each.counts !== '' || each.lines.length > 0);
}
