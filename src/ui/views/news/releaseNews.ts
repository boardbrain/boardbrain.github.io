import type { TextKey } from '@/i18n/t';
import {
  ArchiveIcon,
  BoxIcon,
  CheckIcon,
  DownloadIcon,
  PulseIcon,
  ReloadIcon,
  TrashIcon,
  UndoIcon,
} from '@/ui/components/Icons';

/** One novelty: symbol, keyword and a short line (design I6-B2 L1). */
export type NewsItem = {
  readonly icon: (props: { readonly size?: number | undefined }) => React.JSX.Element;
  readonly title: TextKey;
  readonly note: TextKey;
};

/** What a version brought. */
export type ReleaseNews = {
  readonly version: string;
  /** Moment of the release; noon, so every time zone shows the same day. */
  readonly releasedAt: string;
  readonly items: readonly NewsItem[];
};

/**
 * The most versions with texts: the newest and four earlier ones (design I6-B2 E1). The release
 * pull request adds the new version on top and drops the oldest (Development Guidelines 3.8).
 */
export const NEWS_MAX_VERSIONS = 5;

/**
 * The novelties per version, newest first (US-UP-03). Small fixes of a version share one item.
 *
 * The texts for 0.5.0 and 0.4.0 are only for testing before 0.6.0; the pull request that prepares
 * 0.6.0 replaces them with the texts for 0.6.0 (Umsetzungsplan chapter 12, I6-B2).
 */
export const RELEASE_NEWS: readonly ReleaseNews[] = [
  {
    version: '0.5.0',
    releasedAt: '2026-12-17T12:00:00.000Z',
    items: [
      { icon: ArchiveIcon, title: 'neues.v050.archiv', note: 'neues.v050.archivText' },
      { icon: TrashIcon, title: 'neues.v050.loeschen', note: 'neues.v050.loeschenText' },
      { icon: CheckIcon, title: 'neues.v050.meldungen', note: 'neues.v050.meldungenText' },
      { icon: PulseIcon, title: 'neues.v050.diagnose', note: 'neues.v050.diagnoseText' },
    ],
  },
  {
    version: '0.4.0',
    releasedAt: '2026-12-10T12:00:00.000Z',
    items: [
      { icon: BoxIcon, title: 'neues.v040.daten', note: 'neues.v040.datenText' },
      { icon: UndoIcon, title: 'neues.v040.punkte', note: 'neues.v040.punkteText' },
      { icon: DownloadIcon, title: 'neues.v040.import', note: 'neues.v040.importText' },
      { icon: ReloadIcon, title: 'neues.v040.updates', note: 'neues.v040.updatesText' },
    ],
  },
];

/** The novelties of the running version and those of the versions before it. */
export type NewsOfVersion = {
  readonly current: ReleaseNews;
  readonly earlier: readonly ReleaseNews[];
};

/**
 * What to show for the running version, `null` without texts for it. The order of the list
 * decides which versions are earlier, version numbers are never compared (R8, E-73).
 */
export function newsOf(
  version: string,
  releases: readonly ReleaseNews[] = RELEASE_NEWS,
): NewsOfVersion | null {
  const index = releases.findIndex((release) => release.version === version);
  const current = releases[index];
  return current === undefined ? null : { current, earlier: releases.slice(index + 1) };
}
