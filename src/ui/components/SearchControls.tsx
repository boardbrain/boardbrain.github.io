import type { RefObject } from 'react';
import { CloseIcon, SearchIcon } from './Icons';
import { PressableButton } from './Pressable';
import { Unfold } from './Unfold';
import type { Search } from './useSearch';
import { useFocusAtTop } from './useTopOfPage';
import styles from './SearchControls.module.css';

/**
 * Texts of a search: the magnifier, the field and the cross.
 */
export type SearchLabels = {
  readonly open: string;
  readonly field: string;
  readonly close: string;
};

/**
 * The round magnifier that opens a search, as on "Personen" and "Tische" (design I1-E).
 */
export function SearchButton({
  labels,
  search,
  className,
}: {
  readonly labels: SearchLabels;
  readonly search: Search;
  readonly className: string | undefined;
}): React.JSX.Element {
  return (
    <PressableButton
      type="button"
      className={className}
      aria-label={labels.open}
      aria-expanded={search.isOpen}
      onClick={search.toggle}
    >
      <SearchIcon />
    </PressableButton>
  );
}

type SearchRowProps = {
  readonly labels: SearchLabels;
  readonly search: Search;
  /** From `useSearch`. */
  readonly fieldRef: RefObject<HTMLInputElement | null>;
  readonly closeClassName: string | undefined;
};

/**
 * The search row below the head: a field that filters while typing and a cross that empties and
 * closes it. It opens and closes smoothly; opened from far down the page, the page glides up to it.
 */
export function SearchRow(props: SearchRowProps): React.JSX.Element {
  return (
    <Unfold isOpen={props.search.isOpen}>
      <OpenRow {...props} />
    </Unfold>
  );
}

function OpenRow({ labels, search, fieldRef, closeClassName }: SearchRowProps): React.JSX.Element {
  useFocusAtTop(fieldRef);
  return (
    <div className={styles.searchRow}>
      <input
        ref={fieldRef}
        className={styles.searchInput}
        type="search"
        autoComplete="off"
        enterKeyHint="search"
        aria-label={labels.field}
        placeholder={labels.field}
        value={search.query}
        onChange={(event) => {
          search.setQuery(event.target.value);
        }}
      />
      <PressableButton
        type="button"
        className={closeClassName}
        aria-label={labels.close}
        onClick={search.close}
      >
        <CloseIcon />
      </PressableButton>
    </div>
  );
}
