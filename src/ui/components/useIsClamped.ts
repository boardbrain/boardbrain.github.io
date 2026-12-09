import { useLayoutEffect, useState, type RefObject } from 'react';

// Marks a text that is cut after a few lines: `<small data-clamp>`.
const CLAMP_ATTRIBUTE = 'data-clamp';

/**
 * Whether a text marked with `data-clamp` inside the element in `ref` is cut, e.g. a long
 * note shown in two lines (I4-F); measured again whenever the element changes its size
 * (ResizeObserver, an external system), before the page is painted.
 */
export function useIsClamped(ref: RefObject<HTMLElement | null>): boolean {
  const [isClamped, setIsClamped] = useState(false);
  useLayoutEffect(() => {
    const element = ref.current;
    if (element === null) {
      return undefined;
    }
    const measure = (): void => {
      const texts = [...element.querySelectorAll<HTMLElement>(`[${CLAMP_ATTRIBUTE}]`)];
      setIsClamped(texts.some((text) => text.scrollHeight > text.clientHeight + 1));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [ref]);
  return isClamped;
}
