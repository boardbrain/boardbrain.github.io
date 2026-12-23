import { useId, type ReactNode, type Ref } from 'react';
import { BrainMark } from './BrainMark';
import { LogoCard } from './LogoCard';
import { BACK, FRONT, turn, VIEW_BOX } from './logoShape';
import styles from './Logo.module.css';

const BRAIN = 24;

type LogoProps = {
  /** Height in px; the width follows from the cards. */
  readonly size: number;
  /** The group around everything, so the pile can give way when a card lands on it. */
  readonly pileRef?: Ref<SVGGElement>;
  /** Cards that lie on the logo for a moment (US-GB-01 AK-6), in the coordinates of its shape. */
  readonly children?: ReactNode;
};

/**
 * Logo of the app on the start view (design K-20 L2): two fanned cards like the app icon, the
 * front one with amber edge, two hexagons and the brain. Decorative; the app name stands next to
 * it as text.
 */
export function Logo({ size, pileRef, children }: LogoProps): React.JSX.Element {
  const id = useId();
  const shadow = `${id}-shadow`;
  return (
    <svg
      className={styles.logo}
      width={(size * VIEW_BOX.width) / VIEW_BOX.height}
      height={size}
      viewBox={`${String(VIEW_BOX.x)} ${String(VIEW_BOX.y)} ${String(VIEW_BOX.width)} ${String(VIEW_BOX.height)}`}
      aria-hidden="true"
    >
      <defs>
        <filter id={shadow} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="1" stdDeviation="1" className={styles.shadow} />
        </filter>
      </defs>
      <g ref={pileRef}>
        <rect
          className={styles.back}
          transform={turn(BACK.turn)}
          x={BACK.x}
          y={BACK.y}
          width={BACK.width}
          height={BACK.height}
          rx={BACK.rx}
          filter={`url(#${shadow})`}
        />
        <g transform={turn(FRONT.turn)}>
          <LogoCard filter={`url(#${shadow})`} />
          <svg
            x={FRONT.x + (FRONT.width - BRAIN) / 2}
            y={FRONT.y + (FRONT.height - BRAIN) / 2}
            width={BRAIN}
            height={BRAIN}
          >
            <BrainMark size={BRAIN} />
          </svg>
        </g>
        {children}
      </g>
    </svg>
  );
}
