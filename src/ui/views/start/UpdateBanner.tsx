import { useEffect, useEffectEvent, useState, useTransition } from 'react';
import type { UpdateOffer } from '@/app/services/updateService';
import { t, type TextKey } from '@/i18n/t';
import { useCurrentScorePad } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { ChevronIcon, ReloadIcon } from '@/ui/components/Icons';
import { PressableButton } from '@/ui/components/Pressable';
import type { LockKind } from '@/ui/views/data/RestoreLock';
import { EndMatchDialog } from '@/ui/views/match/EndMatchDialog';
import { EndScorePadDialog } from '@/ui/views/scorepad/EndScorePadDialog';
import { UpdateSheet } from './UpdateSheet';
import start from './StartView.module.css';

const ICON_SIZE = 20;
const ARROW_SIZE = 18;

/**
 * The newer build waiting for the confirmation (US-UP-01 AK-1): asked when the start opens, when
 * the service worker reports a change and when the app comes back to the foreground. Undefined
 * until the first answer (K-37: the stack of hints waits for it).
 */
export function useUpdateOffer(): UpdateOffer | null | undefined {
  const { updates } = useAppDependencies();
  const [offer, setOffer] = useState<UpdateOffer | null | undefined>(undefined);
  const look = useEffectEvent(() => {
    updates.offer().then(setOffer, (error: unknown) => {
      // The hint waits for the next look; the start stays usable.
      console.warn('Reading the update offer failed', error);
    });
  });
  // External systems: the service worker and the visibility of the page.
  useEffect(() => {
    look();
    const stop = updates.onChange(look);
    const onVisible = (): void => {
      if (document.visibilityState === 'visible') {
        look();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [updates]);
  return offer;
}

// US-UP-01 AK-2 (H2 of the product owner, 05.12.2026): what to do before the update.
const WAITING_TEXT = {
  match: 'update.wartetPartie',
  'score-pad': 'update.wartetNotizblock',
} as const satisfies Record<LockKind, TextKey>;

/**
 * The hint on a new version on the start (US-UP-01 AK-1, AK-2, design I4-D B1, in the stack of
 * K-37): "Neue Version ›" with the symbol of an update; the whole hint opens `UpdateDialogs`
 * (`onOpen`, K-37 H2). During a match or a running score pad (`waitingFor`) it opens nothing, has
 * no arrow and says in a second line what to end first.
 */
export function UpdateBanner({
  waitingFor,
  onOpen,
}: {
  readonly waitingFor: LockKind | null;
  readonly onOpen: () => void;
}): React.JSX.Element {
  return waitingFor !== null ? (
    <div className={start.banner}>
      <span className={start.bannerIcon}>
        <ReloadIcon size={ICON_SIZE} />
      </span>
      <span className={start.waitingText}>
        <b>{t('update.neueVersion')}</b>
        <span className={start.waitingNote}>{t(WAITING_TEXT[waitingFor])}</span>
      </span>
    </div>
  ) : (
    <PressableButton type="button" look="card" className={start.banner} onClick={onOpen}>
      <span className={start.bannerIcon}>
        <ReloadIcon size={ICON_SIZE} />
      </span>
      <b className={start.bannerText}>{t('update.neueVersion')}</b>
      <span className={start.bannerArrow}>
        <ChevronIcon size={ARROW_SIZE} />
      </span>
    </PressableButton>
  );
}

/**
 * The sheet before an update of `offer` (US-UP-02) and the questions to end a match or score pad
 * from its lock; a match started meanwhile shows the lock in the open sheet. "Abbrechen" closes it
 * (`onClose`), the hint stays (AK-5 of US-UP-02). K-37: never inside the stack of hints, whose
 * moves would hold the sheet.
 */
export function UpdateDialogs({
  offer,
  onClose,
}: {
  readonly offer: UpdateOffer;
  readonly onClose: () => void;
}): React.JSX.Element {
  const { db, session, scorePad } = useAppDependencies();
  const pad = useCurrentScorePad(db);
  const [askingEnd, setAskingEnd] = useState<LockKind | null>(null);
  const [, startTransition] = useTransition();
  const back = (): void => {
    setAskingEnd(null);
  };
  return (
    <>
      {/* The questions lie below sheets, so the sheet gives way while one asks. */}
      {askingEnd === null && <UpdateSheet offer={offer} onEnd={setAskingEnd} onClose={onClose} />}
      {askingEnd === 'score-pad' && (
        <EndScorePadDialog
          roundCount={pad?.status === 'active' ? pad.pad.rounds.length : null}
          onCancel={back}
          onEnd={() => {
            back();
            startTransition(async () => {
              await scorePad.endWithoutResult();
            });
          }}
        />
      )}
      {askingEnd === 'match' && (
        <EndMatchDialog
          onCancel={back}
          onEnd={() => {
            back();
            startTransition(async () => {
              await session.endWithoutResult();
            });
          }}
        />
      )}
    </>
  );
}
