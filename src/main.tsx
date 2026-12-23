import { StrictMode, Suspense, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { createHashRouter, Navigate } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { createBackupService } from '@/app/services/backupService';
import { createErrorLogService } from '@/app/services/errorLogService';
import { createExportService } from '@/app/services/exportService';
import { createImportService } from '@/app/services/importService';
import { createMasterDataService } from '@/app/services/masterDataService';
import { createResultService } from '@/app/services/resultService';
import { createScorePadService } from '@/app/services/scorePadService';
import { createSessionService } from '@/app/services/sessionService';
import { createSettingsService } from '@/app/services/settingsService';
import { createUpdateService } from '@/app/services/updateService';
import { SUPPORTED_GAMES } from '@/games/registry';
import { t } from '@/i18n/t';
import { createDexieBackupStore } from '@/infra/db/backupStore';
import { BoardBrainDb } from '@/infra/db/database';
import { createDexieErrorLogStore } from '@/infra/db/errorLogStore';
import { createDexieMasterDataStore } from '@/infra/db/masterDataStore';
import { createDexieResultStore } from '@/infra/db/resultStore';
import { latestSchemaVersion } from '@/infra/db/schema';
import { isNewerThanApp, onUpgradeElsewhere, storedSchemaVersion } from '@/infra/db/schemaCheck';
import { isStorageFullError } from '@/infra/db/storageFull';
import { createDexieScorePadStore } from '@/infra/db/scorePadStore';
import { createDexieSessionStore } from '@/infra/db/sessionStore';
import { createDexieSettingsStore } from '@/infra/db/settingsRepositories';
import { readDiagnostics } from '@/infra/platform/diagnostics';
import { createBrowserFileDelivery } from '@/infra/platform/fileDelivery';
import { onReturnToForeground } from '@/infra/platform/foreground';
import { markIosHomeScreenApp } from '@/infra/platform/iosHomeScreenApp';
import { createInstallPrompt } from '@/infra/platform/installPrompt';
import { createLookPainter } from '@/infra/platform/look';
import { readPlatform } from '@/infra/platform/platform';
import { createScreenKeeper } from '@/infra/platform/screenKeeper';
import { createStorageProtection } from '@/infra/platform/storage';
import { systemClock } from '@/infra/platform/systemClock';
import { CryptoRandomSource } from '@/infra/random/cryptoRandomSource';
import { uuidGenerator } from '@/infra/random/uuidGenerator';
import { createServiceWorkerChannel } from '@/infra/update/channel';
import { createUpdateNotes } from '@/infra/update/notes';
import { reloadIfOutdated } from '@/infra/update/reload';
import { registerServiceWorker } from '@/infra/update/serviceWorker';
import { AppDependenciesProvider, type AppDependencies } from '@/ui/AppDependencies';
import { AppLayout } from '@/ui/components/AppLayout';
import { ErrorScreen } from '@/ui/components/ErrorScreen';
import { LookHost } from '@/ui/components/LookHost';
import { RouteErrorScreen } from '@/ui/components/RouteErrorScreen';
import { UpdateRescueScreen } from '@/ui/components/UpdateRescueScreen';
import { installGlobalErrorHandlers } from '@/ui/globalErrorHandlers';
import { MarkListView, MatchMarkView, TableChoiceView } from '@/ui/views/data/DataSelectionViews';
import { ImportRecordView } from '@/ui/views/data/ImportRecordView';
import { DataView } from '@/ui/views/data/DataView';
import { SettingsView } from '@/ui/views/settings/SettingsView';
import { DiagnosticsView } from '@/ui/views/diagnostics/DiagnosticsView';
import { InstallGuideView } from '@/ui/views/install/InstallGuideView';
import { installGateOf } from '@/ui/views/install/installModel';
import { GamesView } from '@/ui/views/management/GamesView';
import { GameView } from '@/ui/views/management/GameView';
import { GroupsView } from '@/ui/views/management/GroupsView';
import { GroupView } from '@/ui/views/management/GroupView';
import { ResultDetailView } from '@/ui/views/management/ResultDetailView';
import { ManagementView } from '@/ui/views/management/ManagementView';
import { PersonsView } from '@/ui/views/management/PersonsView';
import { RecentMatchesView } from '@/ui/views/management/RecentMatchesView';
import { PersonView } from '@/ui/views/management/PersonView';
import type * as MatchViews from '@/ui/views/match/matchViews';
import { StartDataProvider } from '@/ui/views/start/StartDataProvider';
import { StartView } from '@/ui/views/start/StartView';
import { StatsTablesView } from '@/ui/views/statistics/StatsTablesView';

// Design I2-C: the views of a match load on first use, their pictures are large. As a lazy route
// of React Router they load during the navigation, and the previous view stays until then;
// `lazy()` with Suspense showed them only after React's hold-back of 300 ms for a fallback.
const loadMatch = (): Promise<typeof MatchViews> => import('@/ui/views/match/matchViews');
function matchRoute(
  pick: (views: typeof MatchViews) => ReactNode,
): () => Promise<{ element: ReactNode }> {
  return async () => ({ element: pick(await loadMatch()) });
}

import '@/ui/styles/tokens.css';
import '@/ui/styles/global.css';

// Entry point and the only place where implementations are composed (Architecture 4.2).

// K-35: the frame is as high as the large viewport only in the installed app on iPhone and iPad.
markIosHomeScreenApp();

const container = document.getElementById('root');
if (container === null) {
  throw new Error('Element #root is missing in index.html');
}
const root = createRoot(container);

const db = new BoardBrainDb();
// K-9: unexpected errors are kept for the diagnostics, from the views and from outside them.
const errorLog = createErrorLogService({
  store: createDexieErrorLogStore(db),
  clock: systemClock,
  version: __APP_VERSION__,
});
function recordError(error: unknown): void {
  void errorLog.record(error, window.location.hash);
}

const backupStore = createDexieBackupStore(db);
// Architecture 11.3, ADR-035: the build of this app and the way to the service worker.
const thisBuild = {
  buildId: __BUILD_ID__,
  version: __APP_VERSION__,
  dbVersion: latestSchemaVersion(),
};
const updateDependencies = {
  notes: createUpdateNotes(),
  store: backupStore,
  build: thisBuild,
  report: recordError,
  ids: uuidGenerator,
  clock: systemClock,
  appVersion: __APP_VERSION__,
};
const updates = createUpdateService({
  ...updateDependencies,
  channel: createServiceWorkerChannel(),
});

installGlobalErrorHandlers(window, (error) => {
  console.error('Unexpected error outside a view', error);
  recordError(error);
  root.render(<ErrorScreen error={error} updates={updates} />);
});

// NFA-ZF-03: one source of randomness for drawing and for the decorative chance of the views.
const rng = new CryptoRandomSource();
const dependencies: AppDependencies = {
  db,
  masterData: createMasterDataService({
    store: createDexieMasterDataStore(db),
    ids: uuidGenerator,
    clock: systemClock,
    supportedGameNames: SUPPORTED_GAMES.map((game) => t(game.nameKey)),
    appVersion: __APP_VERSION__,
  }),
  session: createSessionService({
    store: createDexieSessionStore(db),
    clock: systemClock,
    rng,
  }),
  results: createResultService({
    store: createDexieResultStore(db),
    ids: uuidGenerator,
    clock: systemClock,
    appVersion: __APP_VERSION__,
  }),
  backups: createBackupService({
    store: backupStore,
    ids: uuidGenerator,
    clock: systemClock,
    appVersion: __APP_VERSION__,
  }),
  exports: createExportService({
    store: backupStore,
    clock: systemClock,
    appVersion: __APP_VERSION__,
    delivery: createBrowserFileDelivery(),
    supportedGameNames: new Map(SUPPORTED_GAMES.map((game) => [game.id, t(game.nameKey)])),
  }),
  imports: createImportService({
    store: backupStore,
    ids: uuidGenerator,
    clock: systemClock,
    appVersion: __APP_VERSION__,
    supportedGameNames: new Map(SUPPORTED_GAMES.map((game) => [game.id, t(game.nameKey)])),
    isStorageFull: isStorageFullError,
  }),
  scorePad: createScorePadService({ store: createDexieScorePadStore(db), clock: systemClock }),
  settings: createSettingsService({ store: createDexieSettingsStore(db), clock: systemClock }),
  rng,
  errorLog,
  storage: createStorageProtection(),
  platform: readPlatform(),
  // US-IS-02: created before the first render, because the browser offers its dialog early.
  installPrompt: createInstallPrompt(),
  screenKeeper: createScreenKeeper(),
  look: createLookPainter(),
  updates,
  updateNote: null,
};

// US-DS-01 AK-3, Architecture 9.2: the snapshot "Täglich" is checked at the start and on every
// return to the foreground; the service notes the day, so two windows never take it twice.
function checkDailySnapshot(): void {
  dependencies.backups.checkDaily().catch((error: unknown) => {
    console.error('Checking the snapshot "Täglich" failed', error);
    recordError(error);
  });
}

// Architecture 11.3, step 1: the browser looks for a new build at the start and on every return to
// the foreground; once installed, the service worker tells every window (R6).
function checkForUpdate(): void {
  updates.check().catch((error: unknown) => {
    console.error('Looking for a new build failed', error);
  });
}

// R6: a window that runs another build than the service worker serves, e.g. after a switch in
// another window, loads anew, at most once per build.
function reloadIfSwitched(): void {
  reloadIfOutdated(() => updates.isOutdated(), thisBuild.buildId).catch((error: unknown) => {
    console.error('Checking the served build failed', error);
  });
}

// A view may wait with use(). Errors are caught by the frame route below.
function view(element: ReactNode): ReactNode {
  return <Suspense fallback={null}>{element}</Suspense>;
}

// ADR-019: hash routing. The diagnostics view is reachable via #/diagnose only (Architecture
// 13.1); the board shows in the placement of a match. K-5: the frame route shows the app's own
// error screen for every error while drawing or loading a view, on the whole screen (design O2).
const router = createHashRouter([
  {
    element: <AppLayout />,
    errorElement: <RouteErrorScreen onError={recordError} updates={updates} />,
    children: [
      { path: '/', element: view(<StartView />) },
      { path: '/verwaltung', element: view(<ManagementView />) },
      { path: '/verwaltung/partien', element: view(<RecentMatchesView />) },
      { path: '/verwaltung/personen', element: view(<PersonsView />) },
      { path: '/verwaltung/personen/:personId', element: view(<PersonView />) },
      { path: '/verwaltung/gruppen', element: view(<GroupsView />) },
      { path: '/verwaltung/gruppen/:groupId', element: view(<GroupView />) },
      { path: '/verwaltung/gruppen/:groupId/bearbeiten', element: view(<GroupView isEditing />) },
      // I3-C: entering a result from the table, a result and changing it (US-ER-01, -04, -05).
      {
        path: '/verwaltung/gruppen/:groupId/ergebnis',
        lazy: matchRoute((match) => view(<match.GameChoiceView />)),
      },
      {
        path: '/verwaltung/gruppen/:groupId/ergebnisse/:matchId',
        element: view(<ResultDetailView />),
      },
      {
        path: '/verwaltung/gruppen/:groupId/ergebnisse/:matchId/bearbeiten',
        lazy: matchRoute((match) => view(<match.ResultEditView />)),
      },
      // I3-D: the card "Statistik" leads to the tables, a table opens on its statistics (US-ST-01 AK-7).
      { path: '/statistik', element: view(<StatsTablesView />) },
      { path: '/statistik/:groupId', element: view(<GroupView isStatistics />) },
      // I4-B: the area "Daten" with the export (US-EI-01, US-EI-02, Architecture 13.1).
      { path: '/daten', element: view(<DataView />) },
      { path: '/daten/tische', element: view(<MarkListView kind="tische" />) },
      { path: '/daten/spiele', element: view(<MarkListView kind="spiele" />) },
      { path: '/daten/partien', element: view(<TableChoiceView />) },
      { path: '/daten/partien/:groupId', element: view(<MatchMarkView />) },
      { path: '/daten/importe/:snapshotId', element: view(<ImportRecordView />) },
      { path: '/verwaltung/spiele', element: view(<GamesView />) },
      { path: '/verwaltung/spiele/neu', element: view(<GamesView isCreating />) },
      { path: '/verwaltung/spiele/:gameId', element: view(<GameView />) },
      { path: '/verwaltung/spiele/:gameId/bearbeiten', element: view(<GameView isEditing />) },
      {
        path: '/partie/neu',
        lazy: matchRoute((match) => view(<match.PreparationLayout />)),
        children: [
          { index: true, lazy: matchRoute((match) => <match.GameChoiceView />) },
          { path: 'tisch', lazy: matchRoute((match) => <match.TableChoiceView />) },
          { path: 'optionen', lazy: matchRoute((match) => <match.OptionsView />) },
          { path: 'farben', lazy: matchRoute((match) => <match.ColorsView />) },
        ],
      },
      { path: '/partie', lazy: matchRoute((match) => view(<match.MatchView />)) },
      {
        path: '/partie/ergebnis',
        lazy: matchRoute((match) => view(<match.MatchResultView />)),
      },
      {
        path: '/ergebnis/neu/:gameId',
        lazy: matchRoute((match) => view(<match.ResultTableView />)),
      },
      {
        path: '/ergebnis/neu/:gameId/:groupId',
        lazy: matchRoute((match) => view(<match.ResultView />)),
      },
      // I3-C2: the score pad (US-NB-01 to US-NB-04, Architecture 13.1).
      { path: '/notizblock', lazy: matchRoute((match) => view(<match.ScorePadView />)) },
      {
        path: '/notizblock/neu',
        lazy: matchRoute((match) => view(<match.PadGameChoiceView />)),
      },
      {
        path: '/notizblock/neu/:gameId',
        lazy: matchRoute((match) => view(<match.ResultTableView isForPad />)),
      },
      {
        path: '/notizblock/neu/:gameId/:groupId',
        lazy: matchRoute((match) => view(<match.NewScorePadView />)),
      },
      {
        path: '/notizblock/ergebnis',
        lazy: matchRoute((match) => view(<match.PadResultView />)),
      },
      {
        path: '/partie/uebersicht',
        lazy: matchRoute((match) => view(<match.MatchOverviewView />)),
      },
      // I6-B: the settings (US-SP-05, US-UP-01 AK-5, design I6-B).
      {
        path: '/einstellungen',
        element: view(
          <SettingsView
            build={{
              version: __APP_VERSION__,
              builtAt: __BUILD_TIME__,
              isDevelopment: import.meta.env.DEV,
            }}
          />,
        ),
      },
      {
        path: '/diagnose',
        element: view(
          <DiagnosticsView
            readDiagnostics={readDiagnostics}
            build={{
              version: __APP_VERSION__,
              commit: __BUILD_COMMIT__,
              builtAt: __BUILD_TIME__,
              isDevelopment: import.meta.env.DEV,
            }}
          />,
        ),
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);

/** R5: how long the start waits for the service worker before it opens the data. */
const R5_TIMEOUT_MS = 1000;

// Architecture 11.3, ADR-035: the app becomes usable only once the database is open and possible
// migrations have run, and only on data this build may open.
async function start(): Promise<void> {
  // Architecture 11.4: only the production build has a service worker; the dev server runs without.
  if (import.meta.env.PROD) {
    void registerServiceWorker();
    // R5: a page loaded past the service worker (e.g. Strg+F5) runs the build of the server, which
    // may not be confirmed; before it opens the data it loads anew once, so the served build runs.
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller === null) {
      const quick = createUpdateService({
        ...updateDependencies,
        channel: createServiceWorkerChannel(window, R5_TIMEOUT_MS),
      });
      if (await reloadIfOutdated(() => quick.isOutdated(), thisBuild.buildId)) {
        return;
      }
    }
  }
  try {
    await db.open();
  } catch (error: unknown) {
    console.error('Opening the database failed', error);
    // H3: right after an update the previous build waits, with the data unchanged.
    const { rollback } = await updates.rescue();
    root.render(
      rollback === null ? (
        <ErrorScreen error={error} updates={updates} />
      ) : (
        <UpdateRescueScreen
          rescue={{ kind: 'failed', error, previous: rollback.version }}
          updates={updates}
        />
      ),
    );
    return;
  }
  // R5: Dexie opens data of a newer build without an error; this app must not work on them.
  if (isNewerThanApp(db)) {
    // Read before closing: a closed database has no backend left to ask.
    const dataVersion = storedSchemaVersion(db);
    db.close();
    const { latest } = await updates.rescue();
    root.render(
      <UpdateRescueScreen
        rescue={{
          kind: 'newer',
          error: new Error(
            `The data come from a newer build (schema ${String(dataVersion)}, app ${String(thisBuild.dbVersion)})`,
          ),
          latest,
        }}
        updates={updates}
      />,
    );
    return;
  }
  // H3: this build opened the data; the way back closes.
  updates.confirmStart().catch((error: unknown) => {
    console.error('Confirming the start failed', error);
  });
  // R6: another window opened the data with a newer build; this one loads anew.
  onUpgradeElsewhere(db, () => {
    window.location.reload();
  });
  // US-IS-03 AK-1: ask for persistent storage at the start; the answer shows on the page "Daten".
  void dependencies.storage.request();
  checkDailySnapshot();
  onReturnToForeground(checkDailySnapshot);
  checkForUpdate();
  onReturnToForeground(checkForUpdate);
  onReturnToForeground(reloadIfSwitched);
  updates.onChange(reloadIfSwitched);
  // US-IS-01: on iPhone and iPad a browser tab shows only the guide to install. The dev server
  // skips it, so the app can be tried in Safari on the iPad (decision of the Product Owner
  // 10.12.2026); the acceptance app and the release have it.
  const gate = import.meta.env.DEV ? null : installGateOf(dependencies.platform);
  if (gate !== null) {
    root.render(
      <StrictMode>
        <AppDependenciesProvider dependencies={dependencies}>
          <LookHost />
          <InstallGuideView
            gate={gate}
            address={`${window.location.origin}${window.location.pathname}`}
          />
        </AppDependenciesProvider>
      </StrictMode>,
    );
    return;
  }
  root.render(
    <StrictMode>
      <AppDependenciesProvider dependencies={{ ...dependencies, updateNote: updates.takeNote() }}>
        <LookHost />
        {/* K-40: the data of the start stay loaded on every page. */}
        <StartDataProvider>
          <RouterProvider router={router} />
        </StartDataProvider>
      </AppDependenciesProvider>
    </StrictMode>,
  );
}

start().catch((error: unknown) => {
  console.error('Starting the app failed', error);
  recordError(error);
  root.render(<ErrorScreen error={error} updates={updates} />);
});
