import { AnimatePresence, m } from 'motion/react';
import { useEffect, useId, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { parseGroupId, parseMatchId, type GroupId, type MatchId } from '@/core/model';
import { t } from '@/i18n/t';
import { ChevronIcon, PlayIcon, TrophyIcon } from '@/ui/components/Icons';
import { PressableButton } from '@/ui/components/Pressable';
import { cx } from '@/ui/components/classNames';
import { Logo } from '@/ui/components/Logo';
import { PlayingCard, PlayingCardSpace } from '@/ui/components/PlayingCard';
import { PressableLink } from '@/ui/components/Pressable';
import { useNow } from '@/ui/components/useNow';
import { useSwipeAway } from '@/ui/components/useSwipeAway';
import { MatchDialog } from '@/ui/views/match/MatchDialog';
import { MiniPaper } from '@/ui/views/scorepad/MiniPaper';
import { FROM_START } from '@/ui/views/scorepad/padNavigation';
import { DataLossNotice, DataLossNoticePage } from './DataLossNotice';
import { ExportReminderBanner, ExportReminderSheet } from './ExportReminder';
import { HintStack, type Hint } from './HintStack';
import { InstallHintBanner, InstallHintSheet } from './InstallHint';
import { useStartData } from './StartDataProvider';
import { UpdateBanner, UpdateDialogs } from './UpdateBanner';
import styles from './StartView.module.css';

const FAN_POSITIONS = [styles.left, styles.middle, styles.right];
// Height of the two cards of the logo (design K-20 L2).
const LOGO_SIZE = 60;
const TROPHY_SIZE = 24;
const SAVED_ARROW_SIZE = 20;
const PAD_ARROW_SIZE = 18;
// Long enough to read (Product Owner 20.11.2026): at least 5 s, longer for long names.
const NOTE_MIN_MS = 5000;
const NOTE_MS_PER_CHARACTER = 70;
const NOW_TICK_MS = 60_000;

type SavedNote = {
  readonly who: string;
  readonly where: string;
  readonly groupId: GroupId;
  readonly matchId: MatchId;
};

// The note the result form passes along (design I3-B R3, I3-C NB1); anything else in the history
// is ignored.
function savedNoteOf(state: unknown): SavedNote | null {
  if (typeof state !== 'object' || state === null || !('saved' in state)) {
    return null;
  }
  const { saved } = state;
  if (
    typeof saved !== 'object' ||
    saved === null ||
    !('who' in saved && 'where' in saved && 'groupId' in saved && 'matchId' in saved) ||
    typeof saved.who !== 'string' ||
    typeof saved.where !== 'string' ||
    typeof saved.groupId !== 'string' ||
    typeof saved.matchId !== 'string'
  ) {
    return null;
  }
  const groupId = parseGroupId(saved.groupId);
  const matchId = parseMatchId(saved.matchId);
  return groupId.ok && matchId.ok
    ? { who: saved.who, where: saved.where, groupId: groupId.value, matchId: matchId.value }
    : null;
}

/**
 * Start view `#/` (Architecture 13.1, design D-3): persons, tables and games as a fan of
 * playing cards right above the card hand; the view never scrolls. Above them the draw pile
 * "Partie" (I2, US-SP-01 AK-1): it starts a new match, or, framed in the accent colour with game
 * and table, leads back to the running one (US-AB-04 AK-2, K-37 P2). At the top the logo with the
 * app name, the only place it appears in the app (design I2-G, L5); the lasting hints (data loss,
 * reminder of a backup, new version, installing the app) lie over it as a stack, so nothing ever
 * moves (K-37 S5, I4-G). Above "Partie" the row
 * "Notizblock" starts the score pad or, in the accent colour, leads back to the running one
 * (US-NB-01, design I3-C2 SL4); there is at most one running match, so the other one asks first
 * (E-51).
 */
export function StartView(): React.JSX.Element {
  // K-40: kept loaded on every page, so the start is complete in its first frame.
  const {
    cards,
    current,
    group,
    padState,
    padGame,
    padGroup,
    isNoticeDue,
    offer,
    reminder,
    isInstallDue,
  } = useStartData();
  // The reminder counts days; a look every minute is exact enough.
  const now = new Date(useNow(NOW_TICK_MS));
  const pad = padState?.status === 'active' ? padState.pad : null;
  const [asking, setAsking] = useState<'pad' | 'match' | null>(null);
  // K-37: what a hint opens lies over the whole start, never inside the moving stack.
  const [opened, setOpened] = useState<'data' | 'reminder' | 'update' | 'install' | null>(null);
  const close = (): void => {
    setOpened(null);
  };
  const isPadRunning = padState !== undefined && padState.status !== 'none';
  const isMatchRunning = current !== undefined && current.status !== 'none';
  // K-37 R2, R3: the stack orders them. US-UP-01 AK-2: during a match or score pad the hint on an
  // update says what to end first.
  const hints: Hint[] = [
    ...(isNoticeDue === true
      ? [
          {
            key: 'data' as const,
            node: (
              <DataLossNotice
                onRead={() => {
                  setOpened('data');
                }}
              />
            ),
          },
        ]
      : []),
    ...(reminder !== null && reminder !== undefined
      ? [
          {
            key: 'reminder' as const,
            node: (
              <ExportReminderBanner
                reminder={reminder}
                now={now}
                onOpen={() => {
                  setOpened('reminder');
                }}
              />
            ),
          },
        ]
      : []),
    ...(offer !== null && offer !== undefined
      ? [
          {
            key: 'update' as const,
            node: (
              <UpdateBanner
                waitingFor={isMatchRunning ? 'match' : isPadRunning ? 'score-pad' : null}
                onOpen={() => {
                  setOpened('update');
                }}
              />
            ),
          },
        ]
      : []),
    ...(isInstallDue === true
      ? [
          {
            key: 'install' as const,
            node: (
              <InstallHintBanner
                onOpen={() => {
                  setOpened('install');
                }}
              />
            ),
          },
        ]
      : []),
  ];
  const isLoading =
    current === undefined ||
    padState === undefined ||
    isNoticeDue === undefined ||
    offer === undefined ||
    reminder === undefined ||
    isInstallDue === undefined;
  const headingId = useId();
  const location = useLocation();
  const navigate = useNavigate();
  const saved = savedNoteOf(location.state);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // NB1: the card leads to the result in the list of its table, lit up once (design I3-C).
  // K-27: the tap stops the timer at once, so it cannot fire once the table is shown.
  const dismissSaved = (): void => {
    if (noteTimer.current !== null) {
      clearTimeout(noteTimer.current);
      noteTimer.current = null;
    }
    void navigate('/', { replace: true, state: null });
  };
  const openSaved = (note: SavedNote): void => {
    dismissSaved();
    void navigate(`/verwaltung/gruppen/${note.groupId}?reiter=ergebnisse`, {
      state: { highlight: note.matchId },
    });
  };
  const noteMs =
    saved === null
      ? 0
      : Math.max(NOTE_MIN_MS, (saved.who.length + saved.where.length) * NOTE_MS_PER_CHARACTER);
  // External system: the clock. The note disappears on its own once it could be read.
  useEffect(() => {
    if (noteMs === 0) {
      return undefined;
    }
    // K-27: the router may already show another page while the start is still mounted; the
    // address of the browser tells, so the timer then leaves that page as it is.
    const shownAt = window.location.href;
    const timer = setTimeout(() => {
      noteTimer.current = null;
      if (window.location.href === shownAt) {
        void navigate('/', { replace: true, state: null });
      }
    }, noteMs);
    noteTimer.current = timer;
    return () => {
      clearTimeout(timer);
      noteTimer.current = null;
    };
  }, [noteMs, navigate, location.key]);
  return (
    <main className={styles.start}>
      {/* R3: after storing a result a card floats at the top, over the logo and its hints (K-37
          T2), and moves nothing; it disappears once it could be read. NB1: a tap opens the result in the
          list of its table (design I3-C). X1: swiping it up or sideways closes it (I4-C). */}
      <AnimatePresence>
        {saved !== null && (
          <SavedNoteCard
            key="saved"
            note={saved}
            onOpen={() => {
              openSaved(saved);
            }}
            onAway={dismissSaved}
          />
        )}
      </AnimatePresence>
      <h1 className={styles.hiddenTitle}>{t('start.titel')}</h1>
      {/* K-37 S5: the place of the logo; the hints lie over it and move nothing, on any device.
          Look: docs/design/k37-start-hints-final-preview.html. K-40: while the app loads, neither
          logo nor hint, so the logo never shows bare for a moment before a hint lies over it. */}
      <div className={styles.place}>
        <p className={cx(styles.brand, isLoading && styles.waiting)}>
          <Logo size={LOGO_SIZE} />
          {t('app.name')}
        </p>
        <HintStack hints={hints} isLoading={isLoading} />
      </div>
      {opened === 'data' && isNoticeDue === true && <DataLossNoticePage />}
      {opened === 'reminder' && reminder !== null && reminder !== undefined && (
        <ExportReminderSheet reminder={reminder} now={now} onClose={close} />
      )}
      {opened === 'update' && offer !== null && offer !== undefined && (
        <UpdateDialogs offer={offer} onClose={close} />
      )}
      {opened === 'install' && isInstallDue === true && <InstallHintSheet onClose={close} />}
      <div className={styles.spacer} />
      {/* "Partie" as a draw pile right above the cards, together with them in one column with a
          14px gap (same reference, docs/design/i2-match-final-preview.html). */}
      <div className={styles.column}>
        {isMatchRunning ? (
          <PressableButton
            type="button"
            look="card"
            className={styles.padRow}
            onClick={() => {
              setAsking('match');
            }}
          >
            <PadRowContent />
          </PressableButton>
        ) : (
          <PressableLink
            to={isPadRunning ? '/notizblock' : '/notizblock/neu'}
            state={isPadRunning ? FROM_START : undefined}
            look="card"
            className={cx(styles.padRow, isPadRunning && styles.padRunning)}
          >
            <PadRowContent
              running={
                pad === null
                  ? undefined
                  : t('notizblock.startLaeuft', {
                      spiel: padGame?.name ?? '',
                      tisch: padGroup?.name ?? '',
                      runde: pad.rounds.length + 1,
                    })
              }
            />
          </PressableLink>
        )}
        {isPadRunning ? (
          <PressableButton
            type="button"
            look="card"
            className={styles.pile}
            onClick={() => {
              setAsking('pad');
            }}
          >
            <PileContent />
          </PressableButton>
        ) : (
          <PressableLink
            to={isMatchRunning ? '/partie' : '/partie/neu'}
            look="card"
            className={cx(styles.pile, isMatchRunning && styles.padRunning)}
          >
            <PileContent
              running={
                isMatchRunning
                  ? t('start.partieLaeuft', {
                      spiel: t('spiele.namen.catan'),
                      tisch: group?.name ?? '',
                    })
                  : undefined
              }
            />
          </PressableLink>
        )}
        <nav className={styles.cards} aria-labelledby={headingId}>
          <h2 id={headingId} className={styles.heading}>
            {t('karten.titel')}
          </h2>
          <div className={styles.fan}>
            {/* While the app opens the cards take their place already, so nothing moves up
                once the data are read (found in the E2E run of K-39, 10.12.2026). */}
            {cards === undefined &&
              FAN_POSITIONS.map((position) => (
                <PlayingCardSpace key={position} className={position} />
              ))}
            {cards?.map((card, index) => (
              <PlayingCard
                key={card.key}
                to={card.to}
                title={card.title}
                count={card.count}
                icon={card.icon}
                note={
                  card.key === 'personen' && card.count === 0 ? t('karten.hierAnfangen') : undefined
                }
                className={FAN_POSITIONS[index]}
              />
            ))}
          </div>
        </nav>
      </div>
      <div className={styles.spacerLow} />
      {asking === 'pad' && (
        <MatchDialog
          title={t('notizblock.laeuft')}
          lines={[
            ...(pad === null
              ? []
              : [
                  t('notizblock.laeuftText', {
                    tisch: padGroup?.name ?? '',
                    spiel: padGame?.name ?? '',
                    runde: pad.rounds.length + 1,
                  }),
                ]),
            t('notizblock.erstBeenden'),
          ]}
          cancelLabel={t('allgemein.abbrechen')}
          onCancel={() => {
            setAsking(null);
          }}
          confirmLabel={t('notizblock.zumNotizblock')}
          onConfirm={() => {
            setAsking(null);
            void navigate('/notizblock');
          }}
        />
      )}
      {asking === 'match' && (
        <MatchDialog
          title={t('notizblock.partieLaeuft')}
          lines={[t('notizblock.partieLaeuftText')]}
          cancelLabel={t('allgemein.abbrechen')}
          onCancel={() => {
            setAsking(null);
          }}
          confirmLabel={t('notizblock.zurPartie')}
          onConfirm={() => {
            setAsking(null);
            void navigate('/partie');
          }}
        />
      )}
    </main>
  );
}

/**
 * The draw pile "Partie" (design I2-C); with a running match, in the accent colour with a dot, the
 * game and the table, like the row "Notizblock" (K-37 P2).
 */
function PileContent({ running }: { readonly running?: string | undefined }): React.JSX.Element {
  return (
    <>
      <span className={styles.pileStack} aria-hidden="true">
        <span className={styles.back} />
        <span className={styles.back} />
        <span className={styles.back}>
          <span className={styles.backBadge}>
            <PlayIcon size={18} />
          </span>
        </span>
      </span>
      {running === undefined ? (
        <strong className={styles.pileTitle}>{t('start.partie')}</strong>
      ) : (
        <span className={styles.padText}>
          <strong className={styles.pileTitle}>{t('start.partie')}</strong>
          <small className={styles.live}>
            <span className={styles.liveDot} aria-hidden="true" />
            <span className={styles.liveText}>{running}</span>
          </small>
        </span>
      )}
      <span className={styles.pileArrow}>
        <ChevronIcon size={20} />
      </span>
    </>
  );
}

/**
 * The row "Notizblock" (design I3-C2 SL4, SY1): the small sheet, the name and either what it does
 * or, in the accent colour with a dot, the running score pad with game, table and round.
 */
function PadRowContent({ running }: { readonly running?: string | undefined }): React.JSX.Element {
  return (
    <>
      <MiniPaper />
      <span className={styles.padText}>
        <strong>{t('notizblock.titel')}</strong>
        {running === undefined ? (
          <small>{t('notizblock.startText')}</small>
        ) : (
          <small className={styles.live}>
            <span className={styles.liveDot} aria-hidden="true" />
            <span className={styles.liveText}>{running}</span>
          </small>
        )}
      </span>
      <span className={styles.padArrow}>
        <ChevronIcon size={PAD_ARROW_SIZE} />
      </span>
    </>
  );
}

// Design I3-B R3, I3-C NB1, I4-C X1: the card after storing a result.
function SavedNoteCard({
  note,
  onOpen,
  onAway,
}: {
  readonly note: SavedNote;
  readonly onOpen: () => void;
  readonly onAway: () => void;
}): React.JSX.Element {
  const swipe = useSwipeAway({ onAway, isButtonSwipeable: true });
  return (
    <m.div
      className={styles.savedNote}
      role="status"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
    >
      <m.div className={styles.savedSwipe} style={swipe.style} {...swipe.handlers}>
        <PressableButton
          type="button"
          look="card"
          className={styles.savedButton}
          aria-label={t('ergebnisse.ansehen', { wer: note.who, wo: note.where })}
          onClick={onOpen}
        >
          <span className={styles.savedIcon}>
            <TrophyIcon size={TROPHY_SIZE} />
          </span>
          <span className={styles.savedText}>
            <strong>{note.who}</strong>
            <small>{note.where}</small>
          </span>
          <span className={styles.savedArrow}>
            <ChevronIcon size={SAVED_ARROW_SIZE} />
          </span>
        </PressableButton>
      </m.div>
    </m.div>
  );
}
