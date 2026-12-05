import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import type { UpdateOffer, UpdateService } from '@/app/services/updateService';
import { t } from '@/i18n/t';
import { CheckIcon, ChevronIcon, CopyIcon, HomeIcon, ReloadIcon, WarningIcon } from './Icons';
import { cx } from './classNames';
import { PressableButton } from './Pressable';
import styles from './ErrorScreen.module.css';

const BUTTON_ICON_SIZE = 18;
const PILL_ICON_SIZE = 16;
const LINE_ICON_SIZE = 16;
const MARK_ICON_SIZE = 32;
const COPIED_MS = 2000;

/** The page address the error screen reads and reloads; tests pass their own. */
export type ReloadableLocation = {
  readonly hash: string;
  readonly reload: () => void;
  /** Reloads the app at another address of the app, e.g. `#/`. */
  readonly reloadAt: (hash: string) => void;
};

const browserLocation: ReloadableLocation = {
  get hash() {
    return window.location.hash;
  },
  reload: () => {
    window.location.reload();
  },
  reloadAt: (hash) => {
    window.location.hash = hash;
    window.location.reload();
  },
};

/** What the screens after an error need of the update service (ADR-035). */
export type RescueUpdates = Pick<UpdateService, 'rescue' | 'switchToLatest' | 'rollback' | 'check'>;

type ErrorScreenProps = {
  readonly error: unknown;
  readonly location?: ReloadableLocation;
  /** Offers a newer build, which may fix the error (R3, design I4-D E1). */
  readonly updates?: RescueUpdates | undefined;
};

function formatError(error: unknown): string {
  if (error instanceof Error) {
    const heading = `${error.name}: ${error.message}`;
    const stack = error.stack ?? '';
    // Chromium's stack starts with the heading already, Safari's and Firefox's do not.
    return (stack.startsWith(heading) ? stack : `${heading}\n${stack}`).trimEnd();
  }
  return typeof error === 'string' ? error : JSON.stringify(error);
}

/** Error text with address, version and device, as copied into an issue (design K-5, D1). */
function describeError(error: unknown, location: ReloadableLocation): string {
  return [
    formatError(error),
    '',
    `${t('fehler.adresse')}: ${location.hash === '' ? '#/' : location.hash}`,
    `${t('fehler.version')}: ${__APP_VERSION__}`,
    `${t('fehler.geraet')}: ${navigator.userAgent}`,
  ].join('\n');
}

/**
 * The card of the error screen (design K-5), also used by the screens after a failed update
 * (design I4-D): a mark, a heading, a short text, the buttons and the technical details. It brings
 * its own Motion features, because it also shows outside the frame (AppLayout), where the pressed
 * state (K-4) would otherwise stay still.
 */
export function ErrorCard({
  mark,
  title,
  spokenTitle,
  text,
  details,
  children,
}: {
  readonly mark: ReactNode;
  readonly title: string;
  /** What screen readers read instead of the title, e.g. for the table flip. */
  readonly spokenTitle?: string | undefined;
  readonly text: string;
  /** Error text with address, version and device, to be copied into an issue. */
  readonly details: string;
  readonly children: ReactNode;
}): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  function handleCopy(): void {
    // Inside the promise, so a browser without clipboard access lands in the same branch.
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(details))
      .then(
        () => {
          setIsCopied(true);
          setTimeout(() => {
            setIsCopied(false);
          }, COPIED_MS);
        },
        (copyError: unknown) => {
          // Without clipboard access the details stay readable on the screen.
          console.error('Copying the error details failed', copyError);
          setIsOpen(true);
        },
      );
  }

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <main className={styles.screen} role="alert">
          <div className={styles.card}>
            <span className={styles.mark}>{mark}</span>
            <h1
              className={cx(styles.title, spokenTitle === undefined && styles.wrap)}
              aria-label={spokenTitle}
            >
              {title}
            </h1>
            <p className={styles.text}>{text}</p>
            {children}
            <div className={styles.details}>
              <div className={styles.detailsHead}>
                <PressableButton
                  type="button"
                  className={styles.toggle}
                  aria-expanded={isOpen}
                  onClick={() => {
                    setIsOpen(!isOpen);
                  }}
                >
                  <span className={isOpen ? styles.chevronOpen : styles.chevron}>
                    <ChevronIcon size={PILL_ICON_SIZE} />
                  </span>
                  {t('fehler.details')}
                </PressableButton>
                <PressableButton
                  type="button"
                  className={isCopied ? styles.copied : styles.copy}
                  onClick={handleCopy}
                >
                  {isCopied ? (
                    <CheckIcon size={PILL_ICON_SIZE} />
                  ) : (
                    <CopyIcon size={PILL_ICON_SIZE} />
                  )}
                  {isCopied ? t('fehler.kopiert') : t('fehler.kopieren')}
                </PressableButton>
              </div>
              {isOpen && <pre className={styles.trace}>{details}</pre>}
            </div>
          </div>
        </main>
      </MotionConfig>
    </LazyMotion>
  );
}

/** Error text with address, version and device for the card (design K-5, D1). */
export function errorDetails(
  error: unknown,
  location: ReloadableLocation = browserLocation,
): string {
  return describeError(error, location);
}

/**
 * Understandable message for an unexpected error (Development Guidelines 7.2, design K-5:
 * docs/design/k5-error-screen-final-preview.html). It fills the whole screen without the card
 * hand, because the frame itself may be broken. "Zum Start" reloads the app on the start view, so
 * no broken state remains. Technical details can be copied into an issue; they are never
 * transmitted (NFA-DH-01). If a newer build waits, it comes first (R3, design I4-D E1): it may fix
 * the error, and nothing may hold the app on a broken build.
 */
export function ErrorScreen({
  error,
  location = browserLocation,
  updates,
}: ErrorScreenProps): React.JSX.Element {
  const [latest, setLatest] = useState<UpdateOffer | null>(null);
  const [isSwitching, setIsSwitching] = useState(false);

  // External system: the service worker, asked once whether a newer build waits.
  useEffect(() => {
    if (updates === undefined) {
      return undefined;
    }
    let isShown = true;
    updates.rescue().then(
      (rescue) => {
        if (isShown) {
          setLatest(rescue.latest);
        }
      },
      (rescueError: unknown) => {
        console.error('Asking for a newer build failed', rescueError);
      },
    );
    return () => {
      isShown = false;
    };
  }, [updates]);

  function handleLatest(): void {
    if (updates === undefined || isSwitching) {
      return;
    }
    setIsSwitching(true);
    updates.switchToLatest({ shouldTakeSnapshot: true }).then(
      (isSwitched) => {
        setIsSwitching(isSwitched);
      },
      (switchError: unknown) => {
        console.error('Switching to the newest build failed', switchError);
        setIsSwitching(false);
      },
    );
  }

  const reload = (
    <PressableButton
      type="button"
      className={latest === null ? undefined : styles.secondary}
      onClick={() => {
        location.reload();
      }}
    >
      <ReloadIcon size={BUTTON_ICON_SIZE} />
      {t('fehler.neuLaden')}
    </PressableButton>
  );
  const home = (
    <PressableButton
      type="button"
      className={styles.secondary}
      onClick={() => {
        location.reloadAt('#/');
      }}
    >
      <HomeIcon size={BUTTON_ICON_SIZE} />
      {t('fehler.zumStart')}
    </PressableButton>
  );
  return (
    <ErrorCard
      mark={<WarningIcon size={MARK_ICON_SIZE} />}
      title={t('fehler.titel')}
      spokenTitle={t('fehler.titelVorgelesen')}
      text={t('fehler.text')}
      details={describeError(error, location)}
    >
      {latest === null ? (
        <div className={styles.buttons}>
          {reload}
          {home}
        </div>
      ) : (
        <>
          <p className={styles.newLine}>
            <ReloadIcon size={LINE_ICON_SIZE} />
            <b>{t('update.neueBereit', { version: latest.to })}</b>
          </p>
          <div className={styles.stack}>
            <PressableButton type="button" disabled={isSwitching} onClick={handleLatest}>
              <ReloadIcon size={BUTTON_ICON_SIZE} />
              {t('update.neueStarten')}
            </PressableButton>
            <div className={styles.buttons}>
              {reload}
              {home}
            </div>
          </div>
        </>
      )}
    </ErrorCard>
  );
}
