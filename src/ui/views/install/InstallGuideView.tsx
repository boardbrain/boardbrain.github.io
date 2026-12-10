import { t } from '@/i18n/t';
import { useHasUserData } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { AddToHomeIcon, ShareIcon } from '@/ui/components/Icons';
import { Logo } from '@/ui/components/Logo';
import { DeliverButtons } from '@/ui/views/data/DeliverButtons';
import type { InstallGate } from './installModel';
import styles from './InstallGuideView.module.css';

const STEP_ICON_SIZE = 22;
const LOGO_SIZE = 44;
const STEP_LOGO_SIZE = 24;

/**
 * Instead of the app on iPhone and iPad in a browser tab (US-IS-01, design I4-G): in Safari the
 * illustrated guide "Teilen" → "Zum Home-Bildschirm" (AK-1), in other browsers the advice to open
 * this address in Safari, followed by the same steps (AK-2). With data stored in the tab, a backup
 * can be saved to import it in the installed app (AK-4). Nothing else of the app is reachable;
 * `src/main.tsx` shows it instead of the router.
 */
export function InstallGuideView({
  gate,
  address,
}: {
  readonly gate: InstallGate;
  /** The address of the app, to open it in Safari. */
  readonly address: string;
}): React.JSX.Element {
  const { db, exports } = useAppDependencies();
  const hasData = useHasUserData(db);
  return (
    <main className={styles.page}>
      <div className={styles.inner}>
        <p className={styles.brand}>
          <Logo size={LOGO_SIZE} />
          {t('app.name')}
        </p>
        <h1 className={styles.title}>{t('installation.iosTitel')}</h1>
        <p className={styles.text}>{t('installation.iosText')}</p>
        <p className={styles.muted}>{t('installation.iosWarum')}</p>
        {gate === 'other-browser' && (
          <section className={styles.box}>
            <h2 className={styles.heading}>{t('installation.andererTitel')}</h2>
            <p className={styles.muted}>{t('installation.andererText')}</p>
            <p className={styles.address}>{address}</p>
          </section>
        )}
        <section className={styles.box}>
          <h2 className={styles.heading}>{t('installation.inSafari')}</h2>
          <ol className={styles.steps}>
            <Step
              number={1}
              icon={<ShareIcon size={STEP_ICON_SIZE} />}
              text={t('installation.safariTeilen')}
              note={t('installation.safariTeilenHinweis')}
            />
            <Step
              number={2}
              icon={<AddToHomeIcon size={STEP_ICON_SIZE} />}
              text={t('installation.safariHome')}
              note={t('installation.safariHomeHinweis')}
            />
            <Step
              number={3}
              icon={<Logo size={STEP_LOGO_SIZE} />}
              text={t('installation.safariOeffnen')}
            />
          </ol>
        </section>
        {hasData === true && (
          <section className={styles.box}>
            <h2 className={styles.heading}>{t('installation.datenTitel')}</h2>
            <p className={styles.muted}>{t('installation.datenText')}</p>
            <div className={styles.deliver}>
              <DeliverButtons
                purpose="backup"
                what={t('daten.backup.titel')}
                onDeliver={(mode) => exports.deliverFullBackup(mode)}
              />
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

function Step({
  number,
  icon,
  text,
  note,
}: {
  readonly number: number;
  readonly icon: React.ReactNode;
  readonly text: string;
  readonly note?: string;
}): React.JSX.Element {
  return (
    <li className={styles.step}>
      <span className={styles.badge} aria-hidden="true">
        {icon}
        <span className={styles.number}>{number}</span>
      </span>
      <span className={styles.stepText}>
        <b>{text}</b>
        {note !== undefined && <span className={styles.note}>{note}</span>}
      </span>
    </li>
  );
}
