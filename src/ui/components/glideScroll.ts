import { animate, type AnimationPlaybackControls } from 'motion/react';
import { scrollerOf } from './scrollerOf';

const NEAR = { duration: 0.35, ease: 'easeOut' } as const;
// A long way in about the same time: it sets off softly and lands softly, so the eye can follow.
const FAR = { duration: 0.4, ease: [0.3, 0.1, 0.2, 1] } as const;

/**
 * Moves a scroll area to a position: gliding with Motion, at once with reduced motion. Returns the
 * running glide, so a newer one can stop it.
 */
export function glideScroll(
  scroller: HTMLElement,
  to: { readonly left: number; readonly top: number },
  isReduced: boolean,
): AnimationPlaybackControls | null {
  if (isReduced) {
    scroller.scrollTo(to.left, to.top);
    return null;
  }
  const fromLeft = scroller.scrollLeft;
  const fromTop = scroller.scrollTop;
  return animate(0, 1, {
    ...NEAR,
    onUpdate: (share) => {
      scroller.scrollTo(
        fromLeft + (to.left - fromLeft) * share,
        fromTop + (to.top - fromTop) * share,
      );
    },
  });
}

// The glide of a page, by its scroll area: a newer one takes over instead of pulling against it.
const pageGlides = new WeakMap<
  HTMLElement,
  { readonly stop: () => void; readonly isToTop: boolean }
>();

type PageGlide = {
  /** Where to; asked once the page lies still. */
  readonly findTop: () => number;
  readonly transition: typeof NEAR | typeof FAR;
  readonly isReduced: boolean;
  readonly isToTop?: boolean;
  /** Whether the page still shows what the glide leads to. */
  readonly isCurrent?: () => boolean;
};

/**
 * Glides a page up or down. Whoever touches the page or turns the wheel meanwhile takes over: the
 * page stands still at once, so a tap ends where it began (K-58). The gliding of the browser
 * (`behavior: 'smooth'`) moves on under the finger, and the tap is lost.
 *
 * What opens above the content makes Chromium move the page itself, to keep the content in its
 * place (scroll anchoring; Safari has none). On a slow device it did so between two steps of the
 * glide, and the page jerked back for one frame. So it leaves the page alone meanwhile.
 */
function glidePage(
  scroller: HTMLElement,
  { findTop, transition, isReduced, isToTop = false, isCurrent = () => true }: PageGlide,
): () => void {
  pageGlides.get(scroller)?.stop();
  // Before the place is read: that already lays out the page with what has opened.
  scroller.style.setProperty('overflow-anchor', 'none');
  let glide: AnimationPlaybackControls | null = null;
  let isStopped = false;
  const end = (): void => {
    scroller.style.removeProperty('overflow-anchor');
    scroller.removeEventListener('pointerdown', stop, true);
    scroller.removeEventListener('wheel', stop, true);
    if (pageGlides.get(scroller)?.stop === stop) pageGlides.delete(scroller);
  };
  function stop(): void {
    // First: Motion takes a stopped animation to the present moment, and the page would move once
    // more in the middle of the press.
    isStopped = true;
    glide?.stop();
    end();
  }
  const top = findTop();
  if (scroller.scrollTop === top) {
    end();
    return stop;
  }
  if (isReduced) {
    scroller.scrollTop = top;
    end();
    return stop;
  }
  pageGlides.set(scroller, { stop, isToTop });
  scroller.addEventListener('pointerdown', stop, { passive: true, capture: true });
  scroller.addEventListener('wheel', stop, { passive: true, capture: true });
  glide = animate(scroller.scrollTop, top, {
    ...transition,
    onUpdate: (place) => {
      if (isStopped) return;
      if (isCurrent()) scroller.scrollTop = place;
      else stop();
    },
    onComplete: end,
  });
  return stop;
}

/** Glides the page around `element` to its top. Returns how to stop the glide. */
export function glideToTop(element: HTMLElement, isReduced: boolean): () => void {
  const scroller = scrollerOf(element);
  if (scroller === null) return () => undefined;
  return glidePage(scroller, {
    // Pulled beyond its top, iOS brings the page back itself.
    findTop: () => Math.min(0, scroller.scrollTop),
    transition: FAR,
    isReduced,
    isToTop: true,
  });
}

/**
 * Glides the page just far enough to show `element` whole (`nearest`), or until it stands in the
 * middle (`center`). Without motion it is there at once. On its way to the top the page does not
 * stop short for something that has opened there, such as the search (E-115).
 */
export function glideIntoView(
  element: Element,
  block: 'nearest' | 'center',
  isReduced: boolean,
): void {
  const scroller = scrollerOf(element);
  if (scroller === null || isReduced) {
    element.scrollIntoView({ block, behavior: 'auto' });
    return;
  }
  if (block === 'nearest' && pageGlides.get(scroller)?.isToTop === true) return;
  glidePage(scroller, {
    // The browser knows the place, also below a floating head (`scroll-padding`): it goes there and
    // back before it draws.
    findTop: () => {
      const from = scroller.scrollTop;
      element.scrollIntoView({ block, behavior: 'instant' });
      const top = scroller.scrollTop;
      scroller.scrollTop = from;
      return top;
    },
    transition: block === 'center' ? FAR : NEAR,
    isReduced,
    // The view area stays when the page changes: the next page keeps its own place.
    isCurrent: () => scroller.contains(element),
  });
}
