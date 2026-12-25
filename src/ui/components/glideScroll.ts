import { animate, type AnimationPlaybackControls } from 'motion/react';
import { scrollerOf } from './scrollerOf';

const GLIDE = { duration: 0.35, ease: 'easeOut' } as const;
// A long way in the same time: it sets off softly and lands softly, so the eye can follow.
const TO_TOP = { duration: 0.4, ease: [0.3, 0.1, 0.2, 1] } as const;

/**
 * Moves a scroll area to a position: gliding with Motion, at once with reduced motion. Returns the
 * running glide, so a newer one can stop it.
 */
export function glideScroll(
  scroller: HTMLElement,
  to: { readonly left: number; readonly top: number },
  isReduced: boolean,
  transition: typeof GLIDE | typeof TO_TOP = GLIDE,
  onEnd?: () => void,
): AnimationPlaybackControls | null {
  if (isReduced) {
    scroller.scrollTo(to.left, to.top);
    onEnd?.();
    return null;
  }
  const fromLeft = scroller.scrollLeft;
  const fromTop = scroller.scrollTop;
  return animate(0, 1, {
    ...transition,
    onUpdate: (share) => {
      scroller.scrollTo(
        fromLeft + (to.left - fromLeft) * share,
        fromTop + (to.top - fromTop) * share,
      );
    },
    ...(onEnd !== undefined && { onComplete: onEnd }),
  });
}

/**
 * Glides the page around `element` to its top. Whoever touches the page or turns the wheel
 * meanwhile takes over. Returns how to stop the glide.
 *
 * What opens above the content makes Chromium move the page itself, to keep the content in its
 * place (scroll anchoring; Safari has none). On a slow device it did so between two steps of the
 * glide, and the page jerked back for one frame. So it leaves the page alone meanwhile.
 */
export function glideToTop(element: HTMLElement, isReduced: boolean): () => void {
  const scroller = scrollerOf(element);
  if (scroller === null) return () => undefined;
  // Before the place is read: that already lays out the page with what has opened.
  scroller.style.setProperty('overflow-anchor', 'none');
  const end = (): void => {
    scroller.style.removeProperty('overflow-anchor');
    scroller.removeEventListener('pointerdown', stop);
    scroller.removeEventListener('wheel', stop);
  };
  if (scroller.scrollTop <= 0) {
    end();
    return () => undefined;
  }
  const top = { left: scroller.scrollLeft, top: 0 };
  const glide = glideScroll(scroller, top, isReduced, TO_TOP, end);
  function stop(): void {
    glide?.stop();
    end();
  }
  scroller.addEventListener('pointerdown', stop, { passive: true });
  scroller.addEventListener('wheel', stop, { passive: true });
  return stop;
}
