import { expect, type Page } from '@playwright/test';

// Boundaries (Development Guidelines 8.3, K-22): shared by boundaries.spec.ts and the specs whose
// views need a set-up of their own, such as the update with real builds.

// The narrowest phone the app supports (Architecture 13.1: 320 px).
export const NARROWEST = 320;

/**
 * Everything on the page that breaks on a narrow screen (K-22): the page is wider than the
 * screen, a scrolling area also scrolls sideways, a control lies outside the screen or is cut
 * off by a frame, or a shortened name shows hardly anything. Controls in a row that scrolls
 * sideways count as reachable. The cards of the hand may stick out of the screen as long as their
 * symbol in the middle stays visible (I6-B, PO 18.12.2026).
 */
export function boundaryProblems(): string[] {
  const problems: string[] = [];
  const width = document.documentElement.clientWidth;
  const name = (element: Element): string =>
    (element.getAttribute('aria-label') ?? element.textContent.trim().slice(0, 40)).replace(
      /\s+/g,
      ' ',
    );
  if (document.documentElement.scrollWidth > width + 1) {
    problems.push(`page wider than the screen: ${String(document.documentElement.scrollWidth)}`);
  }
  for (const element of Array.from(document.querySelectorAll('*'))) {
    if (!(element instanceof HTMLElement)) continue;
    const style = getComputedStyle(element);
    const isScrollingSideways =
      element.scrollWidth > element.clientWidth + 1 &&
      (style.overflowX === 'auto' || style.overflowX === 'scroll');
    const isScrollingDown =
      element.scrollHeight > element.clientHeight + 1 &&
      (style.overflowY === 'auto' || style.overflowY === 'scroll');
    if (isScrollingSideways && isScrollingDown) {
      problems.push(`scrolls sideways and down: ${element.className}`);
    }
    // A shortened name shows at least a few letters.
    if (
      style.textOverflow === 'ellipsis' &&
      element.scrollWidth > element.clientWidth + 1 &&
      element.clientWidth < 2.5 * Number.parseFloat(style.fontSize)
    ) {
      problems.push(`name too narrow (${String(element.clientWidth)} px): ${name(element)}`);
    }
  }
  const controls = document.querySelectorAll(
    'button, a[href], input, textarea, select, [role="switch"]',
  );
  for (const control of Array.from(controls)) {
    const box = control.getBoundingClientRect();
    if (box.width === 0 || box.height === 0 || control.closest('[aria-hidden="true"]') !== null) {
      continue;
    }
    if (control.closest('nav[aria-label="Hauptnavigation"]') !== null) {
      const middle = (box.left + box.right) / 2;
      if (middle < 0 || middle > width) {
        problems.push(`card outside the screen: ${name(control)}`);
      }
      continue;
    }
    let { left, right } = box;
    for (let frame = control.parentElement; frame !== null; frame = frame.parentElement) {
      const style = getComputedStyle(frame);
      if (style.overflowX === 'auto' || style.overflowX === 'scroll') {
        // Reachable by scrolling, as long as the scrolling row itself can be seen.
        ({ left, right } = frame.getBoundingClientRect());
      } else if (style.overflowX !== 'visible') {
        const frameBox = frame.getBoundingClientRect();
        if (left < frameBox.left - 1 || right > frameBox.right + 1) {
          problems.push(`cut off: ${name(control)}`);
          break;
        }
      }
      // A fixed frame lies over the page: the frames around it do not clip it.
      if (style.position === 'fixed') break;
    }
    if (left < -1 || right > width + 1) {
      problems.push(`outside the screen: ${name(control)}`);
    }
  }
  return [...new Set(problems)];
}

/** Fails with every boundary problem of the resting page (K-22). */
export async function expectNoProblems(page: Page, where: string): Promise<void> {
  // Entrance animations settle first; the check looks at the resting page.
  await page.waitForTimeout(600);
  expect(await page.evaluate(boundaryProblems), where).toEqual([]);
}
