import { useState } from 'react';
import type { DeliveryMode, DeliveryOutcome } from '@/app/ports';
import { t } from '@/i18n/t';
import { useAppDependencies } from '@/ui/AppDependencies';
import { CheckIcon, DownloadIcon, ShareIcon } from '@/ui/components/Icons';
import { PressableButton } from '@/ui/components/Pressable';
import { cx } from '@/ui/components/classNames';
import styles from './DeliverButtons.module.css';

// Design I4-B R1: the pressed button confirms for two seconds.
const CONFIRM_MS = 2000;
const ICON_SIZE = 20;
const SIDE_ICON_SIZE = 22;

function modeIcon(mode: DeliveryMode, size: number): React.JSX.Element {
  return mode === 'share' ? <ShareIcon size={size} /> : <DownloadIcon size={size} />;
}

type DeliverButtonsProps = {
  /** A backup is mostly saved, a partial export mostly shared (design I4-B S5). */
  readonly purpose: 'backup' | 'partial';
  /** What leaves the device, e.g. "Backup" or "3 Partien". */
  readonly what: string;
  readonly isDisabled?: boolean;
  readonly onDeliver: (mode: DeliveryMode) => Promise<DeliveryOutcome>;
  /** Called once a file was shared or saved, not after a cancelled share menu. */
  readonly onDelivered?: () => void;
};

/**
 * Sharing and saving an export file (US-EI-01 AK-4, design I4-B S5, R1): the usual way as a big
 * button, the other as a small icon button beside it; devices without file sharing, such as a
 * PC, only save; in the app on the home screen of an iPhone or iPad one button opens the share
 * menu, which also saves (ADR-034). After a delivered file the pressed button shows "Geteilt" or "Gespeichert".
 */
export function DeliverButtons({
  purpose,
  what,
  isDisabled = false,
  onDeliver,
  onDelivered,
}: DeliverButtonsProps): React.JSX.Element {
  const { exports } = useAppDependencies();
  const [isBusy, setIsBusy] = useState(false);
  const [confirmed, setConfirmed] = useState<
    { readonly mode: DeliveryMode; readonly outcome: DeliveryOutcome } | undefined
  >();
  const [failure, setFailure] = useState<{ readonly error: unknown } | undefined>();
  if (failure !== undefined) {
    // An unexpected error: the frame route shows the error screen (K-5).
    throw failure.error;
  }

  function deliver(mode: DeliveryMode): void {
    if (isBusy) {
      return;
    }
    setIsBusy(true);
    onDeliver(mode).then(
      (outcome) => {
        setIsBusy(false);
        if (outcome === 'cancelled') {
          return;
        }
        onDelivered?.();
        setConfirmed({ mode, outcome });
        setTimeout(() => {
          setConfirmed((current) => (current?.mode === mode ? undefined : current));
        }, CONFIRM_MS);
      },
      (error: unknown) => {
        setFailure({ error });
      },
    );
  }

  const shareLabel = t('daten.teilen', { was: what });
  const saveLabel = t('daten.speichern', { was: what });
  const doneText = (outcome: DeliveryOutcome): string =>
    outcome === 'shared' ? t('daten.geteilt') : t('daten.gespeichert');

  // ADR-034: on an iPhone or iPad the button opens the share menu, so it shows its symbol, as
  // usual on iOS; the text stays "Speichern".
  const isMenuForSaving = exports.savesThroughShareMenu();

  function mainButton(mode: DeliveryMode, text: string, label?: string): React.JSX.Element {
    const done = confirmed?.mode === mode ? confirmed.outcome : undefined;
    return (
      <PressableButton
        type="button"
        className={styles.primary}
        disabled={isDisabled}
        aria-label={done === undefined ? label : undefined}
        onClick={() => {
          deliver(mode);
        }}
      >
        {done === undefined ? (
          modeIcon(isMenuForSaving ? 'share' : mode, ICON_SIZE)
        ) : (
          <CheckIcon size={ICON_SIZE} />
        )}
        <span className={styles.text}>{done === undefined ? text : doneText(done)}</span>
      </PressableButton>
    );
  }

  if (!exports.canShareFiles()) {
    return mainButton('save', saveLabel);
  }
  const main: DeliveryMode = purpose === 'backup' ? 'save' : 'share';
  const side: DeliveryMode = main === 'save' ? 'share' : 'save';
  const mainOne =
    main === 'save'
      ? mainButton('save', t('daten.backup.speichern'), saveLabel)
      : mainButton('share', shareLabel);
  // ADR-034: in the app on the home screen of an iPhone or iPad both open the share menu.
  if (isMenuForSaving) {
    return mainOne;
  }
  return (
    <div className={styles.pair}>
      {mainOne}
      <PressableButton
        type="button"
        className={cx(styles.secondary, styles.icon)}
        disabled={isDisabled}
        aria-label={side === 'share' ? shareLabel : saveLabel}
        onClick={() => {
          deliver(side);
        }}
      >
        {confirmed?.mode === side ? (
          <CheckIcon size={SIDE_ICON_SIZE} />
        ) : (
          modeIcon(side, SIDE_ICON_SIZE)
        )}
      </PressableButton>
    </div>
  );
}
