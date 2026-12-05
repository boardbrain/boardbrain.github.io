import type { ComponentProps } from 'react';
import { cx } from './classNames';
import { PressableButton } from './Pressable';
import styles from './OptionalButton.module.css';

/**
 * A button for an optional action, apart from the main action of a view (design I4-C K3,
 * Architecture 13.4): orange text and border, transparent inside, e.g. "Sicherungspunkt anlegen".
 * Lighter than the orange main button, more colourful than the grey second button.
 */
export function OptionalButton({
  className,
  ...props
}: ComponentProps<typeof PressableButton>): React.JSX.Element {
  return <PressableButton {...props} className={cx(styles.optional, className)} />;
}
