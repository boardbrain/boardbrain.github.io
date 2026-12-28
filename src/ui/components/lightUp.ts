import { animate } from 'motion/react';
import { glideIntoView } from './glideScroll';

// HL1: an element lights up golden once and fades (design I3-C, Product Owner 23.11.2026).
const LIGHT_UP = { duration: 2.2, times: [0, 0.2, 1], ease: 'easeOut' as const };

/**
 * Brings an element into view and lets it light up once in the accent colour, e.g. a new result
 * (design I3-C) or the setting a hint leads to (design I6-B). Without motion only the scrolling.
 */
export function lightUp(element: HTMLElement, isReduced: boolean): void {
  glideIntoView(element, 'center', isReduced);
  const gold = getComputedStyle(element).getPropertyValue('--color-accent-text').trim();
  if (!isReduced && gold !== '') {
    void animate(element, { backgroundColor: [`${gold}00`, `${gold}33`, `${gold}00`] }, LIGHT_UP);
  }
}
