import { animate } from 'motion/react';
import { useLayoutEffect, useRef, type RefObject } from 'react';
import { pageOf } from './usePageScroll';

const FADE = { duration: 0.14, ease: [0.2, 0.7, 0.3, 1] } as const;

/**
 * Which page an address shows, for `usePageFade`: like `pageOf`, but the steps of a running match
 * are one page. They share the board and the cards on the table, which must not flicker, and bring
 * movements of their own.
 */
export function fadePageOf(pathname: string, search: string): string {
  return pathname === '/partie' ? pathname : pageOf(pathname, search);
}

/**
 * A new page fades in briefly (design I6-D S1), so it does not jump into view. It can be used at
 * once: only its opacity changes. The first page after the start of the app and a change on the
 * same page, such as a tab or a filter, appear without it. Like every fade it also runs with
 * reduced motion (Architecture 13.6).
 * @param page The page of the address (`fadePageOf`).
 */
export function usePageFade(ref: RefObject<HTMLElement | null>, page: string): void {
  const shown = useRef(page);

  // Motion (external system) moves the opacity of the view area. Set to 0 before the browser
  // paints, otherwise the page would flash up for a frame. A value of its own per page instead of
  // `animate(element, …)`: that one skips the fade if it interrupts the one before.
  useLayoutEffect(() => {
    const element = ref.current;
    if (element === null || shown.current === page) {
      return undefined;
    }
    shown.current = page;
    const show = (opacity: number): void => {
      // Without a value at the end, so the view area keeps no layer of its own.
      element.style.opacity = opacity < 1 ? String(opacity) : '';
    };
    show(0);
    const controls = animate(0, 1, { ...FADE, onUpdate: show });
    return () => {
      controls.stop();
      show(1);
    };
  }, [ref, page]);
}
