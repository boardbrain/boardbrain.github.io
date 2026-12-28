import type { ReactNode } from 'react';
import { hasTwoColors, type AccentColor } from '@/core/settings';
import { cx } from '@/ui/components/classNames';
import styles from './AccentDot.module.css';

/**
 * The dot of an accent colour (US-GB-01 AK-2, design I6-C P1): large the colour of the buttons and,
 * for an accent of two colours, small the one of symbols and links. Decorative; the name stands
 * beside it.
 */
export function AccentDot({
  accent,
  isSmall = false,
  children,
}: {
  readonly accent: AccentColor;
  /** In the folded row "Design" instead of the choice. */
  readonly isSmall?: boolean;
  /** The tick of the chosen colour. */
  readonly children?: ReactNode;
}): React.JSX.Element {
  return (
    <span
      className={cx(styles.dot, isSmall && styles.small)}
      style={{ background: `var(--color-accent-${accent})` }}
      aria-hidden="true"
    >
      {children}
      {hasTwoColors(accent) && (
        <span
          className={styles.second}
          style={{ background: `var(--color-accent-${accent}-text)` }}
        />
      )}
    </span>
  );
}
