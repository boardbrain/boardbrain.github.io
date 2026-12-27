import { firstLetter } from './firstLetter';
import { cx } from './classNames';
import styles from './Initial.module.css';

/**
 * The sign of a person inside a coin, a seat or a swatch: the first letter of their name, or its
 * emoji. It stands in the middle of the shape with the system font of every device (K-43). The
 * shape around it gives size and colour; decorative, the name stands beside it.
 */
export function Initial({
  name,
  className,
}: {
  readonly name: string;
  readonly className?: string | undefined;
}): React.JSX.Element {
  return <span className={cx(styles.initial, className)}>{firstLetter(name)}</span>;
}
