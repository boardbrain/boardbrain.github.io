import { animate, useMotionValueEvent, useMotionValue } from 'motion/react';
import { useEffect, useEffectEvent, useId, useRef } from 'react';
import { CRYSTAL_PATH } from '@/ui/components/crystalPath';
import { LogoCard } from '@/ui/components/LogoCard';
import { FRONT, turn } from '@/ui/components/logoShape';
import { DEAL_SECONDS, dealtPose, type DealtSuit } from './logoDeal';
import styles from './LogoPile.module.css';

const CENTRE = { x: FRONT.x + FRONT.width / 2, y: FRONT.y + FRONT.height / 2 };
// The sign in the middle of the card, drawn in a box of 24 × 24.
const SIGN = { size: 22.08, scale: 0.92 };
const SUIT_PATHS: Readonly<Record<Exclude<DealtSuit, 'crystal'>, string>> = {
  spade:
    'M12 2.5C9 7.5 3 10 3 14.7a4.2 4.2 0 0 0 7.7 2.4C10.6 19 9.8 20.6 8.5 21.5h7c-1.3-.9-2.1-2.5-2.2-4.4A4.2 4.2 0 0 0 21 14.7C21 10 15 7.5 12 2.5z',
  heart: 'M12 21C5 16 3 12.3 3 8.9A4.8 4.8 0 0 1 12 6.7 4.8 4.8 0 0 1 21 8.9C21 12.3 19 16 12 21z',
  diamond: 'M12 2L19.5 12L12 22L4.5 12z',
  club: 'M12 2.5a4.2 4.2 0 0 0-3.9 5.8A4.3 4.3 0 1 0 10.7 15.6C10.6 18.3 9.9 20.5 8.5 21.5h7c-1.4-1-2.1-3.2-2.2-5.9A4.3 4.3 0 1 0 15.9 8.3 4.2 4.2 0 0 0 12 2.5z',
};
/** The strip of light that runs over the crystal once: its width, lean, way and time. */
const SHINE = { width: 14, height: 60, lean: 18, way: 62, seconds: 0.5 };

function transformOf(progress: number, angle: number): string {
  const { x, y, angle: lean, scale } = dealtPose(progress, angle);
  return [
    `translate(${x.toFixed(3)} ${y.toFixed(3)})`,
    turn(Number((lean + FRONT.turn).toFixed(3))),
    `translate(${String(CENTRE.x)} ${String(CENTRE.y)}) scale(${scale.toFixed(4)}) translate(${String(-CENTRE.x)} ${String(-CENTRE.y)})`,
  ].join(' ');
}

// The higher the card, the further away its shadow.
function shadowOf(progress: number, angle: number): string {
  const height = 0.9 + (dealtPose(progress, angle).scale - 1) * 14;
  return `translate(${(height * 0.35).toFixed(2)} ${height.toFixed(2)})`;
}

/**
 * One card dealt onto the logo (US-GB-01 AK-5). Motion moves a single number, and place, size and
 * shadow follow from it in every frame, written as attributes: on an iPad an SVG with moving CSS
 * transforms gets blurred (K-24). A plain dark card below instead of a blur filter keeps it cheap.
 */
export function DealtCard({
  suit,
  angle,
  hasLanded,
  isLeaving,
  leaveDelay,
  isCovered,
  onLanded,
  onGone,
}: {
  readonly suit: DealtSuit;
  /** The angle the card lies at. */
  readonly angle: number;
  readonly hasLanded: boolean;
  readonly isLeaving: boolean;
  /** Seconds until it leaves, so the cards go one after the other. */
  readonly leaveDelay: number;
  readonly isCovered: boolean;
  readonly onLanded: () => void;
  readonly onGone: () => void;
}): React.JSX.Element {
  const id = useId();
  const group = useRef<SVGGElement>(null);
  const shadow = useRef<SVGRectElement>(null);
  const progress = useMotionValue(0);
  const visible = useMotionValue(1);

  const draw = (): void => {
    const at = progress.get();
    const { opacity } = dealtPose(at, angle);
    group.current?.setAttribute('transform', transformOf(at, angle));
    group.current?.setAttribute('opacity', (opacity * visible.get()).toFixed(3));
    shadow.current?.setAttribute('transform', shadowOf(at, angle));
  };
  useMotionValueEvent(progress, 'change', draw);
  useMotionValueEvent(visible, 'change', draw);
  const landed = useEffectEvent(onLanded);
  const gone = useEffectEvent(onGone);

  // Motion (external system): onto the pile, and back the same way.
  useEffect(() => {
    const controls = isLeaving
      ? animate(progress, 0, {
          duration: DEAL_SECONDS.out * progress.get(),
          delay: leaveDelay,
          ease: 'linear',
          onComplete: gone,
        })
      : animate(progress, 1, { duration: DEAL_SECONDS.in, ease: 'linear', onComplete: landed });
    return () => {
      controls.stop();
    };
  }, [isLeaving, leaveDelay, progress]);

  useEffect(() => {
    if (!isCovered) {
      return undefined;
    }
    const controls = animate(visible, 0, {
      duration: DEAL_SECONDS.cover,
      ease: 'linear',
      onComplete: gone,
    });
    return () => {
      controls.stop();
    };
  }, [isCovered, visible]);

  const crystal = `${id}-crystal`;
  return (
    <g ref={group} transform={transformOf(0, angle)} opacity="0">
      <rect
        ref={shadow}
        className={styles.shadow}
        transform={shadowOf(0, angle)}
        x={FRONT.x}
        y={FRONT.y}
        width={FRONT.width}
        height={FRONT.height}
        rx={FRONT.rx}
      />
      {suit === 'crystal' && (
        <linearGradient id={crystal} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className={styles.violet} />
          <stop offset="0.5" className={styles.ice} />
          <stop offset="1" className={styles.rose} />
        </linearGradient>
      )}
      <LogoCard edge={suit === 'crystal' ? `url(#${crystal})` : undefined} />
      <g
        transform={`translate(${String(CENTRE.x - SIGN.size / 2)} ${String(CENTRE.y - SIGN.size / 2)}) scale(${String(SIGN.scale)})`}
      >
        {suit === 'crystal' ? (
          <path className={styles.gem} d={CRYSTAL_PATH} stroke={`url(#${crystal})`} />
        ) : (
          <path className={styles.sign} d={SUIT_PATHS[suit]} />
        )}
      </g>
      {suit === 'crystal' && <Shine isOn={hasLanded} />}
    </g>
  );
}

/** Light that runs over the crystal once when it has landed. */
function Shine({ isOn }: { readonly isOn: boolean }): React.JSX.Element {
  const id = useId();
  const strip = useRef<SVGRectElement>(null);
  const card = `${id}-card`;
  const light = `${id}-light`;
  // Motion (external system).
  useEffect(() => {
    if (!isOn) {
      return undefined;
    }
    const controls = animate(0, 1, {
      duration: SHINE.seconds,
      ease: 'easeInOut',
      onUpdate: (share) => {
        strip.current?.setAttribute('transform', shineAt(share));
        strip.current?.setAttribute('opacity', share < 1 ? '0.75' : '0');
      },
    });
    return () => {
      controls.stop();
    };
  }, [isOn]);
  return (
    <>
      <clipPath id={card}>
        <rect x={FRONT.x} y={FRONT.y} width={FRONT.width} height={FRONT.height} rx={FRONT.rx} />
      </clipPath>
      <linearGradient id={light}>
        <stop offset="0" className={styles.light} stopOpacity="0" />
        <stop offset="0.5" className={styles.light} stopOpacity="0.6" />
        <stop offset="1" className={styles.light} stopOpacity="0" />
      </linearGradient>
      <g clipPath={`url(#${card})`}>
        <rect
          ref={strip}
          x={-SHINE.width}
          y={(FRONT.height - SHINE.height) / 2 + FRONT.y}
          width={SHINE.width}
          height={SHINE.height}
          fill={`url(#${light})`}
          opacity="0"
          transform={shineAt(0)}
        />
      </g>
    </>
  );
}

function shineAt(share: number): string {
  return `rotate(${String(SHINE.lean)} ${String(CENTRE.x)} ${String(CENTRE.y)}) translate(${(SHINE.way * share).toFixed(2)} 0)`;
}
