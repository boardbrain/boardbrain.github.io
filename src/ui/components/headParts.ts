import { createContext, useContext, useLayoutEffect, useRef, type RefObject } from 'react';

/** What comes and goes with the head of a page: the filter above a list, or the tabs. */
export type HeadPartKind = 'bar' | 'tabs';

/** What the head wants to hear of its parts. */
export type HeadPartsListener = {
  /** A part has come or gone. */
  readonly onChange: () => void;
  /** What follows below a part is new, and already in the page: another tab, another choice. */
  readonly onContent: (kind: HeadPartKind) => void;
};

/** The parts of one page, known to its head. */
export type HeadParts = {
  readonly get: (kind: HeadPartKind) => HTMLElement | null;
  readonly add: (kind: HeadPartKind, element: HTMLElement) => () => void;
  readonly contentChanged: (kind: HeadPartKind) => void;
  readonly listen: (listener: HeadPartsListener) => () => void;
};

/**
 * The parts of a page that has just opened: none yet.
 */
export function createHeadParts(): HeadParts {
  const elements = new Map<HeadPartKind, HTMLElement>();
  let current: HeadPartsListener | null = null;
  return {
    get: (kind) => elements.get(kind) ?? null,
    add: (kind, element) => {
      elements.set(kind, element);
      current?.onChange();
      return () => {
        // The next tab may have brought its own filter already.
        if (elements.get(kind) === element) {
          elements.delete(kind);
          // Once React is done: a part also goes with its whole page, whose head then stays as it is.
          queueMicrotask(() => current?.onChange());
        }
      };
    },
    contentChanged: (kind) => {
      current?.onContent(kind);
    },
    listen: (listener) => {
      current = listener;
      return () => {
        current = null;
      };
    },
  };
}

/** Set by `HeadPartsProvider`. */
export const HeadPartsContext = createContext<HeadParts | null>(null);

/**
 * The parts of the page around; `null` on a page without a filter and tabs.
 */
export function useHeadParts(): HeadParts | null {
  return useContext(HeadPartsContext);
}

/**
 * Makes an element a part of the head of its page.
 */
export function useHeadPart(kind: HeadPartKind, ref: RefObject<HTMLElement | null>): void {
  const parts = useHeadParts();
  // The head outside of React moves the element itself (external system: the DOM).
  useLayoutEffect(() => {
    const element = ref.current;
    return parts === null || element === null ? undefined : parts.add(kind, element);
  }, [parts, kind, ref]);
}

/**
 * For new content below a part, e.g. of another tab: chosen from far down, it begins right below
 * the head instead of somewhere in its middle.
 * @param shown What is chosen; another value means new content.
 */
export function useContentBelow(kind: HeadPartKind, shown: string | null): void {
  const parts = useHeadParts();
  const before = useRef(shown);
  // The place of the view (external system).
  useLayoutEffect(() => {
    if (before.current !== shown) {
      before.current = shown;
      parts?.contentChanged(kind);
    }
  }, [parts, kind, shown]);
}
