import { useState } from 'react';
import type { SnapshotKey } from '@/core/backup';
import { t } from '@/i18n/t';
import { useAppDependencies } from '@/ui/AppDependencies';
import { useMessages } from '@/ui/components/MessageHost';
import { failureText } from './RestoreSheet';
import { snapshotMoment } from './snapshotsModel';

// Design I4-C U1: the message after a restore stays 10 s, after "Rückgängig" 3 s.
const RESTORED_MS = 10_000;
const UNDONE_MS = 3000;

/**
 * Restores a snapshot (US-DS-02 AK-3): the message "Stand von … wiederhergestellt" floats with
 * "Rückgängig", which returns to the snapshot "Vor Wiederherstellung" (design I4-C U1, X1). Used in
 * "Daten" and after deleting (design I5-B V). Returns the error text for the sheet; `null` if it
 * worked, or if a match started since, so the lock in the sheet shows by itself.
 */
export function useRestoreSnapshot(): (
  snapshot: SnapshotKey,
  onRestored: () => void,
) => Promise<string | null> {
  const { backups } = useAppDependencies();
  const messages = useMessages();
  const [failure, setFailure] = useState<{ readonly error: unknown } | null>(null);
  if (failure !== null) {
    // An unexpected error: the frame route shows the error screen (K-5).
    throw failure.error;
  }

  async function undo(before: SnapshotKey): Promise<void> {
    const result = await backups.restore(before.id);
    messages.show(
      result.ok
        ? {
            text: t('sicherungspunkte.rueckgaengigGemacht'),
            symbol: 'check',
            durationMs: UNDONE_MS,
          }
        : {
            text:
              result.error === 'session-active'
                ? t('sicherungspunkte.partieLaeuft')
                : failureText(result.error),
            symbol: result.error === 'session-active' ? 'lock' : 'alert',
            tone: 'warning',
            durationMs: RESTORED_MS,
          },
    );
  }

  return async (snapshot, onRestored) => {
    try {
      const result = await backups.restore(snapshot.id);
      if (!result.ok) {
        return result.error === 'session-active' ? null : failureText(result.error);
      }
      onRestored();
      messages.show({
        text: t('sicherungspunkte.wiederhergestellt', {
          zeitpunkt: snapshotMoment(snapshot.createdAt, new Date()),
        }),
        symbol: 'check',
        action: {
          label: t('sicherungspunkte.rueckgaengig'),
          onClick: () => undo(result.value),
        },
        durationMs: RESTORED_MS,
      });
      return null;
    } catch (error: unknown) {
      setFailure({ error });
      return null;
    }
  };
}
