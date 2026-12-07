import { createContext, use, type ReactNode } from 'react';
import type { UpdateOffer } from '@/app/services/updateService';
import type { CustomGame, Group } from '@/core/model';
import {
  useCurrentScorePad,
  useCurrentSession,
  useCustomGame,
  useDataLossNoticeDue,
  useGroup,
  type CurrentScorePad,
  type CurrentSession,
} from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { useAreaCards, type AreaCard } from '@/ui/views/areaCards';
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
};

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
  const { db } = useAppDependencies();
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
  return (
    <StartDataContext
      value={{ cards, current, group, padState, padGame, padGroup, isNoticeDue, offer }}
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
