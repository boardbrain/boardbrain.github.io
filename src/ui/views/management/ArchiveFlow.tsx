import { useRef, useState, useTransition, type ReactNode } from 'react';
import type { Deletion } from '@/app/services/masterDataService';
import type { Result } from '@/core/shared';
import { t } from '@/i18n/t';
import {
  useCurrentScorePad,
  useCurrentSession,
  type CurrentScorePad,
  type CurrentSession,
} from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { useMessages, type AppMessage } from '@/ui/components/MessageHost';
import { useGoBack } from '@/ui/components/useGoBack';
import { EndLockDialog } from '@/ui/views/data/EndLockDialog';
import { RestoreAfterDelete } from '@/ui/views/data/RestoreAfterDelete';
import { RestoreLock, type LockKind } from '@/ui/views/data/RestoreLock';
import { MatchDialog } from '@/ui/views/match/MatchDialog';
import { TableLinks } from './ArchiveControls';
import { archiveQuestion, deleteQuestion, type ArchiveFacts } from './archiveModel';

// Design I5-B: the messages after archiving, reviving and deleting stay 10 s, after "Rückgängig"
// 3 s, as after restoring (design I4-C U1).
const MESSAGE_MS = 10_000;
const UNDONE_MS = 3000;

// Errors the page shows by itself once the data have changed: a lock, a table or a result.
const NOT_FOUND = 'not-found';
const LOCKS: ReadonlySet<string> = new Set(['group-in-session', 'game-in-score-pad']);

/** The service calls of one person, table or game. */
export type ArchiveCalls = {
  readonly archive: () => Promise<Result<unknown, string>>;
  readonly revive: () => Promise<Result<unknown, string>>;
  readonly remove: () => Promise<Result<Deletion, string>>;
};

type FlowOptions = {
  readonly facts: ArchiveFacts;
  readonly isArchived: boolean;
  readonly calls: ArchiveCalls;
  /** What holds it back now; a lock the page cannot see shows once the service reported it. */
  readonly lockOf: (
    current: CurrentSession,
    pad: CurrentScorePad,
    isLockReported: boolean,
  ) => LockKind | null;
  /** Where deleting leads without a page to go back to. */
  readonly backFallback: string;
  /**
   * Told when deleting starts and if it fails: the page that loads the record shows nothing
   * instead of "gibt es nicht" for the moment between deleting and going back.
   */
  readonly onLeaving?: ((isLeaving: boolean) => void) | undefined;
};

/** What a page needs to archive, revive and delete. */
export type ArchiveFlow = {
  readonly openArchive: () => void;
  readonly openDelete: () => void;
  readonly revive: () => void;
  /** The open question, the lock or the question to end a match; `null` while none is open. */
  readonly dialogs: ReactNode;
};

type Open = 'archive' | 'delete' | 'end' | null;

/**
 * Archiving, reviving and deleting on the page of a person, table or game (design I5-B): the
 * questions (D1, W1, T2), "lässt sich nicht löschen" with "Stattdessen archivieren", the lock with
 * "Beenden" (US-VW-03 AK-5, US-VW-04 AK-7) and the messages: "archiviert" and "wiederbelebt" with
 * "Rückgängig", "gelöscht" with "Wiederherstellen", which opens the snapshot "Vor Löschen" (V). After
 * deleting the app goes back where the person came from.
 */
export function useArchiveFlow({
  facts,
  isArchived,
  calls,
  lockOf,
  backFallback,
  onLeaving,
}: FlowOptions): ArchiveFlow {
  const { db } = useAppDependencies();
  const current = useCurrentSession(db);
  const pad = useCurrentScorePad(db);
  const messages = useMessages();
  const goBack = useGoBack(backFallback);
  const [open, setOpen] = useState<Open>(null);
  const [isLockReported, setIsLockReported] = useState(false);
  const [, startTransition] = useTransition();
  const isBusy = useRef(false);
  const lock =
    current === undefined || pad === undefined ? null : lockOf(current, pad, isLockReported);
  const { name } = facts;

  function show(message: AppMessage): void {
    messages.show(message);
  }

  function showGone(): void {
    show({
      text: t('archiv.meldung.nichtMehrDa', { name }),
      symbol: 'alert',
      tone: 'warning',
      durationMs: MESSAGE_MS,
    });
  }

  // "Rückgängig" after archiving or reviving: the other call; a lock since then shows as a message.
  async function undo(call: () => Promise<Result<unknown, string>>): Promise<void> {
    const result = await call();
    if (result.ok) {
      show({
        text: t('sicherungspunkte.rueckgaengigGemacht'),
        symbol: 'check',
        durationMs: UNDONE_MS,
      });
    } else if (result.error === NOT_FOUND) {
      showGone();
    } else {
      show({
        // Only archiving again can be locked, by a match or score pad started in the seconds since.
        text: t(facts.kind === 'game' ? 'archiv.spiel.notizblockLaeuft' : 'archiv.tisch.laeuft'),
        symbol: 'lock',
        tone: 'warning',
        durationMs: MESSAGE_MS,
      });
    }
  }

  // Runs one call at a time; an unexpected error reaches the error page (ADR-025).
  function run<T>(call: () => Promise<Result<T, string>>, onDone: (value: T) => void): void {
    if (isBusy.current) {
      return;
    }
    isBusy.current = true;
    startTransition(async () => {
      try {
        const result = await call();
        if (result.ok) {
          setOpen(null);
          onDone(result.value);
        } else if (result.error === NOT_FOUND) {
          setOpen(null);
          showGone();
        } else if (LOCKS.has(result.error)) {
          // A match or score pad started since: the question shows the lock.
          setIsLockReported(true);
        }
        // Otherwise a table or result came since: the question shows why deleting is not possible.
      } finally {
        isBusy.current = false;
      }
    });
  }

  function archive(): void {
    run(calls.archive, () => {
      show({
        text: t('archiv.meldung.archiviert', { name }),
        symbol: 'archive',
        action: { label: t('archiv.meldung.rueckgaengig'), onClick: () => undo(calls.revive) },
        durationMs: MESSAGE_MS,
      });
    });
  }

  function revive(): void {
    run(calls.revive, () => {
      show({
        text: t('archiv.meldung.wiederbelebt', { name }),
        symbol: 'back',
        action: { label: t('archiv.meldung.rueckgaengig'), onClick: () => undo(calls.archive) },
        durationMs: MESSAGE_MS,
      });
    });
  }

  function remove(): void {
    if (isBusy.current) {
      return;
    }
    onLeaving?.(true);
    const removeOrStay = async (): Promise<Result<Deletion, string>> => {
      const result = await calls.remove();
      if (!result.ok) {
        onLeaving?.(false);
      }
      return result;
    };
    run(removeOrStay, ({ snapshot }) => {
      goBack();
      show({
        text: t('archiv.meldung.geloescht', { name }),
        symbol: 'trash',
        action: {
          label: t('archiv.meldung.wiederherstellen'),
          onClick: () => {
            messages.openSheet((close) => (
              <RestoreAfterDelete snapshot={snapshot} onClose={close} />
            ));
          },
        },
        durationMs: MESSAGE_MS,
      });
    });
  }

  function close(): void {
    setOpen(null);
  }

  function dialogs(): ReactNode {
    if (open === null) {
      return null;
    }
    if (open === 'end') {
      return lock === null || pad === undefined ? null : (
        <EndLockDialog lock={lock} pad={pad} onClose={close} />
      );
    }
    if (lock !== null) {
      // US-VW-03 AK-5, US-VW-04 AK-7: first end the match or score pad.
      return (
        <MatchDialog
          title={
            open === 'archive' ? archiveQuestion(facts).title : t('archiv.frageLoeschen', { name })
          }
          cancelLabel={t('archiv.schliessen')}
          onCancel={close}
        >
          <RestoreLock
            kind={lock}
            purpose={facts.kind === 'game' ? 'game' : 'table'}
            onEnd={() => {
              setOpen('end');
            }}
          />
        </MatchDialog>
      );
    }
    if (open === 'archive') {
      const question = archiveQuestion(facts);
      return (
        <MatchDialog
          title={question.title}
          lines={question.lines}
          cancelLabel={t('archiv.abbrechen')}
          onCancel={close}
          confirmLabel={t('archiv.archivieren')}
          onConfirm={archive}
        />
      );
    }
    const question = deleteQuestion(facts);
    if (!question.isPossible) {
      // "Stattdessen archivieren" archives at once: the choice was just made (design I5-B).
      return (
        <MatchDialog
          title={question.title}
          lines={question.lines}
          cancelLabel={t('archiv.schliessen')}
          onCancel={close}
          {...(isArchived ? {} : { confirmLabel: t('archiv.stattdessen'), onConfirm: archive })}
        >
          {question.links.length > 0 && <TableLinks links={question.links} onFollow={close} />}
        </MatchDialog>
      );
    }
    return (
      <MatchDialog
        title={question.title}
        loss={question.loss}
        lines={question.lines}
        cancelLabel={t('archiv.abbrechen')}
        onCancel={close}
        confirmLabel={question.confirm}
        isDanger
        onConfirm={remove}
      />
    );
  }

  return {
    openArchive: () => {
      setOpen('archive');
    },
    openDelete: () => {
      setOpen('delete');
    },
    revive,
    dialogs: dialogs(),
  };
}
