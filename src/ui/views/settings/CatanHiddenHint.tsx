import { t } from '@/i18n/t';
import { cx } from '@/ui/components/classNames';
import { PressableLink } from '@/ui/components/Pressable';
import { CATAN_SETTING_LINK } from './settingsLink';
import styles from './CatanHiddenHint.module.css';

/**
 * Small line where Catan is missing because of "Ich hasse Catan!" (design I6-B N2, T2): what is
 * hidden and a link to the settings, where the switch lights up.
 */
export function CatanHiddenHint({
  text = t('einstellungen.ausgeblendet'),
  isBox = false,
}: {
  /** What the line says; by default "Catan ausgeblendet". */
  readonly text?: string;
  /** As a box above content, e.g. on a table "Nur Catan"; otherwise a centred line. */
  readonly isBox?: boolean;
}): React.JSX.Element {
  return (
    <p className={cx(styles.hint, isBox && styles.box)}>
      <span>{text}</span>
      <span aria-hidden="true">·</span>
      <PressableLink to="/einstellungen" state={CATAN_SETTING_LINK} className={styles.link}>
        {t('einstellungen.zuDenEinstellungen')}
      </PressableLink>
    </p>
  );
}
