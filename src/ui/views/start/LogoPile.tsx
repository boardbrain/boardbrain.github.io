import { animate, useMotionValue, useMotionValueEvent, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, useTransition } from 'react';
import { glassFound } from '@/core/settings';
import { t } from '@/i18n/t';
import { useSettings } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { Logo } from '@/ui/components/Logo';
import { FRONT } from '@/ui/components/logoShape';
import { LOOK_HOLD_MS, useMessages } from '@/ui/components/MessageHost';
import { PressableButton } from '@/ui/components/Pressable';
import { DealtCard } from './DealtCard';
import {
  DEAL_PAUSE_MS,
  DEAL_SECONDS,
  dealtCard,
  isCovered,
  TAPS_TO_FIND,
  type DealtSuit,
} from './logoDeal';
import { Sparkle } from './Sparkle';
import styles from './LogoPile.module.css';

/** The crystal lands and shines before the new design spreads. */
const FOUND_AFTER_MS = DEAL_SECONDS.in * 1000 + 220;
const FOUND_MESSAGE_MS = 6000;
/** How the pile gives way when a card lands, around the middle of the cards. */
const PRESS = {
  type: 'spring',
  stiffness: 420,
  damping: 19,
  velocity: -1.5,
  restDelta: 0.0005,
} as const;
const PRESS_POINT = { x: 24, y: FRONT.y + FRONT.height * 0.65 };

type Card = {
  readonly key: number;
  readonly suit: DealtSuit;
  readonly angle: number;
  readonly hasLanded: boolean;
  readonly isLeaving: boolean;
  readonly leaveDelay: number;
};

/**
 * The logo of the start, and what is hidden in it (US-GB-01 AK-5, design I6-C "Karten ausspielen"):
 * every tap deals a card onto it, without an end. The fifth in a row is a crystal and finds the
 * design "Glas". After a pause the cards go back, and the logo is exactly as before. With reduced
 * motion the taps only count.
 */
export function LogoPile({ size }: { readonly size: number }): React.JSX.Element {
  const { db, settings } = useAppDependencies();
  const hasGlass = useSettings(db)?.hasGlass;
  const messages = useMessages();
  const isReduced = useReducedMotion() === true;
  const [, startTransition] = useTransition();
  const [cards, setCards] = useState<readonly Card[]>([]);
  const count = useRef({ taps: 0, cards: 0 });
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pile = useRef<SVGGElement>(null);
  const press = useMotionValue(1);

  useMotionValueEvent(press, 'change', (scale) => {
    if (scale === 1) {
      pile.current?.removeAttribute('transform');
      return;
    }
    const { x, y } = PRESS_POINT;
    pile.current?.setAttribute(
      'transform',
      `translate(${String(x)} ${String(y)}) scale(${scale.toFixed(4)}) translate(${String(-x)} ${String(-y)})`,
    );
  });

  // Clock (external system): nothing goes on once the page is left.
  useEffect(
    () => () => {
      clearTimeout(pause.current);
    },
    [],
  );

  function change(key: number, values: Partial<Card>): void {
    setCards((all) => all.map((card) => (card.key === key ? { ...card, ...values } : card)));
  }

  function find(): void {
    startTransition(async () => {
      await settings.change(glassFound());
      messages.show({
        symbol: 'crystal',
        title: t('einstellungen.glasTitel'),
        text: t('einstellungen.glasText'),
        durationMs: FOUND_MESSAGE_MS,
        holdMs: LOOK_HOLD_MS,
      });
    });
  }

  function sendBack(): void {
    count.current.taps = 0;
    // The card on top goes first.
    setCards((all) =>
      all.map((card, index) =>
        card.isLeaving
          ? card
          : {
              ...card,
              isLeaving: true,
              leaveDelay: (all.length - 1 - index) * DEAL_SECONDS.stagger,
            },
      ),
    );
  }

  function deal(): void {
    count.current.taps += 1;
    const { taps } = count.current;
    if (!isReduced) {
      count.current.cards += 1;
      const key = count.current.cards;
      setCards((all) => [
        ...all,
        { key, ...dealtCard(taps), hasLanded: false, isLeaving: false, leaveDelay: 0 },
      ]);
    }
    clearTimeout(pause.current);
    pause.current = setTimeout(sendBack, DEAL_PAUSE_MS);
    if (taps === TAPS_TO_FIND && hasGlass === false) {
      // Not stopped with the page: whoever tapped five times has found it.
      setTimeout(find, isReduced ? 0 : FOUND_AFTER_MS);
    }
  }

  const crystal = cards.findLast(({ suit, hasLanded }) => suit === 'crystal' && hasLanded);
  return (
    <PressableButton
      type="button"
      look="plain"
      className={styles.pile}
      aria-label={t('start.logo')}
      onClick={deal}
    >
      <Logo size={size} pileRef={pile}>
        {cards.map((card, index) => (
          <DealtCard
            key={card.key}
            suit={card.suit}
            angle={card.angle}
            hasLanded={card.hasLanded}
            isLeaving={card.isLeaving}
            leaveDelay={card.leaveDelay}
            isCovered={isCovered(cards, index)}
            onLanded={() => {
              change(card.key, { hasLanded: true });
              void animate(press, 1, PRESS);
            }}
            onGone={() => {
              setCards((all) => all.filter(({ key }) => key !== card.key));
            }}
          />
        ))}
        {crystal !== undefined && <Sparkle key={crystal.key} />}
      </Logo>
    </PressableButton>
  );
}
