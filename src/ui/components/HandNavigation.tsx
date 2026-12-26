import {
  animate,
  AnimatePresence,
  m,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
  type TransformProperties,
} from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { matchPath, NavLink, useLocation } from 'react-router';
import { t, type TextKey } from '@/i18n/t';
import {
  cardHeight,
  cardPivot,
  cardPoseAt,
  contentScale,
  fanForm,
  handState,
  ICON_SIZE,
  iconPoseAt,
  isCompactHand,
  LONG_PRESS_MS,
  nameTop,
  type FanForm,
  type HandState,
} from './cardHand';
import { cx } from './classNames';
import { useIsNarrowScreen } from './mediaQueries';
import styles from './HandNavigation.module.css';
import floor from './PageFloor.module.css';

// NFA-GB-04: a pressed card of the hand rises a little, folded and since I6-D also fanned out;
// under the mouse pointer it rises less (design I6-D H1). Part of the way, 1 is pressed.
const PRESS_LIFT = 8;
const HOVERED = 0.75;
const HOVER = { duration: 0.16, ease: 'easeOut' } as const;
// Design K-20 F2: a soft spring without overshoot (about 0.4 s); cards and symbols glide instead
// of snapping (before 420/32).
const CARD_SPRING = { type: 'spring', stiffness: 200, damping: 26 } as const;
const FADE = { duration: 0.2 } as const;
// The name fades out at once and comes back a little later, once the symbol has made room.
const NAME_FADE = 0.22;

/** An area of the app in the main navigation. */
export type HandArea = {
  readonly to: string;
  readonly label: TextKey;
  readonly icon: (props: { readonly size?: number | undefined }) => React.JSX.Element;
  /** Active only on exactly this address (the start view). */
  readonly isEnd?: boolean;
  /** Further addresses on which the card is active, e.g. a match belongs to the start (I2-C). */
  readonly alsoOn?: readonly string[];
};

function withUnit(value: string | number | undefined, unit: string): string {
  return typeof value === 'number' ? `${String(value)}${unit}` : (value ?? `0${unit}`);
}

// Like design D-3 in CSS: the card sinks along its own axis and then turns around the point
// below the hand. Motion's own order would shift it straight down.
function cardTransform({ rotate, y }: TransformProperties): string {
  return `rotate(${withUnit(rotate, 'deg')}) translateY(${withUnit(y, 'px')})`;
}

// Motion (external system): the value glides to its target with the spring of the hand; with
// reduced motion it jumps.
function useGlide(value: MotionValue<number>, target: number, isReduced: boolean): void {
  useEffect(() => {
    if (isReduced) {
      value.jump(target);
      return undefined;
    }
    const controls = animate(value, target, CARD_SPRING);
    return () => {
      controls.stop();
    };
  }, [value, target, isReduced]);
}

/**
 * One card of the hand (K-22): only two values move, how far it is folded and how far it is the
 * active card. Pose of the card and place of its symbol are computed from both in every frame,
 * so the symbol can never leave its card, also on a slow phone while the next page builds up.
 */
function HandCard({
  area,
  index,
  count,
  isActive,
  isCompact,
  form,
  state,
  onPressStart,
  onPressEnd,
  onClick,
}: {
  readonly area: HandArea;
  readonly index: number;
  readonly count: number;
  readonly isActive: boolean;
  /** Smaller cards in the same proportions (see `isCompactHand`). */
  readonly isCompact: boolean;
  readonly form: FanForm;
  readonly state: HandState;
  readonly onPressStart: () => void;
  readonly onPressEnd: () => void;
  readonly onClick: (event: React.MouseEvent) => void;
}): React.JSX.Element {
  const isFolded = state === 'folded';
  const isReduced = useReducedMotion() === true;
  const fold = useMotionValue(isFolded ? 1 : 0);
  const active = useMotionValue(isActive ? 1 : 0);
  // How far the card has risen, from 0 to 1 (PRESS_LIFT).
  const lift = useMotionValue(0);
  const isHovered = useRef(false);
  useGlide(fold, isFolded ? 1 : 0, isReduced);
  useGlide(active, isActive ? 1 : 0, isReduced);
  const height = cardHeight(isCompact);
  const rotate = useTransform(
    () => cardPoseAt(index, count, fold.get(), active.get(), height, form).rotate,
  );
  const y = useTransform(
    () =>
      cardPoseAt(index, count, fold.get(), active.get(), height, form).y - PRESS_LIFT * lift.get(),
  );
  const iconY = useTransform(() => iconPoseAt(index, count, fold.get(), active.get(), height).top);
  const iconScale = useTransform(
    () => iconPoseAt(index, count, fold.get(), active.get(), height).scale,
  );

  function press(isDown: boolean): void {
    if (isReduced) return;
    void animate(lift, isDown ? 1 : isHovered.current ? HOVERED : 0, CARD_SPRING);
  }

  // Motion reports only a mouse or a pen here, never a finger.
  function hover(isOver: boolean): void {
    isHovered.current = isOver;
    if (isReduced) return;
    void animate(lift, isOver ? HOVERED : 0, HOVER);
  }

  return (
    <m.li
      className={isActive ? styles.activeItem : styles.item}
      style={{ transformOrigin: `50% ${String(cardPivot(height))}px`, rotate, y }}
      transformTemplate={cardTransform}
      onHoverStart={() => {
        hover(true);
      }}
      onHoverEnd={() => {
        hover(false);
      }}
    >
      <NavLink
        to={area.to}
        end={area.isEnd === true}
        className={cx(isActive ? styles.activeCard : styles.card)}
        draggable={false}
        onPointerDown={() => {
          press(true);
          onPressStart();
        }}
        onPointerUp={() => {
          press(false);
          onPressEnd();
        }}
        onPointerLeave={() => {
          press(false);
          onPressEnd();
        }}
        onPointerCancel={() => {
          press(false);
          onPressEnd();
        }}
        onClick={onClick}
      >
        {/* K-20 F2: one symbol that glides and shrinks to the top of the folded card,
            instead of a large and a small symbol fading into each other. */}
        <m.span className={styles.icon} style={{ y: iconY, scale: iconScale }}>
          {area.icon({ size: ICON_SIZE })}
        </m.span>
        <m.span
          className={styles.name}
          style={{ top: nameTop(height), scale: contentScale(height) }}
          initial={false}
          animate={{ opacity: isFolded ? 0 : 1 }}
          transition={{ duration: NAME_FADE, delay: isFolded ? 0 : NAME_FADE / 2 }}
        >
          {t(area.label)}
        </m.span>
      </NavLink>
    </m.li>
  );
}

/**
 * Main navigation as a hand of cards (designs D-3 and K-3). On the start view and on tablets and
 * PCs the cards are fanned out with their names; on a phone every other page folds the hand into
 * a flat arc that shows only the symbols. A tap on a folded card leads straight to its area; a long press fans out the
 * whole hand with names over the dimmed view until a card or the backdrop is tapped.
 */
export function HandNavigation({
  areas,
  isPhone,
}: {
  readonly areas: readonly HandArea[];
  /** Only phones fold the hand; tablets and PCs keep it fanned out everywhere. */
  readonly isPhone: boolean;
}): React.JSX.Element {
  const { pathname } = useLocation();
  // The hand is open only on the page where it was opened, so a page change folds it again.
  const [openAt, setOpenAt] = useState<string | undefined>(undefined);
  const pressTimer = useRef<number | undefined>(undefined);
  const wasLongPress = useRef(false);
  const state = handState(pathname, isPhone, openAt === pathname);
  const isFolded = state === 'folded';
  const count = areas.length;
  const isCompact = isCompactHand(count, useIsNarrowScreen());

  // External system: Escape on the whole document closes the opened hand.
  useEffect(() => {
    if (state !== 'open') return undefined;
    function closeOnEscape(event: KeyboardEvent): void {
      if (event.key === 'Escape') setOpenAt(undefined);
    }
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [state]);

  function startPress(): void {
    wasLongPress.current = false;
    if (!isFolded) return;
    window.clearTimeout(pressTimer.current);
    pressTimer.current = window.setTimeout(() => {
      wasLongPress.current = true;
      setOpenAt(pathname);
    }, LONG_PRESS_MS);
  }

  function cancelPress(): void {
    window.clearTimeout(pressTimer.current);
  }

  function handleClick(event: React.MouseEvent): void {
    // The click after a long press only lifts the finger; it must not leave the page.
    if (wasLongPress.current) {
      wasLongPress.current = false;
      event.preventDefault();
      return;
    }
    setOpenAt(undefined);
  }

  return (
    <>
      <AnimatePresence>
        {state === 'open' && (
          <m.button
            key="backdrop"
            type="button"
            className={styles.backdrop}
            aria-label={t('navigation.schliessen')}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={FADE}
            onClick={() => {
              setOpenAt(undefined);
            }}
          />
        )}
      </AnimatePresence>
      <nav
        className={cx(isFolded ? styles.foldedHand : styles.hand, floor.floor)}
        aria-label={t('navigation.titel')}
        data-state={state}
      >
        <ul className={isCompact ? styles.compactList : styles.list}>
          {areas.map((area, index) => {
            const isActive =
              matchPath({ path: area.to, end: area.isEnd === true }, pathname) !== null ||
              (area.alsoOn ?? []).some(
                (path) => matchPath({ path, end: false }, pathname) !== null,
              );
            return (
              <HandCard
                key={area.to}
                area={area}
                index={index}
                count={count}
                isActive={isActive}
                isCompact={isCompact}
                form={fanForm(isPhone)}
                state={state}
                onPressStart={startPress}
                onPressEnd={cancelPress}
                onClick={handleClick}
              />
            );
          })}
        </ul>
      </nav>
    </>
  );
}
