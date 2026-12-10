import type { DeliveryMode, DeliveryOutcome, ExportDocument, FileDelivery } from '@/app/ports';
import { BUILT_IN_GAME_ID } from './exchangeFakes';

/**
 * Names of the supported games as the composition passes them to the export service.
 */
export const SUPPORTED_GAME_NAMES = new Map([[BUILT_IN_GAME_ID, 'Catan']]);

/**
 * Stand-in for passing files on (Architecture 14.1): keeps every delivered file and answers
 * with a set outcome, e.g. a cancelled share menu.
 */
export class RecordingDelivery implements FileDelivery {
  readonly delivered: { document: ExportDocument; mode: DeliveryMode }[] = [];
  canShare: boolean;
  outcome: DeliveryOutcome | undefined;

  /** `outcome` undefined answers `shared` when sharing and `saved` when saving. */
  constructor(canShare = true, outcome?: DeliveryOutcome) {
    this.canShare = canShare;
    this.outcome = outcome;
  }

  canShareFiles(): boolean {
    return this.canShare;
  }

  /** True to act like the app on the home screen of an iPhone or iPad (ADR-034). */
  savesThroughMenu = false;

  savesThroughShareMenu(): boolean {
    return this.savesThroughMenu;
  }

  deliver(document: ExportDocument, mode: DeliveryMode): Promise<DeliveryOutcome> {
    this.delivered.push({ document, mode });
    return Promise.resolve(this.outcome ?? (mode === 'share' ? 'shared' : 'saved'));
  }
}
