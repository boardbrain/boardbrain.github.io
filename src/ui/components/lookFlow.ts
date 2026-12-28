import { animateView } from 'motion/react';

type Point = { readonly x: number; readonly y: number };

/** Design I6-C: the hidden design spreads as a circle from the finger once it is found. */
const SPREAD = { duration: 0.55, ease: 'easeInOut', interrupt: 'immediate' } as const;
/** Every other change of design or accent colour flows over evenly. */
const FADE = { duration: 0.4, ease: 'easeInOut', interrupt: 'immediate' } as const;
/** Frames the browser may take to hand the page back after a transition was cut short. */
const HAND_BACK_FRAMES = 10;

/** Plays the changes of the look and keeps the page usable meanwhile (US-GB-01, NFA-GB-04). */
export type LookFlow = {
  /** "Glas" is found: the circle starts where the user tapped last, otherwise in the middle. */
  spread(update: () => void): Promise<void>;
  /** Another design or accent colour. */
  fade(update: () => void): Promise<void>;
  /** Stops listening for taps. */
  stop(): void;
};

/**
 * Creates the transitions of the look for a browser window. While a view transition runs, the
 * browser gives every tap to the root element, so a quick second tap would be lost. Here it ends
 * the transition and reaches what lies below the finger.
 */
export function createLookFlow(scope: Window = window): LookFlow {
  const { document } = scope;
  const root = document.documentElement;
  const listening = new AbortController();
  // Without view transitions the look changes at once, and no tap is lost.
  const isSupported = 'startViewTransition' in document;
  let lastTap: Point | null = null;

  function transitionAnimations(): readonly Animation[] {
    return document
      .getAnimations()
      .filter(
        ({ effect }) =>
          effect instanceof KeyframeEffect &&
          effect.pseudoElement?.startsWith('::view-transition') === true,
      );
  }

  function finish(): void {
    for (const animation of transitionAnimations()) {
      animation.finish();
    }
  }

  // A circle that has ended stays in force for the next transition of the page and would cut it off
  // at the corners after the screen was turned.
  function forgetEnded(): void {
    for (const animation of isSupported ? transitionAnimations() : []) {
      if (animation.playState === 'finished') {
        animation.cancel();
      }
    }
  }

  function tapBelow({ x, y }: Point, framesLeft = HAND_BACK_FRAMES): void {
    const hit = document.elementFromPoint(x, y);
    if (hit === root && framesLeft > 0) {
      scope.requestAnimationFrame(() => {
        tapBelow({ x, y }, framesLeft - 1);
      });
      return;
    }
    hit?.closest<HTMLElement>('a, button')?.click();
  }

  if (isSupported) {
    const options = { capture: true, signal: listening.signal };
    document.addEventListener(
      'pointerdown',
      ({ clientX: x, clientY: y }) => {
        lastTap = { x, y };
        finish();
      },
      options,
    );
    // The body covers the page, so only a transition makes the root the target of a tap, also one
    // that began between press and release.
    document.addEventListener(
      'click',
      (event) => {
        if (event.target === root) {
          finish();
          tapBelow({ x: event.clientX, y: event.clientY });
        }
      },
      options,
    );
  }

  return {
    async spread(update) {
      forgetEnded();
      const { innerWidth: width, innerHeight: height } = scope;
      const { x, y } = lastTap ?? { x: width / 2, y: height / 2 };
      const radius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
      const circle = (size: number): string =>
        `circle(${String(Math.ceil(size))}px at ${String(x)}px ${String(y)}px)`;
      await animateView(update, SPREAD).new({ clipPath: [circle(0), circle(radius)] });
    },
    async fade(update) {
      forgetEnded();
      // Motion leaves the page as a whole out unless it is asked for.
      await animateView(update, FADE).layout();
    },
    stop() {
      listening.abort();
    },
  };
}
