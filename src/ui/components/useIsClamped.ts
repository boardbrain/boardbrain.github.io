import { useLayoutEffect, useState, type RefObject } from 'react';

// Marks a text that is cut after a few lines: `<small data-clamp>`.
const CLAMP_SELECTOR = '[data-clamp]';
const CLAMP_PROPERTY = '-webkit-line-clamp';

// The cut texts inside `roots`. Newer WebKit leaves the cut lines out of `scrollHeight`, so the
// clamp is lifted for the moment of measuring; the text keeps its height, and nothing moves. All
// texts in one pass: one by one, each card would lay out the whole list again.
function cutTextsIn(roots: readonly ParentNode[]): ReadonlySet<Element> {
  const texts = roots.flatMap((root) => [...root.querySelectorAll<HTMLElement>(CLAMP_SELECTOR)]);
  const shown = texts.map((text) => text.clientHeight);
  texts.forEach((text, index) => {
    text.style.setProperty('height', `${String(shown[index])}px`);
    text.style.setProperty(CLAMP_PROPERTY, 'none');
  });
  const cut = texts.filter((text, index) => text.scrollHeight > (shown[index] ?? 0) + 1);
  for (const text of texts) {
    text.style.removeProperty('height');
    text.style.removeProperty(CLAMP_PROPERTY);
  }
  return new Set(cut);
}

function hasCutText(element: Element, cut: ReadonlySet<Element>): boolean {
  return [...element.querySelectorAll(CLAMP_SELECTOR)].some((text) => cut.has(text));
}

// React runs the layout effects of all new cards in a row: the first one measures the whole page,
// the others use its result.
let cutOnPage: ReadonlySet<Element> | null = null;

function cutTextsOnPage(): ReadonlySet<Element> {
  if (cutOnPage === null) {
    cutOnPage = cutTextsIn([document]);
    queueMicrotask(() => {
      cutOnPage = null;
    });
  }
  return cutOnPage;
}

// One observer for all cards, so cards that change their size together are measured together.
const listeners = new Map<Element, (isClamped: boolean) => void>();
let observer: ResizeObserver | null = null;

function onResize(element: Element, listener: (isClamped: boolean) => void): () => void {
  observer ??= new ResizeObserver((entries) => {
    const cut = cutTextsIn(entries.map(({ target }) => target));
    for (const { target } of entries) {
      listeners.get(target)?.(hasCutText(target, cut));
    }
  });
  const shared = observer;
  listeners.set(element, listener);
  shared.observe(element);
  return () => {
    listeners.delete(element);
    shared.unobserve(element);
  };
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
    setIsClamped(hasCutText(element, cutTextsOnPage()));
    return onResize(element, setIsClamped);
  }, [ref]);
  return isClamped;
}
