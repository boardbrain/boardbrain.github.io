import { useState, useSyncExternalStore } from 'react';
import { t } from '@/i18n/t';
import { useAppDependencies } from '@/ui/AppDependencies';
import { BottomSheet } from '@/ui/components/BottomSheet';
import { AddToHomeIcon, ChevronIcon } from '@/ui/components/Icons';
import { PressableButton } from '@/ui/components/Pressable';
import { installWayOf, needsBackupToMove } from '@/ui/views/install/installModel';
import styles from './InstallHint.module.css';
import sheet from './UpdateSheet.module.css';
import start from './StartView.module.css';

const ICON_SIZE = 20;
const ARROW_SIZE = 18;

/**
 * The hint to install the app on the start (US-IS-02 AK-1, design I4-G, in the stack of K-37): in
 * a browser tab on Android or a computer; like every hint, a tap on it opens it (E-75).
 */
export function InstallHintBanner({ onOpen }: { readonly onOpen: () => void }): React.JSX.Element {
  return (
    <PressableButton type="button" look="card" className={start.banner} onClick={onOpen}>
      <span className={start.bannerIcon}>
        <AddToHomeIcon size={ICON_SIZE} />
      </span>
      <b className={start.bannerText}>{t('installation.banner')}</b>
      <span className={start.bannerArrow}>
        <ChevronIcon size={ARROW_SIZE} />
      </span>
    </PressableButton>
  );
}

/**
 * The opened hint to install (US-IS-02, Architecture 12.1): where the browser offers its install
 * dialog, "Installieren" opens it; otherwise the short way through the menu of this browser, with
 * the advice where another browser is better and that the data come along through a backup (B1).
 * "Nicht mehr zeigen" puts the hint away for good (AK-3), as does an accepted installation.
 */
export function InstallHintSheet({ onClose }: { readonly onClose: () => void }): React.JSX.Element {
  const { backups, installPrompt, platform } = useAppDependencies();
  const canPrompt = useSyncExternalStore(installPrompt.onChange, installPrompt.canPrompt);
  const [isBusy, setIsBusy] = useState(false);
  const [failure, setFailure] = useState<{ readonly error: unknown } | null>(null);
  if (failure !== null) {
    // An unexpected error: the frame route shows the error screen (K-5).
    throw failure.error;
  }
  const way = installWayOf(platform);
  const title = t('installation.titel');

  function dismiss(): void {
    setIsBusy(true);
    backups.dismissInstallHint().then(onClose, (error: unknown) => {
      setFailure({ error });
    });
  }

  function install(): void {
    if (isBusy) {
      return;
    }
    installPrompt.prompt().then(
      (outcome) => {
        // Installed, the app has its own window; the tab needs the hint no more.
        if (outcome === 'accepted') {
          dismiss();
        }
      },
      (error: unknown) => {
        setFailure({ error });
      },
    );
  }

  return (
    <BottomSheet label={title} title={title} onClose={onClose}>
      <p className={styles.lead}>{t('installation.vorteil')}</p>
      {canPrompt ? (
        <div className={sheet.stack}>
          <PressableButton type="button" className={sheet.primary} onClick={install}>
            <AddToHomeIcon size={ICON_SIZE} />
            {t('installation.installieren')}
          </PressableButton>
        </div>
      ) : (
        <ul className={styles.lines}>
          {way.advice !== null && <li className={styles.advice}>{way.advice}</li>}
          <li className={way.needsOtherBrowser ? styles.advice : undefined}>{way.steps}</li>
          {needsBackupToMove(platform) && <li>{t('installation.backupMit')}</li>}
        </ul>
      )}
      <div className={sheet.stack}>
        <PressableButton
          type="button"
          className={sheet.secondary}
          disabled={isBusy}
          onClick={() => {
            if (!isBusy) {
              dismiss();
            }
          }}
        >
          {t('installation.nichtMehr')}
        </PressableButton>
      </div>
    </BottomSheet>
  );
}
