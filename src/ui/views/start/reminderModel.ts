import type { ExportReminder } from '@/core/backup';
import { t } from '@/i18n/t';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The second line of the reminder of a backup (US-EI-07 AK-1, design I4-G): the age of the last
 * backup when that makes it due, otherwise the results since; without any backup "Noch kein
 * Backup" or the results so far.
 */
export function reminderLine(reminder: ExportReminder, now: Date): string {
  const { lastFullBackupAt, resultsSince, isOld } = reminder;
  if (lastFullBackupAt === undefined) {
    return isOld || resultsSince === 0
      ? t('erinnerung.nie')
      : t('erinnerung.ergebnisseNie', { anzahl: resultsSince });
  }
  if (isOld) {
    const days = Math.floor((now.getTime() - Date.parse(lastFullBackupAt)) / DAY_MS);
    return t('erinnerung.tage', { anzahl: days });
  }
  return t('erinnerung.ergebnisse', { anzahl: resultsSince });
}
