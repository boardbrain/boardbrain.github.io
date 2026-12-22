import { useRef } from 'react';
import { BottomSheet } from '@/ui/components/BottomSheet';
import { t, type TextKey } from '@/i18n/t';
import styles from './StatsInfoSheet.module.css';

// A paragraph, or a lead with a numbered list, for an order that is quicker read as a list.
type Paragraph = TextKey | { readonly lead: TextKey; readonly items: readonly TextKey[] };
type Topic = readonly [TextKey, readonly Paragraph[]];

// K-28: the topics by relevance and the order of the page, the podium first as the least
// self-explanatory; the filter last, as it explains itself best (PO 01.12.2026).
const TOPICS: readonly Topic[] = [
  [
    'statistik.info.podestTitel',
    [
      'statistik.info.podest',
      {
        lead: 'statistik.info.gleichstand',
        items: [
          'statistik.kriterien.siege',
          'statistik.kennzahlen.unentschieden',
          'statistik.kriterien.platz',
          'statistik.kriterien.punkte',
        ],
      },
      'statistik.info.podestGleich',
    ],
  ],
  ['statistik.info.ranglisteTitel', ['statistik.info.rangliste']],
  ['statistik.info.siegTitel', ['statistik.info.sieg']],
  ['statistik.info.formTitel', ['statistik.info.form']],
  ['statistik.info.quoteTitel', ['statistik.info.quote']],
  ['statistik.info.serieTitel', ['statistik.info.serie']],
  ['statistik.info.durstTitel', ['statistik.info.durst']],
  ['statistik.info.platzTitel', ['statistik.info.platz', 'statistik.info.letzter']],
  ['statistik.info.punkteTitel', ['statistik.info.punkte']],
  ['statistik.info.paradeTitel', ['statistik.info.parade']],
  [
    'statistik.info.rekordeTitel',
    [
      'statistik.info.rekordeSerie',
      'statistik.info.rekordeDauer',
      'statistik.info.rekordeBestwert',
    ],
  ],
  ['statistik.info.partienTitel', ['statistik.info.partien']],
  ['statistik.info.zeitraumTitel', ['statistik.info.zeitraum']],
];

// US-ST-07 AK-2: what the friendly statistics leave out is not explained either; two paragraphs
// name it beside other things and have their own text.
const LEFT_OUT: readonly Paragraph[] = ['statistik.info.durst', 'statistik.info.letzter'];
const FRIENDLY_TEXTS: ReadonlyMap<Paragraph, TextKey> = new Map([
  ['statistik.info.sieg', 'statistik.info.siegFreundlich'],
  ['statistik.info.rekordeSerie', 'statistik.info.rekordeSerieFreundlich'],
]);
const FRIENDLY_TOPICS: readonly Topic[] = TOPICS.map(([title, paragraphs]): Topic => [
  title,
  paragraphs
    .filter((paragraph) => !LEFT_OUT.includes(paragraph))
    .map((paragraph) => FRIENDLY_TEXTS.get(paragraph) ?? paragraph),
]).filter(([, paragraphs]) => paragraphs.length > 0);

function ParagraphText({ paragraph }: { readonly paragraph: Paragraph }): React.JSX.Element {
  if (typeof paragraph === 'string') {
    return <p className={styles.text}>{t(paragraph)}</p>;
  }
  return (
    <>
      <p className={styles.text}>{t(paragraph.lead)}</p>
      <ol className={styles.order}>
        {paragraph.items.map((item) => (
          <li key={item}>{t(item)}</li>
        ))}
      </ol>
    </>
  );
}

/**
 * How the statistics count, as a sheet from below (design I3-D, wish of the PO 26.11.2026): one
 * short section per figure, so nobody misreads a value. Opened by the small info symbol beside
 * "Rangliste"; closes like every sheet of the statistics, also by swiping it down.
 */
export function StatsInfoSheet({
  isFriendly,
  onClose,
}: {
  /** "Freundliche Statistik" is on (US-ST-07). */
  readonly isFriendly: boolean;
  readonly onClose: () => void;
}): React.JSX.Element {
  const sheetRef = useRef<HTMLDivElement>(null);
  return (
    <BottomSheet
      label={t('statistik.info.titel')}
      title={t('statistik.info.titel')}
      sheetRef={sheetRef}
      onClose={onClose}
    >
      {(isFriendly ? FRIENDLY_TOPICS : TOPICS).map(([title, paragraphs]) => (
        <section key={title} className={styles.topic}>
          <h3 className={styles.topicTitle}>{t(title)}</h3>
          {paragraphs.map((paragraph) => (
            <ParagraphText
              key={typeof paragraph === 'string' ? paragraph : paragraph.lead}
              paragraph={paragraph}
            />
          ))}
        </section>
      ))}
    </BottomSheet>
  );
}
