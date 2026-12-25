import { m } from 'motion/react';
import { useId, useState } from 'react';
import { useSearchParams } from 'react-router';
import { backupDue } from '@/core/backup';
import { t } from '@/i18n/t';
import {
  useAllMatches,
  useCustomGames,
  useDataSummary,
  useGroups,
  usePersons,
} from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import {
  CardsFanIcon,
  ChevronIcon,
  DiceIcon,
  InfoIcon,
  SortRecentIcon,
  TableIcon,
} from '@/ui/components/Icons';
import { PageHead } from '@/ui/components/PageHead';
import { PressableButton, PressableLink } from '@/ui/components/Pressable';
import { useNow } from '@/ui/components/useNow';
import { TabPanel, Tabs } from '@/ui/components/Tabs';
import { cx } from '@/ui/components/classNames';
import { HeadPartsProvider } from '@/ui/components/HeadPartsProvider';
import { localToday } from '@/ui/views/games/dates';
import overview from '@/ui/views/management/Overview.module.css';
import { backupWhen, countText, gameChoices, lastEnteredRow, sinceBackup } from './dataModel';
import { DeliverButtons } from './DeliverButtons';
import { ImportFlowView } from './ImportFlowView';
import { ImportPanel } from './ImportPanel';
import { screenOf, type ImportSession } from './importSession';
import { ExportInfoSheet, exportInfoTitle, type ExportInfoTopic } from './ExportInfoSheet';
import { IconBox } from './MarkRow';
import { SnapshotsPanel } from './SnapshotsPanel';
import styles from './DataView.module.css';

type DataTab = 'export' | 'sicherung' | 'import';

// The tab from the address `?reiter=`; without it "Export".
function tabOf(value: string | null): DataTab {
  return value === 'sicherung' || value === 'import' ? value : 'export';
}

const ROW_ICON_SIZE = 22;
const CHEVRON_SIZE = 18;
// How often the moment of the last backup is written anew.
const CLOCK_TICK_MS = 15_000;
// Design I4-B R1: the box of the last backup lights up once.
const FLASH = { duration: 1.4, ease: 'easeOut' } as const;

/** The state of the matches page when "Zuletzt eingetragen" opens it: the matches to mark. */
export type MarkedMatchesState = { readonly marked: readonly string[] };

/**
 * The area "Daten" `#/daten` (US-EI-01, US-EI-02, design I4-B): the tabs "Export", "Sicherung"
 * (US-DS-02, design I4-C) and "Import" (US-EI-03, design I4-F). The tab stays in the address,
 * e.g. `#/daten?reiter=sicherung`; an import shows its pages with `&schritt=…` and is held here
 * while they change.
 */
export function DataView(): React.JSX.Element {
  const tabsId = useId();
  const [searchParams, setSearchParams] = useSearchParams();
  const [importing, setImporting] = useState<ImportSession | null>(null);
  const tab = tabOf(searchParams.get('reiter'));
  const screen = screenOf(searchParams.get('schritt'));
  function setTab(key: DataTab): void {
    setSearchParams(key === 'export' ? {} : { reiter: key }, { replace: true });
  }
  if (screen !== null) {
    return <ImportFlowView session={importing} screen={screen} onSession={setImporting} />;
  }
  return (
    <main className={styles.page}>
      <HeadPartsProvider>
        <PageHead title={t('daten.titel')} />
        <Tabs
          label={t('daten.bereiche')}
          idPrefix={tabsId}
          tabs={[
            { key: 'export', label: t('daten.export') },
            { key: 'sicherung', label: t('daten.sicherung') },
            { key: 'import', label: t('daten.import') },
          ]}
          selected={tab}
          onSelect={setTab}
        />
        <TabPanel idPrefix={tabsId} tabKey={tab} className={styles.panel}>
          {tab === 'export' && <ExportPanel />}
          {tab === 'sicherung' && (
            <SnapshotsPanel
              onBackup={() => {
                setTab('export');
              }}
            />
          )}
          {tab === 'import' && (
            <ImportPanel
              onOpened={(session, first) => {
                setImporting(session);
                setSearchParams({ reiter: 'import', schritt: first });
              }}
            />
          )}
        </TabPanel>
      </HeadPartsProvider>
    </main>
  );
}

function InfoButton({
  topic,
  onOpen,
}: {
  readonly topic: ExportInfoTopic;
  readonly onOpen: (topic: ExportInfoTopic) => void;
}): React.JSX.Element {
  return (
    <PressableButton
      type="button"
      className={styles.info}
      aria-label={exportInfoTitle(topic)}
      onClick={() => {
        onOpen(topic);
      }}
    >
      <InfoIcon size={17} />
    </PressableButton>
  );
}

function ExportPanel(): React.JSX.Element | null {
  const { db, exports } = useAppDependencies();
  const summary = useDataSummary(db);
  const matches = useAllMatches(db);
  const groups = useGroups(db);
  const customGames = useCustomGames(db);
  const persons = usePersons(db);
  const [info, setInfo] = useState<ExportInfoTopic | undefined>();
  const [flashes, setFlashes] = useState(0);
  // "gerade eben" turns into the time, "heute" into "gestern" (design I4-B V2).
  const now = useNow(CLOCK_TICK_MS);
  if (
    summary === undefined ||
    matches === undefined ||
    groups === undefined ||
    customGames === undefined ||
    persons === undefined
  ) {
    return null;
  }
  const hasData =
    summary.persons.total + summary.groups.total + summary.customGames.total + summary.matches > 0;
  const when = backupWhen(summary.lastFullBackupAt, new Date(now));
  const since = sinceBackup(summary, { matches, persons, groups, customGames });
  // N1: a value warns once it makes a backup due, by the rule of the reminder (FA-EI-05).
  const due = backupDue(
    summary,
    new Date(now).toISOString(),
    matches.map((match) => match.recordedAt),
  );
  const today = localToday(new Date(now));
  const last = lastEnteredRow(matches, groups, today);
  const games = gameChoices(customGames, matches);
  const playedTables = new Set(matches.map((match) => match.groupId)).size;

  function handleBackedUp(): void {
    setFlashes((count) => count + 1);
  }

  return (
    <>
      <div className={styles.head}>
        <h2 className={styles.heading}>{t('daten.backup.titel')}</h2>
        <InfoButton topic="backup" onOpen={setInfo} />
      </div>
      {hasData ? (
        <div className={styles.backupBox}>
          <dl className={styles.list}>
            <div className={styles.row}>
              <dt>{t('daten.backup.letztes')}</dt>
              <dd className={when.isNever || due.isOld ? styles.due : undefined}>{when.text}</dd>
            </div>
            {since !== null && (
              <div className={styles.row}>
                <dt>{t('daten.backup.seitdem')}</dt>
                <dd className={cx(due.hasManyResults && styles.due, since.isQuiet && styles.quiet)}>
                  {since.text}
                </dd>
              </div>
            )}
            {flashes > 0 && (
              <m.span
                key={flashes}
                className={styles.flash}
                aria-hidden="true"
                initial={{ opacity: 1 }}
                animate={{ opacity: 0 }}
                transition={FLASH}
              />
            )}
          </dl>
          <DeliverButtons
            purpose="backup"
            what={t('daten.backup.titel')}
            onDeliver={(mode) => exports.deliverFullBackup(mode)}
            onDelivered={handleBackedUp}
          />
        </div>
      ) : (
        <>
          <p className={styles.status}>{t('daten.backup.keineDaten')}</p>
          <DeliverButtons
            purpose="backup"
            what={t('daten.backup.titel')}
            isDisabled
            onDeliver={(mode) => exports.deliverFullBackup(mode)}
          />
        </>
      )}

      <div className={styles.head}>
        <h2 className={styles.heading}>{t('daten.teil.titel')}</h2>
        <InfoButton topic="partial" onOpen={setInfo} />
      </div>
      <ul className={overview.rows}>
        {last !== null && (
          <li>
            <PressableLink
              to={`/daten/partien/${last.groupId}`}
              state={{ marked: last.matchIds } satisfies MarkedMatchesState}
              className={overview.row}
            >
              <IconBox>
                <SortRecentIcon size={ROW_ICON_SIZE} />
              </IconBox>
              <span className={overview.rowText}>
                <strong className={cx(overview.rowTitle, styles.wrap)}>
                  {t('daten.teil.zuletzt')}
                </strong>
                <span className={overview.rowNote}>{last.note}</span>
              </span>
              <span className={overview.chevron}>
                <ChevronIcon size={CHEVRON_SIZE} />
              </span>
            </PressableLink>
          </li>
        )}
        <KindRow
          to="/daten/partien"
          icon={<CardsFanIcon size={ROW_ICON_SIZE} />}
          title={t('daten.teil.partien')}
          note={playedTables === 0 ? null : t('daten.teil.partienNotiz')}
        />
        <KindRow
          to="/daten/tische"
          icon={<TableIcon size={ROW_ICON_SIZE} />}
          title={t('daten.teil.tische')}
          note={
            groups.length === 0
              ? null
              : t('daten.teil.alleNotiz', { anzahl: countText('tische', groups.length) })
          }
        />
        <KindRow
          to="/daten/spiele"
          icon={<DiceIcon size={ROW_ICON_SIZE} />}
          title={t('daten.teil.spiele')}
          note={
            games.length === 0
              ? null
              : t('daten.teil.alleNotiz', { anzahl: countText('spiele', games.length) })
          }
        />
      </ul>
      {info !== undefined && (
        <ExportInfoSheet
          topic={info}
          onClose={() => {
            setInfo(undefined);
          }}
        />
      )}
    </>
  );
}

// One kind of partial export (design I4-B L1); without data "noch keine" and not to tap.
function KindRow({
  to,
  icon,
  title,
  note,
}: {
  readonly to: string;
  readonly icon: React.JSX.Element;
  readonly title: string;
  /** `null` without data. */
  readonly note: string | null;
}): React.JSX.Element {
  const content = (
    <>
      <IconBox>{icon}</IconBox>
      <span className={overview.rowText}>
        <strong className={overview.rowTitle}>{title}</strong>
        <span className={overview.rowNote}>{note ?? t('daten.teil.nochKeine')}</span>
      </span>
      <span className={overview.chevron}>
        <ChevronIcon size={CHEVRON_SIZE} />
      </span>
    </>
  );
  return (
    <li>
      {note === null ? (
        <div className={cx(overview.row, styles.off)} aria-disabled="true">
          {content}
        </div>
      ) : (
        <PressableLink to={to} className={overview.row}>
          {content}
        </PressableLink>
      )}
    </li>
  );
}
