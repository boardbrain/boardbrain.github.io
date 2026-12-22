import { createContext, use, type ReactNode } from 'react';
import type { BackupService } from '@/app/services/backupService';
import type { ErrorLogService } from '@/app/services/errorLogService';
import type { ExportService } from '@/app/services/exportService';
import type { ImportService } from '@/app/services/importService';
import type { MasterDataService } from '@/app/services/masterDataService';
import type { ResultService } from '@/app/services/resultService';
import type { ScorePadService } from '@/app/services/scorePadService';
import type { SessionService } from '@/app/services/sessionService';
import type { SettingsService } from '@/app/services/settingsService';
import type { UpdateService } from '@/app/services/updateService';
import type { ScreenKeeper, UpdateNote } from '@/app/ports';
import type { RandomSource } from '@/core/random';
import type { BoardBrainDb } from '@/infra/db/database';
import type { InstallPrompt } from '@/infra/platform/installPrompt';
import type { LookPainter } from '@/infra/platform/look';
import type { PlatformInfo } from '@/infra/platform/platform';
import type { StorageProtection } from '@/infra/platform/storage';

/**
 * What the views need: the database for the read hooks and the application services for
 * writing (Architecture 4.2, 13.2). Composed in `src/main.tsx`.
 */
export type AppDependencies = {
  readonly db: BoardBrainDb;
  readonly masterData: MasterDataService;
  readonly session: SessionService;
  /** Recording, changing and deleting results (Architecture 4.4). */
  readonly results: ResultService;
  /** Writing in the running score pad (Architecture 10.5). */
  readonly scorePad: ScorePadService;
  /** Taking and restoring snapshots (Architecture 9). */
  readonly backups: BackupService;
  /** Creating export files (Architecture 8). */
  readonly exports: ExportService;
  /** Importing export files (Architecture 8.4); the views follow with I4-F. */
  readonly imports: ImportService;
  /** Changing the settings (US-GB-01, US-SP-05, US-NB-06, US-ST-07, Architecture 4.4). */
  readonly settings: SettingsService;
  /**
   * Decorative chance of the views, e.g. which card is pulled out when mixing (Architecture
   * 13.6, NFA-ZF-01); the same source as for drawing. It never decides a result.
   */
  readonly rng: RandomSource;
  /** The recent unexpected errors of the diagnostics (K-9). */
  readonly errorLog: ErrorLogService;
  /** Persistent storage of the browser and its state (US-IS-03, Architecture 12.2). */
  readonly storage: StorageProtection;
  /** Browser, system and installation, read once for advice (US-DS-04, Architecture 12.1). */
  readonly platform: PlatformInfo;
  /** The install dialog of the browser, where it offers one (US-IS-02, Architecture 12.1). */
  readonly installPrompt: InstallPrompt;
  /** Keeping the screen on during a score pad (US-NB-06, Architecture 12.5). */
  readonly screenKeeper: ScreenKeeper;
  /** Showing design, accent and pattern in the document (US-GB-01, Architecture 13.4). */
  readonly look: LookPainter;
  /** Controlled updates (Architecture 11.3, ADR-035). */
  readonly updates: UpdateService;
  /** What to tell once after the app loaded anew on another build (design I4-D N1). */
  readonly updateNote: UpdateNote | null;
};

const AppDependenciesContext = createContext<AppDependencies | null>(null);

type AppDependenciesProviderProps = {
  readonly dependencies: AppDependencies;
  readonly children: ReactNode;
};

/**
 * Provides the composed dependencies to all views.
 */
export function AppDependenciesProvider({
  dependencies,
  children,
}: AppDependenciesProviderProps): React.JSX.Element {
  return <AppDependenciesContext value={dependencies}>{children}</AppDependenciesContext>;
}

/**
 * Returns the composed dependencies.
 * @throws {Error} if a view is rendered outside `AppDependenciesProvider`.
 */
export function useAppDependencies(): AppDependencies {
  const dependencies = use(AppDependenciesContext);
  if (dependencies === null) {
    throw new Error('AppDependenciesProvider is missing; views are rendered from src/main.tsx');
  }
  return dependencies;
}
