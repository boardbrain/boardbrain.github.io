import type { AppState } from './appState';

/**
 * Whether the one-time hint on data loss appears (US-DS-04 AK-2, decision H3 of I4-C): as soon
 * as there are data to lose, until it was closed once. Before that there is nothing to protect,
 * so the first start of an empty app stays free of it.
 * @param hasUserData Whether any person, group, custom game or match is stored.
 */
export function isDataLossNoticeDue(state: AppState, hasUserData: boolean): boolean {
  return hasUserData && state.dataLossNoticeSeenAt === undefined;
}
