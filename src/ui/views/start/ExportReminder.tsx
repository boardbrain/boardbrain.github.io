import { useState } from 'react';
import type { ExportReminder } from '@/core/backup';
import { t } from '@/i18n/t';
import { useAppDependencies } from '@/ui/AppDependencies';
import { BottomSheet } from '@/ui/components/BottomSheet';
import { ChevronIcon, DownloadIcon } from '@/ui/components/Icons';
import { PressableButton } from '@/ui/components/Pressable';
import { cx } from '@/ui/components/classNames';
import { DeliverButtons } from '@/ui/views/data/DeliverButtons';
import data from '@/ui/views/data/DataView.module.css';
import { reminderLine } from './reminderModel';
import { backupRows } from './updateModel';
import styles from './InstallHint.module.css';
import sheet from './UpdateSheet.module.css';
import start from './StartView.module.css';

const ICON_SIZE = 20;
const ARROW_SIZE = 18;

/**
 * The reminder of a backup on the start (US-EI-07 AK-1, design I4-G, in the stack of K-37):
 * "Backup fällig" with what makes it due; like every hint, a tap on it opens it (E-75).
 */
export function ExportReminderBanner({
  reminder,
  now,
  onOpen,
}: {
  readonly reminder: ExportReminder;
  readonly now: Date;
  readonly onOpen: () => void;
}): React.JSX.Element {
  const line = reminderLine(reminder, now);
  return (
    <PressableButton
      type="button"
      look="card"
      className={start.banner}
      aria-label={t('erinnerung.bannerName', { zeile: line })}
      onClick={onOpen}
    >
      <span className={start.bannerIcon}>
        <DownloadIcon size={ICON_SIZE} />
      </span>
      <span className={start.waitingText}>
        <b>{t('erinnerung.banner')}</b>
        <span className={start.waitingNote}>{line}</span>
      </span>
      <span className={start.bannerArrow}>
        <ChevronIcon size={ARROW_SIZE} />
      </span>
    </PressableButton>
  );
}

/**
 * The opened reminder (US-EI-07, design I4-G): the last backup and the results since as on the
 * page "Daten", saving or sharing the backup as there (AK-3), and right below "Später", which
 * hides it for 7 days (AK-2). A saved backup ends the reminder, and the sheet closes.
 */
export function ExportReminderSheet({
  reminder,
  now,
  onClose,
}: {
  readonly reminder: ExportReminder;
  readonly now: Date;
  readonly onClose: () => void;
}): React.JSX.Element {
  const { backups, exports } = useAppDependencies();
  const [isBusy, setIsBusy] = useState(false);
  const [failure, setFailure] = useState<{ readonly error: unknown } | null>(null);
  if (failure !== null) {
    // An unexpected error: the frame route shows the error screen (K-5).
    throw failure.error;
  }
  const title = t('erinnerung.banner');
  const rows = backupRows({ ...reminder, hasChanges: true }, now);

  function later(): void {
    if (isBusy) {
      return;
    }
    setIsBusy(true);
    backups.snoozeExportReminder().then(onClose, (error: unknown) => {
      setFailure({ error });
    });
  }

  return (
    <BottomSheet label={title} title={title} onClose={onClose}>
      {/* Design I4-G, wish of the Product Owner 10.12.2026: what it is right under the title, then
          the box as on the page "Daten", then both buttons together, as in the sheet before an
          update. */}
      <p className={styles.lead}>{t('erinnerung.text')}</p>
      <div className={cx(data.backupBox, sheet.box)}>
        <dl className={data.list}>
          {rows.map((row) => (
            <div key={row.label} className={data.row}>
              <dt>{row.label}</dt>
              <dd
                className={cx(row.look === 'due' && data.due, row.look === 'quiet' && data.quiet)}
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className={sheet.stack}>
        <DeliverButtons
          purpose="backup"
          what={t('daten.backup.titel')}
          onDeliver={(mode) => exports.deliverFullBackup(mode)}
          onDelivered={onClose}
        />
        <PressableButton type="button" className={sheet.secondary} onClick={later}>
          {t('erinnerung.spaeter')}
        </PressableButton>
      </div>
    </BottomSheet>
  );
}
