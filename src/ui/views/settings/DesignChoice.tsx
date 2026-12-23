import {
  accentChange,
  accentsOf,
  DEFAULT_SETTINGS,
  defaultAccent,
  offeredThemes,
  themeChange,
  type AccentColor,
  type AppSettings,
  type SettingsChanges,
  type Theme,
} from '@/core/settings';
import { t } from '@/i18n/t';
import { CrystalCard } from '@/ui/components/CrystalCard';
import { CheckIcon } from '@/ui/components/Icons';
import { cx } from '@/ui/components/classNames';
import { CENTRE, FRONT } from '@/ui/components/logoShape';
import { PressableButton } from '@/ui/components/Pressable';
import { AccentDot } from './AccentDot';
import { accentName, themeName } from './settingNames';
import styles from './DesignChoice.module.css';

const CHECK_SIZE = 18;

// The design of the start is the one the app recommends, with the accent it brings along (E1).
const RECOMMENDED = DEFAULT_SETTINGS.theme;

type DesignChoiceProps = {
  readonly settings: AppSettings;
  readonly onChange: (changes: SettingsChanges) => void;
};

/**
 * Choosing the look of the app (US-GB-01, design I6-C A1, P1): the designs as small pictures of a
 * page and the accent colours of the chosen one below. "Glas" stands there only once it was found
 * (AK-5), with the joker that found it in its corner. "Holz" and its amber carry the sign
 * "Empfohlen" (E1). A choice shows at once in the whole app.
 */
export function DesignChoice({ settings, onChange }: DesignChoiceProps): React.JSX.Element {
  const { theme, accent } = settings;
  const themes = offeredThemes(settings);
  return (
    <div className={styles.body}>
      <div className={styles.box}>
        <div
          className={cx(styles.tiles, themes.includes('glass') && styles.withGlass)}
          role="radiogroup"
          aria-label={t('einstellungen.namen.theme')}
        >
          {themes.map((option) => (
            <PressableButton
              key={option}
              type="button"
              role="radio"
              aria-checked={option === theme}
              aria-label={option === RECOMMENDED ? recommendedName(themeName(option)) : undefined}
              className={styles.tile}
              onClick={() => {
                // Tapping the chosen design changes nothing, not even the accent.
                if (option !== theme) {
                  onChange(themeChange(option));
                }
              }}
            >
              <PagePicture theme={option} />
              <span className={styles.tileName}>{themeName(option)}</span>
              {option === RECOMMENDED && <Sign />}
              {option === 'glass' && <Joker />}
            </PressableButton>
          ))}
        </div>
      </div>
      <AccentChoice theme={theme} accent={accent} onChange={onChange} />
    </div>
  );
}

function recommendedName(name: string): string {
  return t('einstellungen.empfohlenName', { name });
}

// A small sign on the tile and below the colour (E1); the label of the control says the same.
function Sign(): React.JSX.Element {
  return (
    <span className={styles.sign} aria-hidden="true">
      {t('einstellungen.empfohlen')}
    </span>
  );
}

// A page of the app in small: `data-theme` gives it the tokens of its own design.
function PagePicture({ theme }: { readonly theme: Theme }): React.JSX.Element {
  return (
    <span className={styles.picture} data-theme={theme} aria-hidden="true">
      <span className={styles.pictureTitle} />
      <span className={styles.pictureBox}>
        <span className={styles.pictureLine} />
      </span>
      <span className={styles.pictureButton} />
    </span>
  );
}

// The card with room for its edge, turned as if somebody had put it down there (design I6-C J1).
const JOKER_BOX = [FRONT.x - 1.5, FRONT.y - 1.5, FRONT.width + 3, FRONT.height + 3].join(' ');
const JOKER_TURN = `rotate(11 ${String(CENTRE.x)} ${String(CENTRE.y)})`;

function Joker(): React.JSX.Element {
  return (
    <svg className={styles.joker} viewBox={JOKER_BOX} aria-hidden="true" data-testid="joker">
      <g transform={JOKER_TURN}>
        <CrystalCard hasPips={false} />
      </g>
    </svg>
  );
}

function isRecommended(theme: Theme, color: AccentColor): boolean {
  return theme === RECOMMENDED && color === defaultAccent(theme);
}

function accentLabel(theme: Theme, color: AccentColor): string {
  const name = accentName(color);
  if (color !== defaultAccent(theme)) {
    return name;
  }
  const standard = t('einstellungen.akzentStandard', { name });
  return isRecommended(theme, color) ? recommendedName(standard) : standard;
}

// Every design offers its own colours (E-112), with their names below, the default marked by a dot.
function AccentChoice({
  theme,
  accent,
  onChange,
}: Pick<AppSettings, 'theme' | 'accent'> & Pick<DesignChoiceProps, 'onChange'>): React.JSX.Element {
  const accents = accentsOf(theme);
  const standard = defaultAccent(theme);
  const chosen = accent ?? standard;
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
      <div className={styles.box}>
        <div
          className={styles.colors}
          style={{ gridTemplateColumns: `repeat(${String(accents.length)}, 1fr)` }}
          role="radiogroup"
          aria-label={t('einstellungen.namen.accent')}
        >
          {accents.map((color) => (
            <PressableButton
              key={color}
              type="button"
              role="radio"
              aria-checked={color === chosen}
              aria-label={accentLabel(theme, color)}
              className={styles.accent}
              onClick={() => {
                onChange(accentChange(theme, color));
              }}
            >
              <AccentDot accent={color}>
                {color === chosen && <CheckIcon size={CHECK_SIZE} />}
              </AccentDot>
              <span className={cx(styles.accentLabel, color === standard && styles.standard)}>
                {accentName(color)}
              </span>
              {isRecommended(theme, color) && <Sign />}
            </PressableButton>
          ))}
        </div>
      </div>
    </div>
  );
}
