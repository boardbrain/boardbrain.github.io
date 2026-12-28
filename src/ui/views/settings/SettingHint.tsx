import { t } from '@/i18n/t';
import { cx } from '@/ui/components/classNames';
import { PressableLink } from '@/ui/components/Pressable';
import type { SettingKey, SettingsLinkState } from './settingsLink';
import styles from './SettingHint.module.css';

/**
 * Small line where a setting changes what is shown: what it does here and a link to the settings,
 * where its switch lights up. "Catan ausgeblendet" where Catan is missing (design I6-B N2, T2),
 * "Freundliche Statistik" below the statistics (design I6-B2 F2).
 */
export function SettingHint({
  text,
  setting,
  isBox = false,
}: {
  readonly text: string;
  readonly setting: SettingKey;
  /** As a box above content, e.g. on a table "Nur Catan"; otherwise a centred line. */
  readonly isBox?: boolean;
}): React.JSX.Element {
  const state: SettingsLinkState = { highlight: setting };
  return (
    <p className={cx(styles.hint, isBox && styles.box)}>
      <span className={styles.text}>{text}</span>
      <PressableLink to="/einstellungen" state={state} className={styles.link}>
        {t('einstellungen.zuDenEinstellungen')}
      </PressableLink>
    </p>
  );
}
