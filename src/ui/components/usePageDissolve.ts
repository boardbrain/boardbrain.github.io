import { animate } from 'motion/react';
import { useEffect, type RefObject } from 'react';
import { cx } from './classNames';
import styles from './PageDissolve.module.css';

// Steep at first and not from full opacity: old and new letters lie on top of each other only for a
// moment, and translucent cards on translucent cards do not flash up.
const FADE = { duration: 0.14, ease: [0.215, 0.61, 0.355, 1] } as const;
const FADE_FROM = 0.8;
// Most pages show their head first and their content from the database a moment later. The old page
// stays as it was until the new one has its data, and one frame more: in the first one the browser
// lays out the new page, which takes a while with a long list, and it scrolls to its place.
const FRAMES_FILLED = 2;
// At most so long, should a page never get its data.
const WAIT_MS = 1000;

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
 * @param isWaiting Whether the new page still waits for its data.
 */
export function usePageDissolve(
  ref: RefObject<HTMLElement | null>,
  isWaiting: () => boolean,
): void {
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
    let filledFrames = 0;
    let nextFrame = 0;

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
      // Translucent cards of the old page would let the new one through. Opacity keeps it usable.
      area.style.opacity = '0';
      leftAt = performance.now();
      filledFrames = 0;
      nextFrame = requestAnimationFrame(fadeOnceFilled);
    };

    const fadeOnceFilled = (): void => {
      filledFrames = area.childElementCount > 0 && !isWaiting() ? filledFrames + 1 : 0;
      if (filledFrames >= FRAMES_FILLED || performance.now() - leftAt >= WAIT_MS) fade();
      else nextFrame = requestAnimationFrame(fadeOnceFilled);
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
      const removed = records.flatMap((record) => Array.from(record.removedNodes));
      if (removed.some(isPage)) leave(removed);
      remember();
    });
    remember();
    observer.observe(area, { childList: true });
    // Capturing: scrolling does not bubble.
    area.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      observer.disconnect();
      area.removeEventListener('scroll', onScroll, { capture: true });
      cancelAnimationFrame(nextFrame);
      leaving?.remove();
      area.style.opacity = '';
    };
  }, [ref, isWaiting]);
}
