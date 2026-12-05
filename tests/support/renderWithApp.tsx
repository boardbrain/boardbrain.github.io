import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import {
  createMemoryRouter,
  RouterProvider,
  type DataRouter,
  type RouteObject,
} from 'react-router';
import { onTestFinished } from 'vitest';
import type { Clock, FileDelivery } from '@/app/ports';
import { createBackupService, type BackupService } from '@/app/services/backupService';
import { createErrorLogService } from '@/app/services/errorLogService';
import { createExportService } from '@/app/services/exportService';
import { createMasterDataService, type MasterDataService } from '@/app/services/masterDataService';
import { createResultService } from '@/app/services/resultService';
import { createScorePadService, type ScorePadService } from '@/app/services/scorePadService';
import { createSessionService, type SessionService } from '@/app/services/sessionService';
import { createDexieBackupStore } from '@/infra/db/backupStore';
import type { BoardBrainDb } from '@/infra/db/database';
import { createDexieErrorLogStore } from '@/infra/db/errorLogStore';
import { createDexieMasterDataStore } from '@/infra/db/masterDataStore';
import { createDexieResultStore } from '@/infra/db/resultStore';
import { createDexieScorePadStore } from '@/infra/db/scorePadStore';
import { createDexieSessionStore } from '@/infra/db/sessionStore';
import type { PlatformInfo } from '@/infra/platform/platform';
import { createStorageProtection, type StorageManagerLike } from '@/infra/platform/storage';
import { AppDependenciesProvider } from '@/ui/AppDependencies';
import { RecordingDelivery, SUPPORTED_GAME_NAMES } from './deliveryFakes';
import { fixedClock, sequentialIds } from './masterDataFakes';
import { SeededRandomSource } from './seededRandomSource';
import { createTestDb } from './testDatabase';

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
};

const INSTALLED_CHROME: PlatformInfo = { browser: 'Chrome', system: 'android', isInstalled: true };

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
  const masterData = wrapMasterData(
    createMasterDataService({
      store: createDexieMasterDataStore(db),
      ids: sequentialIds(),
      clock: fixedClock(),
      supportedGameNames: ['Catan'],
    }),
  );
  // Results and snapshots share the store of snapshots, so they share one source of ids.
  const resultIds = sequentialIds();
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
  const router = createMemoryRouter(routes ?? [{ path: '*', element }], {
    initialEntries: [path],
  });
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
        rng: new SeededRandomSource(seed + 1),
        errorLog: createErrorLogService({
          store: createDexieErrorLogStore(db),
          clock: fixedClock(),
          version: '0.1.0',
        }),
        storage: createStorageProtection(storage),
        platform,
      }}
    >
      <RouterProvider router={router} />
    </AppDependenciesProvider>,
  );
  return { db, session, scorePad, router, backups };
}
