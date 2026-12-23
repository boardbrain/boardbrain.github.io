import { animate } from 'motion/react';
import { useEffect, type RefObject } from 'react';
import { cx } from './classNames';
import styles from './PageDissolve.module.css';

// Steep at first and not from full opacity: old and new letters lie on top of each other only for a
// moment, and translucent cards on translucent cards do not flash up.
const FADE = { duration: 0.14, ease: [0.215, 0.61, 0.355, 1] } as const;
const FADE_FROM = 0.8;
// Most pages show their head first and their content from the database a moment later. The old page
// stays as it was until nothing has been added for this long, otherwise a gap would show …
const QUIET_MS = 30;
// … but at most so long, for a page that keeps changing or still loads.
const WAIT_MS = 400;

function isPage(node: Node): boolean {
  return node instanceof HTMLElement && node.localName === 'main';
}

/**
 * One page dissolves into the next (design I6-D S1): the page left stays until the new one is
 * filled, and then fades away on top of it. So the screen is never empty meanwhile, and what stands
 * at the same place on both pages, such as the back button, does not blink. The new page can be
 * used at once, also while it is still covered.
 *
 * A change of page is React replacing the `main` of the view area. So a tab, a filter and the steps
 * of a match, which change within their page, stay without it, and so does the first page after the
 * start. Like every fade it also runs with reduced motion (Architecture 13.6).
 * @param ref The view area, whose children are the page.
 */
export function usePageDissolve(ref: RefObject<HTMLElement | null>): void {
  // The DOM (external system). The observer hears of a change before the browser paints it, and
  // hands over the old page that React has just taken out.
  useEffect(() => {
    const area = ref.current;
    const frame = area?.parentElement;
    if (area === null || frame === null || frame === undefined) {
      return undefined;
    }
    let leaving: HTMLElement | null = null;
    let leftAt = 0;
    let timer: number | undefined;

    // How the area looked before the change: the new page is already scrolled to its own place, and
    // the hand may have folded with it, which would shift the old page.
    let scrollTop = 0;
    let handHeight = '';
    const remember = (): void => {
      scrollTop = area.scrollTop;
      handHeight = getComputedStyle(area).paddingBottom;
    };
    // What is scrolled within the page, such as a wide score pad: taken out of the document, it
    // jumps back to its start.
    const inner = new Map<Element, { left: number; top: number }>();
    const onScroll = ({ target }: Event): void => {
      if (target === area) remember();
      else if (target instanceof Element) {
        inner.set(target, { left: target.scrollLeft, top: target.scrollTop });
      }
    };

    const leave = (nodes: readonly Node[]): void => {
      // Changed again while the new page was still covered, as by a redirect: nobody has seen that
      // one, so the page in view stays.
      if (leaving !== null) return;
      leaving = document.createElement('div');
      leaving.className = cx(area.className, styles.leaving);
      leaving.dataset.page = 'leaving';
      leaving.setAttribute('inert', '');
      leaving.setAttribute('aria-hidden', 'true');
      leaving.style.setProperty('--hand-height', handHeight);
      leaving.append(...nodes);
      frame.append(leaving);
      leaving.scrollTop = scrollTop;
      for (const [element, { left, top }] of inner) {
        element.scrollLeft = left;
        element.scrollTop = top;
      }
      inner.clear();
      leftAt = performance.now();
      // Translucent cards of the old page would let the new one through. Opacity keeps it usable.
      area.style.opacity = '0';
    };

    const fade = (): void => {
      const page = leaving;
      if (page === null) return;
      leaving = null;
      area.style.opacity = '';
      void animate(
        page,
        { opacity: [FADE_FROM, 0] },
        {
          ...FADE,
          onComplete: () => {
            page.remove();
          },
        },
      );
    };

    const observer = new MutationObserver((records) => {
      const changes = records.filter((record) => record.target === area);
      const removed = changes.flatMap((record) => Array.from(record.removedNodes));
      if (removed.some(isPage)) leave(removed);
      if (changes.length > 0) remember();
      // Text alone is no content that still comes, but a number of the statistics counting up.
      const isFilling = records.some((record) =>
        Array.from(record.addedNodes).some((node) => node instanceof Element),
      );
      if (leaving === null || (changes.length === 0 && !isFilling)) return;
      const rest = Math.max(0, leftAt + WAIT_MS - performance.now());
      window.clearTimeout(timer);
      timer = window.setTimeout(
        fade,
        area.childElementCount === 0 ? rest : Math.min(QUIET_MS, rest),
      );
    });
    remember();
    observer.observe(area, { childList: true, subtree: true });
    // Capturing: scrolling does not bubble.
    area.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      observer.disconnect();
      area.removeEventListener('scroll', onScroll, { capture: true });
      window.clearTimeout(timer);
      leaving?.remove();
      area.style.opacity = '';
    };
  }, [ref]);
}
