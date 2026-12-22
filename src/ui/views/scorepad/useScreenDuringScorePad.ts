import { useEffect } from 'react';
import { useCurrentScorePad, useSettings } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';

/**
 * Keeps the screen on while a score pad runs and "Bildschirm beim Notizblock an" is on, on every
 * page of the app (US-NB-06 AK-2, AK-3); used by the frame of the app.
 */
export function useScreenDuringScorePad(): void {
  const { db, screenKeeper } = useAppDependencies();
  const isWanted = useSettings(db)?.keepsScreenOn === true;
  const isRunning = useCurrentScorePad(db)?.status === 'active';
  // External system: the screen of the device.
  useEffect(
    () => (isWanted && isRunning ? screenKeeper.keepOn() : undefined),
    [isWanted, isRunning, screenKeeper],
  );
}
