import { useLayoutEffect, useState, type RefObject } from 'react';

// Marks a text that is cut after a few lines: `<small data-clamp>`.
const CLAMP_ATTRIBUTE = 'data-clamp';

const CHARACTERS = new Intl.Segmenter('de', { granularity: 'grapheme' });

// The last thing to see in a text: a piece of text or a picture, e.g. the coin of a seat.
function endOf(node: Node): Text | SVGElement | null {
  if (node instanceof SVGElement) {
    return node;
  }
  if (node instanceof Text) {
    return node.data.trim() === '' ? null : node;
  }
  for (let child = node.lastChild; child !== null; child = child.previousSibling) {
    const end = endOf(child);
    if (end !== null) {
      return end;
    }
  }
  return null;
}

// Where the end of a text is drawn: its last whole character, also an emoji of several signs.
function boxesOf(end: Text | SVGElement): readonly DOMRect[] {
  if (end instanceof SVGElement) {
    return [...end.getClientRects()];
  }
  const length = end.data.trimEnd().length;
  const range = document.createRange();
  range.setStart(end, CHARACTERS.segment(end.data).containing(length - 1)?.index ?? length - 1);
  range.setEnd(end, length);
  return [...range.getClientRects()];
}

// A text is cut if its end is not to be seen. `scrollHeight` does not tell it everywhere: newer
// WebKit leaves the cut lines out of it and gives their characters no width, other browsers draw
// them below the box. Only reading keeps it fast: lifting the clamp to measure lays out the whole
// page again, which took WebKit half a second with 50 cards.
function isCut(text: HTMLElement): boolean {
  const box = text.getBoundingClientRect();
  const end = endOf(text);
  if (box.height === 0 || end === null) {
    return false;
  }
  return !boxesOf(end).some(({ width, top }) => width > 0 && top < box.bottom - 1);
}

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
      setIsClamped(texts.some(isCut));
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
