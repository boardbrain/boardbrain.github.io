import { useState } from 'react';
import type { SnapshotKey } from '@/core/backup';
import { t } from '@/i18n/t';
import { useAppDependencies } from '@/ui/AppDependencies';
import { MESSAGE_MS, SHORT_MESSAGE_MS, useMessages } from '@/ui/components/MessageHost';
import { failureText } from './RestoreSheet';
import { snapshotMoment } from './snapshotsModel';

/**
 * Restores a snapshot (US-DS-02 AK-3): the message "Stand von … wiederhergestellt" floats with
 * "Rückgängig", which returns to the snapshot "Vor Wiederherstellung" (design I4-C U1, X1). Used in
 * "Daten" and after deleting or changing (design I5-B V, I5-C). Returns the error text for the sheet; `null` if it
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
            durationMs: SHORT_MESSAGE_MS,
          }
        : {
            text:
              result.error === 'session-active'
                ? t('sicherungspunkte.partieLaeuft')
                : failureText(result.error),
            symbol: result.error === 'session-active' ? 'lock' : 'alert',
            tone: 'warning',
            durationMs: MESSAGE_MS,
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
        durationMs: MESSAGE_MS,
      });
      return null;
    } catch (error: unknown) {
      setFailure({ error });
      return null;
    }
  };
}
