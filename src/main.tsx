import { StrictMode, Suspense, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { createHashRouter, Navigate } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { createBackupService } from '@/app/services/backupService';
import { createErrorLogService } from '@/app/services/errorLogService';
import { createExportService } from '@/app/services/exportService';
import { createMasterDataService } from '@/app/services/masterDataService';
import { createResultService } from '@/app/services/resultService';
import { createScorePadService } from '@/app/services/scorePadService';
import { createSessionService } from '@/app/services/sessionService';
import { SUPPORTED_GAMES } from '@/games/registry';
import { t } from '@/i18n/t';
import { createDexieBackupStore } from '@/infra/db/backupStore';
import { BoardBrainDb } from '@/infra/db/database';
import { createDexieErrorLogStore } from '@/infra/db/errorLogStore';
import { createDexieMasterDataStore } from '@/infra/db/masterDataStore';
import { createDexieResultStore } from '@/infra/db/resultStore';
import { createDexieScorePadStore } from '@/infra/db/scorePadStore';
import { createDexieSessionStore } from '@/infra/db/sessionStore';
import { readDiagnostics } from '@/infra/platform/diagnostics';
import { createBrowserFileDelivery } from '@/infra/platform/fileDelivery';
import { onReturnToForeground } from '@/infra/platform/foreground';
import { markIosHomeScreenApp } from '@/infra/platform/iosHomeScreenApp';
import { readPlatform } from '@/infra/platform/platform';
import { createStorageProtection } from '@/infra/platform/storage';
import { systemClock } from '@/infra/platform/systemClock';
import { CryptoRandomSource } from '@/infra/random/cryptoRandomSource';
import { uuidGenerator } from '@/infra/random/uuidGenerator';
import { registerServiceWorker } from '@/infra/update/serviceWorker';
import { AppDependenciesProvider, type AppDependencies } from '@/ui/AppDependencies';
import { AppLayout } from '@/ui/components/AppLayout';
import { ErrorScreen } from '@/ui/components/ErrorScreen';
import { RouteErrorScreen } from '@/ui/components/RouteErrorScreen';
import { installGlobalErrorHandlers } from '@/ui/globalErrorHandlers';
import { MarkListView, MatchMarkView, TableChoiceView } from '@/ui/views/data/DataSelectionViews';
import { DataView } from '@/ui/views/data/DataView';
import { DiagnosticsView } from '@/ui/views/diagnostics/DiagnosticsView';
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

installGlobalErrorHandlers(window, (error) => {
  console.error('Unexpected error outside a view', error);
  recordError(error);
  root.render(<ErrorScreen error={error} />);
});

// Architecture 11.4: only the production build has a service worker; the dev server runs without.
if (import.meta.env.PROD) {
  void registerServiceWorker();
}

const backupStore = createDexieBackupStore(db);
// NFA-ZF-03: one source of randomness for drawing and for the decorative chance of the views.
const rng = new CryptoRandomSource();
const dependencies: AppDependencies = {
  db,
  masterData: createMasterDataService({
    store: createDexieMasterDataStore(db),
    ids: uuidGenerator,
    clock: systemClock,
    supportedGameNames: SUPPORTED_GAMES.map((game) => t(game.nameKey)),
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
  scorePad: createScorePadService({ store: createDexieScorePadStore(db), clock: systemClock }),
  rng,
  errorLog,
  storage: createStorageProtection(),
  platform: readPlatform(),
};

// US-DS-01 AK-3, Architecture 9.2: the snapshot "Täglich" is checked at the start and on every
// return to the foreground; the service notes the day, so two windows never take it twice.
function checkDailySnapshot(): void {
  dependencies.backups.checkDaily().catch((error: unknown) => {
    console.error('Checking the snapshot "Täglich" failed', error);
    recordError(error);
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
    errorElement: <RouteErrorScreen onError={recordError} />,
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

// Architecture 11.3: the app becomes usable only once the database is open and possible
// migrations have run.
db.open().then(
  () => {
    // US-IS-03 AK-1: ask for persistent storage at the start; the answer shows on the page "Daten".
    void dependencies.storage.request();
    checkDailySnapshot();
    onReturnToForeground(checkDailySnapshot);
    root.render(
      <StrictMode>
        <AppDependenciesProvider dependencies={dependencies}>
          <RouterProvider router={router} />
        </AppDependenciesProvider>
      </StrictMode>,
    );
  },
  (error: unknown) => {
    console.error('Opening the database failed', error);
    root.render(<ErrorScreen error={error} />);
  },
);
