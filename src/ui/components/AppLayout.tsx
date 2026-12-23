import { AnimatePresence, domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router';
import { t } from '@/i18n/t';
import { isWaitingForData } from '@/infra/db/useRead';
import { useAppDependencies } from '@/ui/AppDependencies';
import { NewsSheet } from '@/ui/views/news/NewsSheet';
import { newsAfterReload } from '@/ui/views/news/releaseNews';
import { useScreenDuringScorePad } from '@/ui/views/scorepad/useScreenDuringScorePad';
import { cx } from './classNames';
import { FloatingBanner } from './FloatingBanner';
import { HandNavigation, type HandArea } from './HandNavigation';
import { MessageHost } from './MessageHost';
import { isCompactHand, isHandFolded } from './cardHand';
import { BoxIcon, ChartIcon, CogIcon, FolderIcon, HomeIcon, RotateIcon } from './Icons';
import { useIsNarrowScreen, useIsPhone } from './mediaQueries';
import { suppressTouchContextMenu } from './touchMenu';
import { usePageDissolve } from './usePageDissolve';
import { pageOf, usePageScroll } from './usePageScroll';
import styles from './AppLayout.module.css';

const HINT_ICON_SIZE = 56;
// Design I4-D N1: the note after an update stays 4 s.
const UPDATE_NOTE_MS = 4000;

// Architecture 13.1: the areas of the hand, their look in
// docs/design/i6b2-settings-final-preview.html (concept: design D-3).
// The statistics came with I3-D (design KS2: only in the card hand, not on the start).
const AREAS: readonly HandArea[] = [
  {
    to: '/',
    label: 'navigation.start',
    icon: HomeIcon,
    isEnd: true,
    alsoOn: ['/partie', '/ergebnis'],
  },
  { to: '/verwaltung', label: 'navigation.verwaltung', icon: FolderIcon },
  { to: '/statistik', label: 'navigation.statistik', icon: ChartIcon },
  // I4-B: export now, snapshots and import follow (design I4-B A2).
  { to: '/daten', label: 'navigation.daten', icon: BoxIcon },
  // I6-B: the settings, with the diagnostics below them (design I6-B G1).
  { to: '/einstellungen', label: 'navigation.einstellungen', icon: CogIcon, alsoOn: ['/diagnose'] },
];

/**
 * Frame of the app (Architecture 13.1, designs D-3, K-3 and I2-G): the view and the main
 * navigation as a hand of cards at the bottom; on a phone it is folded on every page but the
 * start view. There is no header: every view starts with its own heading, the start view shows
 * the logo (I2-G). The diagnostics view belongs to the card "Einstellungen" (design I6-B G1). Phones in landscape only see a hint to turn the phone (NFA-PL-04, E-29). Animations
 * follow the system setting to reduce motion. A long press with a finger opens no browser menu
 * anywhere in the app (K-4). Every page starts at its top, back returns to the place it was left
 * (PO 27.11.2026), and one page dissolves into the next (design I6-D S1). After an update to a new version "Was ist neu?" opens once (US-UP-03, design
 * I6-B2 N1); after the way back, another build of the same version or without texts for the
 * version, a note floats at the top once (design I4-D N1, S1).
 * During a score pad the screen stays on if the settings say so (US-NB-06). Messages that outlive a page, e.g. after deleting, float from the `MessageHost`
 * (design I5-B).
 */
export function AppLayout(): React.JSX.Element {
  const { pathname, search, key } = useLocation();
  const isPhone = useIsPhone();
  const isCompactCards = isCompactHand(AREAS.length, useIsNarrowScreen());
  const contentRef = useRef<HTMLDivElement>(null);
  usePageScroll(contentRef, pageOf(pathname, search), key, useNavigationType());
  usePageDissolve(contentRef, isWaitingForData);
  // External system: the browser's context menu on the whole document (K-4).
  useEffect(() => suppressTouchContextMenu(document), []);
  const { updateNote: noteAtStart } = useAppDependencies();
  const [updateNote, setUpdateNote] = useState(noteAtStart);
  // US-UP-03 AK-2: the first installation leaves no note.
  const news = newsAfterReload(updateNote);
  const closeNote = (): void => {
    setUpdateNote(null);
  };
  useScreenDuringScorePad();
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <div className={styles.layout}>
          <MessageHost isOverStart={pathname === '/'}>
            <div
              className={cx(
                isHandFolded(pathname, isPhone) ? styles.foldedApp : styles.app,
                isCompactCards && styles.compactCards,
              )}
            >
              <div ref={contentRef} className={styles.content}>
                <Outlet />
              </div>
              <HandNavigation areas={AREAS} isPhone={isPhone} />
            </div>
          </MessageHost>
          <AnimatePresence>
            {updateNote !== null && news === null && (
              <FloatingBanner
                key="update"
                symbol={updateNote.kind === 'back' ? 'back' : 'reload'}
                text={t(updateNote.kind === 'back' ? 'update.zurueck' : 'update.aktualisiert', {
                  version: updateNote.version,
                })}
                durationMs={UPDATE_NOTE_MS}
                isOverStart={pathname === '/'}
                onClose={closeNote}
              />
            )}
          </AnimatePresence>
          {news !== null && <NewsSheet news={news} isAfterUpdate onClose={closeNote} />}
          <div className={styles.rotateHint}>
            <span className={styles.rotateIcon}>
              <RotateIcon size={HINT_ICON_SIZE} />
            </span>
            <strong className={styles.rotateTitle}>{t('drehen.titel')}</strong>
            <span className={styles.rotateText}>{t('drehen.text')}</span>
          </div>
        </div>
      </MotionConfig>
    </LazyMotion>
  );
}
