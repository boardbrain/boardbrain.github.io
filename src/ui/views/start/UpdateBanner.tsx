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
const ARROW_SIZE = 14;

// The newer build waiting for the confirmation (US-UP-01 AK-1): asked when the start opens, when
// the service worker reports a change and when the app comes back to the foreground.
function useUpdateOffer(): UpdateOffer | null {
  const { updates } = useAppDependencies();
  const [offer, setOffer] = useState<UpdateOffer | null>(null);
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
 * The hint on a new version on the start (US-UP-01 AK-1, AK-2, design I4-D B1): "Neue Version" with
 * the symbol of an update and "Aktualisieren", which opens the sheet (US-UP-02). During a match or
 * a running score pad (`waitingFor`) it has no button and says in a second line what to end first;
 * an open sheet stays and shows the lock then. "Abbrechen" closes the sheet, the hint stays (AK-5
 * of US-UP-02). Hidden while the state is still loading (`isHidden`).
 */
export function UpdateBanner({
  isHidden,
  waitingFor,
}: {
  readonly isHidden: boolean;
  readonly waitingFor: LockKind | null;
}): React.JSX.Element {
  const { db, session, scorePad } = useAppDependencies();
  const offer = useUpdateOffer();
  const pad = useCurrentScorePad(db);
  const [isOpen, setIsOpen] = useState(false);
  const [askingEnd, setAskingEnd] = useState<LockKind | null>(null);
  const [, startTransition] = useTransition();
  const back = (): void => {
    setAskingEnd(null);
  };
  return (
    <>
      {offer !== null && !isHidden && waitingFor !== null && (
        <div className={start.banner}>
          <span className={start.bannerIcon}>
            <ReloadIcon size={ICON_SIZE} />
          </span>
          <span className={start.waitingText}>
            <b>{t('update.neueVersion')}</b>
            <span className={start.waitingNote}>{t(WAITING_TEXT[waitingFor])}</span>
          </span>
        </div>
      )}
      {offer !== null && !isHidden && waitingFor === null && (
        <div className={start.banner}>
          <span className={start.bannerIcon}>
            <ReloadIcon size={ICON_SIZE} />
          </span>
          <span className={start.bannerText}>
            <b>{t('update.neueVersion')}</b>
          </span>
          <PressableButton
            type="button"
            className={start.pill}
            onClick={() => {
              setIsOpen(true);
            }}
          >
            {t('update.aktualisieren')}
            <ChevronIcon size={ARROW_SIZE} />
          </PressableButton>
        </div>
      )}
      {/* The questions lie below sheets, so the sheet gives way while one asks. */}
      {offer !== null && isOpen && askingEnd === null && (
        <UpdateSheet
          offer={offer}
          onEnd={setAskingEnd}
          onClose={() => {
            setIsOpen(false);
          }}
        />
      )}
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
