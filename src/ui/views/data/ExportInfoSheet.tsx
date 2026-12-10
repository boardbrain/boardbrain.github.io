import { t, type TextKey } from '@/i18n/t';
import { BottomSheet } from '@/ui/components/BottomSheet';
import styles from '@/ui/views/statistics/StatsInfoSheet.module.css';

/** Which part of the export or the import the sheet explains. */
export type ExportInfoTopic = 'backup' | 'partial' | 'import';

// Design I4-B I1: one short section per question, like the statistics (K-28), by relevance.
const TOPICS: Readonly<
  Record<
    ExportInfoTopic,
    { readonly title: TextKey; readonly sections: readonly (readonly [TextKey, TextKey])[] }
  >
> = {
  backup: {
    title: 'daten.info.backupTitel',
    sections: [
      ['daten.info.wasEsIstTitel', 'daten.info.wasEsIst'],
      ['daten.info.wozuTitel', 'daten.info.wozuBackup'],
      ['daten.info.vertraulichTitel', 'daten.info.vertraulich'],
      ['daten.info.speichernTitel', 'daten.info.speichern'],
      ['daten.info.teilenTitel', 'daten.info.teilen'],
      ['daten.info.letztesTitel', 'daten.info.letztes'],
      ['daten.info.dateiTitel', 'daten.info.datei'],
    ],
  },
  partial: {
    title: 'daten.info.teilTitel',
    sections: [
      ['daten.info.wozuTitel', 'daten.info.wozuTeil'],
      ['daten.info.zuletztTitel', 'daten.info.zuletzt'],
      ['daten.info.partienTitel', 'daten.info.partien'],
      ['daten.info.tischeSpieleTitel', 'daten.info.tischeSpiele'],
      ['daten.info.mitTitel', 'daten.info.mit'],
      ['daten.info.ohneTitel', 'daten.info.ohne'],
    ],
  },
  import: {
    title: 'daten.importieren.info.titel',
    sections: [
      ['daten.importieren.info.wasTitel', 'daten.importieren.info.was'],
      ['daten.importieren.info.schritteTitel', 'daten.importieren.info.schritte'],
      ['daten.importieren.info.schonDaTitel', 'daten.importieren.info.schonDa'],
      ['daten.importieren.info.verlorenTitel', 'daten.importieren.info.verloren'],
    ],
  },
};

/**
 * Title of the sheet, also the name of the info symbol that opens it.
 */
export function exportInfoTitle(topic: ExportInfoTopic): string {
  return t(TOPICS[topic].title);
}

/**
 * How the backup, the partial export or the import works (design I4-B I1), as a sheet from below
 * like the explanation of the statistics.
 */
export function ExportInfoSheet({
  topic,
  onClose,
}: {
  readonly topic: ExportInfoTopic;
  readonly onClose: () => void;
}): React.JSX.Element {
  const title = exportInfoTitle(topic);
  return (
    <BottomSheet label={title} title={title} onClose={onClose}>
      {TOPICS[topic].sections.map(([heading, text]) => (
        <section key={heading} className={styles.topic}>
          <h3 className={styles.topicTitle}>{t(heading)}</h3>
          <p className={styles.text}>{t(text)}</p>
        </section>
      ))}
    </BottomSheet>
  );
}
