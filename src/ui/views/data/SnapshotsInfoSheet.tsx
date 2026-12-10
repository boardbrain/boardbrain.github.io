import { t, type TextKey } from '@/i18n/t';
import type { StorageStatus } from '@/infra/platform/storage';
import { BottomSheet } from '@/ui/components/BottomSheet';
import styles from '@/ui/views/statistics/StatsInfoSheet.module.css';
import { storageSize } from './snapshotsModel';

// Design I4-C: one short section per question, like the sheets of the export (I4-B I1).
const SECTIONS: readonly (readonly [TextKey, TextKey])[] = [
  ['sicherungspunkte.info.wasTitel', 'sicherungspunkte.info.was'],
  ['sicherungspunkte.info.schutzTitel', 'sicherungspunkte.info.schutz'],
  ['sicherungspunkte.info.nichtTitel', 'sicherungspunkte.info.nicht'],
  ['sicherungspunkte.info.dauerTitel', 'sicherungspunkte.info.dauer'],
  ['sicherungspunkte.info.einstellungenTitel', 'sicherungspunkte.info.einstellungen'],
];

/**
 * The state of the storage in one line, e.g. "Geschützt · 1,2 MB belegt" (US-IS-03 AK-2).
 */
export function storageLine(status: StorageStatus | undefined): string {
  const state = t(
    status?.isPersisted === true
      ? 'sicherungspunkte.speicher.geschuetzt'
      : status?.isPersisted === false
        ? 'sicherungspunkte.speicher.nichtGeschuetzt'
        : 'sicherungspunkte.speicher.unbekannt',
  );
  return status?.usage === undefined
    ? t('sicherungspunkte.speicher.ohneGroesse', { status: state })
    : t('sicherungspunkte.speicher.belegt', { status: state, groesse: storageSize(status.usage) });
}

/**
 * How snapshots work (design I4-C A1), as a sheet from below like the explanation of the export;
 * the last section tells the state of the storage, which the tab shows only when it is not
 * protected (US-IS-03 AK-2, AK-3).
 */
export function SnapshotsInfoSheet({
  storage,
  onClose,
}: {
  readonly storage: StorageStatus | undefined;
  readonly onClose: () => void;
}): React.JSX.Element {
  const title = t('sicherungspunkte.info.titel');
  return (
    <BottomSheet label={title} title={title} onClose={onClose}>
      {SECTIONS.map(([heading, text]) => (
        <section key={heading} className={styles.topic}>
          <h3 className={styles.topicTitle}>{t(heading)}</h3>
          <p className={styles.text}>{t(text)}</p>
        </section>
      ))}
      <section className={styles.topic}>
        <h3 className={styles.topicTitle}>{t('sicherungspunkte.info.speicherTitel')}</h3>
        <p className={styles.text}>
          <strong>{storageLine(storage)}</strong>
        </p>
        <p className={styles.text}>{t('sicherungspunkte.info.speicher')}</p>
      </section>
    </BottomSheet>
  );
}
