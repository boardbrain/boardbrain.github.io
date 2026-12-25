import { useReducedMotion } from 'motion/react';
import { useEffectEvent, useLayoutEffect, useRef, type RefObject } from 'react';
import { glideToTop } from './glideScroll';
import { scrollerOf } from './scrollerOf';

/**
 * For the controls in the head of a page: what they open or sort begins at the top of the page,
 * but since the head comes back on scrolling up, they can be tapped from anywhere (E-115). The
 * page then glides up instead of jumping there.
 */
export function useTopOfPage(): {
  readonly glideUp: (element: HTMLElement) => void;
  /**
   * Leads to a field that is already open but out of view, and tells whether it had to. The control
   * that opened it would otherwise close it, far away and unseen.
   */
  readonly leadTo: (field: HTMLInputElement | null) => boolean;
} {
  const isReduced = useReducedMotion() === true;
  const stop = useRef<(() => void) | null>(null);
  // The view area stays when the page changes (external system): the next page keeps its place.
  useLayoutEffect(
    () => () => {
      stop.current?.();
    },
    [],
  );
  const glideUp = (element: HTMLElement): void => {
    stop.current?.();
    stop.current = glideToTop(element, isReduced);
  };
  const leadTo = (field: HTMLInputElement | null): boolean => {
    if (field === null || !isAboveView(field)) return false;
    field.focus({ preventScroll: true });
    glideUp(field);
    return true;
  };
  return { glideUp, leadTo };
}

/**
 * Puts the cursor into a field right below the head as soon as it opens, and glides the page up to
 * it. With `autoFocus` the browser jumps there within one frame (PO 25.12.2026).
 */
export function useFocusAtTop(ref: RefObject<HTMLInputElement | null>, isFocused = true): void {
  const { glideUp } = useTopOfPage();
  const open = useEffectEvent(() => {
    if (!isFocused || ref.current === null) return;
    // In this order: the glide reads the place of the page and has the browser lay it out with the
    // new field. WebKit forgets `preventScroll` for a field without a layout and shows the top of
    // the page for one frame.
    glideUp(ref.current);
    ref.current.focus({ preventScroll: true });
  });
  // The focus and the place of the view (external system). Before the browser paints, still within
  // the tap: only then iOS shows its keyboard.
  useLayoutEffect(() => {
    open();
  }, []);
}

/**
 * For a control that puts the page in another order: returns what it calls when it is tapped. Once
 * the new `order` is there, the page glides up from where it was to where the order begins.
 */
export function useGlideUpAfter(order: string): (tapped: HTMLElement) => void {
  const { glideUp } = useTopOfPage();
  const tap = useRef<{ readonly element: HTMLElement; readonly place: number } | null>(null);
  const start = useEffectEvent(() => {
    if (tap.current === null) return;
    const { element, place } = tap.current;
    tap.current = null;
    // WebKit goes to the top by itself when many cards change their places. Back before it tells
    // anyone, or the head would leave the view as if the page had arrived there.
    scrollerOf(element)?.scrollTo(0, place);
    glideUp(element);
  });
  // The place of the view (external system), before the browser paints the new order.
  useLayoutEffect(() => {
    start();
  }, [order]);
  return (element) => {
    tap.current = { element, place: scrollerOf(element)?.scrollTop ?? 0 };
  };
}

// Above the view or behind the head that floats at its top edge.
function isAboveView(field: HTMLElement): boolean {
  const scroller = scrollerOf(field);
  if (scroller === null) return false;
  const head = Number.parseFloat(getComputedStyle(scroller).scrollPaddingTop) || 0;
  return field.getBoundingClientRect().top < scroller.getBoundingClientRect().top + head;
}
