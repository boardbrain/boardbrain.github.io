import { useState, type ReactNode } from 'react';
import { createHeadParts, HeadPartsContext } from './headParts';

/**
 * Around the head of a page and its content, so that the head finds the filter and the tabs that
 * come back with it on scrolling up (design I6-D2).
 */
export function HeadPartsProvider({
  children,
}: {
  readonly children: ReactNode;
}): React.JSX.Element {
  const [parts] = useState(createHeadParts);
  return <HeadPartsContext value={parts}>{children}</HeadPartsContext>;
}
