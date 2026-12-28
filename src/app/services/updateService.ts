import type {
  BackupStore,
  StoredBuild,
  UpdateChannel,
  UpdateNote,
  UpdateNotes,
  UpdateStatus,
} from '@/app/ports';
import { err, ok, type Result } from '@/core/shared';
import type { SessionActiveError } from './sessionService';
import { takeSnapshot, type SnapshotDependencies } from './snapshots';

/** The build this app was made from (vite.config.ts). */
export type ThisBuild = {
  readonly buildId: string;
  /** Version number, shown only (R8). */
  readonly version: string;
  /** Version of the database schema this app opens (R8). */
  readonly dbVersion: number;
};

/** A newer build waiting for the confirmation (US-UP-01 AK-1). */
export type UpdateOffer = {
  /** Version number of the running app, shown only (R8). */
  readonly from: string;
  /** Version number of the waiting build, shown only. */
  readonly to: string;
  /**
   * When the waiting build was made, shown only if both version numbers are the same, as for the
   * builds between two releases (Product Owner 05.12.2026).
   */
  readonly builtAt: string;
  /** Cache of the waiting build, named in the switch. */
  readonly cache: string;
};

/** Error code when the snapshot "Vor Update" could not be taken (R3). */
export type SnapshotFailedError = 'snapshot-failed';

/**
 * Error code when the service worker did not switch, e.g. because an even newer build replaced the
 * offered one meanwhile.
 */
export type SwitchRefusedError = 'switch-refused';

/** What the screens after a failed start may offer (ADR-035). */
export type UpdateRescue = {
  /** A stored build other than the running one, the newest (R3, R5). */
  readonly latest: UpdateOffer | null;
  /** The build before the switch, while the new one has not opened the data (H3). */
  readonly rollback: StoredBuild | null;
};

/**
 * Controlled updates (FA-UP-01 to FA-UP-03, Architecture 11.3, ADR-015, ADR-035). The service
 * worker loads a new build in the background; this service offers it, takes the snapshot
 * "Vor Update" and lets the service worker switch. Rule of ADR-035: only a running match or score
 * pad may stop an update; every other failure leaves a way to update anyway.
 */
export type UpdateService = {
  /** Asks the browser to look for a new build (Architecture 11.3, step 1). */
  check(): Promise<void>;
  /**
   * The newer build waiting for the confirmation, or `null` (US-UP-01 AK-1). Only for the build the
   * service worker serves, and only if the waiting build opens the data of this one: its schema
   * version is not lower (R8). The version numbers are shown, never compared. The lock during a
   * match is left to the views, which hide the offer then (AK-2).
   */
  offer(): Promise<UpdateOffer | null>;
  /**
   * Switches to the offered build and loads the app anew (US-UP-02 AK-3 to AK-5): first, in one
   * transaction, checks the lock (FA-UP-02, R9) and takes the snapshot "Vor Update" (AK-4). If the
   * snapshot fails, nothing switches; the dialog then offers to update without it (R3).
   * @param options.shouldTakeSnapshot `false` only after the snapshot failed and the user chose so.
   */
  apply(
    offer: UpdateOffer,
    options: { readonly shouldTakeSnapshot: boolean },
  ): Promise<Result<void, SessionActiveError | SnapshotFailedError | SwitchRefusedError>>;
  /** Tells the service worker that this build opened the data; the way back then closes. */
  confirmStart(): Promise<void>;
  /** What a screen after a failed start may offer, without the database (ADR-035). */
  rescue(): Promise<UpdateRescue>;
  /**
   * Switches to the newest build and loads anew (R3, R5), without the lock: from a screen after
   * an error nothing may hold the app on a broken build. With `shouldTakeSnapshot` it first tries
   * the snapshot "Vor Update" and goes on if that fails; never for data of a newer build, which
   * this app must not write.
   */
  switchToLatest(options: { readonly shouldTakeSnapshot: boolean }): Promise<boolean>;
  /** Goes back to the previous build and loads anew (H3). */
  rollback(): Promise<boolean>;
  /**
   * What to tell after the reload (design I4-D N1): taken once, and only if the build it names
   * runs now; otherwise the switch did not happen and there is nothing to tell.
   */
  takeNote(): UpdateNote | null;
  /** Calls `listener` when a new build was installed or another window switched (R6). */
  onChange(listener: () => void): () => void;
  /** Whether the service worker serves another build than this one, e.g. after a switch (R6). */
  isOutdated(): Promise<boolean>;
  /** The builds the service worker keeps, for the diagnostics; `null` without one (K-9). */
  builds(): Promise<UpdateStatus | null>;
};

/** Dependencies of the update service. */
export type UpdateServiceDependencies = SnapshotDependencies & {
  readonly channel: UpdateChannel;
  readonly notes: UpdateNotes;
  readonly store: BackupStore;
  readonly build: ThisBuild;
  /** Keeps an unexpected error for the diagnostics without stopping the update. */
  readonly report: (error: unknown) => void;
};

function offerOf(from: StoredBuild | null, to: StoredBuild): UpdateOffer {
  return { from: from?.version ?? '', to: to.version, builtAt: to.builtAt, cache: to.cache };
}

/**
 * Creates the update service.
 */
export function createUpdateService(deps: UpdateServiceDependencies): UpdateService {
  const { channel, notes, store, build, report } = deps;

  async function lockAndSnapshot(
    shouldTakeSnapshot: boolean,
  ): Promise<Result<void, SessionActiveError | SnapshotFailedError>> {
    try {
      return await store.transaction(async (repositories) => {
        // Architecture 10.4: the service checks the lock itself, not only the view (R9).
        if (
          (await repositories.session.get()) !== undefined ||
          (await repositories.scorePad.get()) !== undefined
        ) {
          return err('session-active');
        }
        if (shouldTakeSnapshot) {
          await takeSnapshot(repositories, { reason: 'before-update', at: deps.clock.now() }, deps);
        }
        return ok(undefined);
      });
    } catch (error: unknown) {
      report(error);
      // R3: without the snapshot the user decides; a database that cannot even be read for the
      // lock does not stop an update that is chosen without snapshot.
      return shouldTakeSnapshot ? err('snapshot-failed') : ok(undefined);
    }
  }

  async function rescue(): Promise<UpdateRescue> {
    const status = await channel.status();
    if (status === null) {
      return { latest: null, rollback: null };
    }
    const { active, latest, rollback } = status;
    return {
      latest: latest === null || latest.cache === active?.cache ? null : offerOf(active, latest),
      rollback,
    };
  }

  function reloadAfter(isSwitched: boolean, note: UpdateNote): boolean {
    if (isSwitched) {
      notes.leave(note);
      channel.reload();
    }
    return isSwitched;
  }

  // R3: a snapshot that fails does not hold the way out of an error.
  async function trySnapshot(): Promise<void> {
    try {
      await store.transaction(async (repositories) => {
        await takeSnapshot(repositories, { reason: 'before-update', at: deps.clock.now() }, deps);
      });
    } catch (error: unknown) {
      report(error);
    }
  }

  return {
    check() {
      return channel.check();
    },

    async offer() {
      const status = await channel.status();
      const { active, latest } = status ?? { active: null, latest: null };
      if (
        active === null ||
        latest === null ||
        latest.cache === active.cache ||
        active.buildId !== build.buildId ||
        latest.dbVersion < build.dbVersion
      ) {
        return null;
      }
      return offerOf(active, latest);
    },

    async apply(offer, { shouldTakeSnapshot }) {
      const prepared = await lockAndSnapshot(shouldTakeSnapshot);
      if (!prepared.ok) {
        return prepared;
      }
      if (!(await channel.switchTo(offer.cache))) {
        return err('switch-refused');
      }
      reloadAfter(true, { kind: 'updated', version: offer.to, from: build.version });
      return ok(undefined);
    },

    async confirmStart() {
      await channel.confirm(build.buildId);
    },

    rescue,

    async switchToLatest({ shouldTakeSnapshot }) {
      const { latest } = await rescue();
      if (latest === null) {
        return false;
      }
      if (shouldTakeSnapshot) {
        await trySnapshot();
      }
      return reloadAfter(await channel.switchTo(latest.cache), {
        kind: 'updated',
        version: latest.to,
        from: build.version,
      });
    },

    async rollback() {
      const { rollback } = await rescue();
      return reloadAfter(await channel.rollback(), {
        kind: 'back',
        version: rollback?.version ?? '',
      });
    },

    takeNote() {
      const note = notes.take();
      return note !== null && note.version === build.version ? note : null;
    },

    onChange(listener) {
      return channel.onChange(listener);
    },

    async isOutdated() {
      const active = (await channel.status())?.active ?? null;
      return active !== null && active.buildId !== build.buildId;
    },

    builds() {
      return channel.status();
    },
  };
}
