import { useReducedMotion } from 'motion/react';
import { useEffect, useEffectEvent, useRef, useState, useTransition } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { formatDateTime } from '@/i18n/format';
import { t } from '@/i18n/t';
import { useCurrentSession, useGroups, useSettings } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { ChevronIcon, InfoIcon, PulseIcon } from '@/ui/components/Icons';
import { cx } from '@/ui/components/classNames';
import { lightUp } from '@/ui/components/lightUp';
import { PressableLink } from '@/ui/components/Pressable';
import { SwitchRow } from '@/ui/components/SwitchRow';
import { IconBox } from '@/ui/views/data/MarkRow';
import overview from '@/ui/views/management/Overview.module.css';
import { EndMatchDialog } from '@/ui/views/match/EndMatchDialog';
import { MatchDialog } from '@/ui/views/match/MatchDialog';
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

type Dialog = 'warning' | 'lock' | 'end';

/**
 * The area "Einstellungen" `#/einstellungen` (Architecture 13.1, design I6-B A3): the switches
 * first, then the look and the app with version, build and the way to the diagnostics (G1). The
 * page shows all of I6 from the start; what a later bundle brings (I6-B2, I6-C) is greyed and not
 * tappable, without a note that could shift the page (PO 18.12.). "Ich hasse Catan!"
 * asks before it hides Catan (US-SP-05 AK-1, AK-2, W1) and cannot be switched on during a Catan
 * match (AK-8, S2: only a tap shows the lock). A hint elsewhere can lead here and let the switch
 * light up.
 */
export function SettingsView({ build }: { readonly build: SettingsBuild }): React.JSX.Element {
  const { db, settings } = useAppDependencies();
  const current = useSettings(db);
  const running = useCurrentSession(db);
  const groups = useGroups(db);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [, startTransition] = useTransition();
  const location = useLocation();
  const navigate = useNavigate();
  const highlight = highlightedSetting(location.state);
  const catanRef = useRef<HTMLButtonElement>(null);
  const isReduced = useReducedMotion() === true;
  const isLoaded = current !== undefined;
  const clearHighlight = useEffectEvent(() => {
    void navigate('.', { replace: true, state: null });
  });

  // Scrolling and Motion (external systems): the setting a hint leads to lights up once.
  useEffect(() => {
    const element = catanRef.current;
    if (highlight === null || !isLoaded || element === null) {
      return;
    }
    lightUp(element, isReduced);
    clearHighlight();
  }, [highlight, isLoaded, isReduced]);

  if (current === undefined || running === undefined) {
    return <main className={styles.page} />;
  }

  function change(shouldHide: boolean): void {
    startTransition(async () => {
      const result = await settings.change({ hidesCatan: shouldHide });
      // AK-8: a match started in another window in the meantime.
      if (!result.ok) {
        setDialog('lock');
      }
    });
  }

  function toggleCatan(): void {
    if (current?.hidesCatan === true) {
      change(false);
      return;
    }
    setDialog(running?.status === 'none' ? 'warning' : 'lock');
  }

  const tableName =
    running.status === 'active'
      ? groups?.find((group) => group.id === running.session.groupId)?.name
      : undefined;

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t('einstellungen.titel')}</h1>

      <div className={styles.column}>
        <section className={styles.section} aria-labelledby="einstellungen-spiele">
          <h2 id="einstellungen-spiele" className={styles.heading}>
            {t('einstellungen.spiele')}
          </h2>
          <SwitchRow
            ref={catanRef}
            title={t('einstellungen.catan')}
            note={t('einstellungen.catanHinweis')}
            isOn={current.hidesCatan}
            onToggle={toggleCatan}
          />
        </section>

        {/* I6-B2: greyed until the switches work. */}
        <section className={styles.section} aria-labelledby="einstellungen-notizblock">
          <h2 id="einstellungen-notizblock" className={styles.heading}>
            {t('einstellungen.notizblock')}
          </h2>
          <SwitchRow
            title={t('einstellungen.namen.keepsScreenOn')}
            note={t('einstellungen.bildschirmHinweis')}
            isOn={current.keepsScreenOn}
            isLocked
            onToggle={() => undefined}
          />
        </section>

        <section className={styles.section} aria-labelledby="einstellungen-statistik">
          <h2 id="einstellungen-statistik" className={styles.heading}>
            {t('einstellungen.statistik')}
          </h2>
          <SwitchRow
            title={t('einstellungen.namen.friendlyStatistics')}
            note={t('einstellungen.freundlichHinweis')}
            isOn={current.friendlyStatistics}
            isLocked
            onToggle={() => undefined}
          />
        </section>
      </div>

      <div className={styles.column}>
        {/* I6-C: greyed until the designs can be chosen; the row will fold the choice out. */}
        <section className={styles.section} aria-labelledby="einstellungen-aussehen">
          <h2 id="einstellungen-aussehen" className={styles.heading}>
            {t('einstellungen.aussehen')}
          </h2>
          <ul className={overview.rows}>
            <li>
              <div className={cx(overview.row, styles.later)} aria-disabled="true">
                <span className={overview.rowText}>
                  <strong className={overview.rowTitle}>{t('einstellungen.namen.theme')}</strong>
                </span>
                <span className={styles.value}>
                  {t('einstellungen.designWert', { design: themeName(current.theme) })}
                  <span className={styles.accentDot} />
                </span>
                <span className={overview.chevron}>
                  <ChevronIcon size={CHEVRON_SIZE} />
                </span>
              </div>
            </li>
          </ul>
        </section>

        <section className={styles.section} aria-labelledby="einstellungen-app">
          <h2 id="einstellungen-app" className={styles.heading}>
            {t('einstellungen.app')}
          </h2>
          <ul className={overview.rows}>
            <li>
              <div className={overview.row}>
                <IconBox>
                  <InfoIcon size={ROW_ICON_SIZE} />
                </IconBox>
                <span className={overview.rowText}>
                  <strong className={overview.rowTitle}>
                    {t('einstellungen.version', { version: build.version })}
                  </strong>
                  <span className={cx(overview.rowNote, styles.wrap)}>
                    {!build.isDevelopment &&
                      `${t('einstellungen.build', { zeit: formatDateTime(build.builtAt) })} · `}
                    {/* I6-B2: greyed until "Was ist neu?" opens. */}
                    <span className={styles.later}>{t('einstellungen.wasIstNeu')}</span>
                  </span>
                </span>
                <span className={cx(overview.chevron, styles.later)}>
                  <ChevronIcon size={CHEVRON_SIZE} />
                </span>
              </div>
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
        </section>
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
            change(true);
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
