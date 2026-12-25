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
): AnimationPlaybackControls | null {
  if (isReduced) {
    scroller.scrollTo(to.left, to.top);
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
  });
}

/**
 * Glides the page around `element` to its top. Whoever touches the page or turns the wheel
 * meanwhile takes over. Returns how to stop the glide.
 */
export function glideToTop(element: HTMLElement, isReduced: boolean): () => void {
  const scroller = scrollerOf(element);
  if (scroller === null || scroller.scrollTop <= 0) return () => undefined;
  const glide = glideScroll(scroller, { left: scroller.scrollLeft, top: 0 }, isReduced, TO_TOP);
  const stop = (): void => {
    glide?.stop();
    scroller.removeEventListener('pointerdown', stop);
    scroller.removeEventListener('wheel', stop);
  };
  scroller.addEventListener('pointerdown', stop, { passive: true });
  scroller.addEventListener('wheel', stop, { passive: true });
  return stop;
}
