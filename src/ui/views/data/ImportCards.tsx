import { AnimatePresence, m } from 'motion/react';
import { useRef, type ReactNode } from 'react';
import {
  duplicateHint,
  type ImportQuestion,
  type SettingChoice,
  type SettledRecord,
} from '@/core/exchange';
import type { GroupColorKey, Match } from '@/core/model';
import { t } from '@/i18n/t';
import { GlideMarker } from '@/ui/components/GlideMarker';
import { MiniTable, type MiniSeat } from '@/ui/components/MiniTable';
import {
  ChevronDownIcon,
  CheckIcon,
  PlusIcon,
  TrophyIcon,
  WarningIcon,
} from '@/ui/components/Icons';
import { PressableButton } from '@/ui/components/Pressable';
import { cx } from '@/ui/components/classNames';
import { useIsClamped } from '@/ui/components/useIsClamped';
import { firstLetter } from '@/ui/components/firstLetter';
import { Initial } from '@/ui/components/Initial';
import { GameSymbol } from '@/ui/views/games/GameSymbol';
import {
  chosenId,
  chosenSetting,
  chosenTable,
  isItemDone,
  proposalId,
  proposalOf,
  settledStep,
  type FlowAnswers,
  type GameChangedQuestion,
  type ImportItem,
  type Proposal,
} from './importFlow';
import type { ImportLookup } from './importLookup';
import {
  blockText,
  type ColorSeat,
  differencesText,
  groupValuesText,
  keptParts,
  type HintPart,
  matchValueParts,
  matchValuesText,
  openerSide,
  scoringText,
} from './importTexts';
import styles from './ImportCards.module.css';

const COINS_SHOWN = 5;
// As big as the symbol of a game on a card and the other pictures in a row of an answer.
const BIG_TABLE = 44;
const SMALL_TABLE = 28;
const POP = { type: 'spring', stiffness: 520, damping: 26 } as const;
const FADE = { duration: 0.18, ease: 'easeOut' } as const;

/** What the cards do when tapped; the page holds the answers. */
export type CardActions = {
  /** The suggestion was tapped. */
  readonly onPropose: (item: ImportItem, proposal: Proposal) => void;
  /** "Andere …", "Wählen …" or the other answer was tapped: the choice opens. */
  readonly onChoose: (item: ImportItem) => void;
  /** K2: mine or the file's record. */
  readonly onKeepOrTake: (question: ImportQuestion, choice: SettingChoice) => void;
  /** K2 of a game: mine or the file's value of one setting (E-82). */
  readonly onSetting: (
    question: GameChangedQuestion,
    setting: GameChangedQuestion['differences'][number],
    choice: SettingChoice,
  ) => void;
  /** K2: "Vergleichen" opens both versions whole. */
  readonly onCompare: (question: ImportQuestion) => void;
};

/**
 * A coin with the initial of a person in the colour of a table (like the winners of a result).
 */
export function Coin({
  name,
  color,
  className,
}: {
  readonly name: string;
  readonly color: GroupColorKey | undefined;
  readonly className?: string | undefined;
}): React.JSX.Element {
  return (
    <span
      className={cx(styles.coin, color === undefined && styles.coinNone, className)}
      style={color === undefined ? undefined : { background: `var(--color-group-${color})` }}
      aria-hidden="true"
    >
      <Initial name={name === '' ? '?' : name} />
    </span>
  );
}

/** A table as everywhere in the app: round, with its seats in their colours (design I1-E). */
export function TablePicture({
  seats,
  isSmall = false,
}: {
  readonly seats: readonly MiniSeat[];
  readonly isSmall?: boolean;
}): React.JSX.Element {
  return <MiniTable seats={seats} diameter={isSmall ? SMALL_TABLE : BIG_TABLE} />;
}

function Coins({
  ids,
  nameOf,
  colorOf,
}: {
  readonly ids: readonly string[];
  readonly nameOf: (id: string) => string;
  readonly colorOf: (id: string) => GroupColorKey | undefined;
}): React.JSX.Element {
  return (
    <span className={styles.stack} aria-hidden="true">
      {ids.slice(0, COINS_SHOWN).map((id) => (
        <Coin key={id} name={nameOf(id)} color={colorOf(id)} />
      ))}
      {ids.length > COINS_SHOWN && (
        <span className={styles.coinsMore}>
          {t('ergebnisse.mehr', { anzahl: ids.length - COINS_SHOWN })}
        </span>
      )}
    </span>
  );
}

/**
 * The winners of a match as coins with the trophy, like on the results.
 */
export function WinnerStack({
  match,
  lookup,
}: {
  readonly match: Match;
  readonly lookup: ImportLookup;
}): React.JSX.Element {
  return (
    <span className={styles.winners} aria-hidden="true">
      {match.winnerIds.slice(0, COINS_SHOWN).map((id) => (
        <Coin
          key={id}
          name={lookup.personName(id)}
          color={lookup.localColor(id) ?? lookup.fileColor(id)}
        />
      ))}
      <span className={styles.badge}>
        <TrophyIcon size={11} />
      </span>
    </span>
  );
}

/** One answer in the row of a card. */
type Slot = {
  readonly name: string;
  readonly sub: string;
  readonly picture: ReactNode;
  readonly isWarn?: boolean;
  /** The sub in parts, a warning part stands out (P3, PO 08.12.2026); replaces `sub` if given. */
  readonly subParts?: readonly HintPart[];
};

function RadioDot({ isOn }: { readonly isOn: boolean }): React.JSX.Element {
  return (
    <span className={cx(styles.dot, isOn && styles.dotOn)} aria-hidden="true">
      <m.span
        className={styles.dotFill}
        initial={false}
        animate={{ scale: isOn ? 1 : 0 }}
        transition={POP}
      />
    </span>
  );
}

// K1 of round 6 (PO 08.12.2026): Catan colours in a card as small coins without names; the
// order is the same in both answers, so a swap shows at a glance.
function SeatCoins({ seats }: { readonly seats: readonly ColorSeat[] }): React.JSX.Element {
  return (
    <span className={styles.seatCoins}>
      {seats.map((seat) => (
        // A picture, not a box with a letter: Safari counted the line of the letter towards the
        // two lines of the clamp and cut the values off (PO 09.12.2026, iPad).
        <svg key={seat.id} className={styles.seatCoin} viewBox="0 0 20 20" aria-hidden="true">
          <circle
            cx="10"
            cy="10"
            r="9.2"
            className={styles.seatDisc}
            style={{ fill: `var(--color-catan-${seat.color})` }}
          />
          <text x="10" y="10" className={styles.seatLetter}>
            {firstLetter(seat.name)}
          </text>
        </svg>
      ))}
    </span>
  );
}

// Texts of a comparison are cut after two lines; "Vergleichen" then shows them whole.
function SlotText({
  slot,
  isClamped = false,
}: {
  readonly slot: Slot;
  readonly isClamped?: boolean;
}): React.JSX.Element {
  return (
    <span className={styles.slotText}>
      {isClamped ? (
        <span className={styles.clamp} data-clamp>
          {slot.name}
        </span>
      ) : (
        slot.name
      )}
      {slot.sub !== '' && (
        <small
          className={cx(slot.isWarn === true && styles.warn, isClamped && styles.clamp)}
          data-clamp={isClamped ? true : undefined}
        >
          {slot.subParts === undefined
            ? slot.sub
            : slot.subParts.map((part, index) => (
                <span key={part.text}>
                  {index > 0 && t('daten.trenner')}
                  <span className={cx(part.isWarn && styles.warnPart)}>{part.text}</span>
                  {part.seats !== undefined && <SeatCoins seats={part.seats} />}
                </span>
              ))}
        </small>
      )}
    </span>
  );
}

/**
 * The answer of a card in one row (A4 of I4-F): the suggestion at the left, "Andere …" or the
 * other answer at the right; without a suggestion "Wählen …" over the whole width. The marker
 * glides to the chosen answer like every choice of the app.
 */
function AnswerRow({
  label,
  proposal,
  isProposalChosen,
  other,
  emptyText,
  isAgain,
  onProposal,
  onOther,
}: {
  readonly label: string;
  readonly proposal: Slot | null;
  readonly isProposalChosen: boolean;
  /** The answer if it is not the suggestion: someone else or new. */
  readonly other: Slot | null;
  readonly emptyText: string;
  readonly isAgain: boolean;
  readonly onProposal: () => void;
  readonly onOther: () => void;
}): React.JSX.Element {
  const again = isAgain && (
    <m.span
      className={styles.again}
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={FADE}
    >
      {t('daten.importieren.neuGefragt')}
    </m.span>
  );
  const otherSlot =
    other === null ? null : (
      <PressableButton
        type="button"
        role="radio"
        aria-checked="true"
        aria-label={t('daten.importieren.wahlAendern', { name: label, wahl: other.name })}
        className={cx(styles.slot, styles.on, proposal === null ? styles.whole : styles.other)}
        onClick={onOther}
      >
        <RadioDot isOn />
        {other.picture}
        <SlotText slot={other} />
      </PressableButton>
    );
  if (proposal === null) {
    return (
      <>
        {again}
        <div className={styles.row} role="radiogroup" aria-label={label}>
          <GlideMarker at={other === null ? null : 'other'} className={styles.marker} />
          {otherSlot ?? (
            <PressableButton
              type="button"
              aria-label={t('daten.importieren.wahl', { name: label, wahl: emptyText })}
              className={cx(styles.slot, styles.whole, styles.empty)}
              onClick={onOther}
            >
              <span className={styles.slotText}>{emptyText}</span>
            </PressableButton>
          )}
        </div>
      </>
    );
  }
  const chosen = isProposalChosen ? 'proposal' : other === null ? null : 'other';
  return (
    <>
      {again}
      <div className={styles.row} role="radiogroup" aria-label={label}>
        <GlideMarker at={chosen} className={styles.marker} />
        <PressableButton
          type="button"
          role="radio"
          aria-checked={isProposalChosen}
          aria-label={t('daten.importieren.wahl', { name: label, wahl: proposal.name })}
          className={cx(
            styles.slot,
            styles.first,
            isProposalChosen && styles.on,
            chosen === null && styles.offer,
          )}
          onClick={isProposalChosen ? undefined : onProposal}
        >
          <RadioDot isOn={isProposalChosen} />
          {proposal.picture}
          <SlotText slot={proposal} />
        </PressableButton>
        {otherSlot ?? (
          <PressableButton
            type="button"
            aria-label={t('daten.importieren.wahl', {
              name: label,
              wahl: t('daten.importieren.andere'),
            })}
            className={cx(styles.slot, styles.other, styles.more)}
            onClick={onOther}
          >
            <span className={styles.slotText}>{t('daten.importieren.andere')}</span>
          </PressableButton>
        )}
      </div>
    </>
  );
}

/**
 * A row with two fixed answers, mine and the file's (K2, US-EI-04 AK-1). Unanswered, both invite
 * with the dashed frame; with a suggestion only it does, the other one looks like "Andere …" next
 * to a suggestion (PO 08.12.2026, H5 of round 6).
 */
function TwoWayRow({
  label,
  keep,
  take,
  chosen,
  suggested,
  suggestedWhy = '',
  isKeepBlocked,
  isTakeBlocked,
  onChoose,
}: {
  readonly label: string;
  readonly keep: Slot;
  readonly take: Slot;
  readonly chosen: SettingChoice | undefined;
  /** The answer drawn like a suggestion; it chooses nothing (Specification 3.9 rule 3). */
  readonly suggested?: SettingChoice | null;
  /** Why, for screen readers; the frame alone says it to the eye. */
  readonly suggestedWhy?: string;
  readonly isKeepBlocked: boolean;
  readonly isTakeBlocked: boolean;
  readonly onChoose: (choice: SettingChoice) => void;
}): React.JSX.Element {
  const isInviting = (choice: SettingChoice): boolean =>
    suggested === undefined || suggested === null || suggested === choice;
  const option = (choice: SettingChoice, slot: Slot, isBlocked: boolean): React.JSX.Element => (
    <PressableButton
      type="button"
      role="radio"
      aria-checked={chosen === choice}
      aria-label={
        t('daten.importieren.wahl', { name: label, wahl: slot.name }) +
        (suggested === choice && suggestedWhy !== '' ? t('daten.trenner') + suggestedWhy : '')
      }
      disabled={isBlocked}
      className={cx(
        styles.slot,
        styles.half,
        chosen === choice && styles.on,
        chosen === undefined && !isBlocked && isInviting(choice) && styles.offer,
      )}
      onClick={() => {
        onChoose(choice);
      }}
    >
      <RadioDot isOn={chosen === choice} />
      <SlotText slot={slot} isClamped />
    </PressableButton>
  );
  return (
    <div className={styles.row} role="radiogroup" aria-label={label}>
      <GlideMarker at={chosen ?? null} className={styles.marker} />
      {option('keep', keep, isKeepBlocked)}
      {option('take', take, isTakeBlocked)}
    </div>
  );
}

function DoneMark({ isDone }: { readonly isDone: boolean }): React.JSX.Element {
  return (
    <AnimatePresence initial={false}>
      {isDone && (
        <m.span
          key="done"
          className={styles.doneMark}
          aria-hidden="true"
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.4, opacity: 0 }}
          transition={POP}
        >
          <CheckIcon size={14} />
        </m.span>
      )}
    </AnimatePresence>
  );
}

function Down(): React.JSX.Element {
  return (
    <span className={styles.down} aria-hidden="true">
      <ChevronDownIcon size={16} />
    </span>
  );
}

type CardProps = {
  readonly item: ImportItem;
  readonly flow: FlowAnswers;
  readonly lookup: ImportLookup;
  readonly actions: CardActions;
};

/** The name of a card, also its label for screen readers. */
export function itemName(item: ImportItem, lookup: ImportLookup): string {
  if (item.kind === 'member') {
    return item.member.person.name;
  }
  const question = item.question;
  switch (question.kind) {
    case 'match-changed':
    case 'match-duplicate':
      return t('daten.importieren.partieUm', {
        spiel: lookup.gameName(question.imported.gameId),
        zeit: question.imported.time ?? t('daten.importieren.ohneUhrzeit'),
      });
    case 'game-changed':
    case 'game-unknown':
    case 'group-changed':
    case 'group-unknown':
    case 'person-changed':
    case 'person-unknown':
      return question.imported.name;
  }
}

// M1 of round 7 (PO 09.12.2026): an answer of a match card is always one of mine.
function mineLabel(match: Match): string {
  return match.time === undefined
    ? t('daten.importieren.deineOhneZeit')
    : t('daten.importieren.deineVon', { zeit: match.time });
}

// The suggestion of a card as an answer in its row.
function proposalSlot(item: ImportItem, proposal: Proposal, lookup: ImportLookup): Slot {
  const same = t('daten.importieren.gleicherName');
  switch (proposal.kind) {
    case 'game': {
      const isAdopting = proposal.target.blockedBy !== undefined;
      return {
        name: proposal.target.record.name,
        sub: isAdopting ? t('daten.importieren.ohnePunkteBisher') : same,
        isWarn: isAdopting,
        picture: (
          <GameSymbol
            gameId={proposal.target.record.id}
            name={proposal.target.record.name}
            size={32}
          />
        ),
      };
    }
    case 'table':
      return {
        name: proposal.target.record.name,
        sub: same,
        picture: <TablePicture seats={proposal.target.record.members} isSmall />,
      };
    case 'person':
      return {
        name: proposal.target.record.name,
        sub: same,
        picture: (
          <Coin
            name={proposal.target.record.name}
            color={lookup.localColor(proposal.target.record.id)}
          />
        ),
      };
    case 'member': {
      const name = lookup.personName(proposal.localId);
      const color =
        item.kind === 'member'
          ? item.target.record.members.find((member) => member.personId === proposal.localId)
              ?.groupColor
          : undefined;
      return { name, sub: same, picture: <Coin name={name} color={color} /> };
    }
    case 'match': {
      if (item.kind !== 'question' || item.question.kind !== 'match-duplicate') {
        return { name: mineLabel(proposal.match), sub: '', picture: null };
      }
      const parts = keptParts(
        duplicateHint(item.question.imported, proposal.match),
        lookup.day(proposal.match.date),
      );
      return {
        name: mineLabel(proposal.match),
        sub: parts.map((part) => part.text).join(t('daten.trenner')),
        subParts: parts,
        picture: null,
      };
    }
  }
}

// The answer of a card if it is not the suggestion: another record, new, or a new match.
function otherSlot(
  item: ImportItem,
  flow: FlowAnswers,
  lookup: ImportLookup,
  proposed: string | undefined,
): Slot | null {
  const change = t('daten.importieren.aendern');
  if (item.kind === 'member') {
    if (item.chosen === undefined || item.chosen === proposed) {
      return null;
    }
    const name = lookup.personName(item.chosen);
    const color = item.target.record.members.find(
      (member) => member.personId === item.chosen,
    )?.groupColor;
    return { name, sub: change, picture: <Coin name={name} color={color} /> };
  }
  const question = item.question;
  const decision = question.answer;
  if (decision?.kind === 'create') {
    return {
      name: decision.name,
      sub: t('daten.importieren.neuAendern'),
      picture: <PlusPicture />,
    };
  }
  if (decision?.kind === 'both') {
    return {
      name: t('daten.importieren.neuePartie'),
      sub: t('daten.importieren.kommtDazuAendern'),
      picture: <PlusPicture />,
    };
  }
  const id = chosenId(item, flow);
  if (id === undefined || id === proposed) {
    return null;
  }
  switch (question.kind) {
    case 'game-changed':
    case 'game-unknown': {
      const target = question.targets.find((choice) => choice.record.id === id);
      return target === undefined
        ? null
        : {
            name: target.record.name,
            sub: change,
            picture: <GameSymbol gameId={target.record.id} name={target.record.name} size={32} />,
          };
    }
    case 'group-unknown': {
      const target = chosenTable(flow, question);
      return target === undefined
        ? null
        : {
            name: target.record.name,
            sub: change,
            picture: <TablePicture seats={target.record.members} isSmall />,
          };
    }
    case 'person-unknown': {
      const name = lookup.personName(id);
      return { name, sub: change, picture: <Coin name={name} color={lookup.localColor(id)} /> };
    }
    case 'match-duplicate': {
      const mine = question.local.find((choice) => choice.record.id === id)?.record;
      if (mine === undefined) {
        return null;
      }
      const sub = t('daten.importieren.deineBleibtAendern');
      // PO 09.12.2026: another day stays marked once chosen.
      const day =
        mine.date === question.imported.date ? [] : [{ text: lookup.day(mine.date), isWarn: true }];
      const parts = [...day, { text: sub, isWarn: false }];
      return {
        name: mineLabel(mine),
        sub: parts.map((part) => part.text).join(t('daten.trenner')),
        subParts: parts,
        picture: null,
      };
    }
    case 'group-changed':
    case 'match-changed':
    case 'person-changed':
      return null;
  }
}

function PlusPicture(): React.JSX.Element {
  return (
    <span className={styles.plus} aria-hidden="true">
      <PlusIcon size={14} />
    </span>
  );
}

// E1: what an answer changes at my data, shown on the card once chosen.
function ChangeNote({ item }: { readonly item: ImportItem }): React.JSX.Element | null {
  if (item.kind !== 'question' || item.question.kind !== 'game-unknown') {
    return null;
  }
  const decision = item.question.answer;
  if (decision?.kind !== 'map' || decision.adoptScoring !== true) {
    return null;
  }
  const target = item.question.targets.find((choice) => choice.record.id === decision.to);
  if (target?.adoptable === undefined) {
    return null;
  }
  return (
    <m.p
      className={styles.change}
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      transition={FADE}
    >
      <WarningIcon size={16} />
      <span>{t('daten.importieren.punkteAb', { wertung: scoringText(target.adoptable) })}</span>
    </m.p>
  );
}

function PairCard({ item, flow, lookup, actions }: CardProps): React.JSX.Element {
  const name = itemName(item, lookup);
  const proposal = proposalOf(item, flow, lookup.personName);
  const proposed = proposal === undefined ? undefined : proposalId(proposal);
  const chosen = chosenId(item, flow);
  const isAgain =
    item.kind === 'question' && flow.answers.again.has(item.key) && !isItemDone(item, flow);
  const isDone = isItemDone(item, flow);
  let picture: ReactNode;
  let note = '';
  let extra: ReactNode = null;
  if (item.kind === 'member') {
    picture = (
      <Coin name={name} color={lookup.fileColor(item.member.person.id)} className={styles.big} />
    );
  } else {
    const question = item.question;
    switch (question.kind) {
      case 'game-unknown': {
        const count = lookup.chosen.matches.filter(
          (match) => match.gameId === question.imported.id,
        ).length;
        picture = <GameSymbol gameId={question.imported.id} name={name} size={44} />;
        note = `${scoringText(question.imported.scoring)}${t('daten.trenner')}${countOf(count)}`;
        break;
      }
      case 'group-unknown': {
        const count = lookup.chosen.matches.filter(
          (match) => match.groupId === question.imported.id,
        ).length;
        picture = <TablePicture seats={question.imported.members} />;
        note = countOf(count);
        extra = (
          <Coins
            ids={question.imported.members.map((member) => member.personId)}
            nameOf={lookup.personName}
            colorOf={lookup.fileColor}
          />
        );
        break;
      }
      case 'game-changed':
      case 'group-changed':
      case 'match-changed':
      case 'match-duplicate':
      case 'person-changed':
      case 'person-unknown':
        picture = (
          <Coin name={name} color={lookup.fileColor(question.imported.id)} className={styles.big} />
        );
    }
  }
  const isFixed = item.kind === 'member' && item.member.fixedTo !== undefined;
  return (
    <li className={cx(styles.card, isDone && styles.cardDone)} data-item={item.key}>
      <DoneMark isDone={isDone} />
      {picture}
      <strong className={styles.cardName}>{name}</strong>
      {note !== '' && <small className={styles.cardNote}>{note}</small>}
      {extra}
      <Down />
      {isFixed && item.chosen !== undefined ? (
        <FixedRow
          picture={
            <Coin
              name={lookup.personName(item.chosen)}
              color={
                item.target.record.members.find((member) => member.personId === item.chosen)
                  ?.groupColor
              }
            />
          }
          name={lookup.personName(item.chosen)}
          sub={
            // A person known here by id is herself; one assigned at another table stays so.
            item.chosen === item.member.person.id
              ? t('daten.importieren.schonBeiDir')
              : t('daten.importieren.stehtFest')
          }
        />
      ) : (
        <AnswerRow
          label={name}
          proposal={proposal === undefined ? null : proposalSlot(item, proposal, lookup)}
          isProposalChosen={proposed !== undefined && chosen === proposed}
          other={otherSlot(item, flow, lookup, proposed)}
          emptyText={t('daten.importieren.waehlen')}
          isAgain={isAgain}
          onProposal={() => {
            if (proposal !== undefined) {
              actions.onPropose(item, proposal);
            }
          }}
          onOther={() => {
            actions.onChoose(item);
          }}
        />
      )}
      <ChangeNote item={item} />
    </li>
  );
}

function countOf(count: number): string {
  return count === 1 ? t('daten.anzahl.partie') : t('daten.anzahl.partien', { anzahl: count });
}

function FixedRow({
  picture,
  name,
  sub,
  isDashed = false,
}: {
  readonly picture: ReactNode;
  readonly name: string;
  readonly sub: string;
  readonly isDashed?: boolean;
}): React.JSX.Element {
  return (
    <div className={styles.row}>
      <div className={cx(styles.slot, styles.whole, styles.fixed, isDashed && styles.dashed)}>
        {picture}
        <SlotText slot={{ name, sub, picture: null }} />
      </div>
    </div>
  );
}

// P3: a match of the file; below it, which of mine it is.
function MatchCard({ item, flow, lookup, actions }: CardProps): React.JSX.Element | null {
  if (item.kind !== 'question' || item.question.kind !== 'match-duplicate') {
    return null;
  }
  const match = item.question.imported;
  const name = itemName(item, lookup);
  const proposal = proposalOf(item, flow, lookup.personName);
  const proposed = proposal === undefined ? undefined : proposalId(proposal);
  const isDone = isItemDone(item, flow);
  return (
    <li
      className={cx(styles.card, styles.matchCard, isDone && styles.cardDone)}
      data-item={item.key}
    >
      <DoneMark isDone={isDone} />
      <div className={styles.matchHead}>
        <GameSymbol gameId={match.gameId} name={lookup.gameName(match.gameId)} size={40} />
        <span className={styles.matchText}>
          <strong>{name}</strong>
          <small>
            {t('daten.importieren.tagTisch', {
              tag: lookup.day(match.date),
              tisch: lookup.tableName(match.groupId),
            })}
          </small>
        </span>
        <WinnerStack match={match} lookup={lookup} />
      </div>
      {/* M1 of round 7: the question instead of the arrow, so it is clear what an answer says. */}
      <p className={styles.ask}>{t('daten.importieren.dieselbeBeiDir')}</p>
      <AnswerRow
        label={name}
        proposal={proposal === undefined ? null : proposalSlot(item, proposal, lookup)}
        isProposalChosen={proposed !== undefined && chosenId(item, flow) === proposed}
        other={otherSlot(item, flow, lookup, proposed)}
        emptyText={t('daten.importieren.partieWaehlen')}
        isAgain={flow.answers.again.has(item.key) && !isDone}
        onProposal={() => {
          if (proposal !== undefined) {
            actions.onPropose(item, proposal);
          }
        }}
        onOther={() => {
          actions.onChoose(item);
        }}
      />
    </li>
  );
}

// K2: a record of mine with the same id and another content (US-EI-04 AK-1, AK-6).
function ChangedCard({ item, flow, lookup, actions }: CardProps): React.JSX.Element | null {
  const cardRef = useRef<HTMLLIElement>(null);
  const isClamped = useIsClamped(cardRef);
  if (item.kind !== 'question') {
    return null;
  }
  const question = item.question;
  const name = itemName(item, lookup);
  const isDone = question.answer !== undefined;
  const fromFile = t('daten.importieren.ausDerDatei');
  const here = t('daten.importieren.bisher');
  let picture: ReactNode;
  let rows: ReactNode;
  const isOtherGame =
    question.kind === 'game-changed' &&
    (question.answer?.kind === 'map' || question.answer?.kind === 'create');
  if (question.kind === 'game-changed' && isOtherGame) {
    // US-EI-04 AK-8: another game than mine; mine stays as it is.
    picture = <GameSymbol gameId={question.imported.id} name={name} size={44} />;
    rows = (
      <>
        <AnswerRow
          label={name}
          proposal={null}
          isProposalChosen={false}
          other={otherSlot(item, flow, lookup, undefined)}
          emptyText={t('daten.importieren.waehlen')}
          isAgain={false}
          onProposal={() => undefined}
          onOther={() => {
            actions.onChoose(item);
          }}
        />
        <small className={styles.cardNote}>
          {t('daten.importieren.deinesBleibt', { name: question.local.name })}
        </small>
      </>
    );
  } else if (question.kind === 'game-changed') {
    picture = <GameSymbol gameId={question.imported.id} name={name} size={44} />;
    rows = question.settings.map((setting) => {
      const isName = setting.setting === 'name';
      const mine = isName ? question.local.name : scoringText(question.local.scoring);
      const theirs = isName ? question.imported.name : scoringText(question.imported.scoring);
      const sub = (blocked: string | undefined, redetermines: number, whose: string): string => {
        if (blocked !== undefined) {
          return blocked;
        }
        return redetermines > 0
          ? t('daten.importieren.neuBestimmt', { anzahl: redetermines })
          : whose;
      };
      const label = t(
        isName ? 'daten.importieren.felder.name' : 'daten.importieren.felder.scoring',
      );
      return (
        <div key={setting.setting} className={styles.setting}>
          <small className={styles.settingLabel}>{label}</small>
          <TwoWayRow
            label={`${name}: ${label}`}
            keep={{
              name: mine,
              sub: sub(
                setting.keepBlockedBy === undefined
                  ? undefined
                  : blockText(setting.keepBlockedBy, ''),
                setting.keepRedetermines,
                here,
              ),
              picture: null,
            }}
            take={{
              name: theirs,
              sub: sub(
                setting.takeBlockedBy === undefined
                  ? undefined
                  : blockText(setting.takeBlockedBy, ''),
                setting.takeRedetermines,
                fromFile,
              ),
              picture: null,
            }}
            chosen={chosenSetting(flow, question, setting.setting)}
            isKeepBlocked={setting.keepBlockedBy !== undefined}
            isTakeBlocked={setting.takeBlockedBy !== undefined}
            onChoose={(choice) => {
              actions.onSetting(question, setting.setting, choice);
            }}
          />
        </div>
      );
    });
  } else if (
    question.kind === 'group-changed' ||
    question.kind === 'person-changed' ||
    question.kind === 'match-changed'
  ) {
    const isName = question.differences.includes('name');
    const mineName = question.kind === 'match-changed' ? '' : question.local.name;
    const theirName = question.kind === 'match-changed' ? '' : question.imported.name;
    picture =
      question.kind === 'group-changed' ? (
        <TablePicture seats={question.imported.members} />
      ) : question.kind === 'person-changed' ? (
        <Coin name={name} color={lookup.localColor(question.local.id)} className={styles.big} />
      ) : (
        <GameSymbol
          gameId={question.imported.gameId}
          name={lookup.gameName(question.imported.gameId)}
          size={44}
        />
      );
    const decision = question.answer;
    const opener =
      question.kind === 'group-changed' && question.takeBlockedBy === undefined
        ? openerSide(question)
        : null;
    // A match or table shows its differing values on both sides, so the choice needs no guessing
    // (PO 08.12.2026: also what a table plays).
    let mineSub: string;
    let theirSub: string;
    let mineParts: readonly HintPart[] | undefined;
    let theirParts: readonly HintPart[] | undefined;
    if (question.kind === 'match-changed') {
      mineParts = matchValueParts(
        question.local,
        question.local,
        question.differences,
        lookup.personName,
        lookup.day,
      );
      theirParts = matchValueParts(
        question.imported,
        question.local,
        question.differences,
        lookup.personName,
        lookup.day,
      );
      mineSub = matchValuesText(
        question.local,
        question.differences,
        lookup.personName,
        lookup.day,
      );
      theirSub = matchValuesText(
        question.imported,
        question.differences,
        lookup.personName,
        lookup.day,
      );
    } else if (question.kind === 'group-changed') {
      mineSub = groupValuesText(question.local, question.differences, lookup.games);
      theirSub = groupValuesText(question.imported, question.differences, lookup.games);
    } else {
      mineSub = isName ? mineName : here;
      theirSub = isName ? theirName : fromFile;
    }
    rows = (
      <TwoWayRow
        label={name}
        keep={{
          name: t('daten.importieren.meineBehalten'),
          sub: mineSub,
          ...(mineParts === undefined ? {} : { subParts: mineParts }),
          picture: null,
        }}
        take={{
          name: t('daten.importieren.uebernehmen'),
          sub:
            question.takeBlockedBy === undefined ? theirSub : blockText(question.takeBlockedBy, ''),
          ...(theirParts === undefined || question.takeBlockedBy !== undefined
            ? {}
            : { subParts: theirParts }),
          picture: null,
        }}
        chosen={decision?.kind === 'keep' ? 'keep' : decision?.kind === 'take' ? 'take' : undefined}
        suggested={opener}
        suggestedWhy={t('daten.importieren.laesstMehrOffen')}
        isKeepBlocked={false}
        isTakeBlocked={question.takeBlockedBy !== undefined}
        onChoose={(choice) => {
          actions.onKeepOrTake(question, choice);
        }}
      />
    );
  } else {
    return null;
  }
  const note =
    question.kind === 'match-changed'
      ? t('daten.importieren.tagTisch', {
          tag: lookup.day(question.imported.date),
          tisch: lookup.tableName(question.imported.groupId),
        })
      : '';
  return (
    <li ref={cardRef} className={cx(styles.card, isDone && styles.cardDone)} data-item={item.key}>
      <DoneMark isDone={isDone} />
      {picture}
      <strong className={styles.cardName}>{name}</strong>
      {note !== '' && <small className={styles.cardNote}>{note}</small>}
      <small className={styles.cardNote}>{differencesText(question.differences)}</small>
      <Down />
      {flow.answers.again.has(item.key) && !isDone && (
        <span className={styles.again}>{t('daten.importieren.neuGefragt')}</span>
      )}
      {rows}
      {question.kind === 'game-changed' && !isOtherGame && (
        <p className={styles.otherGame}>
          <span>{t('daten.importieren.anderesSpielFrage')}</span>
          <PressableButton
            type="button"
            className={styles.textButton}
            onClick={() => {
              actions.onChoose(item);
            }}
          >
            {t('daten.importieren.eigenesSpielWaehlen')}
          </PressableButton>
        </p>
      )}
      {isClamped && (
        <PressableButton
          type="button"
          className={styles.compare}
          aria-label={t('daten.importieren.vergleichenVon', { name })}
          onClick={() => {
            actions.onCompare(question);
          }}
        >
          {t('daten.importieren.vergleichen')}
        </PressableButton>
      )}
    </li>
  );
}

/**
 * One card of a step: a question, a person of a table ("Wer ist wer?") or a possible duplicate.
 */
export function ImportCard(props: CardProps): React.JSX.Element | null {
  const { item } = props;
  if (item.kind === 'member') {
    return <PairCard {...props} />;
  }
  switch (item.question.kind) {
    case 'game-unknown':
    case 'group-unknown':
    case 'person-unknown':
      return <PairCard {...props} />;
    case 'match-duplicate':
      return <MatchCard {...props} />;
    case 'game-changed':
    case 'group-changed':
    case 'match-changed':
    case 'person-changed':
      return <ChangedCard {...props} />;
  }
}

const SETTLED_REASON = {
  game: () => t('daten.importieren.keinSpiel'),
  person: () => t('daten.importieren.keinePerson'),
} as const;

/**
 * A record created without a question (F1 of I4-F), e.g. a table with three persons when no table
 * here has three.
 */
export function SettledCard({
  record,
  lookup,
}: {
  readonly record: SettledRecord;
  readonly lookup: ImportLookup;
}): React.JSX.Element {
  let picture: ReactNode;
  let note = '';
  let extra: ReactNode = null;
  let reason: string;
  switch (record.kind) {
    case 'group': {
      const group = record.record;
      picture = <TablePicture seats={group.members} />;
      note = countOf(lookup.chosen.matches.filter((match) => match.groupId === group.id).length);
      extra = (
        <Coins
          ids={group.members.map((member) => member.personId)}
          nameOf={lookup.personName}
          colorOf={lookup.fileColor}
        />
      );
      reason = t('daten.importieren.keinTischMit', { anzahl: group.members.length });
      break;
    }
    case 'game':
      picture = <GameSymbol gameId={record.record.id} name={record.record.name} size={44} />;
      note = scoringText(record.record.scoring);
      reason = SETTLED_REASON.game();
      break;
    case 'person':
      picture = (
        <Coin
          name={record.record.name}
          color={lookup.fileColor(record.record.id)}
          className={styles.big}
        />
      );
      reason = SETTLED_REASON.person();
      break;
  }
  return (
    <li
      className={cx(styles.card, styles.settled)}
      data-item={`${settledStep(record)}:${record.record.id}`}
    >
      {picture}
      <strong className={styles.cardName}>{record.record.name}</strong>
      {note !== '' && <small className={styles.cardNote}>{note}</small>}
      {extra}
      <Down />
      <FixedRow
        picture={<PlusPicture />}
        name={t('daten.importieren.neuStehtFest')}
        sub={reason}
        isDashed
      />
    </li>
  );
}

/**
 * A person of a table in the file that needs no question: known here by id, or given to a person
 * at another table. Shown so that the table on the persons step is complete (PO 08.12.2026).
 */
export function KnownCard({
  personId,
  hereId,
  lookup,
}: {
  readonly personId: string;
  /** Who the person is here; the same id if known here by id (L7 of PO 08.12.2026). */
  readonly hereId: string;
  readonly lookup: ImportLookup;
}): React.JSX.Element {
  const name = lookup.personName(personId);
  const hereName = lookup.personName(hereId);
  return (
    <li className={cx(styles.card, styles.cardDone)} data-item={`known:${personId}`}>
      <DoneMark isDone />
      <Coin name={name} color={lookup.fileColor(personId)} className={styles.big} />
      <strong className={styles.cardName}>{name}</strong>
      <Down />
      <FixedRow
        picture={<Coin name={hereName} color={lookup.localColor(hereId)} />}
        name={hereName}
        sub={
          hereId === personId
            ? t('daten.importieren.schonBeiDir')
            : t('daten.importieren.stehtFest')
        }
      />
    </li>
  );
}
