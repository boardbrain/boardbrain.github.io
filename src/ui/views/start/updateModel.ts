import type { UpdateOffer } from '@/app/services/updateService';
import type { SinceFullBackup } from '@/core/backup';
import { t } from '@/i18n/t';
import { backupWhen } from '@/ui/views/data/dataModel';
import { localToday } from '@/ui/views/games/dates';
import { dayWord } from '@/ui/views/management/recentMatches';

const pad = (value: number): string => String(value).padStart(2, '0');

/**
 * The title of the sheet before an update (US-UP-02 AK-1, H4): "Update 0.3.1 → 0.4.0". Builds
 * between two releases carry the same number; then the moment of the new build follows, e.g.
 * "Update 0.3.1 → 0.3.1 · heute, 18:30" (Product Owner 05.12.2026).
 */
export function updateTitle(offer: UpdateOffer, now: Date): string {
  const title = t('update.titel', { von: offer.from, nach: offer.to });
  const builtAt = new Date(offer.builtAt);
  if (offer.from !== offer.to || Number.isNaN(builtAt.getTime())) {
    return title;
  }
  const moment = t('daten.backup.zeitpunkt', {
    tag: dayWord(localToday(builtAt), localToday(now)),
    zeit: `${pad(builtAt.getHours())}:${pad(builtAt.getMinutes())}`,
  });
  return t('update.titelZeit', { titel: title, zeitpunkt: moment });
}

/** A row of the box on the last backup: label, value and how the value looks. */
export type BackupRow = {
  readonly label: string;
  readonly value: string;
  readonly look: 'due' | 'quiet' | 'plain';
};

/**
 * The box on the last backup in the sheet before an update (US-UP-02 AK-2, design I4-D D1): when
 * it was made and what changed since, as on the page "Daten"; never made, the results so far.
 */
export function backupRows(since: SinceFullBackup, now: Date): readonly BackupRow[] {
  const when = backupWhen(since.lastFullBackupAt, now);
  const last: BackupRow = {
    label: t('daten.backup.letztes'),
    value: when.text,
    look: when.isNever ? 'due' : 'plain',
  };
  if (when.isNever) {
    return [
      last,
      { label: t('update.ergebnisse'), value: String(since.resultsSince), look: 'plain' },
    ];
  }
  const value =
    since.resultsSince > 1
      ? t('update.nErgebnisse', { anzahl: since.resultsSince })
      : since.resultsSince === 1
        ? t('update.einErgebnis')
        : since.hasChanges
          ? t('daten.backup.datenGeaendert')
          : t('daten.backup.keineAenderungen');
  return [
    last,
    {
      label: t('daten.backup.seitdem'),
      value,
      look: since.resultsSince === 0 && !since.hasChanges ? 'quiet' : 'plain',
    },
  ];
}
