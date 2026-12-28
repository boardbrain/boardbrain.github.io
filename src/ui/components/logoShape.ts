/**
 * Measures of the logo (design K-20 L2): the two fanned cards of the app icon
 * (scripts/generate-icons.mjs, icon D8) without its tile, in the 48 × 48 box of the icon. The cards
 * dealt onto the logo (US-GB-01 AK-5) have the same shape.
 */

/** The part of the box that shows, cut to the cards. */
export const VIEW_BOX = { x: 4, y: 0, width: 40, height: 46 };
const CORNER_RADIUS = 0.13;
const PIP_RADIUS = 0.07;

export const BACK = { x: 9.5, y: 3.5, width: 28, height: 39, rx: 28 * CORNER_RADIUS, turn: -8 };
export const FRONT = { x: 11, y: 4, width: 28, height: 40, rx: 28 * CORNER_RADIUS, turn: 4 };
const PIVOT = { x: 24, y: 42 };

function hexagon(cx: number, cy: number, radius: number): string {
  return Array.from({ length: 6 }, (_, index) => {
    const radians = ((60 * index - 90) * Math.PI) / 180;
    return `${(cx + radius * Math.cos(radians)).toFixed(2)},${(cy + radius * Math.sin(radians)).toFixed(2)}`;
  }).join(' ');
}

/** Hexagons in the top left and bottom right corner of a card, as on the app icon. */
export const PIPS = [
  hexagon(FRONT.x + FRONT.width * 0.19, FRONT.y + FRONT.height * 0.13, FRONT.width * PIP_RADIUS),
  hexagon(FRONT.x + FRONT.width * 0.81, FRONT.y + FRONT.height * 0.87, FRONT.width * PIP_RADIUS),
];

/** Turns a card around the point below the hand the cards are fanned at. */
export function turn(degrees: number): string {
  return `rotate(${String(degrees)} ${String(PIVOT.x)} ${String(PIVOT.y)})`;
}

/** The middle of the front card, which a card turns and grows around. */
export const CENTRE = { x: FRONT.x + FRONT.width / 2, y: FRONT.y + FRONT.height / 2 };

const SIGN_SCALE = 0.92;
const SIGN_OFFSET = (24 * SIGN_SCALE) / 2;

/** Puts a sign drawn in a box of 24 × 24 in the middle of the front card. */
export const SIGN_PLACE = `translate(${String(CENTRE.x - SIGN_OFFSET)} ${String(CENTRE.y - SIGN_OFFSET)}) scale(${String(SIGN_SCALE)})`;
