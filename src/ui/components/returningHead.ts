/** Where something lies in the page: its distance from the top of the page and its height, in px. */
export type Span = { readonly top: number; readonly height: number };

/** The parts of a page that come back together on scrolling up, at their places in the page. */
export type HeadLayout = {
  readonly head: Span;
  /** The filter above a list; `null` on a page without one. */
  readonly bar: Span | null;
  /** The tabs, where they share the row of the head (wide screens); otherwise `null`. */
  readonly tabs: Span | null;
};

/** Where the parts stand and how the surface behind them looks, in px from the top of the view. */
export type HeadPlaces = {
  readonly head: number;
  readonly bar: number;
  readonly tabs: number;
  /** Height of the surface, from the top edge of the view when the head is all there. */
  readonly surfaceHeight: number;
  readonly surfaceOpacity: number;
  /** 0 while the head lies in the page, 1 once content runs beneath it. */
  readonly floating: number;
  /** The tabs stand in the row of the head instead of below it. */
  readonly isInRow: boolean;
};

// The head keeps this distance to the top edge of the view, and the surface below it the same.
const AIR = 4;
// The surface appears while the head comes loose from the page, before any content reaches it.
const LOOSE_PX = 16;
// ... grows down behind the filter as soon as that one comes loose, too ...
const GROW_PX = 12;
// ... and is gone, with its shadow, a moment before the head has left the view.
const LEAVE_PX = 8;

function portion(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/**
 * How far the head and the filter move until they are out of view.
 */
export function headTravel({ head, bar }: HeadLayout): number {
  return AIR + head.height + (bar?.height ?? AIR);
}

/**
 * The place in the page at which the head begins to float: above it, it lies in the page as ever.
 */
export function floatsFrom({ head }: HeadLayout): number {
  return head.top - AIR;
}

/**
 * Where to scroll so that the content below a part begins right below it, with the head in view:
 * below the row with the tabs, or below the filter. `null` without that part.
 */
export function placeBelow(kind: 'bar' | 'tabs', layout: HeadLayout): number | null {
  const { head, bar, tabs } = layout;
  if (kind === 'tabs') return tabs === null ? null : tabs.top - tabsInRow(head, tabs);
  return bar === null ? null : bar.top - AIR - head.height;
}

function tabsInRow(head: Span, tabs: Span): number {
  return AIR + (head.height - tabs.height) / 2;
}

/**
 * The place of the view in its page without the bounce of iOS: beyond the end and before the top
 * the page only springs back, nobody scrolls up there.
 */
export function placeInPage(scrollTop: number, scrollHeight: number, clientHeight: number): number {
  return Math.min(Math.max(0, scrollTop), Math.max(0, scrollHeight - clientHeight));
}

/**
 * How much of the head is in view after scrolling from one place to another (0 to 1): it follows
 * the finger pixel by pixel, down out of the view and up into it (design I6-D2 B2). At the top of
 * the page it lies in the page itself and starts anew.
 */
export function shareAfter(share: number, from: number, to: number, layout: HeadLayout): number {
  return to <= floatsFrom(layout) ? 0 : portion(share - (to - from) / headTravel(layout));
}

/**
 * Where a head left halfway comes to rest: the way it is closer to.
 */
export function restingShare(share: number): 0 | 1 {
  return share > 0.5 ? 1 : 0;
}

/**
 * The places of all parts while the page is scrolled to `scrolled` and `share` of the head is in
 * view. They are upper limits (`top` of sticky elements): as long as a part lies further down in
 * the page, it stays there.
 */
export function headPlaces(layout: HeadLayout, scrolled: number, share: number): HeadPlaces {
  const { head, bar, tabs } = layout;
  const travel = headTravel(layout);
  const shown = share * travel;
  const hidden = travel - shown;
  const below = AIR + head.height;
  const headTop = AIR - hidden;
  const barTop = below - hidden;
  const floating = portion((headTop - (head.top - scrolled)) / LOOSE_PX);
  const behindBar = bar === null ? 0 : portion((barTop - (bar.top - scrolled)) / GROW_PX);
  return {
    head: headTop,
    bar: barTop,
    tabs: tabs === null ? 0 : tabsInRow(head, tabs) - hidden,
    surfaceHeight: below + AIR + behindBar * ((bar?.height ?? AIR) - AIR),
    surfaceOpacity: Math.min(floating, portion(shown / LEAVE_PX)),
    floating,
    // Before the tabs would touch the head.
    isInRow: tabs !== null && shown > 0 && tabs.top - scrolled < below,
  };
}
