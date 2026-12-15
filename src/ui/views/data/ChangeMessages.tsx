import type { SnapshotKey } from '@/core/backup';
import { t } from '@/i18n/t';
import { MESSAGE_MS, SHORT_MESSAGE_MS, useMessages } from '@/ui/components/MessageHost';
import { RestoreFromMessage } from './RestoreFromMessage';

/** The messages after deleting or changing data (I5-C). */
export type ChangeMessages = {
  /** "… gelöscht" with "Wiederherstellen", which opens the snapshot "Vor Löschen". */
  readonly deleted: (text: string, snapshot: SnapshotKey) => void;
  /**
   * "… geändert"; with "Wiederherstellen" if the change took a snapshot "Vor Bearbeiten", without
   * a button it goes sooner.
   */
  readonly changed: (text: string, snapshot: SnapshotKey | null) => void;
};

/**
 * One way to confirm a change everywhere (I5-C, design I5-B V): a floating message says what
 * happened; where a snapshot was taken, it offers "Wiederherstellen" with exactly that snapshot,
 * which also helps later from "Daten". The message outlives the page, e.g. going back after
 * deleting.
 */
export function useChangeMessages(): ChangeMessages {
  const messages = useMessages();

  function restoreAction(snapshot: SnapshotKey): { label: string; onClick: () => void } {
    return {
      label: t('aenderung.wiederherstellen'),
      onClick: () => {
        messages.openSheet((close) => <RestoreFromMessage snapshot={snapshot} onClose={close} />);
      },
    };
  }

  return {
    deleted: (text, snapshot) => {
      messages.show({
        text,
        symbol: 'trash',
        action: restoreAction(snapshot),
        durationMs: MESSAGE_MS,
      });
    },
    changed: (text, snapshot) => {
      messages.show(
        snapshot === null
          ? { text, symbol: 'check', durationMs: SHORT_MESSAGE_MS }
          : { text, symbol: 'check', action: restoreAction(snapshot), durationMs: MESSAGE_MS },
      );
    },
  };
}
