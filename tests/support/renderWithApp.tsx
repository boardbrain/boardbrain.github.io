import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import {
  createMemoryRouter,
  Outlet,
  RouterProvider,
  type DataRouter,
  type RouteObject,
} from 'react-router';
import { onTestFinished } from 'vitest';
import type { Clock, FileDelivery, ScreenKeeper, UpdateChannel, UpdateNote } from '@/app/ports';
import { createBackupService, type BackupService } from '@/app/services/backupService';
import { createErrorLogService } from '@/app/services/errorLogService';
import { createExportService } from '@/app/services/exportService';
import { createImportService } from '@/app/services/importService';
import { createMasterDataService, type MasterDataService } from '@/app/services/masterDataService';
import { createResultService } from '@/app/services/resultService';
import { createScorePadService, type ScorePadService } from '@/app/services/scorePadService';
import { createSessionService, type SessionService } from '@/app/services/sessionService';
import { createSettingsService } from '@/app/services/settingsService';
import { createUpdateService, type ThisBuild } from '@/app/services/updateService';
import { createDexieBackupStore } from '@/infra/db/backupStore';
import type { BoardBrainDb } from '@/infra/db/database';
import { createDexieErrorLogStore } from '@/infra/db/errorLogStore';
import { createDexieMasterDataStore } from '@/infra/db/masterDataStore';
import { createDexieResultStore } from '@/infra/db/resultStore';
import { createDexieScorePadStore } from '@/infra/db/scorePadStore';
import { createDexieSessionStore } from '@/infra/db/sessionStore';
import { createDexieSettingsStore } from '@/infra/db/settingsRepositories';
import { isStorageFullError } from '@/infra/db/storageFull';
import type { InstallPrompt } from '@/infra/platform/installPrompt';
import { createLookPainter } from '@/infra/platform/look';
import type { PlatformInfo } from '@/infra/platform/platform';
import { createStorageProtection, type StorageManagerLike } from '@/infra/platform/storage';
import { AppDependenciesProvider } from '@/ui/AppDependencies';
import { MessageHost } from '@/ui/components/MessageHost';
import { StartDataProvider } from '@/ui/views/start/StartDataProvider';
import { RecordingDelivery, SUPPORTED_GAME_NAMES } from './deliveryFakes';
import { fixedClock, sequentialIds } from './masterDataFakes';
import { SeededRandomSource } from './seededRandomSource';
import { createTestDb } from './testDatabase';
import { FakeChannel, FakeNotes } from './updateFakes';

type RenderOptions = {
  /** Start address of the router. */
  readonly path?: string;
  /** Routes instead of one route for `element`, e.g. a layout route with its children. */
  readonly routes?: RouteObject[];
  /** Seed of the randomness of the session service. */
  readonly seed?: number;
  /** Wraps the real service, e.g. to hold back a save in a test. */
  readonly wrapMasterData?: (service: MasterDataService) => MasterDataService;
  /** Clock of the session service; the timer tests use the real time, like the views. */
  readonly sessionClock?: Clock;
  /** Passing files on; keeps the delivered files for the test. */
  readonly delivery?: FileDelivery;
  /** `navigator.storage` of the test; by default persistent with 1.2 MB used. */
  readonly storage?: StorageManagerLike;
  /** Browser, system and installation; by default the installed app with Chrome on Android. */
  readonly platform?: PlatformInfo;
  /** The install dialog of the browser; by default never offered. */
  readonly installPrompt?: InstallPrompt;
  /** Keeping the screen on; by default supported and never refused. */
  readonly screenKeeper?: ScreenKeeper;
  /** The service worker; by default none of the new kind, so no update is offered. */
  readonly updateChannel?: UpdateChannel;
  /** The build of the app; by default `id-a`, version 0.4.a. */
  readonly build?: ThisBuild;
  /** What the app tells after a reload (design I4-D N1). */
  readonly updateNote?: UpdateNote | null;
};

/** The build of the app in the tests, matching `aBuild('a')`. */
export const TEST_BUILD: ThisBuild = { buildId: 'id-a', version: '0.4.a', dbVersion: 3 };

const INSTALLED_CHROME: PlatformInfo = { browser: 'Chrome', system: 'android', isInstalled: true };

const NO_INSTALL_PROMPT: InstallPrompt = {
  canPrompt: () => false,
  onChange: () => () => undefined,
  prompt: () => Promise.resolve('unavailable'),
};

const WILLING_SCREEN: ScreenKeeper = {
  isSupported: true,
  keepOn: () => () => undefined,
  isRefused: () => false,
  onChange: () => () => undefined,
};

const PERSISTENT_STORAGE: StorageManagerLike = {
  persisted: () => Promise.resolve(true),
  estimate: () => Promise.resolve({ usage: 1_200_000, quota: 100_000_000 }),
};

/**
 * Renders a view with an empty in-memory database, the real application services and a
 * data router like the app, so `useBlocker` works (Architecture 14.1, component tests). The
 * database is closed after the test.
 */
export function renderWithApp(
  element: ReactNode,
  {
    path = '/',
    routes,
    seed = 1,
    wrapMasterData = (service) => service,
    sessionClock = fixedClock(),
    delivery = new RecordingDelivery(),
    storage = PERSISTENT_STORAGE,
    platform = INSTALLED_CHROME,
    installPrompt = NO_INSTALL_PROMPT,
    screenKeeper = WILLING_SCREEN,
    updateChannel = new FakeChannel(),
    build = TEST_BUILD,
    updateNote = null,
  }: RenderOptions = {},
): {
  db: BoardBrainDb;
  session: SessionService;
  scorePad: ScorePadService;
  router: DataRouter;
  backups: BackupService;
} {
  const db = createTestDb();
  onTestFinished(() => {
    db.close();
  });
  // Master data, results and snapshots share the store of snapshots ("Vor Löschen" since I5-A), so
  // they share one source of ids.
  const resultIds = sequentialIds();
  const masterData = wrapMasterData(
    createMasterDataService({
      store: createDexieMasterDataStore(db),
      ids: resultIds,
      clock: fixedClock(),
      supportedGameNames: ['Catan'],
      appVersion: '0.1.0',
    }),
  );
  const session = createSessionService({
    store: createDexieSessionStore(db),
    clock: sessionClock,
    rng: new SeededRandomSource(seed),
  });
  const scorePad = createScorePadService({
    store: createDexieScorePadStore(db),
    clock: sessionClock,
  });
  const backups = createBackupService({
    store: createDexieBackupStore(db),
    ids: resultIds,
    clock: fixedClock(),
    appVersion: '0.1.0',
  });
  // Like the frame of the app, which holds the messages that outlive a page (design I5-B).
  const router = createMemoryRouter(
    [
      {
        element: (
          <MessageHost>
            <Outlet />
          </MessageHost>
        ),
        children: routes ?? [{ path: '*', element }],
      },
    ],
    { initialEntries: [path] },
  );
  render(
    <AppDependenciesProvider
      dependencies={{
        db,
        masterData,
        session,
        results: createResultService({
          store: createDexieResultStore(db),
          ids: resultIds,
          clock: fixedClock(),
          appVersion: '0.1.0',
        }),
        scorePad,
        backups,
        exports: createExportService({
          store: createDexieBackupStore(db),
          clock: fixedClock(),
          appVersion: '0.1.0',
          delivery,
          supportedGameNames: SUPPORTED_GAME_NAMES,
        }),
        imports: createImportService({
          store: createDexieBackupStore(db),
          ids: resultIds,
          clock: fixedClock(),
          appVersion: '0.1.0',
          supportedGameNames: SUPPORTED_GAME_NAMES,
          isStorageFull: isStorageFullError,
        }),
        settings: createSettingsService({
          store: createDexieSettingsStore(db),
          clock: fixedClock(),
        }),
        rng: new SeededRandomSource(seed + 1),
        errorLog: createErrorLogService({
          store: createDexieErrorLogStore(db),
          clock: fixedClock(),
          version: '0.1.0',
        }),
        storage: createStorageProtection(storage),
        platform,
        installPrompt,
        screenKeeper,
        look: createLookPainter(),
        updates: createUpdateService({
          channel: updateChannel,
          notes: new FakeNotes(),
          store: createDexieBackupStore(db),
          build,
          report: () => undefined,
          ids: resultIds,
          clock: fixedClock(),
          appVersion: '0.1.0',
        }),
        updateNote,
      }}
    >
      <StartDataProvider>
        <RouterProvider router={router} />
      </StartDataProvider>
    </AppDependenciesProvider>,
  );
  return { db, session, scorePad, router, backups };
}
