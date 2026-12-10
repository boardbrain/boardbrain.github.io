import { useTransition } from 'react';
import type { CurrentScorePad } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { EndMatchDialog } from '@/ui/views/match/EndMatchDialog';
import { EndScorePadDialog } from '@/ui/views/scorepad/EndScorePadDialog';
import type { LockKind } from './RestoreLock';

/**
 * The question after "Beenden" in a lock (US-DS-02 AK-4, US-EI-03 AK-7): ends the running match
 * or score pad without a result, like everywhere else in the app.
 */
export function EndLockDialog({
  lock,
  pad,
  onClose,
}: {
  readonly lock: LockKind;
  /** The score pad, for the number of its rounds. */
  readonly pad: CurrentScorePad;
  readonly onClose: () => void;
}): React.JSX.Element {
  const { session, scorePad } = useAppDependencies();
  const [, startTransition] = useTransition();
  return lock === 'score-pad' ? (
    <EndScorePadDialog
      roundCount={pad.status === 'active' ? pad.pad.rounds.length : null}
      onCancel={onClose}
      onEnd={() => {
        onClose();
        startTransition(async () => {
          await scorePad.endWithoutResult();
        });
      }}
    />
  ) : (
    <EndMatchDialog
      onCancel={onClose}
      onEnd={() => {
        onClose();
        startTransition(async () => {
          await session.endWithoutResult();
        });
      }}
    />
  );
}
