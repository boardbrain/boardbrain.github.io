import { useRef } from 'react';
import { t } from '@/i18n/t';
import { BottomSheet } from '@/ui/components/BottomSheet';
import { CheckIcon, CopyIcon, MailIcon } from '@/ui/components/Icons';
import { PressableButton, PressableLink } from '@/ui/components/Pressable';
import { useCopy } from '@/ui/components/useCopy';
import { FEEDBACK_ADDRESS, feedbackMailLink } from './feedbackMail';
import styles from './FeedbackSheet.module.css';

const ICON_SIZE = 18;

/**
 * "Feedback" (US-RM-01, E-116): a sheet from below with a line of the developer and two ways to
 * write a mail; the first says only that someone uses the app. A tap on the address below copies it
 * where no mail program is set up, e.g. on a PC.
 */
export function FeedbackSheet({
  version,
  onClose,
}: {
  /** Version of the app for the subject. */
  readonly version: string;
  readonly onClose: () => void;
}): React.JSX.Element {
  const { isCopied, copy } = useCopy();
  const addressRef = useRef<HTMLSpanElement>(null);

  function copyAddress(): void {
    copy(FEEDBACK_ADDRESS, () => {
      // AK-4: without clipboard access the address is at least selected, ready for Ctrl+C.
      if (addressRef.current !== null) {
        window.getSelection()?.selectAllChildren(addressRef.current);
      }
    });
  }

  return (
    <BottomSheet label={t('feedback.titel')} title={t('feedback.titel')} onClose={onClose}>
      <div className={styles.message}>
        <p className={styles.text}>{t('feedback.text')}</p>
        <p className={styles.sender}>{t('feedback.absender')}</p>
      </div>
      <div className={styles.actions}>
        <PressableLink to={feedbackMailLink('usage', version)} className={styles.primary}>
          <MailIcon size={ICON_SIZE} />
          {t('feedback.nutzung')}
        </PressableLink>
        <PressableLink to={feedbackMailLink('issue', version)} className={styles.secondary}>
          {t('feedback.fehler')}
        </PressableLink>
      </div>
      <PressableButton
        type="button"
        className={styles.address}
        aria-label={t(isCopied ? 'feedback.kopiert' : 'feedback.kopieren', {
          adresse: FEEDBACK_ADDRESS,
        })}
        onClick={copyAddress}
      >
        <span ref={addressRef} className={styles.addressText}>
          {FEEDBACK_ADDRESS}
        </span>
        {isCopied ? <CheckIcon size={ICON_SIZE} /> : <CopyIcon size={ICON_SIZE} />}
      </PressableButton>
    </BottomSheet>
  );
}
