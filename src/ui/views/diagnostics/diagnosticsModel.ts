import type { ErrorLogEntry, StoredBuild, UpdateStatus } from '@/app/ports';
import type { SnapshotReason } from '@/core/backup';
import { CURRENT_FORMAT_VERSION } from '@/core/exchange';
import { DICE_TEST_CRITICAL_VALUE, type DiceTestResult } from '@/core/random';
import { defaultAccent, type AppSettings } from '@/core/settings';
import { formatBytes, formatDateTime, formatNumber } from '@/i18n/format';
import { t, type TextKey } from '@/i18n/t';
import type { DataSummary, RecordCount } from '@/infra/db/readHooks';
import type { Diagnostics } from '@/infra/platform/diagnostics';
import { accentName, themeName } from '@/ui/views/settings/settingNames';

/** What the build tells about itself (K-9). */
export type BuildInfo = {
  readonly version: string;
  /** Short Git commit; empty without Git. */
  readonly commit: string;
  readonly builtAt: string;
  readonly isDevelopment: boolean;
};

/** How a value is shown: a check passed or failed, a neutral piece of information, or text. */
export type Tone = 'ok' | 'error' | 'info' | 'plain';

/** One line of a group, e.g. "Browser: Brave 142". */
export type DiagnosticsRow = {
  /** Names the line below which the page offers to put the joker back (US-GB-01 AK-6). */
  readonly id?: 'design';
  readonly label: string;
  readonly value: string;
  readonly tone: Tone;
  /** Long values such as the user agent stand below their label. */
  readonly isLong?: boolean;
  /** K-46: only in the report, for values a tester rarely reads on the page. */
  readonly isReportOnly?: boolean;
};

/** Lines of a group under an optional subheading, e.g. "Inhalt" in "Daten" (K-46). */
export type DiagnosticsBlock = {
  readonly title?: string;
  readonly rows: readonly DiagnosticsRow[];
};

/**
 * A group of the page that folds (K-46): its head names the title and a short value, such as
 * "Daten · 8 Personen · 41 Ergebnisse"; the lines show when it is open.
 */
export type DiagnosticsGroup = {
  readonly id: 'app' | 'storage' | 'data' | 'device' | 'checks';
  readonly title: string;
  readonly brief: string;
  readonly briefTone: Tone;
  /** Open from the start, for a group with a problem such as a missing requirement. */
  readonly isOpenAtStart: boolean;
  readonly blocks: readonly DiagnosticsBlock[];
};

/** Something on this device a tester or the Product Owner should know about. */
export type DiagnosticsHint = { readonly text: string; readonly tone: 'error' | 'warning' };

/** Everything the page and the report are made of. */
export type DiagnosticsInput = {
  readonly diagnostics: Diagnostics;
  readonly build: BuildInfo;
  /** `undefined` while the data are loading. */
  readonly data: DataSummary | undefined;
  readonly errors: readonly ErrorLogEntry[];
  /** The builds the service worker keeps (Architecture 11.2); `null` without one. */
  readonly builds: UpdateStatus | null;
  /** The settings of this device (design I6-B V3); `undefined` while loading. */
  readonly settings: AppSettings | undefined;
};

type Check = { readonly label: TextKey; readonly isAvailable: boolean };

function checksOf(diagnostics: Diagnostics): readonly Check[] {
  return [
    { label: 'diagnose.sichererKontext', isAvailable: diagnostics.secureContext },
    { label: 'diagnose.zufallswerte', isAvailable: diagnostics.randomValues },
    { label: 'diagnose.randomUuid', isAvailable: diagnostics.randomUuid },
    { label: 'diagnose.indexedDb', isAvailable: diagnostics.indexedDb },
    { label: 'diagnose.serviceWorker', isAvailable: diagnostics.serviceWorkerApi },
    { label: 'diagnose.speicherSchnittstelle', isAvailable: diagnostics.storageApi },
  ];
}

function yesNo(isYes: boolean | undefined): string {
  if (isYes === undefined) {
    return t('diagnose.unbekannt');
  }
  return t(isYes ? 'diagnose.ja' : 'diagnose.nein');
}

function row(label: TextKey, value: string, tone: Tone = 'plain'): DiagnosticsRow {
  return { label: t(label), value, tone };
}

function orUnknown(value: string | undefined): string {
  return value ?? t('diagnose.unbekannt');
}

function buildText(build: BuildInfo): string {
  const commit = build.commit === '' ? t('diagnose.unbekannt') : build.commit;
  return build.isDevelopment
    ? `${t('diagnose.buildEntwicklung')} · ${commit}`
    : `${commit} · ${formatDateTime(build.builtAt)}`;
}

// Builds between two releases share their number; the commit, or else the id, tells them apart.
function storedBuildText(stored: StoredBuild | null): string {
  if (stored === null) {
    return '–';
  }
  return t('diagnose.updateWert', {
    version: stored.version,
    build: stored.commit === '' ? stored.buildId : stored.commit,
  });
}

// Architecture 11.2, ADR-035: the build that runs, the newest one stored and the way back.
function updateRows(builds: UpdateStatus | null): readonly DiagnosticsRow[] {
  if (builds === null) {
    return [row('diagnose.serviceWorker', t('diagnose.updateKeine'))];
  }
  return [
    row('diagnose.updateLaeuft', storedBuildText(builds.active)),
    row('diagnose.updateNeueste', storedBuildText(builds.latest)),
    row('diagnose.updateRueckweg', storedBuildText(builds.rollback)),
  ];
}

function onOff(isOn: boolean): string {
  return t(isOn ? 'diagnose.an' : 'diagnose.aus');
}

// "Bernstein · Standard" like in the settings, so a report names the colour that was seen.
function accentText({ theme, accent }: AppSettings): string {
  const standard = defaultAccent(theme);
  return accent === null || accent === standard
    ? t('einstellungen.akzentWert', { name: accentName(standard) })
    : accentName(accent);
}

// Design I6-B V3: every setting in the order of the settings page, the look first (PO 23.12.2026).
// "Glas" is named only once it was found; the page shows it with the button that puts it back.
function settingsBlocks(settings: AppSettings | undefined): readonly DiagnosticsBlock[] {
  return settings === undefined
    ? []
    : [
        {
          title: t('diagnose.einstellungen'),
          rows: [
            { ...row('einstellungen.namen.theme', themeName(settings.theme)), id: 'design' },
            ...(settings.hasGlass
              ? [{ ...row('diagnose.glas', t('diagnose.glasGefunden')), isReportOnly: true }]
              : []),
            row('einstellungen.namen.accent', accentText(settings)),
            row('einstellungen.namen.hidesCatan', onOff(settings.hidesCatan)),
            row('einstellungen.namen.keepsScreenOn', onOff(settings.keepsScreenOn)),
            row('einstellungen.namen.friendlyStatistics', onOff(settings.friendlyStatistics)),
          ],
        },
      ];
}

function appGroup({
  diagnostics,
  build,
  builds,
  data,
  settings,
}: DiagnosticsInput): DiagnosticsGroup {
  return {
    id: 'app',
    title: t('diagnose.app'),
    brief: t('diagnose.kurzApp', {
      version: build.version,
      art: t(diagnostics.installed ? 'diagnose.kurzInstalliert' : 'diagnose.kurzImBrowser'),
    }),
    briefTone: 'plain',
    isOpenAtStart: false,
    blocks: [
      {
        rows: [
          row('diagnose.version', build.version),
          row('diagnose.build', buildText(build)),
          row('diagnose.installiert', yesNo(diagnostics.installed), 'info'),
          row('diagnose.offlineBereit', yesNo(diagnostics.offlineReady), 'info'),
        ],
      },
      ...settingsBlocks(settings),
      { title: t('diagnose.updateBuilds'), rows: updateRows(builds) },
      // K-46: the versions of the data formats change with an update, so they stand with the app.
      {
        title: t('diagnose.datenformate'),
        rows: [
          ...(data === undefined
            ? []
            : [
                row(
                  'diagnose.datenbank',
                  t('diagnose.datenbankWert', { version: data.schemaVersion }),
                ),
              ]),
          row(
            'diagnose.exportformat',
            t('diagnose.exportformatWert', { version: CURRENT_FORMAT_VERSION }),
          ),
        ],
      },
    ],
  };
}

function deviceGroup({ diagnostics }: DiagnosticsInput): DiagnosticsGroup {
  const { device } = diagnostics;
  return {
    id: 'device',
    title: t('diagnose.geraet'),
    brief: `${orUnknown(device.browser)} · ${orUnknown(device.system)}`,
    briefTone: 'plain',
    isOpenAtStart: false,
    blocks: [{ rows: deviceRows(device) }],
  };
}

// K-46: safe areas and font size only in the report; the page shows what a tester reads.
function deviceRows(device: Diagnostics['device']): readonly DiagnosticsRow[] {
  const { safeArea } = device;
  return [
    row('diagnose.browser', orUnknown(device.browser)),
    row('diagnose.system', orUnknown(device.system)),
    row(
      'diagnose.bildschirm',
      t('diagnose.bildschirmWert', {
        breite: device.viewport.width,
        hoehe: device.viewport.height,
        dichte: formatNumber(device.pixelRatio),
      }),
    ),
    row(
      'diagnose.ausrichtung',
      t(device.orientation === 'portrait' ? 'diagnose.hochformat' : 'diagnose.querformat'),
    ),
    row('diagnose.bedienung', t(device.touch ? 'diagnose.touch' : 'diagnose.maus')),
    row('diagnose.bewegungReduzieren', yesNo(device.reducedMotion), 'info'),
    row('diagnose.sprache', device.language),
    {
      ...row(
        'diagnose.sichereZonen',
        safeArea === undefined
          ? t('diagnose.unbekannt')
          : t('diagnose.sichereZonenWert', {
              oben: formatNumber(safeArea.top),
              rechts: formatNumber(safeArea.right),
              unten: formatNumber(safeArea.bottom),
              links: formatNumber(safeArea.left),
            }),
      ),
      isReportOnly: true,
    },
    {
      ...row(
        'diagnose.schriftgroesse',
        device.rootFontSize === undefined
          ? t('diagnose.unbekannt')
          : t('diagnose.schriftgroesseWert', { groesse: formatNumber(device.rootFontSize) }),
      ),
      isReportOnly: true,
    },
    { ...row('diagnose.userAgent', device.userAgent), isLong: true },
  ];
}

function countText(count: RecordCount): string {
  return count.archived === 0
    ? String(count.total)
    : t('diagnose.anzahlArchiviert', { anzahl: count.total, archiviert: count.archived });
}

function sessionText(session: DataSummary['session']): string {
  switch (session.status) {
    case 'none':
      return t('diagnose.partieKeine');
    case 'unsupported':
      return t('diagnose.partieAndereVersion');
    case 'active':
      return t(
        session.state === 'generation' ? 'diagnose.partieGenerierung' : 'diagnose.partieLaeuft',
        {
          schritte: session.steps,
        },
      );
  }
}

function scorePadText(pad: DataSummary['scorePad']): string {
  switch (pad.status) {
    case 'none':
      return t('diagnose.notizblockKeiner');
    case 'unsupported':
      return t('diagnose.notizblockAndereVersion');
    case 'active':
      return t('diagnose.notizblockLaeuft', { runden: pad.rounds });
  }
}

const REASON_TEXT: Readonly<Record<SnapshotReason, TextKey>> = {
  'before-import': 'sicherungspunkte.anlass.vorImport',
  'before-restore': 'sicherungspunkte.anlass.vorWiederherstellung',
  'before-delete': 'sicherungspunkte.anlass.vorLoeschen',
  'before-edit': 'sicherungspunkte.anlass.vorBearbeiten',
  'before-update': 'sicherungspunkte.anlass.vorUpdate',
  daily: 'sicherungspunkte.anlass.taeglich',
  manual: 'sicherungspunkte.anlass.manuell',
};

function momentText(at: string | undefined): string {
  return at === undefined ? '–' : formatDateTime(at);
}

function storageRows(diagnostics: Diagnostics): readonly DiagnosticsRow[] {
  const { storage } = diagnostics;
  return [
    row(
      'diagnose.speicherBelegt',
      storage === undefined
        ? t('diagnose.unbekannt')
        : t('diagnose.speicherBelegtWert', {
            belegt: formatBytes(storage.usage),
            verfuegbar: formatBytes(storage.quota),
          }),
    ),
    row('diagnose.speicherGeschuetzt', yesNo(diagnostics.persisted), 'info'),
  ];
}

// "03.12.2026, 20:15 · Vor Löschen": the newest snapshot with its reason in one line (K-46).
function newestSnapshotText(newest: DataSummary['snapshots']['newest']): string {
  return newest === undefined
    ? '–'
    : `${formatDateTime(newest.createdAt)} · ${t(REASON_TEXT[newest.reason])}`;
}

function countBrief(count: number, one: TextKey, many: TextKey): string {
  return count === 1 ? t(one) : t(many, { anzahl: count });
}

/**
 * K-46: what is looked at most often, the storage, with the backup and the snapshots that keep
 * the data safe. The last change stands under the last backup, so both compare at a glance.
 */
function storageGroup({ diagnostics, data }: DiagnosticsInput): DiagnosticsGroup {
  const { storage } = diagnostics;
  return {
    id: 'storage',
    title: t('diagnose.speicherUndBackup'),
    brief:
      storage === undefined
        ? t('diagnose.unbekannt')
        : t('diagnose.kurzSpeicher', { belegt: formatBytes(storage.usage) }),
    briefTone: 'plain',
    isOpenAtStart: false,
    blocks: [
      { rows: storageRows(diagnostics) },
      ...(data === undefined
        ? []
        : [
            {
              title: t('diagnose.backup'),
              rows: [
                row('diagnose.letztesBackup', momentText(data.lastFullBackupAt)),
                row('diagnose.letzteAenderung', momentText(data.lastUserDataChangeAt)),
              ],
            },
            {
              title: t('diagnose.sicherungspunkte'),
              rows: [
                row('diagnose.letzterSicherungspunkt', newestSnapshotText(data.snapshots.newest)),
                row('diagnose.anzahl', String(data.snapshots.count)),
              ],
            },
          ]),
    ],
  };
}

function dataGroup({ data }: DiagnosticsInput): DiagnosticsGroup {
  if (data === undefined) {
    return {
      id: 'data',
      title: t('diagnose.daten'),
      brief: '–',
      briefTone: 'plain',
      isOpenAtStart: false,
      blocks: [],
    };
  }
  return {
    id: 'data',
    title: t('diagnose.daten'),
    brief: [
      countBrief(data.persons.total, 'diagnose.kurzEinePerson', 'diagnose.kurzPersonen'),
      countBrief(data.matches, 'diagnose.kurzEinErgebnis', 'diagnose.kurzErgebnisse'),
    ].join(' · '),
    briefTone: 'plain',
    isOpenAtStart: false,
    blocks: [
      {
        title: t('diagnose.inhalt'),
        rows: [
          row('diagnose.personen', countText(data.persons)),
          row('diagnose.tische', countText(data.groups)),
          row('diagnose.eigeneSpiele', countText(data.customGames)),
          row('diagnose.ergebnisse', String(data.matches)),
        ],
      },
      {
        title: t('diagnose.geradeOffen'),
        rows: [
          row('diagnose.laufendePartie', sessionText(data.session)),
          // K-26: the score pad as the match.
          row('diagnose.laufenderNotizblock', scorePadText(data.scorePad)),
        ],
      },
    ],
  };
}

function checksGroup({ diagnostics }: DiagnosticsInput): DiagnosticsGroup {
  const checks = checksOf(diagnostics);
  const missing = checks.filter((check) => !check.isAvailable).length;
  let brief = t('diagnose.kurzAlleVorhanden', { anzahl: checks.length });
  if (missing > 0) {
    brief = t(missing === 1 ? 'diagnose.kurzEinesFehlt' : 'diagnose.kurzFehlen', {
      anzahl: missing,
    });
  }
  return {
    id: 'checks',
    title: t('diagnose.voraussetzungen'),
    brief,
    briefTone: missing === 0 ? 'ok' : 'error',
    isOpenAtStart: missing > 0,
    blocks: [
      {
        rows: checks.map((check) =>
          row(
            check.label,
            t(check.isAvailable ? 'diagnose.vorhanden' : 'diagnose.fehlt'),
            check.isAvailable ? 'ok' : 'error',
          ),
        ),
      },
    ],
  };
}

/**
 * The groups of the diagnostics in the order of the page (K-46): app and update, storage and
 * backup, data, device and the technical requirements; the recorded errors stand above them, the dice test below.
 * Counts only, no names (NFA-DH-02).
 */
export function diagnosticsGroups(input: DiagnosticsInput): readonly DiagnosticsGroup[] {
  return [
    appGroup(input),
    storageGroup(input),
    dataGroup(input),
    deviceGroup(input),
    checksGroup(input),
  ];
}

/** Head of the dice test group: what it is, and after a test its verdict (K-46). */
export function diceTestBrief(result: DiceTestResult | undefined): {
  readonly text: string;
  readonly tone: Tone;
} {
  if (result === undefined) {
    return { text: t('diagnose.wuerfeltest'), tone: 'plain' };
  }
  return {
    text: `${t('diagnose.wuerfeltest')} · ${t(result.isInconspicuous ? 'diagnose.unauffaellig' : 'diagnose.auffaellig')}`,
    tone: result.isInconspicuous ? 'ok' : 'error',
  };
}

/**
 * What deserves attention on this device (K-9): missing requirements first, then what limits
 * the app here. Without a service worker on the development server, "offline" is no hint.
 */
export function diagnosticsHints({
  diagnostics,
  build,
  data,
  errors,
}: DiagnosticsInput): readonly DiagnosticsHint[] {
  const hints: DiagnosticsHint[] = checksOf(diagnostics)
    .filter((check) => !check.isAvailable)
    .map((check) => ({
      text: t('diagnose.hinweisVoraussetzung', { name: t(check.label) }),
      tone: 'error',
    }));
  if (errors.length > 0) {
    hints.push({ text: t('diagnose.hinweisFehler', { anzahl: errors.length }), tone: 'error' });
  }
  if (data?.session.status === 'unsupported') {
    hints.push({ text: t('diagnose.hinweisPartie'), tone: 'warning' });
  }
  if (data?.scorePad.status === 'unsupported') {
    hints.push({ text: t('diagnose.hinweisNotizblock'), tone: 'warning' });
  }
  if (!diagnostics.installed) {
    hints.push({ text: t('diagnose.hinweisNichtInstalliert'), tone: 'warning' });
  }
  if (diagnostics.persisted === false) {
    hints.push({ text: t('diagnose.hinweisSpeicher'), tone: 'warning' });
  }
  if (!diagnostics.offlineReady && !build.isDevelopment) {
    hints.push({ text: t('diagnose.hinweisOffline'), tone: 'warning' });
  }
  return hints;
}

/** Heading of the summary: everything fine or the number of hints. */
export function hintsTitle(hints: readonly DiagnosticsHint[]): string {
  if (hints.length === 0) {
    return t('diagnose.allesInOrdnung');
  }
  return hints.length === 1
    ? t('diagnose.einHinweis')
    : t('diagnose.hinweise', { anzahl: hints.length });
}

/** One line about a dice test, e.g. "60.000 Würfe · χ² 3,2 · Grenze 20,5 · unauffällig". */
export function diceTestText(result: DiceTestResult): string {
  return [
    t('diagnose.wuerfeltestInfo', { wuerfe: formatNumber(result.rolls) }),
    t('diagnose.wuerfeltestErgebnis', {
      wert: formatNumber(result.chiSquare),
      grenze: formatNumber(DICE_TEST_CRITICAL_VALUE),
    }),
    t(result.isInconspicuous ? 'diagnose.unauffaellig' : 'diagnose.auffaellig'),
  ].join(' · ');
}

/** Where and in which version an error happened, e.g. "12.11.2026, 20:41 · #/partie · …". */
export function errorPlaceText(entry: ErrorLogEntry): string {
  return `${formatDateTime(entry.at)} · ${t('diagnose.fehlerOrt', {
    adresse: entry.address,
    version: entry.version,
  })}`;
}

type ReportInput = DiagnosticsInput & {
  readonly diceTest: DiceTestResult | undefined;
  readonly createdAt: string;
};

/**
 * The diagnostics as plain text for a message to the Product Owner (K-9), in the order of the
 * page (K-46) and with the lines the page leaves out. It leaves the device only when someone
 * shares or copies it (NFA-DH-02) and contains no names.
 */
export function diagnosticsReport(input: ReportInput): string {
  const hints = diagnosticsHints(input);
  const lines = [
    t('diagnose.berichtTitel'),
    `${t('diagnose.berichtErstellt')}: ${formatDateTime(input.createdAt)}`,
    '',
    `${t('diagnose.zusammenfassung')}: ${hintsTitle(hints)}`,
    ...hints.map((hint) => `- ${hint.text}`),
    '',
    t('diagnose.fehler'),
  ];
  if (input.errors.length === 0) {
    lines.push(t('diagnose.keineFehler'));
  }
  for (const entry of input.errors) {
    lines.push(
      errorPlaceText(entry),
      entry.message,
      ...(entry.origin === undefined ? [] : [entry.origin]),
    );
  }
  for (const group of diagnosticsGroups(input)) {
    lines.push('', group.title);
    for (const block of group.blocks) {
      if (block.title !== undefined) {
        lines.push(`– ${block.title}`);
      }
      lines.push(...block.rows.map((line) => `${line.label}: ${line.value}`));
    }
  }
  if (input.diceTest !== undefined) {
    lines.push(
      '',
      t('diagnose.werkzeuge'),
      `${t('diagnose.wuerfeltest')}: ${diceTestText(input.diceTest)}`,
    );
  }
  return lines.join('\n');
}
