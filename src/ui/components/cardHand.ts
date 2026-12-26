// Design D-3 (docs/design/d3-start-navigation-final-preview.html): the main navigation is a fan of
// cards. From this many cards, and on a screen narrower than 360 px, the cards get smaller in the same proportions; the
// fan keeps its form, and the outer cards may stick out of the screen. Since I6-B the fanned hand
// is turned by 6° per card instead of 9°, without a real arc: a compromise between the old fan
// and the folded hand with 3° (PO 18.12.2026).
const COMPACT_FROM = 6;
const STEP_DEGREES = 6;

// Design K-3 (docs/design/k3-card-hand-final-preview.html): off the start view the hand is folded
// into a flat arc that shows only the tops of the cards.
const FOLDED_STEP_DEGREES = 3;
const FOLDED_ACTIVE_VISIBLE = 30;
const FOLDED_VISIBLE = 25;
// In the fanned hand of a phone the cards sink into the frame, the active card as deep as the
// others: it stands out by its colour and lies on top (design I6-B, PO 18.12.2026).
const FANNED_Y = 16;

// K-55 F2 (PO 25.12.2026): on tablets and PCs the edge of the screen does not cut off the outer
// cards, so their inner corners stood out above the middle card. There the cards follow a gentle
// arc: each one sinks by its turn on a circle of this radius, and the whole hand stands a little
// higher, so that the outer names stay readable.
const ARC_Y = 10;
const ARC_RADIUS = 450;
// There is room to lift the active card a little, as much as a card under the mouse pointer
// (PO 26.12.2026; 12 px on every device before I6-B).
const ARC_ACTIVE_LIFT = 6;

/** Height of a card in px without the bottom safe area. */
export const CARD_HEIGHT = 104;

/**
 * Height of a smaller card (70 instead of 86 px wide) in px: the same proportions as a normal
 * card, so it does not look stretched (PO 19.12.2026). AppLayout.module.css uses the same value.
 */
export const COMPACT_CARD_HEIGHT = 85;

/** Height of a card in px, normal or smaller (see `isCompactHand`). */
export function cardHeight(isCompact: boolean): number {
  return isCompact ? COMPACT_CARD_HEIGHT : CARD_HEIGHT;
}

/**
 * How much smaller symbol and name are on a card of this height than on a normal card: a smaller
 * card is the normal one scaled down, not a stretched one (PO 19.12.2026).
 */
export function contentScale(height: number): number {
  return height / CARD_HEIGHT;
}

/** The cards turn around a point below the hand, 140 % of the card height below their top. */
export function cardPivot(height: number): number {
  return height * 1.4;
}

/** How long a card must be pressed in the folded hand to fan out the whole hand, in ms. */
export const LONG_PRESS_MS = 450;

/**
 * State of the hand: fanned out with names, folded to the tops of the cards, or opened by a long
 * press over the dimmed view.
 */
export type HandState = 'fanned' | 'folded' | 'open';

/**
 * Form of the fanned hand: all cards equally deep on phones, a gentle arc with the active card
 * lifted a little on tablets and PCs (K-55 F2).
 */
export type FanForm = 'level' | 'arc';

/** Rotation in degrees and downward shift in px of one card. */
export type CardPose = { readonly rotate: number; readonly y: number };

/**
 * Whether the cards must be smaller (70 instead of 86 px wide, in the same proportions): with many
 * cards or on a narrow screen below 360 px.
 */
export function isCompactHand(count: number, isNarrowScreen = false): boolean {
  return isNarrowScreen || count >= COMPACT_FROM;
}

/**
 * Rotation of a fanned card in degrees: 6° per card from the middle.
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

/** Form of the fanned hand on this device: phones keep the level cards (K-55 H0). */
export function fanForm(isPhone: boolean): FanForm {
  return isPhone ? 'level' : 'arc';
}

// How far a fanned card of normal size sinks into the frame.
function fannedDepth(rotate: number, active: number, form: FanForm): number {
  if (form === 'level') return FANNED_Y;
  const arc = ARC_RADIUS * (1 - Math.cos((rotate * Math.PI) / 180));
  return ARC_Y + arc - ARC_ACTIVE_LIFT * active;
}

function mix(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

/**
 * K-22: pose of a card on its way between fanned (`fold` 0) and folded (`fold` 1), as inactive
 * (`active` 0) or active card (`active` 1). Card and symbol are computed from the same two values
 * in every frame, so the symbol can never run ahead of its card.
 */
export function cardPoseAt(
  index: number,
  count: number,
  fold: number,
  active: number,
  height = CARD_HEIGHT,
  form: FanForm = 'level',
): CardPose {
  const foldedY = height - mix(FOLDED_VISIBLE, FOLDED_ACTIVE_VISIBLE, active);
  const foldedRotate = (index - (count - 1) / 2) * FOLDED_STEP_DEGREES;
  const fannedRotate = cardRotation(index, count);
  // A smaller card also sinks less into the frame, in proportion to its height.
  const fannedY = fannedDepth(fannedRotate, active, form) * contentScale(height);
  return {
    rotate: mix(fannedRotate, foldedRotate, fold),
    y: mix(fannedY, foldedY, fold),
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
  height = CARD_HEIGHT,
  form: FanForm = 'level',
): CardPose {
  return cardPoseAt(index, count, state === 'folded' ? 1 : 0, isActive ? 1 : 0, height, form);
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
  height = CARD_HEIGHT,
): number {
  const { rotate, y } = cardPose(index, count, isActive, 'folded', height);
  const pivot = cardPivot(height);
  const visible = height - pivot + (pivot - y) * Math.cos((rotate * Math.PI) / 180);
  return Math.max(1, (visible - iconSize) / 2);
}

/** Size of the symbol on a fanned card in px. */
export const ICON_SIZE = 22;

/** Size of the symbol on a folded card in px. */
export const FOLDED_ICON_SIZE = 16;

/** Line height of the name below the symbol in px; HandNavigation.module.css uses the same. */
export const NAME_LINE_HEIGHT = 17;

const NAME_GAP = 2;

/**
 * Design K-20 F2: top of the symbol on a fanned card; symbol and name sit in the middle of the
 * card, never moved to fit the screen better (PO 19.12.2026).
 */
export function fannedIconTop(height = CARD_HEIGHT): number {
  return (height - (ICON_SIZE + NAME_GAP + NAME_LINE_HEIGHT) * contentScale(height)) / 2;
}

/** Top of the name on a fanned card, right below the symbol. */
export function nameTop(height = CARD_HEIGHT): number {
  return fannedIconTop(height) + (ICON_SIZE + NAME_GAP) * contentScale(height);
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
  height = CARD_HEIGHT,
): { readonly top: number; readonly scale: number } {
  const foldedTop = mix(
    foldedIconTop(index, count, false, FOLDED_ICON_SIZE, height),
    foldedIconTop(index, count, true, FOLDED_ICON_SIZE, height),
    active,
  );
  return {
    top: mix(fannedIconTop(height), foldedTop, fold),
    scale: mix(contentScale(height), FOLDED_ICON_SIZE / ICON_SIZE, fold),
  };
}
