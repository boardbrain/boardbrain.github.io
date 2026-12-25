import { createContext, useContext, useLayoutEffect, type RefObject } from 'react';

/** What comes and goes with the head of a page: the filter above a list, or the tabs. */
export type HeadPartKind = 'bar' | 'tabs';

/** What the head wants to hear of its parts. */
export type HeadPartsListener = {
  /** A part has come or gone. */
  readonly onChange: () => void;
  /** Another tab was chosen; its content is already in the page. */
  readonly onTab: () => void;
};

/** The parts of one page, known to its head. */
export type HeadParts = {
  readonly get: (kind: HeadPartKind) => HTMLElement | null;
  readonly add: (kind: HeadPartKind, element: HTMLElement) => () => void;
  readonly tabChosen: () => void;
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
          current?.onChange();
        }
      };
    },
    tabChosen: () => {
      current?.onTab();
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
