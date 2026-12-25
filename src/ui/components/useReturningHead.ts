import { animate, useReducedMotion } from 'motion/react';
import { useEffect, useEffectEvent, type RefObject } from 'react';
import { useHeadParts, type HeadPartKind, type HeadParts } from './headParts';
import {
  headPlaces,
  headTravel,
  placeBelow,
  placeInPage,
  restingShare,
  shareAfter,
  type HeadLayout,
  type Span,
} from './returningHead';
import { scrollerOf } from './scrollerOf';

// Without scrolling for this long the page is at rest: a head left halfway settles.
const REST_MS = 140;
const SETTLE = { duration: 0.16, ease: [0.2, 0.7, 0.3, 1] } as const;
// The tabs move into the row of the head and back below it.
const ROW = { duration: 0.16, ease: 'easeOut' } as const;
// Scrolling belongs to the last movement of the finger or the wheel as long as it goes on without
// a longer gap, so the page may glide on after the finger has left it.
const HAND_MS = 300;
const SCROLL_KEYS: ReadonlySet<string> = new Set([
  'ArrowDown',
  'ArrowUp',
  'End',
  'Home',
  'PageDown',
  'PageUp',
]);

type Options = {
  /** Without controls the head has nothing to come back for, unless the tabs share its row. */
  readonly hasControls: boolean;
  readonly isStill: boolean;
};

/**
 * Lets the head of a page leave the view on scrolling down and come back on scrolling up, together
 * with its parts (design I6-D2 B2; the rules are in `returningHead.ts`). Only scrolling by hand
 * brings it back: finger, wheel or keys. The app also moves the page itself, e.g. to a new entry,
 * and a shorter list moves it as well; nobody is looking for the head then. A head or filter that
 * gets the focus of the keyboard comes into view.
 *
 * The places go straight to the elements, never through React: one step per frame of the
 * scrolling. A page that is left keeps its head while it fades away (`usePageDissolve`).
 */
export function useReturningHead(
  headRef: RefObject<HTMLElement | null>,
  surfaceRef: RefObject<HTMLElement | null>,
  { hasControls, isStill }: Options,
): void {
  const parts = useHeadParts();
  const isReduced = useReducedMotion() === true;
  const hasControlsNow = useEffectEvent(() => hasControls);
  const isReducedNow = useEffectEvent(() => isReduced);

  // The scrolling of the view area (external system). Without one, as in most component tests,
  // the head just lies in its page.
  useEffect(() => {
    const head = headRef.current;
    const surface = surfaceRef.current;
    const scroller = head === null ? null : scrollerOf(head);
    if (isStill || head === null || surface === null || scroller === null) {
      return undefined;
    }
    return followScrolling({
      head,
      surface,
      scroller,
      parts,
      hasControls: () => hasControlsNow(),
      isReduced: () => isReducedNow(),
    });
  }, [headRef, surfaceRef, isStill, parts]);
}

type Page = {
  readonly head: HTMLElement;
  readonly surface: HTMLElement;
  readonly scroller: HTMLElement;
  readonly parts: HeadParts | null;
  readonly hasControls: () => boolean;
  readonly isReduced: () => boolean;
};

function followScrolling({
  head,
  surface,
  scroller,
  parts,
  hasControls,
  isReduced,
}: Page): () => void {
  const view = scroller.ownerDocument.defaultView ?? window;
  const place = (): number =>
    placeInPage(scroller.scrollTop, scroller.scrollHeight, scroller.clientHeight);
  // The parts measured last: when the page is left, they are gone from `parts` before it fades.
  let measuredParts: { bar: HTMLElement | null; tabs: HTMLElement | null };
  let layout = measure();
  let scrolled = place();
  let share = 0;
  let isInRow = false;
  let settling: { stop: () => void } | null = null;
  let turning: { stop: () => void } | null = null;
  let resting: number | undefined;
  let isAtRest = true;
  let isTouched = false;
  let handAt = Number.NEGATIVE_INFINITY;

  // Whether the tabs share the row of the head is up to the style sheet (`Tabs.module.css`).
  function rowTabs(): HTMLElement | null {
    const tabs = parts?.get('tabs') ?? null;
    return tabs !== null && getComputedStyle(tabs).position === 'sticky' ? tabs : null;
  }

  // The places of the parts in the page. A sticky element only tells where it stands now, so for
  // the moment of the measuring they all lie in the page.
  function measure(): HeadLayout {
    const bar = parts?.get('bar') ?? null;
    const tabs = rowTabs();
    measuredParts = { bar, tabs };
    const elements = [head, bar, tabs].filter((element) => element !== null);
    const origin = scroller.getBoundingClientRect().top - scroller.scrollTop;
    for (const element of elements) element.style.position = 'static';
    const spanOf = (element: HTMLElement): Span => {
      const { top, height } = element.getBoundingClientRect();
      return { top: top - origin, height };
    };
    const measured = {
      head: spanOf(head),
      bar: bar === null ? null : spanOf(bar),
      tabs: tabs === null ? null : spanOf(tabs),
    };
    for (const element of elements) element.style.position = '';
    return measured;
  }

  function show(): void {
    const places = headPlaces(layout, scrolled, share);
    const tabs = rowTabs();
    head.style.top = `${String(places.head)}px`;
    head.style.setProperty('--floating', String(places.floating));
    surface.style.height = `${String(places.surfaceHeight)}px`;
    surface.style.opacity = String(places.surfaceOpacity);
    parts?.get('bar')?.style.setProperty('top', `${String(places.bar)}px`);
    tabs?.style.setProperty('top', `${String(places.tabs)}px`);
    if (places.isInRow !== isInRow) {
      isInRow = places.isInRow;
      turnRow(tabs);
    }
  }

  // The tabs make room for the title and the controls beside them, or take the whole width again.
  function turnRow(tabs: HTMLElement | null): void {
    head.toggleAttribute('data-row', isInRow);
    turning?.stop();
    if (tabs === null) return;
    const actions = head.lastElementChild;
    const gap = Number.parseFloat(getComputedStyle(head).columnGap);
    const room = head.childElementCount > 2 && actions !== null ? actions.clientWidth + gap : 0;
    tabs.style.setProperty('--row-end', `${String(room)}px`);
    const from = Number.parseFloat(tabs.style.getPropertyValue('--row')) || 0;
    const isSeen = tabs.getBoundingClientRect().bottom > scroller.getBoundingClientRect().top;
    turning = animate(from, isInRow ? 1 : 0, {
      ...(isSeen && !isReduced() ? ROW : { duration: 0 }),
      onUpdate: (row) => {
        tabs.style.setProperty('--row', String(row));
      },
    });
  }

  function settle(target: 0 | 1): void {
    settling?.stop();
    settling = null;
    if (share === target) return;
    if (isReduced()) {
      share = target;
      show();
      return;
    }
    settling = animate(share, target, {
      ...SETTLE,
      onUpdate: (value) => {
        share = value;
        show();
      },
    });
  }

  function rest(): void {
    isAtRest = true;
    // A finger that only pauses keeps the head where it is.
    if (isTouched) return;
    const target = restingShare(share);
    settle(target);
    keepClear(target);
  }

  // An element the browser or the app scrolls to stops below the head, not behind it.
  function keepClear(target: 0 | 1): void {
    const room = target === 1 ? `${String(headTravel(layout))}px` : '';
    if (scroller.style.scrollPaddingTop !== room) scroller.style.scrollPaddingTop = room;
  }

  function waitForRest(): void {
    view.clearTimeout(resting);
    resting = view.setTimeout(rest, REST_MS);
  }

  function canReturn(): boolean {
    return hasControls() || layout.tabs !== null;
  }

  // The view area already belongs to the next page; this one fades away as it was.
  function isLeft(): boolean {
    return !scroller.contains(head);
  }

  function onScroll(): void {
    if (isLeft()) return;
    if (isAtRest) {
      layout = measure();
      isAtRest = false;
    }
    waitForRest();
    const to = place();
    if (to === scrolled || !canReturn()) {
      scrolled = to;
      return;
    }
    const now = performance.now();
    const isByHand = now - handAt < HAND_MS;
    if (isByHand) handAt = now;
    settling?.stop();
    settling = null;
    const next = shareAfter(share, scrolled, to, layout);
    share = isByHand ? next : Math.min(share, next);
    scrolled = to;
    show();
  }

  // The page or a part has another size, or a part has come or gone.
  function onLayout(): void {
    if (isLeft()) return;
    layout = measure();
    scrolled = place();
    show();
  }

  // Another tab or filter from far down the page: the new content begins right below it.
  function onContent(kind: HeadPartKind): void {
    const target = placeBelow(kind, layout);
    if (target === null || share === 0) return;
    if (scroller.scrollTop > target) scroller.scrollTop = target;
    scrolled = place();
    show();
  }

  // The page is left and fades away on top of the next one (`usePageDissolve`), whose head lies at
  // its place a little further down. This one goes there meanwhile, so that the back button does
  // not stand there twice.
  function land(): void {
    if (share < 1 || isReduced()) return;
    const { bar } = measuredParts;
    const tabs = isInRow ? measuredParts.tabs : null;
    const { floating, surfaceHeight, ...places } = headPlaces(layout, scrolled, share);
    const from = Math.max(places.head, layout.head.top - scrolled);
    const way = layout.head.top - from;
    animate(0, 1, {
      ...SETTLE,
      onUpdate: (progress) => {
        const down = way * progress;
        head.style.top = `${String(from + down)}px`;
        head.style.setProperty('--floating', String(floating * (1 - progress)));
        // The surface still reaches up to the edge of the view.
        surface.style.marginTop = `${String(-down)}px`;
        surface.style.height = `${String(surfaceHeight + down)}px`;
        bar?.style.setProperty('top', `${String(places.bar + down)}px`);
        tabs?.style.setProperty('top', `${String(places.tabs + down)}px`);
      },
    });
  }

  function onHand(): void {
    handAt = performance.now();
  }
  function onFinger(event: TouchEvent): void {
    // Marking many rows moves the finger as well, but it does not scroll (`useDragMarking`).
    if (!event.defaultPrevented) onHand();
  }
  function onKey(event: KeyboardEvent): void {
    if (SCROLL_KEYS.has(event.key) || (event.key === ' ' && event.shiftKey)) onHand();
  }
  function onTouch(event: TouchEvent): void {
    isTouched = event.touches.length > 0;
    if (!isTouched && isAtRest) rest();
  }
  function onFocus({ target }: FocusEvent): void {
    const isPart =
      target instanceof HTMLElement &&
      target.matches(':focus-visible') &&
      [head, parts?.get('bar'), rowTabs()].some((part) => part?.contains(target) === true);
    if (isPart && canReturn() && scrolled > 0) {
      settle(1);
      keepClear(1);
    }
  }

  const sizes = new ResizeObserver(onLayout);
  function watch(): void {
    sizes.disconnect();
    for (const element of [scroller, head.parentElement, parts?.get('bar'), rowTabs()]) {
      if (element !== null && element !== undefined) sizes.observe(element);
    }
  }
  watch();
  show();
  const stopListening = parts?.listen({
    onChange: () => {
      watch();
      onLayout();
    },
    onContent,
  });
  const passive = { passive: true } as const;
  scroller.addEventListener('scroll', onScroll, passive);
  scroller.addEventListener('wheel', onHand, passive);
  scroller.addEventListener('touchmove', onFinger, passive);
  scroller.addEventListener('touchstart', onTouch, passive);
  scroller.addEventListener('touchend', onTouch, passive);
  scroller.addEventListener('touchcancel', onTouch, passive);
  scroller.addEventListener('focusin', onFocus);
  view.addEventListener('keydown', onKey);
  return () => {
    land();
    stopListening?.();
    sizes.disconnect();
    settling?.stop();
    turning?.stop();
    view.clearTimeout(resting);
    scroller.style.scrollPaddingTop = '';
    scroller.removeEventListener('scroll', onScroll);
    scroller.removeEventListener('wheel', onHand);
    scroller.removeEventListener('touchmove', onFinger);
    scroller.removeEventListener('touchstart', onTouch);
    scroller.removeEventListener('touchend', onTouch);
    scroller.removeEventListener('touchcancel', onTouch);
    scroller.removeEventListener('focusin', onFocus);
    view.removeEventListener('keydown', onKey);
  };
}
