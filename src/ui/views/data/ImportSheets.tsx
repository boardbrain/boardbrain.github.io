import { useReducedMotion } from 'motion/react';
import { useId, useRef, useState, type ReactNode, type SubmitEvent } from 'react';
import { duplicateHint, suggestedDuplicate, type GameChoice } from '@/core/exchange';
import { compareNames, isSameName, type Match, type ScoringDirection } from '@/core/model';
import { t } from '@/i18n/t';
import { BottomSheet } from '@/ui/components/BottomSheet';
import { closeKeyboardOnEnter } from '@/ui/components/fieldChain';
import { CheckIcon, PlusIcon, SearchIcon, WarningIcon } from '@/ui/components/Icons';
import { nudgeMissing } from '@/ui/components/nudge';
import { PressableButton } from '@/ui/components/Pressable';
import { cx } from '@/ui/components/classNames';
import { GameSymbol } from '@/ui/views/games/GameSymbol';
import editor from '@/ui/views/games/GameEditor.module.css';
import { Coin as CatanCoin } from '@/ui/views/match/Coin';
import { Coin, TablePicture, WinnerStack, itemName } from './ImportCards';
import {
  chosenId,
  isGameOpen,
  memberHolder,
  type DuplicateQuestion,
  type FlowAnswers,
  type ImportItem,
} from './importFlow';
import type { ImportLookup } from './importLookup';
import {
  blockText,
  keptParts,
  scoringText,
  type ColorSeat,
  type ComparedField,
  type HintPart,
} from './importTexts';
import styles from './ImportSheets.module.css';

/** A sheet over the questions; only the top one is shown. */
export type ImportSheet =
  | { readonly kind: 'choose'; readonly key: string }
  | { readonly kind: 'name'; readonly key: string }
  | { readonly kind: 'adopt'; readonly key: string; readonly to: string }
  | {
      readonly kind: 'swap';
      readonly key: string;
      readonly person: string;
      readonly to: string;
      readonly holder: string;
    }
  | { readonly kind: 'compare'; readonly key: string }
  | { readonly kind: 'scoring'; readonly key: string }
  | { readonly kind: 'info' };

/** What the choice offers: a record here, maybe blocked or marked. */
type Option = {
  readonly id: string;
  readonly name: string;
  readonly picture: ReactNode;
  readonly caption: string;
  readonly isWarn: boolean;
  readonly isBlocked: boolean;
  readonly isSame: boolean;
  readonly isArchived: boolean;
  /** Choosing it asks first (E1). */
  readonly ask?: ImportSheet;
};

function byOrder(a: Option, b: Option): number {
  return (
    Number(b.isSame) - Number(a.isSame) ||
    Number(a.ask?.kind === 'swap') - Number(b.ask?.kind === 'swap') ||
    Number(a.isBlocked) - Number(b.isBlocked) ||
    Number(a.isArchived) - Number(b.isArchived) ||
    compareNames(a.name, b.name)
  );
}

function archived(caption: string, isArchived: boolean): string {
  return isArchived ? t('daten.importieren.archiviert', { text: caption }) : caption;
}

function gameOption(choice: GameChoice, key: string): Option {
  const { record } = choice;
  const isAdoptable = choice.adoptable !== undefined;
  let caption = scoringText(record.scoring);
  if (isAdoptable) {
    caption = t('daten.importieren.ohnePunkteBisher');
  } else if (choice.blockedBy !== undefined) {
    caption = blockText(choice.blockedBy, '');
  } else if (choice.redetermines > 0) {
    caption = `${caption}${t('daten.trenner')}${t('daten.importieren.neuBestimmt', { anzahl: choice.redetermines })}`;
  }
  return {
    id: record.id,
    name: record.name,
    picture: <GameSymbol gameId={record.id} name={record.name} size={44} />,
    caption: archived(caption, record.archived),
    isWarn: isAdoptable || choice.redetermines > 0,
    isBlocked: !isGameOpen(choice),
    isSame: false,
    isArchived: record.archived,
    ...(isAdoptable ? { ask: { kind: 'adopt', key, to: record.id } } : {}),
  };
}

// The options of a card, the same name first (S1 of I4-F, without sections).
function optionsOf(item: ImportItem, flow: FlowAnswers, lookup: ImportLookup): Option[] {
  const name = itemName(item, lookup);
  let options: Option[];
  if (item.kind === 'member') {
    const target = item.target.record;
    options = item.member.choices.map((choice): Option => {
      const id = choice.record;
      const holder = memberHolder(flow, item.question, item.member.person.id, id);
      const color = target.members.find((member) => member.personId === id)?.groupColor;
      let caption = target.name;
      if (choice.blockedBy !== undefined) {
        caption = blockText(choice.blockedBy, lookup.personName(choice.takenBy ?? ''));
      } else if (holder !== undefined) {
        const holderName = lookup.personName(holder);
        caption = isSameName(holderName, lookup.personName(id))
          ? t('daten.importieren.zugeordnetTauschen')
          : t('daten.importieren.vergebenTauschen', { name: holderName });
      }
      return {
        id,
        name: lookup.personName(id),
        picture: <Coin name={lookup.personName(id)} color={color} />,
        caption,
        isWarn: holder !== undefined,
        isBlocked: choice.blockedBy !== undefined,
        isSame: false,
        isArchived: false,
        ...(holder === undefined || item.chosen === id
          ? {}
          : {
              ask: {
                kind: 'swap',
                key: item.question.key,
                person: item.member.person.id,
                to: id,
                holder,
              },
            }),
      };
    });
  } else {
    const question = item.question;
    switch (question.kind) {
      case 'game-changed':
      case 'game-unknown':
        options = question.targets.map((choice) => gameOption(choice, question.key));
        break;
      case 'group-unknown':
        options = question.targets.map((choice): Option => {
          const { record } = choice;
          const caption =
            choice.blockedBy === undefined
              ? record.members.map((member) => lookup.personName(member.personId)).join(', ')
              : blockText(choice.blockedBy, '');
          return {
            id: record.id,
            name: record.name,
            picture: <TablePicture seats={record.members} />,
            caption: archived(caption, record.archived),
            isWarn: false,
            isBlocked: choice.blockedBy !== undefined,
            isSame: false,
            isArchived: record.archived,
          };
        });
        break;
      case 'person-unknown':
        options = question.targets.map((choice): Option => {
          const { record } = choice;
          const tables = lookup.localTables(record.id);
          const caption =
            choice.blockedBy === undefined
              ? tables.length === 0
                ? t('daten.importieren.anKeinemTisch')
                : tables.map((group) => group.name).join(', ')
              : blockText(choice.blockedBy, lookup.personName(choice.takenBy ?? ''));
          return {
            id: record.id,
            name: record.name,
            picture: <Coin name={record.name} color={lookup.localColor(record.id)} />,
            caption: archived(caption, record.archived),
            isWarn: false,
            isBlocked: choice.blockedBy !== undefined,
            isSame: false,
            isArchived: record.archived,
          };
        });
        break;
      case 'group-changed':
      case 'match-changed':
      case 'match-duplicate':
      case 'person-changed':
        options = [];
    }
  }
  return options
    .map((option) => ({ ...option, isSame: isSameName(option.name, name) }))
    .sort(byOrder);
}

function SearchField({
  label,
  value,
  onValue,
}: {
  readonly label: string;
  readonly value: string;
  readonly onValue: (value: string) => void;
}): React.JSX.Element {
  return (
    <div className={styles.search}>
      <SearchIcon size={18} />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        autoComplete="off"
        value={value}
        onKeyDown={closeKeyboardOnEnter}
        onChange={(event) => {
          onValue(event.target.value);
        }}
      />
    </div>
  );
}

function searchLabel(item: ImportItem): string {
  if (item.kind === 'member') {
    return t('daten.importieren.suchePerson');
  }
  switch (item.question.kind) {
    case 'game-changed':
    case 'game-unknown':
      return t('daten.importieren.sucheSpiel');
    case 'group-unknown':
      return t('daten.importieren.sucheTisch');
    case 'group-changed':
    case 'match-changed':
    case 'match-duplicate':
    case 'person-changed':
    case 'person-unknown':
      return t('daten.importieren.suchePerson');
  }
}

function contextOf(item: ImportItem, lookup: ImportLookup): string {
  if (item.kind === 'member') {
    return item.question.imported.name;
  }
  const question = item.question;
  switch (question.kind) {
    case 'game-changed':
      // US-EI-04 AK-8: only the matches new here go to the other game.
      return `${scoringText(question.imported.scoring)}${t('daten.trenner')}${t('daten.importieren.nurNeuePartien')}`;
    case 'game-unknown':
      return scoringText(question.imported.scoring);
    case 'group-unknown':
      return t('daten.importieren.mit', {
        namen: question.imported.members
          .map((member) => lookup.personName(member.personId))
          .join(', '),
      });
    case 'person-unknown': {
      const tables = lookup.fileTables(question.imported.id);
      return tables.length === 0
        ? ''
        : t('daten.importieren.amTisch', { tische: tables.map((group) => group.name).join(', ') });
    }
    case 'group-changed':
    case 'match-changed':
    case 'match-duplicate':
    case 'person-changed':
      return '';
  }
}

/**
 * The choice of a record here for a card (S1 of I4-F): "Neu anlegen" and the same name first,
 * then the rest in one grid; the search filters by name. A blocked one says why (US-EI-04 AK-5).
 */
export function ChooseSheet({
  item,
  flow,
  lookup,
  newName,
  onChoose,
  onAsk,
  onNew,
  onNewTable,
  onSame,
  onClose,
}: {
  readonly item: ImportItem;
  readonly flow: FlowAnswers;
  readonly lookup: ImportLookup;
  /** The name "Neu anlegen" would get if the one of the file is taken, else `null`. */
  readonly newName: string | null;
  readonly onChoose: (id: string) => void;
  readonly onAsk: (sheet: ImportSheet) => void;
  readonly onNew: () => void;
  /** A person of "Wer ist wer?" can only be new at a new table. */
  readonly onNewTable: () => void;
  /** Back to the same game as mine (US-EI-04 AK-8); `null` where it does not apply. */
  readonly onSame: (() => void) | null;
  readonly onClose: () => void;
}): React.JSX.Element {
  const [query, setQuery] = useState('');
  const name = itemName(item, lookup);
  const title = t('daten.importieren.zuordnen', { name });
  const chosen = chosenId(item, flow);
  const decision = item.kind === 'question' ? item.question.answer : undefined;
  const isCreating = decision?.kind === 'create';
  const needle = query.trim().toLocaleLowerCase('de');
  const options = optionsOf(item, flow, lookup).filter(
    (option) => needle === '' || option.name.toLocaleLowerCase('de').includes(needle),
  );
  const context = contextOf(item, lookup);
  const isPerson = item.kind === 'member' || item.question.kind === 'person-unknown';
  return (
    <BottomSheet label={title} title={title} onClose={onClose}>
      {context !== '' && <p className={styles.context}>{context}</p>}
      <SearchField label={searchLabel(item)} value={query} onValue={setQuery} />
      <ul className={styles.grid}>
        {item.kind === 'question' && (
          <li>
            <PressableButton
              type="button"
              look="card"
              aria-pressed={isCreating}
              className={cx(styles.card, styles.newCard, isCreating && styles.chosen)}
              onClick={onNew}
            >
              {isCreating && <ChosenMark />}
              <span className={styles.newPlus} aria-hidden="true">
                <PlusIcon size={26} />
              </span>
              <span className={styles.cardName}>{t('daten.importieren.neuAnlegen')}</span>
              {(isCreating || newName !== null) && (
                <span className={styles.caption}>
                  {t('daten.importieren.neuAls', {
                    name: decision?.kind === 'create' ? decision.name : (newName ?? ''),
                  })}
                </span>
              )}
            </PressableButton>
          </li>
        )}
        {options.map((option) => (
          <li key={option.id}>
            <PressableButton
              type="button"
              look="card"
              aria-pressed={chosen === option.id}
              disabled={option.isBlocked}
              className={cx(styles.card, chosen === option.id && styles.chosen)}
              onClick={() => {
                if (option.ask === undefined) {
                  onChoose(option.id);
                } else {
                  onAsk(option.ask);
                }
              }}
            >
              {option.isSame && (
                <span className={styles.same}>{t('daten.importieren.gleicherName')}</span>
              )}
              {chosen === option.id && <ChosenMark />}
              <span className={cx(styles.picture, isPerson && styles.personPicture)}>
                {option.picture}
              </span>
              <span className={styles.cardName}>{option.name}</span>
              <span className={cx(styles.caption, option.isWarn && styles.warn)}>
                {option.caption}
              </span>
            </PressableButton>
          </li>
        ))}
      </ul>
      {needle !== '' && options.length === 0 && (
        <p className={styles.context}>{t('daten.importieren.nichtsGefunden')}</p>
      )}
      {onSame !== null && item.kind === 'question' && item.question.kind === 'game-changed' && (
        <p className={styles.newTable}>
          <span>{t('daten.importieren.dochDasselbe')}</span>
          <PressableButton type="button" className={styles.textButton} onClick={onSame}>
            {t('daten.importieren.wieDeins', { name: item.question.local.name })}
          </PressableButton>
        </p>
      )}
      {item.kind === 'member' && (
        <p className={styles.newTable}>
          <span>{t('daten.importieren.neuePersonFrage')}</span>
          <PressableButton type="button" className={styles.textButton} onClick={onNewTable}>
            {t('daten.importieren.tischNeuAnlegen')}
          </PressableButton>
        </p>
      )}
    </BottomSheet>
  );
}

function ChosenMark(): React.JSX.Element {
  return (
    <span className={styles.check} aria-hidden="true">
      <CheckIcon size={14} />
    </span>
  );
}

/**
 * Which of my matches a match of the file is, or none (P3 of I4-F, US-EI-04 AK-2): each of my
 * matches only once (E-87); the best fitting one is marked, nothing is preset.
 */
export function MatchSheet({
  question,
  lookup,
  onSkip,
  onBoth,
  onClose,
}: {
  readonly question: DuplicateQuestion;
  readonly lookup: ImportLookup;
  readonly onSkip: (id: string) => void;
  readonly onBoth: () => void;
  readonly onClose: () => void;
}): React.JSX.Element {
  const [query, setQuery] = useState('');
  const match = question.imported;
  // M1 of round 7 (PO 09.12.2026): the sheet asks like the card; the match of the file below.
  const title = t('daten.importieren.dieselbeBeiDir');
  const name = t('daten.importieren.partieUm', {
    spiel: lookup.gameName(match.gameId),
    zeit: match.time ?? t('daten.importieren.ohneUhrzeit'),
  });
  const label = `${name}: ${title}`;
  const best = suggestedDuplicate(question);
  const decision = question.answer;
  const mine = (time: string | undefined): string =>
    time === undefined
      ? t('daten.importieren.deineOhneZeit')
      : t('daten.importieren.deineVon', { zeit: time });
  const ofFile = (time: string | undefined): string =>
    time === undefined
      ? t('daten.importieren.partieOhneZeit')
      : t('daten.importieren.partieVon', { zeit: time });
  const needle = query.trim().toLocaleLowerCase('de');
  // By day and time, those without a time last on their day.
  const momentOf = (each: Match): string => `${each.date} ${each.time ?? '99'}`;
  const rows = question.local
    .toSorted((a, b) => momentOf(a.record).localeCompare(momentOf(b.record)))
    .map((choice) => {
      const hint = keptParts(duplicateHint(match, choice.record), lookup.day(choice.record.date));
      return {
        choice,
        title: mine(choice.record.time),
        hint,
        hintLine: hint.map((part) => part.text).join(t('daten.trenner')),
      };
    })
    .filter(
      (row) =>
        needle === '' || `${row.title} ${row.hintLine}`.toLocaleLowerCase('de').includes(needle),
    );
  const takenText = (takenBy: string | undefined): string => {
    const other = lookup.chosen.matches.find((each) => each.id === takenBy);
    return t('daten.importieren.gesperrt.partieVergeben', { partie: ofFile(other?.time) });
  };
  return (
    <BottomSheet label={label} title={title} onClose={onClose}>
      <p className={styles.context}>
        {name}
        {t('daten.trenner')}
        {t('daten.importieren.tagTisch', {
          tag: lookup.day(match.date),
          tisch: lookup.tableName(match.groupId),
        })}
      </p>
      <SearchField label={t('daten.importieren.suchePartie')} value={query} onValue={setQuery} />
      <div className={editor.group} role="radiogroup" aria-label={label}>
        <PressableButton
          type="button"
          role="radio"
          aria-checked={decision?.kind === 'both'}
          className={editor.radioRow}
          onClick={onBoth}
        >
          <span className={editor.radio} aria-hidden="true" />
          <span className={styles.plusRound} aria-hidden="true">
            <PlusIcon size={18} />
          </span>
          <span className={editor.text}>
            {t('daten.importieren.neinNeuePartie')}
            <span className={editor.sub}>{t('daten.importieren.kommtDazu')}</span>
          </span>
        </PressableButton>
        {rows.map(({ choice, title: rowTitle, hint }) => (
          <PressableButton
            key={choice.record.id}
            type="button"
            role="radio"
            aria-checked={decision?.kind === 'skip' && decision.with === choice.record.id}
            disabled={choice.blockedBy !== undefined}
            className={cx(
              editor.radioRow,
              decision === undefined && best?.id === choice.record.id && styles.best,
            )}
            onClick={() => {
              onSkip(choice.record.id);
            }}
          >
            <span className={editor.radio} aria-hidden="true" />
            <span className={editor.text}>
              {rowTitle}
              <span className={editor.sub}>
                {choice.blockedBy === undefined ? <Hint parts={hint} /> : takenText(choice.takenBy)}
              </span>
              {/* PO 08.12.2026 (H5): the frame of a suggestion says it to the eye, nothing moves. */}
              {decision === undefined && best?.id === choice.record.id && (
                <span className={styles.hidden}>
                  {t('daten.trenner')}
                  {t('daten.importieren.passtAmBesten')}
                </span>
              )}
            </span>
            <WinnerStack match={choice.record} lookup={lookup} />
          </PressableButton>
        ))}
      </div>
      {needle !== '' && rows.length === 0 && (
        <p className={styles.context}>{t('daten.importieren.nichtsGefunden')}</p>
      )}
    </BottomSheet>
  );
}

const NEW_WORDS = {
  'person-unknown': ['daten.importieren.neuePerson', 'daten.importieren.personAnlegen'],
  'game-changed': ['daten.importieren.neuesSpiel', 'daten.importieren.spielAnlegen'],
  'game-unknown': ['daten.importieren.neuesSpiel', 'daten.importieren.spielAnlegen'],
  'group-unknown': ['daten.importieren.neuerTisch', 'daten.importieren.tischAnlegen'],
} as const;

/**
 * The name of something new (N1 of I4-F): the name of the file or a free one proposed, checked
 * while typing (E-31); the button only looks disabled while the name is not allowed.
 */
export function NameSheet({
  kind,
  item,
  lookup,
  proposed,
  isNameTaken,
  problemOf,
  onCreate,
  onClose,
}: {
  readonly kind: keyof typeof NEW_WORDS;
  readonly item: ImportItem;
  readonly lookup: ImportLookup;
  readonly proposed: string;
  readonly isNameTaken: boolean;
  readonly problemOf: (name: string) => 'name-empty' | 'name-taken' | undefined;
  readonly onCreate: (name: string) => void;
  readonly onClose: () => void;
}): React.JSX.Element {
  const [value, setValue] = useState(proposed);
  const formRef = useRef<HTMLFormElement>(null);
  const inputId = useId();
  const isReduced = useReducedMotion() === true;
  const [titleKey, buttonKey] = NEW_WORDS[kind];
  const title = t(titleKey);
  const problem = problemOf(value);
  const fileName = itemName(item, lookup);
  const context = contextOf(item, lookup);
  function handleSubmit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (problem === undefined) {
      onCreate(value.trim());
      return;
    }
    nudgeMissing(formRef.current, isReduced);
  }
  return (
    <BottomSheet label={title} title={title} onClose={onClose}>
      {context !== '' && <p className={styles.context}>{context}</p>}
      <form ref={formRef} className={styles.form} onSubmit={handleSubmit}>
        <label className={editor.label} htmlFor={inputId}>
          {t('daten.importieren.name')}
        </label>
        <input
          id={inputId}
          className={cx(editor.field, problem !== undefined && editor.bad)}
          type="text"
          autoComplete="off"
          data-need={problem === undefined ? undefined : ''}
          value={value}
          onKeyDown={closeKeyboardOnEnter}
          onChange={(event) => {
            setValue(event.target.value);
          }}
        />
        {problem !== undefined && (
          <p className={editor.error}>
            {t(
              problem === 'name-taken'
                ? 'daten.importieren.nameVergeben'
                : 'daten.importieren.nameFehlt',
            )}
          </p>
        )}
        {isNameTaken && (
          <p className={styles.context}>{t('daten.importieren.gibtEsSchon', { name: fileName })}</p>
        )}
        <div className={styles.buttons}>
          <PressableButton
            type="submit"
            className={cx(styles.primary, problem !== undefined && styles.looksOff)}
            aria-disabled={problem !== undefined}
          >
            {t(buttonKey)}
          </PressableButton>
          <PressableButton type="button" className={styles.textButton} onClick={onClose}>
            {t('daten.importieren.abbrechen')}
          </PressableButton>
        </div>
      </form>
    </BottomSheet>
  );
}

function Line({
  isWarn = false,
  children,
}: {
  readonly isWarn?: boolean;
  readonly children: string;
}): React.JSX.Element {
  return (
    <p className={styles.line}>
      {isWarn && <WarningIcon size={18} />}
      <span>{children}</span>
    </p>
  );
}

/**
 * E1 of I4-F: assigning a game of the file with points to my game without points changes my game;
 * the sheet says how before (E-84).
 */
export function AdoptSheet({
  target,
  mine,
  theirs,
  onAdopt,
  onNew,
  onClose,
}: {
  readonly target: GameChoice;
  /** My matches of the game. */
  readonly mine: number;
  /** Matches of the file of the imported game. */
  readonly theirs: number;
  readonly onAdopt: () => void;
  readonly onNew: () => void;
  readonly onClose: () => void;
}): React.JSX.Element {
  const title = t('daten.importieren.aendertSich', { name: target.record.name });
  const partien = (count: number): string =>
    count === 1 ? t('daten.anzahl.partie') : t('daten.anzahl.partien', { anzahl: count });
  return (
    <BottomSheet label={title} title={title} onClose={onClose}>
      <Line isWarn>
        {t('daten.importieren.punkteAb', { wertung: scoringText(target.adoptable) })}
      </Line>
      <Line>
        {mine === 0
          ? t('daten.importieren.nochKeinePartien')
          : mine === 1
            ? t('daten.importieren.deinePartie')
            : t('daten.importieren.deinePartien', { partien: partien(mine) })}
      </Line>
      <Line>{t('daten.importieren.dateiPartien', { partien: partien(theirs) })}</Line>
      <div className={styles.buttons}>
        <PressableButton type="button" className={styles.primary} onClick={onAdopt}>
          {t('daten.importieren.punkteEinschalten')}
        </PressableButton>
        <PressableButton type="button" className={styles.secondary} onClick={onNew}>
          {t('daten.importieren.lieberNeu')}
        </PressableButton>
        <PressableButton type="button" className={styles.textButton} onClick={onClose}>
          {t('daten.importieren.abbrechen')}
        </PressableButton>
      </div>
    </BottomSheet>
  );
}

// The parts of a hint in one line; different points in the warning colour.
function Hint({ parts }: { readonly parts: readonly HintPart[] }): React.JSX.Element {
  return (
    <>
      {parts.map((part, index) => (
        <span key={part.text}>
          {index > 0 && t('daten.trenner')}
          <span className={cx(part.isWarn && styles.warn)}>{part.text}</span>
        </span>
      ))}
    </>
  );
}

// F1 of round 6 (PO 08.12.2026): Catan colours as coins with names, in the same order on both
// sides; the colour word is read aloud.
function SeatList({ seats }: { readonly seats: readonly ColorSeat[] }): React.JSX.Element {
  return (
    <span className={styles.seats}>
      {seats.map((seat) => (
        <span key={seat.id} className={styles.seat}>
          <CatanCoin name={seat.name} color={seat.color} className={styles.seatCoin} />
          {seat.name}
          <span className={styles.hidden}>
            {t('daten.importieren.werte.farbeWort', { farbe: t(`farben.${seat.color}`) })}
          </span>
        </span>
      ))}
    </span>
  );
}

/**
 * K2 of I4-F: both versions of a changed record whole (US-EI-04 AK-1); the card cuts a value after
 * two lines, e.g. a long note or the points of twelve persons. Only to read, so it closes like the
 * explanation of the statistics: grip, swipe or tap beside it.
 */
export function CompareSheet({
  name,
  fields,
  onClose,
}: {
  readonly name: string;
  readonly fields: readonly ComparedField[];
  readonly onClose: () => void;
}): React.JSX.Element {
  const side = (title: string, isMine: boolean): React.JSX.Element => (
    <section className={styles.compareSide}>
      <h3 className={styles.compareHead}>{title}</h3>
      <dl className={styles.compareFields}>
        {fields.map((field) => {
          const seats = isMine ? field.seats?.mine : field.seats?.theirs;
          return (
            <div key={field.label}>
              <dt>{field.label}</dt>
              <dd>
                {seats === undefined || seats.length === 0 ? (
                  isMine ? (
                    field.mine
                  ) : (
                    field.theirs
                  )
                ) : (
                  <SeatList seats={seats} />
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
  return (
    <BottomSheet
      label={t('daten.importieren.vergleichenVon', { name })}
      title={name}
      onClose={onClose}
    >
      {side(t('daten.importieren.vergleichBeiDir'), true)}
      {side(t('daten.importieren.vergleichDatei'), false)}
    </BottomSheet>
  );
}

/**
 * E-82 with E1 of I4-F: taking the points of the file for my own game changes it, so the sheet
 * says how before, like assigning a game with points to mine without (PO 08.12.2026).
 */
export function ScoringSheet({
  name,
  scoring,
  hasHadScoring,
  mine,
  redetermines,
  onTake,
  onClose,
}: {
  /** My game's name. */
  readonly name: string;
  /** The rule of the file. */
  readonly scoring: ScoringDirection | undefined;
  /** Whether my game counted points before. */
  readonly hasHadScoring: boolean;
  /** My matches of the game. */
  readonly mine: number;
  /** My matches whose winners and places follow the new rule. */
  readonly redetermines: number;
  readonly onTake: () => void;
  readonly onClose: () => void;
}): React.JSX.Element {
  const title = t('daten.importieren.aendertSich', { name });
  const partien = (count: number): string =>
    count === 1 ? t('daten.anzahl.partie') : t('daten.anzahl.partien', { anzahl: count });
  let effect: string | null = null;
  if (redetermines > 0) {
    effect = t('daten.importieren.siegerNeuBestimmt', { partien: partien(redetermines) });
  } else if (!hasHadScoring) {
    effect =
      mine === 0
        ? t('daten.importieren.nochKeinePartien')
        : mine === 1
          ? t('daten.importieren.deinePartie')
          : t('daten.importieren.deinePartien', { partien: partien(mine) });
  }
  return (
    <BottomSheet label={title} title={title} onClose={onClose}>
      <Line isWarn>
        {scoring === undefined
          ? t('daten.importieren.keinePunkteAb')
          : t('daten.importieren.punkteAb', { wertung: scoringText(scoring) })}
      </Line>
      {effect !== null && <Line>{effect}</Line>}
      <div className={styles.buttons}>
        <PressableButton type="button" className={styles.primary} onClick={onTake}>
          {t('daten.importieren.punkteUebernehmen')}
        </PressableButton>
        <PressableButton type="button" className={styles.textButton} onClick={onClose}>
          {t('daten.importieren.abbrechen')}
        </PressableButton>
      </div>
    </BottomSheet>
  );
}

/**
 * E1 of I4-F: a member given to another person of the same table swaps; the sheet asks first.
 */
export function SwapSheet({
  person,
  to,
  holder,
  before,
  lookup,
  onSwap,
  onClose,
}: {
  readonly person: string;
  readonly to: string;
  readonly holder: string;
  /** Who the person was before, if anyone. */
  readonly before: string | undefined;
  readonly lookup: ImportLookup;
  readonly onSwap: () => void;
  readonly onClose: () => void;
}): React.JSX.Element {
  const title = t('daten.importieren.tauschenFrage');
  const ziel = lookup.personName(to);
  const name = lookup.personName(holder);
  const personName = lookup.personName(person);
  return (
    <BottomSheet label={title} title={title} onClose={onClose}>
      <Line>{t('daten.importieren.schonGewaehlt', { ziel, name })}</Line>
      <Line>
        {before === undefined
          ? t('daten.importieren.danachOffen', { person: personName, ziel, name })
          : t('daten.importieren.danach', {
              person: personName,
              ziel,
              name,
              vorher: lookup.personName(before),
            })}
      </Line>
      <div className={styles.buttons}>
        <PressableButton type="button" className={styles.primary} onClick={onSwap}>
          {t('daten.importieren.tauschen')}
        </PressableButton>
        <PressableButton type="button" className={styles.textButton} onClick={onClose}>
          {t('daten.importieren.abbrechen')}
        </PressableButton>
      </div>
    </BottomSheet>
  );
}
