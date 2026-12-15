import { useState } from 'react';
import type { SnapshotKey } from '@/core/backup';
import { useCurrentScorePad, useCurrentSession } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { useNow } from '@/ui/components/useNow';
import { EndLockDialog } from './EndLockDialog';
import { restoreLockOf } from './RestoreLock';
import { RestoreSheet } from './RestoreSheet';
import { useRestoreSnapshot } from './useRestoreSnapshot';

// How often "gerade eben" is written anew, as in "Daten".
const CLOCK_TICK_MS = 15_000;

/**
 * "Wiederherstellen" in the message after deleting or changing (design I5-B V, I5-C): the sheet of
 * exactly the snapshot "Vor Löschen" or "Vor Bearbeiten" this change made, as in "Daten"
 * (US-DS-02), over the page shown now. During a match or score pad its lock with "Beenden"; once
 * ended the sheet is back.
 */
export function RestoreFromMessage({
  snapshot,
  onClose,
}: {
  readonly snapshot: SnapshotKey;
  readonly onClose: () => void;
}): React.JSX.Element | null {
  const { db } = useAppDependencies();
  const current = useCurrentSession(db);
  const pad = useCurrentScorePad(db);
  const restore = useRestoreSnapshot();
  const now = new Date(useNow(CLOCK_TICK_MS));
  const [isAskingEnd, setIsAskingEnd] = useState(false);
  if (current === undefined || pad === undefined) {
    return null;
  }
  const lock = restoreLockOf(current, pad);
  if (isAskingEnd && lock !== null) {
    return (
      <EndLockDialog
        lock={lock}
        pad={pad}
        onClose={() => {
          setIsAskingEnd(false);
        }}
      />
    );
  }
  return (
    <RestoreSheet
      snapshot={snapshot}
      lock={lock}
      now={now}
      onEnd={() => {
        setIsAskingEnd(true);
      }}
      onRestore={() => restore(snapshot, onClose)}
      onClose={onClose}
    />
  );
}
