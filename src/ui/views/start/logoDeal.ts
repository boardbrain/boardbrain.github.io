/**
 * Dealing cards onto the logo of the start (US-GB-01 AK-5, design I6-C "Karten ausspielen, von
 * oben"): the four suits, then the crystal, then the suits again, without an end.
 */

export type DealtSuit = 'spade' | 'heart' | 'diamond' | 'club' | 'crystal';

const ORDER = [
  { suit: 'spade', angle: -4 },
  { suit: 'heart', angle: 8 },
  { suit: 'diamond', angle: -7 },
  { suit: 'club', angle: 5 },
  { suit: 'crystal', angle: 1 },
] as const satisfies readonly { readonly suit: DealtSuit; readonly angle: number }[];

/** Taps in a row that find the hidden design: the crystal is the last of them. */
export const TAPS_TO_FIND = ORDER.length;

/** After this pause the cards go back, and counting starts anew. */
export const DEAL_PAUSE_MS = 1500;

/** Seconds a card needs to its place, and back. */
export const DEAL_SECONDS = { in: 0.44, out: 0.35, stagger: 0.075, cover: 0.17 } as const;

/** What the card of the given tap in a row shows, counted from 1, and the angle it lies at. */
export function dealtCard(tap: number): { readonly suit: DealtSuit; readonly angle: number } {
  return ORDER[(tap - 1) % ORDER.length] ?? ORDER[0];
}

/** Where a card is on its way, in the box of the logo. */
export type DealtPose = {
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  readonly scale: number;
  readonly opacity: number;
};

function mix(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}

/**
 * The pose of a card: it comes from above over the edge of the screen, large and turned, and lies
 * down at its angle. `progress` goes from 0, away, to 1, on the pile; going back takes the same way.
 */
export function dealtPose(progress: number, angle: number): DealtPose {
  const share = 1 - (1 - progress) ** 3;
  return {
    x: mix(-13, 0, share),
    y: mix(-44, 0, share),
    angle: mix(-40, angle, share),
    scale: mix(1.3, 1, share),
    opacity: Math.min(1, progress * 7),
  };
}

/** Landed cards that stay visible; one covered by more of them fades away unseen. */
const VISIBLE_CARDS = 4;

type Card = { readonly hasLanded: boolean; readonly isLeaving: boolean };

/** Whether newer landed cards cover the card at `index`. */
export function isCovered(cards: readonly Card[], index: number): boolean {
  const card = cards[index];
  if (card === undefined || !card.hasLanded || card.isLeaving) {
    return false;
  }
  const newer = cards.slice(index + 1).filter((other) => other.hasLanded && !other.isLeaving);
  return newer.length >= VISIBLE_CARDS;
}
