import type { KeyboardEvent } from 'react';

/**
 * What a field of a chain needs: its chain, its place in it (not for a chain that fills gaps in the
 * order of the screen), the key label and the key handler.
 */
export type FieldChainProps = {
  readonly 'data-chain': string;
  readonly 'data-chain-index'?: number;
  readonly enterKeyHint: 'next' | 'done';
  readonly onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
};

function isTypable(element: Element | null): element is HTMLInputElement {
  return element instanceof HTMLInputElement && !element.disabled && !element.readOnly;
}

/**
 * K-22: the fields of one section form a chain. The key at the bottom right of the phone keyboard
 * reads "Weiter" and moves to the next field of the chain, in the order given by `index`; in the
 * last field it reads "Fertig" and only closes the keyboard. It never stores and never leaves the
 * section. Fields that cannot be typed into are skipped.
 */
export function fieldChain(chain: string, index: number, count: number): FieldChainProps {
  return {
    'data-chain': chain,
    'data-chain-index': index,
    enterKeyHint: index < count - 1 ? 'next' : 'done',
    onKeyDown: (event) => {
      if (event.key !== 'Enter' || event.nativeEvent.isComposing) {
        return;
      }
      event.preventDefault();
      const field = event.currentTarget;
      const scope = field.form ?? field.ownerDocument;
      for (let next = index + 1; next < count; next += 1) {
        const candidate = scope.querySelector(
          `[data-chain="${chain}"][data-chain-index="${String(next)}"]`,
        );
        if (isTypable(candidate)) {
          candidate.focus();
          return;
        }
      }
      field.blur();
    },
  };
}

/**
 * K-32: a chain that only fills gaps, like the points of a result. "Weiter" moves to the topmost
 * empty field of the chain on the screen, also above the current one, and skips fields that are
 * already filled; when no other field is empty the key reads "Fertig" and only closes the keyboard.
 * `hasEmptyOther` tells whether another field of the chain is still empty, for the key label.
 */
export function emptyFieldChain(chain: string, hasEmptyOther: boolean): FieldChainProps {
  return {
    'data-chain': chain,
    enterKeyHint: hasEmptyOther ? 'next' : 'done',
    onKeyDown: (event) => {
      if (event.key !== 'Enter' || event.nativeEvent.isComposing) {
        return;
      }
      event.preventDefault();
      const field = event.currentTarget;
      const scope = field.form ?? field.ownerDocument;
      // The order of the document is the order on the screen: the rows glide only by transform.
      const next = [...scope.querySelectorAll(`[data-chain="${chain}"]`)]
        .filter(isTypable)
        .find((candidate) => candidate !== field && candidate.value.trim() === '');
      if (next !== undefined) {
        next.focus();
        return;
      }
      field.blur();
    },
  };
}

/**
 * K-22: the key of the phone keyboard in a field that is a section of its own: it reads
 * "Fertig" and only closes the keyboard, it never stores the form.
 */
export function closeKeyboardOnEnter(event: KeyboardEvent<HTMLInputElement>): void {
  if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
    event.preventDefault();
    event.currentTarget.blur();
  }
}
