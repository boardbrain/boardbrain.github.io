// Design D-3 (docs/design/d3-start-navigation-final-preview.html): the main navigation is a fan of
// cards. From this many cards, and on a screen narrower than 360 px, the cards get narrower; the
// fan keeps its form, and the outer cards may stick out of the screen (PO 18.12.2026, I6-B).
const COMPACT_FROM = 6;
const STEP_DEGREES = 9;

// Design K-3 (docs/design/k3-card-hand-final-preview.html): off the start view the hand is folded
// into a flat arc that shows only the tops of the cards.
const FOLDED_STEP_DEGREES = 3;
const FOLDED_ACTIVE_VISIBLE = 30;
const FOLDED_VISIBLE = 25;
// In the fanned hand the cards sink into the frame, the active card as deep as the others: it
// stands out by its colour and lies on top (design I6-B, PO 18.12.2026).
const FANNED_Y = 16;
// The fanned cards lie on an arc of this radius in px: the further out, the deeper (PO 18.12.2026:
// turned around their own point alone, the outer cards stood higher than the middle ones).
const FAN_RADIUS = 450;

/** Height of a card in px without the bottom safe area. */
export const CARD_HEIGHT = 104;

/** The cards turn around a point below the hand, 140 % of the card height below their top. */
export const CARD_PIVOT = CARD_HEIGHT * 1.4;

/** How long a card must be pressed in the folded hand to fan out the whole hand, in ms. */
export const LONG_PRESS_MS = 450;

/**
 * State of the hand: fanned out with names, folded to the tops of the cards, or opened by a long
 * press over the dimmed view.
 */
export type HandState = 'fanned' | 'folded' | 'open';

/** Rotation in degrees and downward shift in px of one card. */
export type CardPose = { readonly rotate: number; readonly y: number };

/**
 * Whether the cards must be narrower (70 instead of 86 px): with many cards or on a narrow screen
 * below 360 px.
 */
export function isCompactHand(count: number, isNarrowScreen = false): boolean {
  return isNarrowScreen || count >= COMPACT_FROM;
}

/**
 * Rotation of a card in degrees: 9° per card from the middle, with narrow cards too.
 */
export function cardRotation(index: number, count: number): number {
  return (index - (count - 1) / 2) * STEP_DEGREES;
}

/**
 * Whether the hand is folded on this page (design K-3, variant E2): on a phone only the start
 * view shows the fanned hand, every other page gets the space. Tablets and PCs have room for the
 * fanned hand everywhere.
 */
export function isHandFolded(pathname: string, isPhone: boolean): boolean {
  return isPhone && pathname !== '/';
}

/**
 * State of the hand on this page; a folded hand can be opened by a long press.
 */
export function handState(pathname: string, isPhone: boolean, isOpen: boolean): HandState {
  if (!isHandFolded(pathname, isPhone)) return 'fanned';
  return isOpen ? 'open' : 'folded';
}

/**
 * I6-B: how much deeper than the middle a fanned card lies on the arc, in px.
 */
export function arcDrop(index: number, count: number): number {
  const turn = (cardRotation(index, count) * Math.PI) / 180;
  return FAN_RADIUS * (1 - Math.cos(turn));
}

function fannedY(index: number, count: number): number {
  return FANNED_Y + arcDrop(index, count);
}

function mix(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

/**
 * K-22: pose of a card on its way between fanned (`fold` 0) and folded (`fold` 1), as inactive
 * (`active` 0) or active card (`active` 1). Card and symbol are computed from the same two values
 * in every frame, so the symbol can never run ahead of its card.
 */
export function cardPoseAt(index: number, count: number, fold: number, active: number): CardPose {
  const foldedY = CARD_HEIGHT - mix(FOLDED_VISIBLE, FOLDED_ACTIVE_VISIBLE, active);
  const foldedRotate = (index - (count - 1) / 2) * FOLDED_STEP_DEGREES;
  return {
    rotate: mix(cardRotation(index, count), foldedRotate, fold),
    y: mix(fannedY(index, count), foldedY, fold),
  };
}

/**
 * Pose of a card: fanned like design D-3 or, when folded, a flat arc of 3° per card where the
 * active card shows 30 px and the others 25 px.
 */
export function cardPose(
  index: number,
  count: number,
  isActive: boolean,
  state: HandState,
): CardPose {
  return cardPoseAt(index, count, state === 'folded' ? 1 : 0, isActive ? 1 : 0);
}

/**
 * Distance in px from the top of a folded card to its small symbol, so that the symbol sits in
 * the middle of the visible part. The turn lowers the top of the outer cards a little.
 */
export function foldedIconTop(
  index: number,
  count: number,
  isActive: boolean,
  iconSize: number,
): number {
  const { rotate, y } = cardPose(index, count, isActive, 'folded');
  const visible = CARD_HEIGHT - CARD_PIVOT + (CARD_PIVOT - y) * Math.cos((rotate * Math.PI) / 180);
  return Math.max(1, (visible - iconSize) / 2);
}

/** Size of the symbol on a fanned card in px. */
export const ICON_SIZE = 22;

/** Size of the symbol on a folded card in px. */
export const FOLDED_ICON_SIZE = 16;

/** Line height of the name below the symbol in px; HandNavigation.module.css uses the same. */
export const NAME_LINE_HEIGHT = 17;

const NAME_GAP = 2;

/** Design K-20 F2: top of the symbol on a fanned card; symbol and name sit in the middle. */
export const FANNED_ICON_TOP = (CARD_HEIGHT - (ICON_SIZE + NAME_GAP + NAME_LINE_HEIGHT)) / 2;

/** Top of the name on a fanned card, right below the symbol. */
export const NAME_TOP = FANNED_ICON_TOP + ICON_SIZE + NAME_GAP;

// The symbol keeps at least this distance in px from the top of its card.
const ICON_MIN_TOP = 4;

/**
 * I6-B: how far symbol and name move up on a fanned card, so that they stay in its visible part
 * although the card lies deeper on the arc; never closer to the top than 4 px.
 */
export function contentLift(index: number, count: number): number {
  return Math.min(arcDrop(index, count), FANNED_ICON_TOP - ICON_MIN_TOP);
}

/**
 * Where the one symbol of a card sits (design K-20 F2, K-22): in the middle above the name while
 * fanned (`fold` 0), at the top of the visible part and shrunk to the folded size while folded
 * (`fold` 1). On the way it glides and shrinks in step with its card (see `cardPoseAt`) instead
 * of fading, so it stays the same symbol.
 */
export function iconPoseAt(
  index: number,
  count: number,
  fold: number,
  active: number,
): { readonly top: number; readonly scale: number } {
  const foldedTop = mix(
    foldedIconTop(index, count, false, FOLDED_ICON_SIZE),
    foldedIconTop(index, count, true, FOLDED_ICON_SIZE),
    active,
  );
  return {
    top: mix(FANNED_ICON_TOP - contentLift(index, count), foldedTop, fold),
    scale: mix(1, FOLDED_ICON_SIZE / ICON_SIZE, fold),
  };
}
