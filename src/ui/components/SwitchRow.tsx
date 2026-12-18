import type { Ref } from 'react';
import { cx } from './classNames';
import { PressableButton } from './Pressable';
import styles from './SwitchRow.module.css';

type SwitchRowProps = {
  readonly title: string;
  /** Line below the title. */
  readonly note: string;
  readonly isOn: boolean;
  /** Greyed and not tappable, e.g. while a rule fixes the value (US-SP-05 AK-4). */
  readonly isLocked?: boolean;
  /** Not tappable, without greying. */
  readonly isDisabled?: boolean;
  /** A row of a grouped box, without its own frame (design I6-B, PO 19.12.2026). */
  readonly isInGroup?: boolean;
  readonly onToggle: () => void;
  readonly ref?: Ref<HTMLButtonElement>;
};

/**
 * A row with title, note and switch, as in the table editor (design I1-F) and the settings
 * (design I6-B).
 */
export function SwitchRow({
  title,
  note,
  isOn,
  isLocked = false,
  isDisabled = false,
  isInGroup = false,
  onToggle,
  ref,
}: SwitchRowProps): React.JSX.Element {
  return (
    <PressableButton
      ref={ref}
      type="button"
      className={cx(styles.row, isInGroup && styles.inGroup, isLocked && styles.locked)}
      role="switch"
      aria-checked={isOn}
      disabled={isLocked || isDisabled}
      onClick={onToggle}
    >
      <span className={styles.text}>
        <strong>{title}</strong>
        <span className={styles.note}>{note}</span>
      </span>
      <span className={isOn ? styles.on : styles.off} aria-hidden="true" />
    </PressableButton>
  );
}
