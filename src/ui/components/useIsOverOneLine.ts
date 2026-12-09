import { useLayoutEffect, useState, type RefObject } from 'react';

/**
 * Whether `probe`, a hidden copy of a text in one line, is wider than `box`; measured again
 * whenever one of them changes its size (ResizeObserver, an external system), e.g. when the font
 * has loaded, before the page is painted. The probe keeps the full style, so the answer does not
 * change when the box switches to a smaller style for a long text (K-42).
 */
export function useIsOverOneLine(
  box: RefObject<HTMLElement | null>,
  probe: RefObject<HTMLElement | null>,
): boolean {
  const [isOver, setIsOver] = useState(false);
  useLayoutEffect(() => {
    const boxElement = box.current;
    const probeElement = probe.current;
    if (boxElement === null || probeElement === null) {
      return undefined;
    }
    const measure = (): void => {
      setIsOver(probeElement.getBoundingClientRect().width > boxElement.clientWidth + 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(boxElement);
    observer.observe(probeElement);
    return () => {
      observer.disconnect();
    };
  }, [box, probe]);
  return isOver;
}
