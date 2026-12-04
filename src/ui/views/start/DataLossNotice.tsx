import { m, useReducedMotion } from 'motion/react';
import { useEffect, useId, useState } from 'react';
import { useBlocker, useNavigate } from 'react-router';
import { t, type TextKey } from '@/i18n/t';
import { useDataLossNoticeDue } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { ChevronIcon, ShieldIcon, WarningIcon } from '@/ui/components/Icons';
import { PressableButton } from '@/ui/components/Pressable';
import { cx } from '@/ui/components/classNames';
import info from '@/ui/views/statistics/StatsInfoSheet.module.css';
import { useStorageStatus } from '@/ui/views/data/useStorageStatus';
import { deviceAdvice } from './dataLossModel';
import styles from './DataLossNotice.module.css';
import start from './StartView.module.css';

/** Design I4-C Z15: the buttons wait this long, so the text is read. */
export const NOTICE_WAIT_MS = 15_000;
const ICON_SIZE = 18;
const BANNER_ARROW_SIZE = 14;

// Design I4-C S1: short sections in whole sentences, by relevance.
const SECTIONS: readonly (readonly [TextKey, TextKey])[] = [
  ['datenverlust.cloudTitel', 'datenverlust.cloud'],
  ['datenverlust.verlorenTitel', 'datenverlust.verloren'],
  ['datenverlust.appTitel', 'datenverlust.app'],
  ['datenverlust.browserTitel', 'datenverlust.browser'],
  ['datenverlust.geschuetztTitel', 'datenverlust.geschuetzt'],
  ['datenverlust.hilftTitel', 'datenverlust.hilft'],
  ['datenverlust.haftungTitel', 'datenverlust.haftung'],
];

/**
 * The one-time hint on data loss (US-DS-04, E-70, design I4-C C1, H2, S1, Z15): as soon as there
 * are data, a banner on the start offers it until it is read; "Lesen" opens it on its own page
 * over the start. On top what applies to this device; it is also the notice that there is no
 * liability for lost data. The page cannot be left before "Verstanden" or "Zum Backup", which
 * wait 15 s; the back key does nothing meanwhile.
 */
export function DataLossNotice(): React.JSX.Element | null {
  const { db } = useAppDependencies();
  const isDue = useDataLossNoticeDue(db);
  const [isOpen, setIsOpen] = useState(false);
  if (isDue !== true) {
    return null;
  }
  return (
    <>
      <div className={start.banner}>
        <span className={start.bannerText}>
          <b>{t('datenverlust.bannerWichtig')}</b>
          {t('datenverlust.bannerText')}
        </span>
        <PressableButton
          type="button"
          className={start.pill}
          onClick={() => {
            setIsOpen(true);
          }}
        >
          {t('datenverlust.lesen')}
          <ChevronIcon size={BANNER_ARROW_SIZE} />
        </PressableButton>
      </div>
      {isOpen && <NoticePage />}
    </>
  );
}

function NoticePage(): React.JSX.Element {
  const { backups, platform } = useAppDependencies();
  const navigate = useNavigate();
  const storage = useStorageStatus();
  const isReduced = useReducedMotion() === true;
  const titleId = useId();
  const [isWaited, setIsWaited] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [failure, setFailure] = useState<{ readonly error: unknown } | null>(null);
  const blocker = useBlocker(!isClosing);
  // The router holds a blocked navigation, e.g. the back key (external system): it stays here.
  useEffect(() => {
    if (blocker.state === 'blocked') {
      blocker.reset();
    }
  }, [blocker]);

  // External system: the clock. The buttons open once the text could be read.
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsWaited(true);
    }, NOTICE_WAIT_MS);
    return () => {
      clearTimeout(timer);
    };
  }, []);

  if (failure !== null) {
    // An unexpected error: the frame route shows the error screen (K-5).
    throw failure.error;
  }

  function close(then?: string): void {
    if (!isWaited || isClosing) {
      return;
    }
    setIsClosing(true);
    backups.dismissDataLossNotice().then(
      () => {
        if (then !== undefined) {
          void navigate(then);
        }
      },
      (error: unknown) => {
        setFailure({ error });
      },
    );
  }

  const advice = deviceAdvice(platform, storage?.isPersisted);
  return (
    <div className={styles.page} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className={styles.inner}>
        <h2 id={titleId} className={styles.title}>
          {t('datenverlust.titel')}
        </h2>
        <div
          className={cx(
            styles.device,
            advice.tone === 'caution' && styles.caution,
            advice.tone === 'bad' && styles.bad,
          )}
        >
          <p className={styles.deviceHead}>
            {advice.tone === 'good' ? (
              <ShieldIcon size={ICON_SIZE} />
            ) : (
              <WarningIcon size={ICON_SIZE} />
            )}
            {advice.head}
          </p>
          <span className={styles.deviceText}>{advice.text}</span>
        </div>
        {SECTIONS.map(([heading, text]) => (
          <section key={heading} className={cx(info.topic, styles.section)}>
            <h3 className={info.topicTitle}>{t(heading)}</h3>
            <p className={info.text}>{t(text)}</p>
          </section>
        ))}
        <p className={cx(info.text, styles.normal)}>{t('datenverlust.normal')}</p>
        <div className={styles.buttons}>
          <PressableButton
            type="button"
            className={cx(styles.secondary, styles.wait)}
            disabled={!isWaited}
            onClick={() => {
              close('/daten');
            }}
          >
            <span className={styles.label}>{t('datenverlust.zumBackup')}</span>
          </PressableButton>
          <PressableButton
            type="button"
            className={cx(styles.primary, styles.wait)}
            disabled={!isWaited}
            onClick={() => {
              close();
            }}
          >
            {!isWaited && !isReduced && (
              <m.span
                className={styles.fill}
                aria-hidden="true"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: NOTICE_WAIT_MS / 1000, ease: 'linear' }}
              />
            )}
            <span className={styles.label}>{t('datenverlust.verstanden')}</span>
          </PressableButton>
        </div>
      </div>
    </div>
  );
}
