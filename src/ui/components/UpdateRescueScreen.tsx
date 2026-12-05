import { useState } from 'react';
import type { UpdateOffer } from '@/app/services/updateService';
import { t } from '@/i18n/t';
import {
  ErrorCard,
  errorDetails,
  type ReloadableLocation,
  type RescueUpdates,
} from './ErrorScreen';
import { ReloadIcon, UndoIcon, WarningIcon } from './Icons';
import { PressableButton } from './Pressable';
import styles from './ErrorScreen.module.css';

const BUTTON_ICON_SIZE = 18;
const MARK_ICON_SIZE = 32;

/** Why the app cannot open the data after an update (ADR-035). */
export type UpdateRescue =
  | {
      /** The new build failed to open the data; the previous one waits (H3). */
      readonly kind: 'failed';
      readonly error: unknown;
      /** Version number of the previous build. */
      readonly previous: string;
    }
  | {
      /** The data come from a newer build than this one (R5). */
      readonly kind: 'newer';
      readonly error: unknown;
      /** The newest stored build, or `null` if none is stored yet (offline). */
      readonly latest: UpdateOffer | null;
    };

/**
 * The emergency exits after an update (ADR-035, design I4-D), in the look of the error screen
 * (design K-5): if the new build cannot open the data, "Vorige Version starten" goes back while
 * the data are unchanged (H3); if the data come from a newer build, this app must not touch them
 * and "Neueste Version starten" switches to that one (R5), or, without it, "Neu laden" looks for
 * it. No way keeps the app on a build that cannot work.
 */
export function UpdateRescueScreen({
  rescue,
  updates,
  location,
}: {
  readonly rescue: UpdateRescue;
  readonly updates: RescueUpdates;
  readonly location?: ReloadableLocation | undefined;
}): React.JSX.Element {
  const [isBusy, setIsBusy] = useState(false);
  const details = errorDetails(rescue.error, location);

  function run(action: () => Promise<boolean>): void {
    if (isBusy) {
      return;
    }
    setIsBusy(true);
    action().then(
      (isSwitched) => {
        setIsBusy(isSwitched);
      },
      (error: unknown) => {
        console.error('Leaving the screen after the update failed', error);
        setIsBusy(false);
      },
    );
  }

  if (rescue.kind === 'failed') {
    return (
      <ErrorCard
        mark={<WarningIcon size={MARK_ICON_SIZE} />}
        title={t('update.fehlgeschlagen')}
        text={t('update.fehlgeschlagenText', { version: rescue.previous })}
        details={details}
      >
        <div className={styles.buttons}>
          <PressableButton
            type="button"
            disabled={isBusy}
            onClick={() => {
              run(() => updates.rollback());
            }}
          >
            <UndoIcon size={BUTTON_ICON_SIZE} />
            {t('update.vorigeStarten')}
          </PressableButton>
        </div>
      </ErrorCard>
    );
  }
  const { latest } = rescue;
  return (
    <ErrorCard
      mark={<ReloadIcon size={MARK_ICON_SIZE} />}
      title={t('update.datenNeuer')}
      text={t(latest === null ? 'update.datenNeuerOffline' : 'update.datenNeuerText', {
        version: __APP_VERSION__,
      })}
      details={details}
    >
      <div className={styles.buttons}>
        {latest === null ? (
          <PressableButton
            type="button"
            disabled={isBusy}
            onClick={() => {
              run(async () => {
                await updates.check();
                (location ?? window.location).reload();
                return true;
              });
            }}
          >
            <ReloadIcon size={BUTTON_ICON_SIZE} />
            {t('update.neuLaden')}
          </PressableButton>
        ) : (
          <PressableButton
            type="button"
            disabled={isBusy}
            onClick={() => {
              // The data belong to a newer build: this one writes nothing, also no snapshot.
              run(() => updates.switchToLatest({ shouldTakeSnapshot: false }));
            }}
          >
            <ReloadIcon size={BUTTON_ICON_SIZE} />
            {t('update.neuesteStarten')}
          </PressableButton>
        )}
      </div>
    </ErrorCard>
  );
}
