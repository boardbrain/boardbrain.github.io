import { useSettings } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';

/**
 * Whether "Ich hasse Catan!" is on (US-SP-05); `undefined` while loading. Views leave Catan out
 * wherever something new begins and keep it where it is about stored results (design I6-B F1).
 */
export function useHidesCatan(): boolean | undefined {
  const { db } = useAppDependencies();
  return useSettings(db)?.hidesCatan;
}
