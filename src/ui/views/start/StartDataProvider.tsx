import { createContext, use, type ReactNode } from 'react';
import type { UpdateOffer } from '@/app/services/updateService';
import { exportReminderOf, type ExportReminder } from '@/core/backup';
import type { CustomGame, Group } from '@/core/model';
import {
  useCurrentScorePad,
  useCurrentSession,
  useCustomGame,
  useDataLossNoticeDue,
  useGroup,
  useHintState,
  type CurrentScorePad,
  type CurrentSession,
} from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { useNow } from '@/ui/components/useNow';
import { useAreaCards, type AreaCard } from '@/ui/views/areaCards';
import { isInstallHintDue } from '@/ui/views/install/installModel';
import { useUpdateOffer } from './UpdateBanner';

/** Everything the start shows from the data; `undefined` while a part is still loading. */
export type StartData = {
  readonly cards: readonly AreaCard[] | undefined;
  readonly current: CurrentSession | undefined;
  /** The table of the running match, also of an unknown version (C-W-5). */
  readonly group: Group | null | undefined;
  readonly padState: CurrentScorePad | undefined;
  readonly padGame: CustomGame | null | undefined;
  readonly padGroup: Group | null | undefined;
  readonly isNoticeDue: boolean | undefined;
  readonly offer: UpdateOffer | null | undefined;
  /** The reminder of a backup, `null` if it is not due (US-EI-07). */
  readonly reminder: ExportReminder | null | undefined;
  /** Whether the hint to install the app is due (US-IS-02). */
  readonly isInstallDue: boolean | undefined;
};

// The reminder is due after 30 days; looking again every hour is soon enough in an app left open.
const REMINDER_TICK_MS = 60 * 60 * 1000;

const StartDataContext = createContext<StartData | null>(null);

/**
 * K-40: keeps the data of the start loaded and up to date while the app runs, on every page.
 * Read anew on each visit, the start showed the logo bare for a few frames before the hints
 * lay over it, and the cards came a moment later; now the start is complete in its first frame.
 * Composed in `src/main.tsx` around the router.
 */
export function StartDataProvider({
  children,
}: {
  readonly children: ReactNode;
}): React.JSX.Element {
  const { db, platform } = useAppDependencies();
  const cards = useAreaCards();
  const current = useCurrentSession(db);
  const group = useGroup(
    db,
    current?.status === 'active'
      ? current.session.groupId
      : current?.status === 'unsupported'
        ? current.groupId
        : null,
  );
  const padState = useCurrentScorePad(db);
  const pad = padState?.status === 'active' ? padState.pad : null;
  const padGame = useCustomGame(db, pad?.gameId ?? null);
  const padGroup = useGroup(db, pad?.groupId ?? null);
  const isNoticeDue = useDataLossNoticeDue(db);
  const offer = useUpdateOffer();
  const hintState = useHintState(db);
  const now = new Date(useNow(REMINDER_TICK_MS)).toISOString();
  const reminder =
    hintState === undefined
      ? undefined
      : exportReminderOf(hintState.state, now, hintState.recordedAt);
  const isInstallDue =
    hintState === undefined ? undefined : isInstallHintDue(platform, hintState.state);
  return (
    <StartDataContext
      value={{
        cards,
        current,
        group,
        padState,
        padGame,
        padGroup,
        isNoticeDue,
        offer,
        reminder,
        isInstallDue,
      }}
    >
      {children}
    </StartDataContext>
  );
}

/** The data of the start, kept by `StartDataProvider`. */
export function useStartData(): StartData {
  const data = use(StartDataContext);
  if (data === null) {
    throw new Error('useStartData needs a StartDataProvider');
  }
  return data;
}
