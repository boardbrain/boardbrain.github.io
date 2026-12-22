import { useState } from 'react';
import {
  accentChange,
  accentChoice,
  defaultAccent,
  themeChange,
  THEMES,
  type AccentColor,
  type AppSettings,
  type SettingsChanges,
  type Theme,
} from '@/core/settings';
import { t } from '@/i18n/t';
import { CheckIcon } from '@/ui/components/Icons';
import { cx } from '@/ui/components/classNames';
import { PressableButton } from '@/ui/components/Pressable';
import { SwitchRow } from '@/ui/components/SwitchRow';
import { Unfold } from '@/ui/components/Unfold';
import { accentName, themeName } from './settingNames';
import styles from './DesignChoice.module.css';

const CHECK_SIZE = 18;

type DesignChoiceProps = {
  readonly settings: AppSettings;
  readonly onChange: (changes: SettingsChanges) => void;
};

/**
 * Choosing the look of the app (US-GB-01, design I6-C A1, T1, F3): the designs as small pictures of
 * a page, the pattern below them and the accent colours. A choice shows at once in the whole app.
 */
export function DesignChoice({ settings, onChange }: DesignChoiceProps): React.JSX.Element {
  const { theme, accent, showsPattern: hasPattern } = settings;
  return (
    <div className={styles.body}>
      <div className={styles.box}>
        <div className={styles.tiles} role="radiogroup" aria-label={t('einstellungen.namen.theme')}>
          {THEMES.map((option) => (
            <PressableButton
              key={option}
              type="button"
              role="radio"
              aria-checked={option === theme}
              className={styles.tile}
              onClick={() => {
                // Tapping the chosen design changes nothing, not even the accent.
                if (option !== theme) {
                  onChange(themeChange(option));
                }
              }}
            >
              <PagePicture theme={option} hasPattern={hasPattern} />
              <span className={styles.tileName}>{themeName(option)}</span>
            </PressableButton>
          ))}
        </div>
      </div>
      <div className={styles.pattern}>
        <SwitchRow
          title={t('einstellungen.namen.showsPattern')}
          note={t('einstellungen.musterHinweis')}
          isOn={hasPattern}
          isInGroup
          onToggle={() => {
            onChange({ showsPattern: !hasPattern });
          }}
        />
      </div>
      {/* Another design starts with its own colours and the others folded in. */}
      <AccentChoice key={theme} theme={theme} accent={accent} onChange={onChange} />
    </div>
  );
}

// A page of the app in small: `data-theme` gives it the tokens of its own design.
function PagePicture({
  theme,
  hasPattern,
}: {
  readonly theme: Theme;
  readonly hasPattern: boolean;
}): React.JSX.Element {
  return (
    <span
      className={cx(styles.picture, hasPattern && styles.withPattern)}
      data-theme={theme}
      aria-hidden="true"
    >
      <span className={styles.pictureTitle} />
      <span className={styles.pictureBox}>
        <span className={styles.pictureLine} />
      </span>
      <span className={styles.pictureButton} />
    </span>
  );
}

function AccentChoice({
  theme,
  accent,
  onChange,
}: Pick<AppSettings, 'theme' | 'accent'> & Pick<DesignChoiceProps, 'onChange'>): React.JSX.Element {
  const [isMoreWanted, setIsMoreWanted] = useState(false);
  const { fitting, others } = accentChoice(theme);
  const standard = defaultAccent(theme);
  const chosen = accent ?? standard;
  // The chosen colour is always in sight, so there is nothing to fold in while it is one of the others.
  const isOtherChosen = others.includes(chosen);
  const isMoreOpen = isMoreWanted || isOtherChosen;
  // One place more than fitting colours: for "+3". The others stand in the same columns.
  const columns = {
    gridTemplateColumns: `repeat(${String(fitting.length + 1)}, var(--touch-target-min))`,
  };

  const dot = (color: AccentColor): React.JSX.Element => (
    <PressableButton
      key={color}
      type="button"
      role="radio"
      aria-checked={color === chosen}
      aria-label={
        color === standard
          ? t('einstellungen.akzentStandard', { name: accentName(color) })
          : accentName(color)
      }
      className={styles.accent}
      onClick={() => {
        onChange(accentChange(theme, color));
      }}
    >
      <span className={styles.dot} style={{ background: `var(--color-accent-${color})` }}>
        {color === chosen && <CheckIcon size={CHECK_SIZE} />}
      </span>
      {color === standard && <span className={styles.standard} />}
    </PressableButton>
  );

  return (
    <div className={styles.accents}>
      <p className={styles.head}>
        <strong>{t('einstellungen.namen.accent')}</strong>
        <span className={styles.muted}>
          {chosen === standard
            ? t('einstellungen.akzentWert', { name: accentName(chosen) })
            : accentName(chosen)}
        </span>
      </p>
      <div role="radiogroup" aria-label={t('einstellungen.namen.accent')}>
        <span className={styles.group}>
          {t('einstellungen.akzentPasst', { design: themeName(theme) })}
        </span>
        <div className={styles.row} style={columns}>
          {fitting.map(dot)}
          {!isOtherChosen && (
            <PressableButton
              type="button"
              className={styles.accent}
              aria-expanded={isMoreOpen}
              aria-label={
                isMoreOpen
                  ? t('einstellungen.akzentWeitereAusblenden')
                  : t('einstellungen.akzentWeitereZeigen', { anzahl: others.length })
              }
              onClick={() => {
                setIsMoreWanted(!isMoreWanted);
              }}
            >
              <span className={styles.more} aria-hidden="true">
                {isMoreOpen
                  ? t('einstellungen.akzentWeniger')
                  : t('einstellungen.akzentWeitereZahl', { anzahl: others.length })}
              </span>
            </PressableButton>
          )}
        </div>
        <Unfold isOpen={isMoreOpen}>
          <span className={cx(styles.group, styles.others)}>
            {t('einstellungen.akzentWeitere')}
          </span>
          <div className={styles.row} style={columns}>
            {others.map(dot)}
          </div>
        </Unfold>
      </div>
    </div>
  );
}
