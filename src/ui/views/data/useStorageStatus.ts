import { useEffect, useState } from 'react';
import { onReturnToForeground } from '@/infra/platform/foreground';
import type { StorageStatus } from '@/infra/platform/storage';
import { useAppDependencies } from '@/ui/AppDependencies';

/**
 * Whether the storage is protected and how much is used (US-IS-03 AK-2, AK-3); read when the view
 * opens and again on each return to the foreground, e.g. after installing the app or changing a
 * setting of the browser. `undefined` until read.
 */
export function useStorageStatus(): StorageStatus | undefined {
  const { storage } = useAppDependencies();
  const [status, setStatus] = useState<StorageStatus | undefined>();
  // External system: the storage manager of the browser.
  useEffect(() => {
    let isCurrent = true;
    function read(): void {
      storage.read().then(
        (next) => {
          if (isCurrent) {
            setStatus(next);
          }
        },
        // The state of the storage is a hint only; without it no warning shows.
        () => {
          if (isCurrent) {
            setStatus({ isPersisted: undefined, usage: undefined });
          }
        },
      );
    }
    read();
    const stop = onReturnToForeground(read);
    return () => {
      isCurrent = false;
      stop();
    };
  }, [storage]);
  return status;
}
