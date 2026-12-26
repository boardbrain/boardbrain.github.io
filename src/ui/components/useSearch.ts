import { useRef, useState, type RefObject } from 'react';
import { useTopOfPage } from './useTopOfPage';

/**
 * The search of a list: whether its row below the head is open and what is typed there.
 */
export type Search = {
  readonly isOpen: boolean;
  readonly query: string;
  readonly setQuery: (query: string) => void;
  /** The magnifier: opens the row, or closes it; an open row out of view it leads to. */
  readonly toggle: () => void;
  /** The cross beside the field: empties and closes it. */
  readonly close: () => void;
};

/**
 * The search of a page, for `SearchButton` in its head and `SearchRow` below. The field itself is
 * not part of `Search`, so that a page may read the rest while it renders.
 */
export function useSearch(): [Search, RefObject<HTMLInputElement | null>] {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const fieldRef = useRef<HTMLInputElement>(null);
  const { leadTo } = useTopOfPage();
  const show = (shouldOpen: boolean): void => {
    setIsOpen(shouldOpen);
    setQuery('');
  };
  const search: Search = {
    isOpen,
    query,
    setQuery,
    toggle: () => {
      if (isOpen && leadTo(fieldRef.current)) return;
      show(!isOpen);
    },
    close: () => {
      show(false);
    },
  };
  return [search, fieldRef];
}
