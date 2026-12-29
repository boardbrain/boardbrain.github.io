import { useReducedMotion } from 'motion/react';
import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from 'react';
import { useLocation, useNavigate } from 'react-router';
import { defaultAccent, type SettingsChanges } from '@/core/settings';
import { formatDateTime } from '@/i18n/format';
import { t } from '@/i18n/t';
import { useCurrentSession, useGroups, useSettings } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import {
  ChevronDownIcon,
  ChevronIcon,
  HeartIcon,
  InfoIcon,
  PulseIcon,
} from '@/ui/components/Icons';
import { cx } from '@/ui/components/classNames';
import { lightUp } from '@/ui/components/lightUp';
import { PageHead } from '@/ui/components/PageHead';
import { PressableButton, PressableLink } from '@/ui/components/Pressable';
import { SwitchRow } from '@/ui/components/SwitchRow';
import { Unfold } from '@/ui/components/Unfold';
import { IconBox } from '@/ui/views/data/MarkRow';
import { FeedbackSheet } from '@/ui/views/feedback/FeedbackSheet';
import overview from '@/ui/views/management/Overview.module.css';
import { EndMatchDialog } from '@/ui/views/match/EndMatchDialog';
import { MatchDialog } from '@/ui/views/match/MatchDialog';
import { NewsSheet } from '@/ui/views/news/NewsSheet';
import { newsOf } from '@/ui/views/news/releaseNews';
import { AccentDot } from './AccentDot';
import { DesignChoice } from './DesignChoice';
import { themeName } from './settingNames';
import { highlightedSetting } from './settingsLink';
import styles from './SettingsView.module.css';

const ROW_ICON_SIZE = 20;
const CHEVRON_SIZE = 18;

/** The build the settings name (US-UP-01 AK-5). */
export type SettingsBuild = {
  readonly version: string;
  /** ISO time of the build. */
  readonly builtAt: string;
  /** The development server has no build time worth naming. */
  readonly isDevelopment: boolean;
};

type Dialog = 'warning' | 'lock' | 'end' | 'news' | 'feedback';

/**
 * The area "Einstellungen" `#/einstellungen` (Architecture 13.1, design I6-B A3): the switches
 * first, then the look and the app with version, build and the way to the diagnostics (G1), in
 * boxes without headings (PO 19.12.2026). "Bildschirm beim Notizblock an"
 * is greyed with the reason where the device cannot do it (US-NB-06 AK-4, design I6-B2 H1); the
 * version opens "Was ist neu?" (US-UP-03 AK-3), and "Feedback" a sheet to write to the developer
 * (US-RM-01). "Ich hasse Catan!"
 * asks before it hides Catan (US-SP-05 AK-1, AK-2, W1) and cannot be switched on during a Catan
 * match (AK-8, S2: only a tap shows the lock). A hint elsewhere can lead here and let the switch
 * light up.
 */
export function SettingsView({ build }: { readonly build: SettingsBuild }): React.JSX.Element {
  const { db, settings, screenKeeper } = useAppDependencies();
  const current = useSettings(db);
  const running = useCurrentSession(db);
  const groups = useGroups(db);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [isDesignOpen, setIsDesignOpen] = useState(false);
  const designId = useId();
  const [, startTransition] = useTransition();
  const location = useLocation();
  const navigate = useNavigate();
  const highlight = highlightedSetting(location.state);
  const catanRef = useRef<HTMLButtonElement>(null);
  const friendlyRef = useRef<HTMLButtonElement>(null);
  const isReduced = useReducedMotion() === true;
  const isScreenRefused = useSyncExternalStore(screenKeeper.onChange, screenKeeper.isRefused);
  // As below: the switches are there once both are loaded.
  const isLoaded = current !== undefined && running !== undefined;
  const clearHighlight = useEffectEvent(() => {
    void navigate('.', { replace: true, state: null });
  });

  // Scrolling and Motion (external systems): the setting a hint leads to lights up once.
  useEffect(() => {
    const element = (highlight === 'hidesCatan' ? catanRef : friendlyRef).current;
    if (highlight === null || !isLoaded || element === null) {
      return;
    }
    lightUp(element, isReduced);
    clearHighlight();
  }, [highlight, isLoaded, isReduced]);

  if (current === undefined || running === undefined) {
    return <main className={styles.page} />;
  }

  function change(changes: SettingsChanges): void {
    startTransition(async () => {
      const result = await settings.change(changes);
      // US-SP-05 AK-8: a match started in another window in the meantime.
      if (!result.ok) {
        setDialog('lock');
      }
    });
  }

  function toggleCatan(): void {
    if (current?.hidesCatan === true) {
      change({ hidesCatan: false });
      return;
    }
    setDialog(running?.status === 'none' ? 'warning' : 'lock');
  }

  const tableName =
    running.status === 'active'
      ? groups?.find((group) => group.id === running.session.groupId)?.name
      : undefined;
  const isScreenOn = current.keepsScreenOn && screenKeeper.isSupported;
  const news = newsOf(build.version);
  const versionRow = (
    <>
      <IconBox>
        <InfoIcon size={ROW_ICON_SIZE} />
      </IconBox>
      <span className={overview.rowText}>
        <strong className={overview.rowTitle}>
          {t('einstellungen.version', { version: build.version })}
        </strong>
        <span className={cx(overview.rowNote, styles.wrap)}>
          {[
            build.isDevelopment
              ? null
              : t('einstellungen.build', { zeit: formatDateTime(build.builtAt) }),
            news === null ? null : t('neues.titel'),
          ]
            .filter((part) => part !== null)
            .join(t('neues.trenner'))}
        </span>
      </span>
    </>
  );

  return (
    <main className={styles.page}>
      <div className={styles.head}>
        <PageHead title={t('einstellungen.titel')} />
      </div>

      <div className={styles.column}>
        {/* Design I6-B, PO 19.12.2026: no headings; the boxes group the rows. */}
        <ul className={overview.rows}>
          <li>
            <SwitchRow
              ref={catanRef}
              title={t('einstellungen.catan')}
              note={t('einstellungen.catanHinweis')}
              isOn={current.hidesCatan}
              isInGroup
              onToggle={toggleCatan}
            />
          </li>
          <li>
            <SwitchRow
              title={t('einstellungen.bildschirm')}
              note={t(
                !screenKeeper.isSupported
                  ? 'einstellungen.bildschirmNie'
                  : isScreenOn && isScreenRefused
                    ? 'einstellungen.bildschirmAbgelehnt'
                    : 'einstellungen.bildschirmHinweis',
              )}
              isOn={isScreenOn}
              isInGroup
              isLocked={!screenKeeper.isSupported}
              onToggle={() => {
                change({ keepsScreenOn: !current.keepsScreenOn });
              }}
            />
          </li>
          <li>
            <SwitchRow
              ref={friendlyRef}
              title={t('einstellungen.namen.friendlyStatistics')}
              note={t('einstellungen.freundlichHinweis')}
              isOn={current.friendlyStatistics}
              isInGroup
              onToggle={() => {
                change({ friendlyStatistics: !current.friendlyStatistics });
              }}
            />
          </li>
        </ul>
      </div>

      <div className={styles.column}>
        {/* US-GB-01, design I6-C A1: the row folds the choice out. */}
        <ul className={overview.rows}>
          <li>
            <PressableButton
              type="button"
              className={cx(overview.row, styles.rowButton)}
              aria-expanded={isDesignOpen}
              aria-controls={designId}
              onClick={() => {
                setIsDesignOpen(!isDesignOpen);
              }}
            >
              <span className={overview.rowText}>
                <strong className={overview.rowTitle}>{t('einstellungen.namen.theme')}</strong>
              </span>
              <span className={styles.value}>
                {t('einstellungen.designWert', { design: themeName(current.theme) })}
                <AccentDot accent={current.accent ?? defaultAccent(current.theme)} isSmall />
              </span>
              <span className={cx(overview.chevron, isDesignOpen && styles.up)}>
                <ChevronDownIcon size={CHEVRON_SIZE} />
              </span>
            </PressableButton>
            <div id={designId}>
              <Unfold isOpen={isDesignOpen}>
                <DesignChoice settings={current} onChange={change} />
              </Unfold>
            </div>
          </li>
        </ul>

        <ul className={overview.rows}>
          <li>
            {news === null ? (
              <div className={overview.row}>{versionRow}</div>
            ) : (
              <PressableButton
                type="button"
                className={cx(overview.row, styles.rowButton)}
                aria-haspopup="dialog"
                onClick={() => {
                  setDialog('news');
                }}
              >
                {versionRow}
                <span className={overview.chevron}>
                  <ChevronIcon size={CHEVRON_SIZE} />
                </span>
              </PressableButton>
            )}
          </li>
          <li>
            <PressableButton
              type="button"
              className={cx(overview.row, styles.rowButton)}
              aria-haspopup="dialog"
              onClick={() => {
                setDialog('feedback');
              }}
            >
              <IconBox>
                <HeartIcon size={ROW_ICON_SIZE} />
              </IconBox>
              <span className={overview.rowText}>
                <strong className={overview.rowTitle}>{t('feedback.titel')}</strong>
                <span className={cx(overview.rowNote, styles.wrap)}>{t('feedback.hinweis')}</span>
              </span>
              <span className={overview.chevron}>
                <ChevronIcon size={CHEVRON_SIZE} />
              </span>
            </PressableButton>
          </li>
          <li>
            <PressableLink to="/diagnose" className={overview.row}>
              <IconBox>
                <PulseIcon size={ROW_ICON_SIZE} />
              </IconBox>
              <span className={overview.rowText}>
                <strong className={overview.rowTitle}>{t('einstellungen.diagnose')}</strong>
                <span className={cx(overview.rowNote, styles.wrap)}>
                  {t('einstellungen.diagnoseHinweis')}
                </span>
              </span>
              <span className={overview.chevron}>
                <ChevronIcon size={CHEVRON_SIZE} />
              </span>
            </PressableLink>
          </li>
        </ul>
      </div>

      {dialog === 'warning' && (
        <MatchDialog
          title={t('einstellungen.catanFrage')}
          lines={[
            t('einstellungen.catanWeg'),
            t('einstellungen.catanBleibt'),
            t('einstellungen.catanZurueck'),
          ]}
          cancelLabel={t('allgemein.abbrechen')}
          confirmLabel={t('einstellungen.catanAusblenden')}
          onCancel={() => {
            setDialog(null);
          }}
          onConfirm={() => {
            setDialog(null);
            change({ hidesCatan: true });
          }}
        />
      )}
      {dialog === 'lock' && (
        <MatchDialog
          title={t('einstellungen.sperreTitel')}
          lines={[
            tableName === undefined
              ? t('einstellungen.sperreLaeuftOhneTisch')
              : t('einstellungen.sperreLaeuft', { tisch: tableName }),
            t('einstellungen.sperreDanach'),
          ]}
          cancelLabel={t('allgemein.abbrechen')}
          confirmLabel={t('einstellungen.sperreBeenden')}
          onCancel={() => {
            setDialog(null);
          }}
          onConfirm={() => {
            setDialog('end');
          }}
        />
      )}
      {dialog === 'news' && news !== null && (
        <NewsSheet
          news={news}
          onClose={() => {
            setDialog(null);
          }}
        />
      )}
      {dialog === 'feedback' && (
        <FeedbackSheet
          version={build.version}
          onClose={() => {
            setDialog(null);
          }}
        />
      )}
      {dialog === 'end' && (
        <EndSession
          onClose={() => {
            setDialog(null);
          }}
        />
      )}
    </main>
  );
}

// AK-8: ends the running match without a result, like everywhere else in the app.
function EndSession({ onClose }: { readonly onClose: () => void }): React.JSX.Element {
  const { session } = useAppDependencies();
  const [, startTransition] = useTransition();
  return (
    <EndMatchDialog
      onCancel={onClose}
      onEnd={() => {
        onClose();
        startTransition(async () => {
          await session.endWithoutResult();
        });
      }}
    />
  );
}
