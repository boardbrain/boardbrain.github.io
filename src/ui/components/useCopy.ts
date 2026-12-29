import { useState } from 'react';

const COPIED_MS = 2000;

/**
 * Copies a text to the clipboard and says for 2 s that it did, for buttons such as "Bericht
 * kopieren". Without clipboard access `onFailure` can show the text another way.
 */
export function useCopy(): {
  readonly isCopied: boolean;
  readonly copy: (text: string, onFailure?: () => void) => void;
} {
  const [isCopied, setIsCopied] = useState(false);
  return {
    isCopied,
    copy: (text, onFailure) => {
      // Inside the promise, so a browser without clipboard access lands in the same branch.
      Promise.resolve()
        .then(() => navigator.clipboard.writeText(text))
        .then(
          () => {
            setIsCopied(true);
            setTimeout(() => {
              setIsCopied(false);
            }, COPIED_MS);
          },
          (error: unknown) => {
            console.error('Copying to the clipboard failed', error);
            onFailure?.();
          },
        );
    },
  };
}
